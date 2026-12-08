import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLiquidSurface} from '../src/liquid-surface.mjs';

const pool=(x=0,z=0)=>({kind:'pool',a:[x,.07,z],r:[.5,.055,.4]});
function components(mesh){const parent=Array.from({length:mesh.positions.length/3},(_,i)=>i);const find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));for(let i=0;i<mesh.indices.length;i+=3){const [a,b,c]=mesh.indices.slice(i,i+3);parent[find(b)]=find(a);parent[find(c)]=find(a);}return new Set(parent.map((_,i)=>find(i))).size;}
test('overlapping puddles fuse into one watertight mesh with outward normals',()=>{
 const mesh=buildLiquidSurface([pool(-.2),pool(.2)]);
 assert.equal(components(mesh),1);
 const edges=new Map();for(let i=0;i<mesh.indices.length;i+=3){const t=mesh.indices.slice(i,i+3);for(let j=0;j<3;j++){const edge=[t[j],t[(j+1)%3]].sort((a,b)=>a-b).join(',');edges.set(edge,(edges.get(edge)||0)+1);}}
 assert.ok([...edges.values()].every(n=>n===2),'No seams or open boundaries');
 let top=0;for(let i=0;i<mesh.positions.length;i+=3)if(mesh.positions[i+1]>.112){assert.ok(mesh.normals[i+1]>0);top++;}assert.ok(top>10);
 assert.ok(mesh.positions.every(Number.isFinite));assert.ok(mesh.normals.every(Number.isFinite));
});
test('hanging film and puddle form one continuous surface without a spherical joint',()=>{
 const mesh=buildLiquidSurface([{kind:'film',a:[0,.9,0],b:[0,.08,0],side:[1,0,0],width:.14,depth:.06},pool()]);
 assert.equal(components(mesh),1);
 let maxDepth=0;for(let i=0;i<mesh.positions.length;i+=3)if(mesh.positions[i+1]>.4)maxDepth=Math.max(maxDepth,Math.abs(mesh.positions[i+2]));
 assert.ok(maxDepth<.075,'Stream remains a flattened wet film');
});
test('reset input produces empty geometry',()=>{assert.equal(buildLiquidSurface([]).positions.length,0);});
