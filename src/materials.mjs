import * as T from '../vendor/three.module.min.js';
import {MATERIALS} from './simulation.mjs';
let textures;
function seeded(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};}
export function getTextures(){if(textures)return textures;textures={normals:{},colors:{}};for(const type of ['skin','bread','grain','smooth','cream','seed','leaf']){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d'),rng=seeded(type.length*921+type.charCodeAt(0));ctx.fillStyle='#a3a3a3';ctx.fillRect(0,0,256,256);const count=type==='bread'?1800:type==='grain'?2600:1200;for(let i=0;i<count;i++){let x=rng()*256,y=rng()*256,r=(type==='bread'?2.8:type==='grain'?1.5:.9)+rng()*2;let gray=Math.floor(80+rng()*100);ctx.fillStyle=`rgb(${gray},${gray},${gray})`;ctx.beginPath();ctx.ellipse(x,y,r,r*(.4+rng()),rng()*Math.PI,0,6.283);ctx.fill();}const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(2,2);map.anisotropy=4;map.colorSpace=T.NoColorSpace;textures[type]=map;const h=ctx.getImageData(0,0,256,256),normal=ctx.createImageData(256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4,dx=(h.data[(y*256+(x+1)%256)*4]-h.data[(y*256+(x+255)%256)*4])/255,dy=(h.data[(((y+1)%256)*256+x)*4]-h.data[(((y+255)%256)*256+x)*4])/255;normal.data[i]=128-dx*85;normal.data[i+1]=128-dy*85;normal.data[i+2]=250;normal.data[i+3]=255;}const nc=document.createElement('canvas');nc.width=nc.height=256;nc.getContext('2d').putImageData(normal,0,0);const nm=new T.CanvasTexture(nc);nm.wrapS=nm.wrapT=T.RepeatWrapping;nm.repeat.set(2,2);textures.normals[type]=nm;const cc=document.createElement('canvas');cc.width=cc.height=256;const color=ctx.createImageData(256,256);for(let i=0;i<color.data.length;i+=4){const level=['smooth','cream','seed','leaf'].includes(type)?247:220+(h.data[i]-150)*.32;color.data[i]=color.data[i+1]=color.data[i+2]=level;color.data[i+3]=255;}cc.getContext('2d').putImageData(color,0,0);const cm=new T.CanvasTexture(cc);cm.wrapS=cm.wrapT=T.RepeatWrapping;cm.repeat.set(2,2);cm.colorSpace=T.SRGBColorSpace;textures.colors[type]=cm;}return textures;}
export function makeUniforms(){return {squeezePoint:{value:new T.Vector3(0,.5,1)},squeezeDir:{value:new T.Vector3(0,0,1)},squeezeForce:{value:0},crackHoles:{value:Array.from({length:8},()=>new T.Vector4(0,0,0,0))},shellWidth:{value:.03}};}
const vertexHeader=`uniform vec3 squeezePoint; uniform vec3 squeezeDir; uniform float squeezeForce; varying vec3 vSqueezeRest;`;
const deform=`
vec3 deltaS = transformed - squeezePoint;
float falloffS = exp(-dot(deltaS,deltaS) / 0.64);
vSqueezeRest = transformed;
transformed -= squeezeDir * squeezeForce * 0.55 * falloffS;
vec3 lateralS = deltaS - squeezeDir * dot(deltaS,squeezeDir);
transformed += lateralS * squeezeForce * 0.18 * falloffS;
`;
const fractureHeader=`varying vec3 vSqueezeRest; uniform vec4 crackHoles[8]; uniform float shellWidth;
float hashS(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,39.425)))*43758.5453);}
`;
export function physicalFactory(config,uniforms,{core=false,thumbnail=false}={}){const cache=new Map(),maps=getTextures();const factory=(color,type='skin')=>{const key=color+type;if(cache.has(key))return cache.get(key);const skin=MATERIALS[config.skin],smooth=['smooth','cream','seed','leaf'].includes(type);const material=new T.MeshPhysicalMaterial({color:core?({cream:'#ead8b8',caramel:'#b77c3b',berry:'#a64054',solid:color}[config.filling]):color,roughness:core?.2:smooth?.22:skin.roughness,metalness:0,map:core?null:maps.colors[type],clearcoat:core?.8:skin.clearcoat,clearcoatRoughness:core?.1:.2,clearcoatNormalMap:maps.normals[type],clearcoatNormalScale:new T.Vector2(.42,.42),ior:1.45,envMapIntensity:1.15,bumpMap:maps[type],bumpScale:core?.012:smooth?.008:type==='bread'?.065:type==='grain'?.055:.055,roughnessMap:maps[type],side:T.FrontSide});if(!thumbnail){material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader=vertexHeader+'\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+deform);shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
vec3 nDeltaS=position-squeezePoint; float nFallS=exp(-dot(nDeltaS,nDeltaS)/0.64); objectNormal=normalize(objectNormal+nDeltaS*squeezeForce*nFallS*.32);`);if(!core){shader.fragmentShader=fractureHeader+'\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
for(int i=0;i<8;i++){
 vec4 h=crackHoles[i]; if(h.w>0.001){
 vec3 d=vSqueezeRest-h.xyz; float dist=length(d); float jag=sin(d.x*37.0+d.y*17.0)*sin(d.z*29.0+d.y*23.0)*0.075;
 float edge=h.w*(.96+jag+sin(atan(d.y+d.z*.6,d.x)*7.0)*.12); if(dist<edge)discard;
 float a=atan(d.y+d.z*.65,d.x);float branch=abs(sin(a*5.0+floor(dist*22.0)*.037));
 if(dist<edge+shellWidth*.9)diffuseColor.rgb*=1.45;
 if(dist<edge*2.65 && dist>edge && branch<.024 && fract(a*13.0+float(i)*.19)>.15)diffuseColor.rgb*=.22;
 }}
`);}material.userData.shader=shader;};material.customProgramCacheKey=()=>core?'squeeze-core-v3':'squeeze-shell-v3';}cache.set(key,material);return material;};factory.dispose=()=>{for(const m of cache.values())m.dispose();};return factory;}
export function makeEnvironment(renderer){const scene=new T.Scene();scene.background=new T.Color('#34312d');const walls=[{p:[-3,3,2],s:[3,5],c:'#fff2dc',v:4},{p:[4,1,0],s:[2,4],c:'#d9e7ed',v:2},{p:[0,5,-1],s:[4,3],c:'#ffffff',v:3}];for(const w of walls){const m=new T.Mesh(new T.PlaneGeometry(...w.s),new T.MeshBasicMaterial({color:new T.Color(w.c).multiplyScalar(w.v),side:T.DoubleSide}));m.position.set(...w.p);m.lookAt(0,0,0);scene.add(m);}const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromScene(scene,.035);pmrem.dispose();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return env;}
