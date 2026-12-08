import * as T from '../vendor/three.module.min.js';
import {refineSurface,berryGeometry} from './geometry.mjs';
export function roundedBox(w,h,d,r=.12,segments=16){const g=new T.BoxGeometry(w,h,d,segments,segments,segments),p=g.attributes.position,v=new T.Vector3(),q=new T.Vector3(),normal=new T.Vector3();r=Math.min(r,w/2,h/2,d/2);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.set(Math.max(-w/2+r,Math.min(w/2-r,v.x)),Math.max(-h/2+r,Math.min(h/2-r,v.y)),Math.max(-d/2+r,Math.min(d/2-r,v.z)));normal.copy(v).sub(q).normalize();v.copy(normal).multiplyScalar(r).add(q);p.setXYZ(i,v.x,v.y,v.z);g.attributes.normal.setXYZ(i,normal.x,normal.y,normal.z);}return g;}
export function buildModel(id,material=(color)=>new T.MeshStandardMaterial({color,roughness:.3})){const group=new T.Group();let serial=0;
  const add=(g,c,pos=[0,0,0],rot=[0,0,0],scale=[1,1,1],type='skin')=>{const m=new T.Mesh(g,material(c,type));m.position.set(...pos);m.rotation.set(...(rot.length===3?rot:[0,0,0]));m.scale.set(...scale);m.name=id+'-'+serial++;m.userData.color=c;m.userData.texture=type;group.add(m);return m;};
  const ball=(p,s,c='#d9a660',type='skin')=>add(new T.SphereGeometry(1,48,32),c,p,[0,0,0],s,type);
  const box=(p,s,c='#af683a',r=.1,type='skin',rot=[0,0,0])=>add(roundedBox(...s,r),c,p,rot,[1,1,1],type);
  const ring=(p,r,t,c='#c68043',rot=[Math.PI/2,0,0])=>add(new T.TorusGeometry(r,t,14,56),c,p,rot);
  const cyl=(p,rt,rb,h,c,rot=[0,0,0],type='skin')=>add(new T.CylinderGeometry(rt,rb,h,48,6),c,p,rot,[1,1,1],type);
  const line=(pts,r,c,type='skin')=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(16,pts.length*6),r,10,false),c,[0,0,0],[0,0,0],[1,1,1],type);
  const flat=(points,depth,c,bevel=.06,pos=[0,0,0],rot=[0,0,0])=>{const s=new T.Shape();points.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();return add(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:6,steps:6,bevelSize:bevel,bevelThickness:bevel,curveSegments:20}),c,pos,rot);};
  const star=(n,ro,ri,depth,c,phase=0)=>flat(Array.from({length:n*2},(_,i)=>{let a=i*Math.PI/n+Math.PI/2+phase,r=i%2?ri:ro;return[Math.cos(a)*r,Math.sin(a)*r];}),depth,c,.045,[0,.9,-depth/2]);
  const seed=(p,c='#eec88d',s=[.025,.018,.055])=>ball(p,s,c,'seed');
  const eyes=(y=.7,z=.67,space=.23,c='#201611')=>{ball([-space,y,z],[.052,.07,.038],c,'smooth');ball([space,y,z],[.052,.07,.038],c,'smooth');ball([0,y-.16,z+.04],[.075,.05,.045],'#674235','smooth');};
  const leaf=(p,s=[.18,.045,.38],rot=0)=>{const m=ball(p,s,'#527333','leaf');m.rotation.z=rot;return m;};
  const bread='#c18a49',gold='#d9a35f',cream='#f0dfb9',dark='#573020',pink='#e6a8ac',red='#b73c35';
  const bun=(p=[0,.55,0],s=[.85,.5,.65])=>ball(p,s,gold,'bread');
  const berry=(position=[0,0,0],scale=1)=>{const {geometry,seeds}=berryGeometry();add(geometry,red,position,[0,0,0],[scale,scale,scale]);for(const p of seeds){const out=new T.Vector3(p.x,(p.y-.7)*.65,p.z).normalize();p.addScaledVector(out,-.012).multiplyScalar(scale).add(new T.Vector3(...position));const m=seed(p.toArray(),'#b78c4a',[.012*scale,.024*scale,.009*scale]);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),out);}for(let i=0;i<5;i++){const a=i*1.256,m=leaf([position[0]+Math.cos(a)*.1*scale,position[1]+1.45*scale,position[2]+Math.sin(a)*.1*scale],[.12*scale,.024*scale,.3*scale],.15);m.rotation.y=a;}};
  switch(id){
  case 'croissant':for(let i=0;i<9;i++){const a=(i-4)*.21,m=ball([Math.sin(a)*1.14,.35+Math.cos(a)*.13,(1-Math.cos(a))*1.1],[.14+Math.cos(a*1.5)*.13,.14+Math.cos(a*1.4)*.18,.29],i%2?bread:gold,'bread');m.rotation.z=-a;}break;
  case 'toast':box([0,.6,0],[1.3,1.05,.65],bread,.1,'bread');box([0,.6,.35],[1.13,.89,.08],cream,.1,'bread');ball([-.32,1.1,0],[.38,.26,.34],bread,'bread');ball([.32,1.1,0],[.38,.26,.34],bread,'bread');break;
  case 'baguette':{const b=bun([0,.35,0],[1.35,.3,.37]);b.rotation.y=-.3;for(let i=-2;i<=2;i++)line([[i*.42-.12,.57,.14],[i*.42,.65,0],[i*.42+.12,.57,-.14]],.027,cream);break;}
  case 'bagel':ring([0,.35,0],.64,.28,gold);for(let i=0;i<32;i++){const a=i*2.399;seed([Math.cos(a)*(.59+.12*Math.sin(i)),.58+Math.sin(i*2)*.025,Math.sin(a)*(.59+.12*Math.sin(i))]);}break;
  case 'palmier':for(const side of[-1,1])for(let r=0;r<4;r++)ring([side*.42,.14+r*.025,0],.18+r*.07,.06,r%2?gold:bread);break;
  case 'braid':for(let j=0;j<3;j++)line(Array.from({length:25},(_,i)=>[Math.sin(i*.55+j*2.094)*.34,.32+Math.cos(i*.55+j*2.094)*.17,(i-12)*.1]),.17,j%2?gold:bread,'bread');break;
  case 'caterpillar':for(let i=0;i<7;i++)bun([(i-3)*.28,.32,0],[.23,.3,.44]);break;
  case 'pineapple-bun':bun();for(let k=-2;k<=2;k++)for(const sign of[-1,1]){const pts=[];for(let i=0;i<=20;i++){const z=(i/20-.5)*1.0,x=k*.2+sign*z*.45,r=x*x/(.85*.85)+z*z/(.65*.65);if(r<.91)pts.push([x,.55+.5*Math.sqrt(1-r)+.006,z]);}if(pts.length>2)line(pts,.012,'#936129');}break;
  case 'roll':cyl([0,.48,0],.48,.48,1.25,bread,[0,0,Math.PI/2],'bread');line(Array.from({length:70},(_,i)=>{const a=i*.19,r=.045+i*.0055;return[.635,.48+Math.cos(a)*r,Math.sin(a)*r];}),.055,cream);break;
  case 'pretzel':line(Array.from({length:100},(_,i)=>{const t=i/99*Math.PI*2;return[Math.sin(t)*(.8+.18*Math.cos(3*t)),.22+.08*Math.sin(3*t),Math.cos(t)*.58];}),.12,bread);line([[-.6,.24,.2],[.2,.34,-.45],[.5,.28,.4]],.12,bread);line([[.6,.24,.2],[-.2,.39,-.45],[-.5,.28,.4]],.12,bread);break;
  case 'pudding':cyl([0,.54,0],.55,.78,.9,'#e3b963');cyl([0,1.002,0],.565,.55,.065,'#924b24');line([[.45,.99,.2],[.48,.88,.25],[.5,.72,.29]],.045,'#9c5025');break;
  case 'cake':{
    const outline=[[-.79,-.58],[.79,-.58],[.02,.88]],layers=[{top:.35,depth:.24,color:'#e1c593',texture:'bread'},{top:.39,depth:.035,color:'#a55360',texture:'cream'},{top:.49,depth:.1,color:'#ead9b8',texture:'cream'},{top:.76,depth:.27,color:'#e7cda4',texture:'bread'},{top:.82,depth:.065,color:'#d49c9e',texture:'cream'}];
    for(const l of layers){const m=flat(outline,l.depth,l.color,.018,[0,l.top,0],[Math.PI/2,0,0]);m.material=material(l.color,l.texture);m.userData.texture=l.texture;}
    berry([-.07,.825,-.12],.34);
    for(const x of[-.43,.38])line(Array.from({length:58},(_,i)=>{const a=i*.33,r=.12*(1-i/62);return[x+Math.cos(a)*r,.845+i*.0022,-.35+Math.sin(a)*r];}),.037,'#efdfc3','cream');
    break;}
  case 'swissroll':cyl([0,.58,0],.56,.56,1.1,gold,[Math.PI/2,0,0],'bread');line(Array.from({length:90},(_,i)=>{let a=i*.18,r=.03+i*.005;return[Math.cos(a)*r,.58+Math.sin(a)*r,.565];}),.043,cream);break;
  case 'macaron':ball([0,.3,0],[.71,.22,.71],'#d69ba6');cyl([0,.48,0],.67,.67,.14,cream);ball([0,.66,0],[.71,.22,.71],'#d69ba6');for(let i=0;i<36;i++){let a=i/36*Math.PI*2;ball([Math.cos(a)*.66,.39,Math.sin(a)*.66],[.052,.045,.052],'#d49aa3');}break;
  case 'puff':bun([0,.47,0],[.68,.46,.64]);for(let i=0;i<7;i++){let a=i/7*6.28;ball([Math.cos(a)*.42,.76,Math.sin(a)*.42],[.25,.17,.25],bread,'bread');}ball([0,.89,0],[.22,.12,.22],gold,'bread');break;
  case 'tart':cyl([0,.21,0],.76,.57,.34,bread);cyl([0,.405,0],.64,.64,.045,'#efbd51');for(let i=0;i<24;i++){const a=i/24*6.28;ball([Math.cos(a)*.7,.36,Math.sin(a)*.7],[.065,.12,.065],gold,'bread');}for(let i=0;i<7;i++){const a=i*2.4;ball([Math.cos(a)*.38,.438,Math.sin(a)*.38],[.07,.008,.045],'#995024');}break;
  case 'waffle':box([0,.23,0],[1.55,.35,1.35],gold,.08,'bread');for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)box([i*.27,.42,j*.23],[.205,.035,.17],'#a86c2c',.025,'bread');break;
  case 'cupcake':cyl([0,.45,0],.58,.42,.74,'#a96c4f');for(let i=0;i<22;i++){let a=i/22*6.28;line([[Math.cos(a)*.43,.1,Math.sin(a)*.43],[Math.cos(a)*.59,.8,Math.sin(a)*.59]],.018,'#d2a17a');}line(Array.from({length:90},(_,i)=>{let a=i*.25,r=.49*(1-i/100);return[Math.cos(a)*r,.85+i*.007,Math.sin(a)*r];}),.12,cream,'cream');break;
  case 'souffle':for(let i=0;i<3;i++)cyl([0,.21+i*.27,0],.68,.66,.24,i%2?gold:bread);ball([0,1.02,0],[.38,.18,.38],cream,'cream');break;
  case 'tiramisu':for(let i=0;i<5;i++)box([0,.14+i*.16,0],[1.3,.17,.96],i%2?'#8d5838':cream,.035,i===4?'grain':'cream');box([0,.97,0],[1.3,.07,.96],dark,.03,'grain');break;
  case 'donut':ring([0,.34,0],.59,.28,gold);ring([0,.48,0],.59,.22,'#db8e9d');for(let i=0;i<35;i++){const a=i*2.4,r=.54+.15*Math.sin(i);seed([Math.cos(a)*r,.67-Math.abs(Math.sin(i))*.03,Math.sin(a)*r],i%2?'#f5d997':'#9b4b64',[.016,.018,.05]);}break;
  case 'cone':cyl([0,.6,0],.48,.08,1.15,bread);for(let i=0;i<9;i++){let a=i*.7;line([[Math.cos(a)*.1,.1,Math.sin(a)*.1],[Math.cos(a+.8)*.3,.6,Math.sin(a+.8)*.3],[Math.cos(a+1.2)*.48,1.12,Math.sin(a+1.2)*.48]],.014,'#e4b97a');}ball([0,1.43,0],[.6,.48,.6],pink,'cream');break;
  case 'popsicle':box([0,.85,0],[.88,1.2,.4],pink,.2);box([0,.17,0],[.17,.5,.1],'#c5a478',.05,'smooth');break;
  case 'chocolate':box([0,.2,0],[1.65,.31,1.9],'#4a281a',.08);for(let i=0;i<3;i++)for(let j=0;j<3;j++)box([(i-1)*.52,.425,(j-1)*.6],[.48,.26,.56],'#51291c',.07);break;
  case 'truffle':ball([0,.65,0],[.65,.65,.65],dark,'grain');for(let i=0;i<75;i++){const y=1-2*(i+.5)/75,r=Math.sqrt(1-y*y),a=i*2.4;ball([Math.cos(a)*r*.63,.65+y*.63,Math.sin(a)*r*.63],[.055,.045,.05],'#9b6b3b','grain');}break;
  case 'lollipop':cyl([0,.54,0],.04,.04,.95,cream);ring([0,1.25,0],.47,.09,'#b74b58',[0,0,0]);line(Array.from({length:100},(_,i)=>{const a=i*.2,r=.025+i*.0044;return[Math.cos(a)*r,1.25+Math.sin(a)*r,.02];}),.045,pink);break;
  case 'milkbar':box([0,.35,0],[1.65,.6,.65],cream,.14);for(let i=-3;i<=3;i++)box([i*.2,.66,0],[.015,.012,.44],'#dfc294',.005);break;
  case 'cookie':cyl([0,.2,0],.68,.68,.22,dark);cyl([0,.36,0],.63,.63,.14,cream);cyl([0,.51,0],.68,.68,.18,dark);for(let i=0;i<16;i++){let a=i*.392;ball([Math.cos(a)*.49,.615,Math.sin(a)*.49],[.055,.018,.055],'#744f37');}break;
  case 'twist':for(let j=0;j<3;j++)line(Array.from({length:60},(_,i)=>{let a=i*.22+j*2.094;return[(i-30)*.03,.28+Math.sin(a)*.14,Math.cos(a)*.14];}),.12,[cream,pink,'#b5c2d4'][j]);break;
  case 'gummy':ball([0,.6,0],[.43,.5,.27],'#cf7b35');ball([0,1.19,0],[.39,.37,.25],'#db8c43');for(const x of[-1,1]){ball([x*.3,1.49,0],[.16,.17,.16],'#db8c43');ball([x*.42,.75,0],[.19,.26,.18],'#db8c43');ball([x*.25,.18,.03],[.2,.2,.23],'#db8c43');}eyes(1.24,.24,.13);break;
  case 'strawberry':berry();break;
  case 'peach':ball([-.22,.64,0],[.57,.62,.61],'#e7b393');ball([.22,.64,0],[.57,.62,.61],'#df9291');leaf([.2,1.27,0]);break;
  case 'orange':ball([0,.66,0],[.69,.63,.69],'#e39a35','grain');cyl([0,1.28,0],.08,.09,.06,'#5a6631');leaf([.2,1.3,0],[.15,.04,.32],-.3);break;
  case 'banana':line(Array.from({length:30},(_,i)=>{const a=i/29*2.4-.9;return[Math.sin(a)*.86,.48-Math.cos(a)*.27,0];}),.2,'#e9c45b');ball([-.7,.31,0],[.12,.12,.12],'#756340');break;
  case 'grapes':for(let layer=0;layer<4;layer++){const n=5-layer;for(let i=0;i<n;i++){let a=i/n*6.28+layer*.5;ball([Math.cos(a)*(.41-layer*.09),1.4-layer*.32,Math.sin(a)*(.41-layer*.09)],[.27,.29,.27],i%2?'#786484':'#69526f');}}line([[0,1.65,0],[.07,1.9,0],[.3,1.98,0]],.04,'#53643b');break;
  case 'pineapple':ball([0,.85,0],[.63,.8,.63],'#b99848','grain');for(let i=0;i<70;i++){let a=i*2.4,y=.2+(i%9)*.15,r=.57*Math.sqrt(Math.max(.1,1-Math.pow((y-.85)/.8,2)));ball([Math.cos(a)*r,y,Math.sin(a)*r],[.07,.09,.07],'#c6a451');}for(let i=0;i<7;i++){let a=i*.897;leaf([Math.cos(a)*.15,1.75,Math.sin(a)*.15],[.1,.5,.1],Math.sin(a)*.55);}break;
  case 'watermelon':flat([[-.9,0],[.9,0],[0,1.3]],.33,'#4f6c3e',.045,[0,0,-.18]);flat([[-.77,.13],[.77,.13],[0,1.2]],.05,'#de6d68',.04,[0,0,.2]);for(let i=0;i<9;i++)seed([(i%3-1)*.25,.35+Math.floor(i/3)*.23,.3],'#52382c',[.035,.05,.015]);break;
  case 'cherries':ball([-.4,.44,0],[.44,.44,.44],'#9c3344');ball([.4,.44,.12],[.44,.44,.44],'#b23e43');line([[-.4,.85,0],[-.2,1.4,.1],[.1,1.65,.1]],.035,'#6d6e37');line([[.4,.88,.12],[.45,1.35,.1],[.1,1.65,.1]],.035,'#6d6e37');break;
  case 'pear':ball([0,.58,0],[.65,.57,.6],'#b7b661','grain');ball([0,1.04,0],[.35,.47,.35],'#b8b75d','grain');line([[0,1.42,0],[.04,1.64,0]],.045,'#705338');leaf([.15,1.55,0]);break;
  case 'persimmon':ball([0,.56,0],[.72,.53,.68],'#cf7b31');for(let i=0;i<4;i++){let a=i*1.57;leaf([Math.cos(a)*.12,1.06,Math.sin(a)*.12],[.18,.04,.33]).rotation.y=a;}break;
  case 'sweetpotato':{const m=ball([0,.42,0],[1.05,.39,.5],'#8a4b55','grain');m.rotation.y=.24;for(let i=0;i<13;i++)seed([(i%5-2)*.32,.67+(i%2)*.06,(i%3-1)*.19],'#c08476',[.05,.012,.016]);break;}
  case 'pumpkin':for(let i=0;i<9;i++){let a=i/9*6.28;ball([Math.cos(a)*.3,.6,Math.sin(a)*.3],[.41,.6,.41],'#c47b35');}cyl([0,1.25,0],.08,.13,.25,'#58603a',[.12,0,.15]);break;
  case 'carrot':cyl([0,.69,0],.35,.025,1.3,'#da8b3d');for(let i=0;i<5;i++)leaf([(i-2)*.06,1.56,0],[.06,.33,.06],(i-2)*.22);break;
  case 'corn':cyl([0,.7,0],.28,.2,1.32,'#cbaa4d');for(let i=0;i<12;i++)for(let j=0;j<8;j++){let a=j/8*6.28;ball([Math.cos(a)*.26,.11+i*.105,Math.sin(a)*.26],[.09,.062,.09],'#e2bd59');}leaf([.28,.6,0],[.13,.65,.3],-.3);leaf([-.28,.6,0],[.13,.65,.3],.3);break;
  case 'eggplant':ball([0,.61,0],[.4,.64,.42],'#59405e');cyl([0,1.23,0],.18,.3,.2,'#65713e');line([[0,1.32,0],[.05,1.56,0],[.19,1.6,0]],.06,'#5e713d');break;
  case 'broccoli':cyl([0,.45,0],.19,.26,.85,'#92a86d');for(let i=0;i<12;i++){let a=i*2.4,r=.46*Math.sqrt(i/12);ball([Math.cos(a)*r,1.05+Math.sin(i)*.11,Math.sin(a)*r],[.29,.26,.29],i%2?'#66814d':'#597446','grain');}break;
  case 'peas':ball([0,.25,0],[1.02,.21,.32],'#688c47');for(let i=-2;i<=2;i++)ball([i*.35,.4,0],[.18,.18,.18],'#a0b964');line([[-1,.29,.22],[0,.42,.28],[1,.29,.15]],.07,'#83a05a');break;
  case 'garlic':for(let i=0;i<7;i++){let a=i/7*6.28;ball([Math.cos(a)*.27,.49,Math.sin(a)*.27],[.31,.46,.31],'#e2d5c1');}cyl([0,1.0,0],.04,.17,.4,'#c7b9a3');break;
  case 'mushroom':cyl([0,.5,0],.2,.27,.8,cream);ball([0,1.02,0],[.76,.36,.7],'#bb7664');for(let i=0;i<10;i++){let a=i*2.4,r=.45*Math.sqrt(i/10);ball([Math.cos(a)*r,1.29-r*.12,Math.sin(a)*r],[.09,.015,.07],cream);}break;
  case 'pepper':for(let i=0;i<4;i++){let a=i*1.57;ball([Math.cos(a)*.24,.6,Math.sin(a)*.24],[.33,.58,.33],'#b14b35');}line([[0,1.13,0],[.05,1.38,0],[.23,1.43,0]],.075,'#56713b');break;
  case 'bao':ball([0,.51,0],[.7,.48,.66],cream,'bread');for(let i=0;i<12;i++){let a=i/12*6.28;line([[Math.cos(a)*.55,.73,Math.sin(a)*.55],[Math.cos(a+.17)*.32,.93,Math.sin(a+.17)*.32],[0,1,0]],.022,'#d4c2a2');}break;
  case 'dumpling':{const m=ball([0,.4,0],[.85,.41,.28],cream);for(let i=0;i<12;i++){let a=i/11*Math.PI;ball([Math.cos(a)*.78,.37+Math.sin(a)*.39,0],[.085,.1,.1],'#d7c8a9');}break;}
  case 'zongzi':add(new T.TetrahedronGeometry(.9,3),'#657147',[0,.75,0],[.3,.5,.2]);line([[-.62,.6,.3],[0,1.23,.1],[.56,.5,.33],[0,.18,.47],[-.62,.6,.3]],.03,'#d9c69b');break;
  case 'mooncake':cyl([0,.36,0],.69,.69,.55,bread);for(let i=0;i<16;i++){let a=i/16*6.28;ball([Math.cos(a)*.64,.37,Math.sin(a)*.64],[.12,.27,.12],gold);}for(let i=0;i<5;i++){let a=i/5*6.28;ring([Math.cos(a)*.22,.66,Math.sin(a)*.22],.18,.03,gold);}break;
  case 'tangyuan':ball([-.37,.42,0],[.43,.42,.43],cream);ball([.37,.4,.13],[.41,.4,.41],'#e6b1ad');break;
  case 'shaomai':cyl([0,.5,0],.4,.48,.78,'#dbbd81');for(let i=0;i<12;i++){let a=i/12*6.28;ball([Math.cos(a)*.37,.83,Math.sin(a)*.37],[.12,.22,.13],'#e4c88e');}ball([0,.91,0],[.3,.12,.3],'#8f6746','grain');break;
  case 'eggyolk':ball([0,.49,0],[.65,.48,.6],gold,'bread');for(let i=0;i<22;i++)seed([Math.sin(i*2.4)*.36,.9-Math.abs(Math.sin(i))*.04,Math.cos(i*2.4)*.35],'#65432c');break;
  case 'haws':cyl([0,.88,0],.028,.028,1.75,'#bd9f72');for(let i=0;i<4;i++)ball([0,.4+i*.38,0],[.24,.24,.24],'#ac4435');break;
  case 'fagao':cyl([0,.3,0],.62,.48,.45,'#d5a47e');for(let i=0;i<3;i++){let a=i/3*6.28;ball([Math.cos(a)*.21,.65,Math.sin(a)*.21],[.37,.32,.39],'#ebc3a1','bread');}break;
  case 'taiyaki':ball([0,.27,0],[.75,.27,.4],gold,'bread');flat([[.5,.2],[1.02,.6],[1.02,-.6]],.21,bread,.07,[0,.2,0],[Math.PI/2,0,0]);ball([-.48,.49,.12],[.04,.02,.04],dark);for(let i=0;i<4;i++)for(let j=0;j<3;j++)ring([-.3+i*.19,.52-.04*Math.abs(i-1.5),-.2+j*.2],.085,.013,bread);break;
  case 'egg':ball([0,.16,0],[1.04,.12,.74],'#eee5d1','cream');ball([.1,.32,0],[.4,.24,.39],'#e4a12d');break;
  case 'onigiri':flat([[-.72,0],[.72,0],[0,1.18]],.65,cream,.16,[0,.1,-.32]);box([0,.3,.4],[.5,.47,.07],'#3d493b',.03,'grain');break;
  case 'sushi':cyl([0,.42,0],.6,.6,.7,'#435042',[],'grain');cyl([0,.78,0],.54,.54,.07,cream,[],'grain');box([.04,.83,0],[.39,.06,.32],'#d88f6e',.04);break;
  case 'burger':ball([0,.25,0],[.8,.23,.76],bread,'bread');cyl([0,.49,0],.76,.76,.19,'#674b32');box([0,.64,0],[1.45,.05,1.35],'#e0ae46',.04);for(let i=0;i<8;i++){let a=i/8*6.28;leaf([Math.cos(a)*.6,.73,Math.sin(a)*.6],[.25,.04,.3]);}ball([0,.99,0],[.8,.38,.76],gold,'bread');for(let i=0;i<22;i++){let a=i*2.4,r=.57*Math.sqrt(i/22);seed([Math.cos(a)*r,1.35-r*r*.25,Math.sin(a)*r]);}break;
  case 'pizza':flat([[-.8,0],[.8,0],[0,1.45]],.15,gold,.05,[0,.17,0],[Math.PI/2,0,0]);flat([[-.68,.1],[.68,.1],[0,1.31]],.08,'#e2bd67',.025,[0,.25,0],[Math.PI/2,0,0]);line([[-.8,.29,0],[0,.31,0],[.8,.29,0]],.12,bread);for(let i=0;i<5;i++)cyl([(i%2?1:-1)*(.24-i*.03),.36,-.3-i*.18],.13,.13,.025,'#b35b42');break;
  case 'hotdog':bun([0,.32,-.22],[1,.28,.22]);bun([0,.32,.22],[1,.28,.22]);ball([0,.46,0],[1.01,.2,.2],'#ac624a');line(Array.from({length:30},(_,i)=>[(i-15)*.05,.65,Math.sin(i*.7)*.09]),.025,'#e2bd54');break;
  case 'drumstick':ball([-.25,.5,0],[.67,.46,.47],bread,'grain');cyl([.57,.4,0],.12,.12,.7,cream,[0,0,Math.PI/2]);ball([.94,.4,-.08],[.13,.15,.13],cream);ball([.94,.4,.08],[.13,.15,.13],cream);break;
  case 'hargow':ball([0,.45,0],[.67,.4,.38],'#ead7c0');for(let i=-3;i<=3;i++)line([[i*.15,.3,.35],[i*.15,.7,.19],[i*.15+.03,.78,-.06]],.03,'#f3e5d0');break;
  case 'fries':box([0,.4,0],[1.06,.74,.55],'#b95045',.07);for(let i=0;i<12;i++){const m=box([(i%5-2)*.18,.94+(i%3)*.08,Math.floor(i/5)*.15-.15],[.12,.9+(i%3)*.15,.12],'#dfb35c',.03);m.rotation.z=(i%5-2)*.08;}break;
  case 'sandwich':for(let j=0;j<3;j++)flat([[-.8,0],[.8,0],[0,1.1]],.16,j===1?'#a8ac6f':cream,.05,[0,.1,j*.23-.3]);break;
  case 'paw':ball([0,.35,0],[.7,.26,.62],'#e0b9b2');ball([0,.6,.08],[.39,.05,.34],pink);for(let i=0;i<4;i++){const a=-1.14+i*.76;ball([Math.sin(a)*.65,.35,-Math.cos(a)*.7],[.23,.22,.28],'#ebcec2');ball([Math.sin(a)*.65,.56,-Math.cos(a)*.7],[.13,.045,.18],pink);}break;
  case 'rabbit':ball([0,.6,0],[.67,.58,.55],cream);for(const x of[-.27,.27])ball([x,1.4,0],[.19,.54,.18],cream);for(const x of[-.27,.27])ball([x,1.43,.15],[.095,.37,.04],pink);eyes(.67,.53);break;
  case 'bear':ball([0,.61,0],[.65,.61,.54],'#ab7e55');for(const x of[-.5,.5])ball([x,1.12,0],[.24,.24,.21],'#ab7e55');ball([0,.48,.47],[.29,.23,.17],'#d7b895');eyes(.76,.53);break;
  case 'shiba':ball([0,.6,0],[.65,.57,.55],'#bd8c54');for(const x of[-.47,.47])add(new T.ConeGeometry(.24,.48,4,4),bread,[x,1.19,0],[0,Math.PI/4,x*.2]);ball([0,.43,.44],[.46,.28,.23],cream);eyes(.71,.55);break;
  case 'capybara':ball([0,.52,0],[.65,.5,.86],'#9a7954');ball([0,.65,.67],[.43,.31,.39],'#a1815d');for(const x of[-.45,.45])ball([x,.99,.25],[.14,.16,.12],'#8c6d4e');eyes(.79,.95,.27);break;
  case 'pig':ball([0,.61,0],[.65,.59,.57],'#dca4a1');for(const x of[-.45,.45])ball([x,1.12,0],[.25,.25,.12],'#d09393');ball([0,.48,.55],[.27,.19,.15],'#c78389');eyes(.76,.55);for(const x of[-.09,.09])ball([x,.48,.69],[.033,.05,.022],'#9b6068');break;
  case 'panda':ball([0,.62,0],[.68,.61,.56],cream);for(const x of[-.5,.5])ball([x,1.13,0],[.24,.24,.22],'#41403a');for(const x of[-.25,.25])ball([x,.75,.49],[.18,.21,.08],'#4b4640');eyes(.75,.57,.24,'#1d1a17');break;
  case 'hamster':ball([0,.63,0],[.68,.63,.54],'#bea083');for(const x of[-.45,.45]){ball([x,1.1,0],[.18,.19,.14],'#bf9b83');ball([x*.76,.46,.48],[.28,.24,.17],cream);}eyes(.78,.52);break;
  case 'hedgehog':ball([0,.49,0],[.76,.47,.68],'#88684c');for(let i=0;i<55;i++){let a=i*2.4,y=.25+(i%7)*.095,r=.67*Math.sqrt(Math.max(.08,1-Math.pow((y-.45)/.5,2)));const m=add(new T.ConeGeometry(.065,.2,6), '#af9470',[Math.cos(a)*r,y+.25,Math.sin(a)*r]);m.rotation.z=-Math.cos(a)*.5;}ball([0,.35,.67],[.4,.28,.36],cream);eyes(.47,.91,.17);break;
  case 'duck':ball([0,.45,0],[.68,.43,.72],'#e1bd59');ball([0,.98,.28],[.38,.39,.38],'#e7c867');ball([0,.87,.66],[.27,.09,.22],'#ca873c');eyes(1.06,.58,.17);break;
  case 'seal':ball([0,.4,0],[.7,.4,.88],'#c6c9c2');ball([0,.55,.6],[.53,.43,.45],'#d2d4cc');for(const x of[-.69,.69])ball([x,.2,.1],[.37,.09,.23],'#adb8b0');eyes(.66,.99,.23);break;
  case 'whale':ball([0,.6,0],[.64,.56,.97],'#799ca7');ball([0,.34,.49],[.51,.22,.49],'#b9cace');for(const x of[-.28,.28])ball([x,.46,-1.05],[.36,.11,.27],'#6c92a1');for(const x of[-.65,.65])ball([x,.36,.1],[.3,.1,.27],'#7398a5');eyes(.69,.87,.27);break;
  case 'dolphin':ball([0,.58,0],[.39,.44,1],'#889fa9');ball([0,.48,.97],[.16,.13,.4],'#90a8ae');for(const x of[-.3,.3])ball([x,.4,-.92],[.37,.08,.24],'#7a95a2');add(new T.ConeGeometry(.22,.5,4),'#77929f',[0,1,0]);eyes(.72,.8,.2);break;
  case 'octopus':ball([0,.84,0],[.62,.66,.59],'#b3879d');for(let i=0;i<8;i++){let a=i/8*6.28;line([[Math.cos(a)*.3,.3,Math.sin(a)*.3],[Math.cos(a)*.66,.17,Math.sin(a)*.66],[Math.cos(a+.3)*.9,.21,Math.sin(a+.3)*.9]],.15,'#ae8298');}eyes(.9,.55);break;
  case 'starfish':star(5,.95,.43,.25,'#d6a582');for(let i=0;i<5;i++){let a=i/5*6.28+Math.PI/2;for(let j=1;j<5;j++)ball([Math.cos(a)*j*.16,.9+Math.sin(a)*j*.16,.18],[.022,.022,.025],'#efc9a1');}break;
  case 'shell':for(let i=0;i<13;i++){let a=(i-6)*.14;line([[0,.16,0],[Math.sin(a)*.62,.38,-Math.cos(a)*.55],[Math.sin(a)*.94,.15,-Math.cos(a)*.9]],.09,i%2?'#d8b7a5':'#e6cbbb');}break;
  case 'conch':for(let i=0;i<70;i++){let a=i*.23,r=.04+i*.009;ball([Math.cos(a)*r,.25+i*.006,Math.sin(a)*r],[.05+i*.0024,.05+i*.0024,.05+i*.0024],'#d5b99e');}break;
  case 'jellyfish':ball([0,1.2,0],[.69,.39,.66],'#c3a9bd');for(let i=0;i<7;i++){let a=i*.897;line(Array.from({length:12},(_,j)=>[Math.cos(a)*.4+Math.sin(j*.6)*.07,1-j*.075,Math.sin(a)*.4]),.045,'#d4bdcf');}break;
  case 'turtle':ball([0,.52,0],[.65,.43,.79],'#7a8d60');for(let i=0;i<7;i++){let a=i*2.4;ball([Math.cos(a)*.36,.86,Math.sin(a)*.42],[.2,.045,.21],'#a6aa75');}for(const x of[-.62,.62])for(const z of[-.48,.48])ball([x,.23,z],[.27,.13,.22],'#a8ae7a');ball([0,.4,.91],[.28,.25,.32],'#b3b986');eyes(.46,1.17,.12);break;
  case 'crab':ball([0,.42,0],[.69,.36,.44],'#b66e53');for(const x of[-1,1]){for(let i=0;i<3;i++)line([[x*.55,.3,(i-1)*.22],[x*.85,.25,(i-1)*.34],[x*1.02,.1,(i-1)*.4]],.065,'#c78566');ball([x*.87,.56,.39],[.27,.21,.19],'#c27b5d');}eyes(.75,.28,.23);break;
  case 'heart':{const s=new T.Shape();s.moveTo(0,.5);s.bezierCurveTo(-1.3,1.3,-1.2,-.1,0,-.8);s.bezierCurveTo(1.2,-.1,1.3,1.3,0,.5);add(new T.ExtrudeGeometry(s,{depth:.4,bevelEnabled:true,bevelSegments:5,bevelSize:.1,bevelThickness:.1,steps:3,curveSegments:28}), '#c4828d',[0,.9,-.2]);break;}
  case 'star':star(5,.9,.42,.35,'#dfc27e');break;
  case 'crescent':{const points=[];for(let i=0;i<=40;i++){let a=.6+i/40*5.08;points.push([Math.cos(a)*.8,Math.sin(a)*.8]);}for(let i=0;i<=40;i++){let a=-1.14-i/40*4;points.push([.37+Math.cos(a)*.67,Math.sin(a)*.67]);}flat(points,.34,'#ded2ad',.07,[0,.9,-.17]);break;}
  case 'cloud':ball([0,.39,0],[1,.28,.4],cream);ball([-.43,.58,0],[.43,.4,.4],cream);ball([.08,.74,0],[.49,.49,.42],cream);ball([.6,.52,0],[.35,.35,.35],cream);break;
  case 'rainbow':for(let j=0;j<5;j++){let r=.4+j*.15;line(Array.from({length:36},(_,i)=>{let a=i/35*Math.PI;return[Math.cos(a)*r,.2+Math.sin(a)*r,0];}),.085,['#ad9aad','#a8b5ad','#d6c38d','#cc9e83','#bd8390'][j]);}break;
  case 'clover':for(let i=0;i<4;i++){let a=i*1.57;ball([Math.cos(a)*.37,.2,Math.sin(a)*.37],[.4,.15,.4],'#91a581');}line([[0,.15,0],[.55,.15,.7]],.065,'#819570');break;
  case 'blossom':for(let i=0;i<5;i++){let a=i*1.256;const m=ball([Math.cos(a)*.4,.2,Math.sin(a)*.4],[.38,.13,.27],pink);m.rotation.y=-a;}ball([0,.32,0],[.14,.04,.14],'#d7b778');break;
  case 'snowflake':for(let i=0;i<6;i++){let a=i*Math.PI/3;line([[0,.15,0],[Math.cos(a)*.95,.15,Math.sin(a)*.95]],.09,'#c5d4d6');for(const side of[-1,1])line([[Math.cos(a)*.48,.15,Math.sin(a)*.48],[Math.cos(a)*.68+Math.cos(a+side*1.05)*.3,.15,Math.sin(a)*.68+Math.sin(a+side*1.05)*.3]],.065,'#d9e0dc');}break;
  case 'bow':for(const side of[-1,1]){const m=ball([side*.47,.35,0],[.52,.28,.4],'#c48b97');m.rotation.z=side*.25;}box([0,.35,0],[.28,.5,.6],'#a66c7b',.12);break;
  case 'cube':box([0,.61,0],[1.15,1.15,1.15],'#b4a5a0',.22);break;
  default:throw new Error(`Unknown shape: ${id}`);
  }
  // Bake part transforms once. All vertices share object space for continuous deformation.
  group.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(group),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),scale=2.65/Math.max(size.x,size.y,size.z),flatGroup=new T.Group();
  for(const m of group.children){const g=(['cake','chocolate','pudding','watermelon','onigiri','pizza','sandwich'].includes(id)?refineSurface(m.geometry,.13):m.geometry.clone()).applyMatrix4(m.matrixWorld);g.translate(-center.x,-bounds.min.y,-center.z);g.scale(scale,scale,scale);g.translate(0,.18,0);const p=g.attributes.position,n=g.attributes.normal,amplitude=m.userData.texture==='bread'?.005:m.userData.texture==='grain'?.0035:.0015;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),noise=(Math.sin(x*29+Math.sin(y*13))*Math.sin(y*31+z*7)+.4*Math.sin(z*63-x*17))*amplitude;p.setXYZ(i,x+n.getX(i)*noise,y+n.getY(i)*noise,z+n.getZ(i)*noise);}g.computeBoundingBox();g.computeBoundingSphere();const mesh=new T.Mesh(g,m.material);mesh.name=m.name;mesh.userData={...m.userData};mesh.castShadow=true;mesh.receiveShadow=true;flatGroup.add(mesh);m.geometry.dispose();}
  flatGroup.userData.key=id;flatGroup.userData.bounds=new T.Box3().setFromObject(flatGroup);return flatGroup;
}
