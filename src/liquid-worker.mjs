import {buildLiquidSurface} from './liquid-surface.mjs';
self.onmessage=({data})=>{
  const mesh=buildLiquidSurface(data.primitives,data.cellSize);
  self.postMessage({...mesh,revision:data.revision},[mesh.positions.buffer,mesh.normals.buffer,mesh.indices.buffer]);
};
