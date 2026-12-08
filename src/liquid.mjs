import * as T from '../vendor/three.module.min.js';
import {vertexHeader,deform} from './materials.mjs';

// Surface-guided flow paths are sampled on the actual model. A worker joins
// their wet films and floor pools into one continuous liquid surface.
export class LiquidSurface{
 constructor(scene,uniforms){this.scene=scene;this.streams=[];this.revision=0;this.clock=0;this.settled=false;this.busy=false;this.worker=new Worker(new URL('./liquid-worker.mjs',import.meta.url),{type:'module'});this.material=new T.MeshPhysicalMaterial({color:'#e9d6b2',roughness:.24,clearcoat:.75,clearcoatRoughness:.19,ior:1.42,envMapIntensity:.85});this.material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader=vertexHeader+'\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+deform.replace('squeezeForce *','squeezeForce * smoothstep(.08,.35,position.y) *'));};this.material.customProgramCacheKey=()=> 'liquid-deform-v1';this.mesh=new T.Mesh(new T.BufferGeometry(),this.material);this.mesh.frustumCulled=false;this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.scene.add(this.mesh);this.worker.onmessage=({data})=>{this.busy=false;if(data.revision!==this.revision)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(data.positions,3));g.setAttribute('normal',new T.BufferAttribute(data.normals,3));g.setIndex(new T.BufferAttribute(data.indices,1));this.mesh.geometry.dispose();this.mesh.geometry=g;};this.worker.onerror=e=>{this.busy=false;console.error('Liquid surface worker failed',e.message);};}
 reset(){this.revision++;this.streams=[];this.settled=false;this.mesh.geometry.dispose();this.mesh.geometry=new T.BufferGeometry();this.clock=0;}
 add(point,normal,model,bounds,index){
  const out=new T.Vector3(normal.x,0,normal.z);if(out.lengthSq()<.12)out.set(.3,0,1);out.normalize();
  const side=new T.Vector3().crossVectors(out,new T.Vector3(0,1,0)).normalize(),points=[point.clone().addScaledVector(normal,-.045)],ray=new T.Raycaster(),start=point.clone();
  model.updateMatrixWorld(true);
  if(normal.y>.45){
   for(let i=1;i<=30;i++){const q=point.clone().addScaledVector(out,i*.065);ray.set(new T.Vector3(q.x,bounds.max.y+.2,q.z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(model.children)[0];if(!hit||hit.point.y<start.y-.18)break;start.copy(hit.point);points.push(start.clone().add(new T.Vector3(0,.025,0)));}
  }
  // Follow the outer silhouette downwards, keeping the film close to the skin.
  for(let y=start.y-.025;y>.105;y-=.065){const origin=start.clone().addScaledVector(out,4);origin.y=y;ray.set(origin,out.clone().negate());const hit=ray.intersectObjects(model.children)[0];const q=hit?hit.point.clone().addScaledVector(out,.035):points.at(-1).clone();q.y=y;points.push(q);}
  const foot=points.at(-1).clone();foot.y=.08;foot.addScaledVector(out,.075);points.push(foot);
  const curve=new T.CatmullRomCurve3(points,false,'centripetal'),length=curve.getLength();
  this.settled=false;this.streams.push({curve,length,side,out,index,age:0,amount:.025,travel:0,foot});
 }
 update(dt,config,sim){
  this.clock+=dt;if(!this.streams.length)return;
  const viscosity=config.viscosity/100;
  this.material.color.set({cream:'#e8d5b0',caramel:'#a75e24',berry:'#8e203d'}[config.filling]||'#e8d5b0');this.material.roughness=config.filling==='cream'?.25:.15;
  for(const s of this.streams){s.age+=dt;const hole=sim.holes[s.index],near=hole&&Math.hypot(...hole.point.map((v,i)=>v-sim.lastPoint[i]))<.65;const feed=sim.active&&near?sim.force:0;if(feed>.01)s.lastFeed=s.age;s.amount=Math.min(.8,s.amount+dt*(feed*.14+(s.age<1.1?.008:0)));s.travel=Math.min(1,s.travel+dt*(.16+(1-viscosity)*.25+feed*.09)/Math.max(.5,s.length));}
  if(this.clock<(config.lightweight?.18:.1)||this.busy)return;this.clock=0;const settled=this.streams.every(s=>s.travel>=1&&s.age-(s.lastFeed||0)>2);if(settled&&this.settled)return;this.settled=settled;
  const primitives=[];
  for(const s of this.streams){
   const length=Math.max(.025,s.travel),steps=Math.max(2,Math.ceil(s.length*length/.075)),width=.075+Math.sqrt(s.amount)*.15;
   let prev=s.curve.getPointAt(0);
   for(let i=1;i<=steps;i++){const t=i/steps*length,q=s.curve.getPointAt(t);const side=s.side.clone(),tangent=q.clone().sub(prev).normalize();side.addScaledVector(tangent,-side.dot(tangent)).normalize();
    // A flattened irregular film, with a narrow falling front, rather than a hose.
    const neck=1-.36*Math.exp(-Math.pow((t-length+.04)/.1,2));const spread=.62+.38*Math.min(1,t*9),w=width*spread*(1+.2*Math.sin(t*11+s.index*2))*neck,depth=(.041+s.amount*.03)*(1+.06*Math.exp(-Math.max(0,s.age-(s.lastFeed||0)-.3))*Math.sin(t*21-s.age*1.6));
    primitives.push({kind:'film',a:prev.toArray(),b:q.toArray(),side:side.toArray(),width:w,depth,taper:.02});prev=q;
   }
   if(s.travel>.985){const pool=Math.sqrt(s.amount)*.65+.12,foot=s.foot;primitives.push({kind:'pool',a:[foot.x,.067,foot.z],r:[config.bag==='none'?pool:Math.min(.34,pool),.05+s.amount*.018,config.bag==='none'?pool*.85:Math.min(.3,pool*.85)]});for(let j=0;j<(config.bag==='none'?4:0);j++){const a=j*Math.PI/2+s.index*.8;primitives.push({kind:'pool',a:[foot.x+Math.cos(a)*pool*.6,.056,foot.z+Math.sin(a)*pool*.53],r:[pool*.6,.038,pool*.54]});}}
  }
  this.busy=true;this.worker.postMessage({primitives,revision:this.revision,cellSize:config.lightweight?.048:.029});
 }
}
