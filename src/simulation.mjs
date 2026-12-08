export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const MATERIALS={wax:{hardness:.68,grain:.68,roughness:.37,clearcoat:.28},polish:{hardness:.82,grain:.3,roughness:.22,clearcoat:1}};
export const BAGS={none:{label:'裸手捏',stiffness:0,opacity:0},pe:{label:'PE 软袋',stiffness:.07,opacity:.11},opp:{label:'OPP 透明袋',stiffness:.15,opacity:.08},matte:{label:'磨砂肤感袋',stiffness:.1,opacity:.2},sparkle:{label:'闪闪袋',stiffness:.13,opacity:.1}};
export const DEFAULT_CONFIG={shape:'chocolate',skin:'polish',layers:4,thickness:'standard',bag:'none',filling:'cream',viscosity:65,volume:55,sound:true,autoReset:false,haptic:false,lightweight:false};
export function normalizeConfig(raw={},shapes=[]){const c={...DEFAULT_CONFIG};if(shapes.some(s=>s.id===raw.shape))c.shape=raw.shape;for(const [k,allowed]of Object.entries({skin:['wax','polish'],thickness:['thin','standard','thick'],bag:Object.keys(BAGS),filling:['solid','cream','caramel','berry']}))if(allowed.includes(raw[k]))c[k]=raw[k];for(const k of ['layers','viscosity','volume'])if(Number.isFinite(raw[k]))c[k]=Math.round(clamp(raw[k],k==='layers'?1:0,k==='layers'?8:100));for(const k of ['sound','autoReset','haptic','lightweight'])if(typeof raw[k]==='boolean')c[k]=raw[k];const shape=shapes.find(s=>s.id===c.shape);if(shape&&!shape.burst)c.filling='solid';return c;}
export function shellThreshold(c){return clamp(.15+c.layers*.048+({thin:-.06,standard:0,thick:.11}[c.thickness]??0)+(c.skin==='polish'?.045:0)+(BAGS[c.bag]?.stiffness??0),.12,.88);}
export function shellThickness(c){return (.009+c.layers*.004)*({thin:.65,standard:1,thick:1.6}[c.thickness]??1);}
export class SqueezeSimulation{
  constructor(config){this.config=config;this.reset();}
  reset(){this.force=0;this.velocity=0;this.target=0;this.elapsed=0;this.holes=[];this.damage=0;this.burst=0;this.cooldown=0;this.active=false;this.lastPoint=[0,1,0];}
  step(dt,target,point=this.lastPoint){dt=clamp(dt,0,.05);this.elapsed+=dt;this.target=clamp(target);this.active=target>.01;this.velocity+=(this.target-this.force)*85*dt;this.velocity*=Math.exp(-14*dt);this.force=clamp(this.force+this.velocity*dt);this.cooldown=Math.max(0,this.cooldown-dt);this.lastPoint=[...point];const events=[];if(this.force>shellThreshold(this.config)&&this.cooldown<=0){const near=this.holes.find(h=>Math.hypot(...h.point.map((v,i)=>v-point[i]))<h.radius*.8);if(!near&&this.holes.length<8){const hole={point:[...point],radius:.14+this.force*.13,age:0};this.holes.push(hole);this.cooldown=.24;this.damage=clamp(this.damage+.13);events.push({type:'fracture',hole,index:this.holes.length-1,force:this.force});}else if(near&&near.radius<.44&&this.force>shellThreshold(this.config)+.05){near.radius=Math.min(.44,near.radius+dt*.2);this.damage=clamp(this.damage+dt*.025);if(this.elapsed-(near.lastCrackle??0)>.45){events.push({type:'crumble',hole:near,force:this.force*.45});near.lastCrackle=this.elapsed;}}}
    for(const h of this.holes)h.age+=dt;
    if(this.config.filling!=='solid'&&this.holes.length)this.burst=clamp(this.burst+dt*(this.active?.16*this.force:.018));
    return events;
  }
  get phase(){return this.burst>.015?'流心挤出':this.holes.length?'碎壳揉捏':this.force>.08?'正在按压':'完整脆壳';}
}
