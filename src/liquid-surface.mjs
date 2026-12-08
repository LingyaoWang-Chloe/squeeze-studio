// A single, welded isosurface for all rivulets and pools. The field is evaluated
// only near each primitive; surface nets avoid independently capped tubes.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const EDGES=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
export function buildLiquidSurface(primitives,cellSize=.036){
  if(!primitives.length)return {positions:new Float32Array(),normals:new Float32Array(),indices:new Uint32Array()};
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
  const boxes=primitives.map(p=>{const radius=p.kind==='pool'?p.r: [Math.max(p.width,p.depth)+.035,Math.max(p.width,p.depth)+.035,Math.max(p.width,p.depth)+.035];const a=p.a,b=p.b||a;const lo=a.map((v,i)=>Math.min(v,b[i])-radius[i]-.07),hi=a.map((v,i)=>Math.max(v,b[i])+radius[i]+.07);for(let i=0;i<3;i++){low[i]=Math.min(low[i],lo[i]);high[i]=Math.max(high[i],hi[i]);}return {lo,hi};});
  let step=cellSize;const volume=high.reduce((v,n,i)=>v*(n-low[i]),1);step=Math.max(step,Math.cbrt(volume/650000));
  for(let i=0;i<3;i++){low[i]=Math.floor(low[i]/step)*step;high[i]=Math.ceil(high[i]/step)*step;}
  const [nx,ny,nz]=high.map((n,i)=>Math.round((n-low[i])/step)+1),plane=nx*ny,count=plane*nz,field=new Float32Array(count);field.fill(.3);
  for(let pi=0;pi<primitives.length;pi++){
    const p=primitives[pi],box=boxes[pi],start=box.lo.map((v,i)=>Math.max(0,Math.floor((v-low[i])/step))),end=box.hi.map((v,i)=>Math.min([nx,ny,nz][i]-1,Math.ceil((v-low[i])/step)));
    const a=p.a,b=p.b||a,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len2=dx*dx+dy*dy+dz*dz,len=Math.sqrt(len2)||1,tx=dx/len,ty=dy/len,tz=dz/len;
    const side=p.side||[1,0,0],normal=[ty*side[2]-tz*side[1],tz*side[0]-tx*side[2],tx*side[1]-ty*side[0]];
    for(let z=start[2];z<=end[2];z++)for(let y=start[1];y<=end[1];y++)for(let x=start[0];x<=end[0];x++){
      let qx=low[0]+x*step-a[0],qy=low[1]+y*step-a[1],qz=low[2]+z*step-a[2],d;
      if(p.kind==='pool')d=(Math.hypot(qx/p.r[0],qy/p.r[1],qz/p.r[2])-1)*Math.min(...p.r);
      else{const t=clamp((qx*dx+qy*dy+qz*dz)/(len2||1),0,1);qx-=dx*t;qy-=dy*t;qz-=dz*t;const w=p.width*(1+(p.taper||0)*t),s=(qx*side[0]+qy*side[1]+qz*side[2])/w,n=(qx*normal[0]+qy*normal[1]+qz*normal[2])/p.depth,e=(qx*tx+qy*ty+qz*tz)/Math.min(w,p.depth);d=(Math.sqrt(s*s+n*n+e*e)-1)*Math.min(w,p.depth);}
      const idx=x+nx*y+plane*z,old=field[idx],k=.018,h=Math.max(k-Math.abs(old-d),0)/k;field[idx]=Math.min(old,d)-h*h*k*.25;
    }
  }
  const ids=new Int32Array(count);ids.fill(-1);const positions=[],indices=[],v=new Float64Array(8),offset=[0,1,nx,nx+1,plane,plane+1,plane+nx,plane+nx+1];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const idx=x+nx*y+plane*z;let mask=0;for(let c=0;c<8;c++){v[c]=field[idx+offset[c]];if(v[c]<0)mask|=1<<c;}if(mask===0||mask===255)continue;
    let px=0,py=0,pz=0,num=0;for(const [a,b]of EDGES){if((v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]);px+=(a&1)+((b&1)-(a&1))*t;py+=((a>>1)&1)+(((b>>1)&1)-((a>>1)&1))*t;pz+=((a>>2)&1)+(((b>>2)&1)-((a>>2)&1))*t;num++;}
    ids[idx]=positions.length/3;positions.push(low[0]+(x+px/num)*step,low[1]+(y+py/num)*step,low[2]+(z+pz/num)*step);
    const quad=(a,b,c,d)=>{if(Math.min(a,b,c,d)<0)return;if(v[0]<0)indices.push(a,b,c,a,c,d);else indices.push(a,c,b,a,d,c);};
    if(y&&z&&(v[0]<0)!==(v[1]<0))quad(ids[idx],ids[idx-nx],ids[idx-nx-plane],ids[idx-plane]);
    if(x&&z&&(v[0]<0)!==(v[2]<0))quad(ids[idx],ids[idx-plane],ids[idx-plane-1],ids[idx-1]);
    if(x&&y&&(v[0]<0)!==(v[4]<0))quad(ids[idx],ids[idx-1],ids[idx-1-nx],ids[idx-nx]);
  }
  const p=new Float32Array(positions),normals=new Float32Array(p.length);
  for(let i=0;i<indices.length;i+=3){const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const j of[a,b,c]){normals[j]+=nx;normals[j+1]+=ny;normals[j+2]+=nz;}}
  for(let i=0;i<normals.length;i+=3){const len=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;normals[i]/=len;normals[i+1]/=len;normals[i+2]/=len;}
  return {positions:p,normals,indices:new Uint32Array(indices)};
}
