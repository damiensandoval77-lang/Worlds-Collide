/* Quaternius Modular SciFi MegaKit (Standard), CC0 1.0.
 * Static, quantized source geometry, with base-color atlas samples baked to
 * RGB565 per triangle. No runtime fetch, shader changes, or save writes.
 * The full PBR/UV material system is intentionally not claimed. */
WC.modularScifi=(()=>{
 'use strict';
 const source=@@MODULAR_SCIFI_MODELS@@;
 const meshes=Object.fromEntries(Object.entries(source).map(([id,asset])=>{
  const bytes=Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0));
  const count=bytes[0],faces=bytes[1]+256*bytes[2],start=3+3*count;
  if(count!==asset.vertices||faces!==asset.triangles||bytes.length!==start+5*faces)throw Error('Bad modular mesh '+id);
  const points=Array.from({length:count},(_,i)=>[bytes[3+i*3]/255-.5,bytes[4+i*3]/255,bytes[5+i*3]/255-.5]);
  const triangles=Array.from({length:faces},(_,i)=>{
   const k=start+5*i,v=bytes[k+3]*256+bytes[k+4];
   return [bytes[k],bytes[k+1],bytes[k+2],[(v>>11)/31,((v>>5)&63)/63,(v&31)/31]];
  });
  return [id,{points,triangles}];
 }));
 function draw(id,x,y,z,w,h,d,angle=0){
  const model=meshes[id];
  if(!model||![x,y,z,w,h,d,angle].every(Number.isFinite)||w<=0||h<=0||d<=0)throw Error('Invalid modular mesh placement '+id);
  const c=Math.cos(angle),s=Math.sin(angle);
  const pts=model.points.map(([a,b,e])=>[x+a*w*c+e*d*s,y+b*h,z-a*w*s+e*d*c]);
  for(const [a,b,e,color] of model.triangles)tri(pts[a],pts[b],pts[e],color);
  return model.triangles.length;
 }
 return Object.freeze({draw,inventory:()=>Object.entries(source).map(([id,{source,vertices,triangles}])=>({id,source,vertices,triangles}))});
})();
