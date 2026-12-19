/* Quaternius CC0 source meshes with authored UVs and normals.
   Shared static geometry uses the existing vertex buffer and camera bounds. */
WC.modularScifi=(()=>{
 'use strict';
 const source=@@MODULAR_UV_MESHES@@;
 function view(s){const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new DataView(b.buffer);}
 const meshes=Object.fromEntries(Object.entries(source).map(([id,m])=>[id,m.parts.map(part=>{
  const v=view(part.data),i=view(part.indexData);
  if(v.byteLength!==part.vertices*32||i.byteLength!==part.indices*2)throw Error('Invalid UV mesh bytes '+id);
  const points=Array.from({length:part.vertices},(_,j)=>Array.from({length:8},(_,k)=>v.getFloat32(j*32+k*4,true)));
  const indices=Array.from({length:part.indices},(_,j)=>i.getUint16(j*2,true));
  if(indices.some(n=>n>=points.length)||points.some(p=>p.some(n=>!Number.isFinite(n))))throw Error('Invalid UV mesh values '+id);
  return {...part,points,indices};
 })]));
 function draw(id,x,y,z,w,h,d,angle=0){
  const mesh=meshes[id];
  if(!mesh||![x,y,z,w,h,d,angle].every(Number.isFinite)||w<=0||h<=0||d<=0)throw Error('Invalid UV placement '+id);
  const c=Math.cos(angle),s=Math.sin(angle);
  let count=0;
  for(const part of mesh){
   const transformed=part.points.map(([a,b,e,nx,ny,nz,u,v])=>{
    const X=nx/w,Z=nz/d,Y=ny/h,L=Math.hypot(X,Y,Z)||1;
    return [[x+a*w*c+e*d*s,y+b*h,z-a*w*s+e*d*c],[(X*c+Z*s)/L,Y/L,(-X*s+Z*c)/L],part.texture<0?part.color:[u,v,part.texture]];
   });
   const glow=part.texture<0?0:1.375;
   for(const index of part.indices){const [p,n,color]=transformed[index];vertex(p,n,color,glow);}
   count+=part.indices.length/3;
  }
  return count;
 }
 return Object.freeze({draw,inventory:()=>Object.entries(source).map(([id,m])=>({id,source:m.source,triangles:m.triangles}))});
})();
