import * as T from '../vendor/three.module.min.js';

// Subdivide long cap triangles as well as side walls so a press cannot fold
// an entire cake face along a single diagonal. Preserve UVs and hard edges.
export function refineSurface(source,maxEdge=.15){
 const g=source.index?source.toNonIndexed():source.clone(),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,out=[],normals=[],uvs=[];
 const read=i=>({p:[p.getX(i),p.getY(i),p.getZ(i)],n:[n.getX(i),n.getY(i),n.getZ(i)],uv:uv?[uv.getX(i),uv.getY(i)]:[0,0]});
 const mid=(a,b)=>{const normal=a.n.map((v,i)=>(v+b.n[i])*.5),len=Math.hypot(...normal)||1;return {p:a.p.map((v,i)=>(v+b.p[i])*.5),n:normal.map(v=>v/len),uv:a.uv.map((v,i)=>(v+b.uv[i])*.5)};};
 const emit=(a,b,c,depth)=>{const edge=(u,v)=>Math.hypot(...u.p.map((x,i)=>x-v.p[i]));if(depth<5&&Math.max(edge(a,b),edge(b,c),edge(c,a))>maxEdge){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);emit(a,ab,ca,depth+1);emit(ab,b,bc,depth+1);emit(ca,bc,c,depth+1);emit(ab,bc,ca,depth+1);}else for(const v of[a,b,c]){out.push(...v.p);normals.push(...v.n);uvs.push(...v.uv);}};
 for(let i=0;i<p.count;i+=3)emit(read(i),read(i+1),read(i+2),0);g.dispose();
 const result=new T.BufferGeometry();result.setAttribute('position',new T.Float32BufferAttribute(out,3));result.setAttribute('normal',new T.Float32BufferAttribute(normals,3));result.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));return result;
}

export function berryGeometry(){
 const seeds=[];for(let i=0;i<95;i++){const y=-.83+1.69*(i+.5)/95,a=i*2.39996323,r=Math.sqrt(1-y*y)*(.7+.27*y);seeds.push(new T.Vector3(Math.cos(a)*r,(y+1)*.73,Math.sin(a)*r));}
 const geometry=new T.SphereGeometry(1,80,60),p=geometry.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i),k=.7+.27*y,q=new T.Vector3(p.getX(i)*k,(y+1)*.73,p.getZ(i)*k),out=new T.Vector3(q.x,(q.y-.7)*.65,q.z).normalize();let dent=0;for(const s of seeds){const d=q.distanceToSquared(s);if(d<.012)dent+=.023*Math.exp(-d/.0012)-.006*Math.exp(-d/.0045);}q.addScaledVector(out,-dent);p.setXYZ(i,q.x,q.y,q.z);}
 geometry.computeVertexNormals();return {geometry,seeds};
}
