/* Quaternius CC0 source meshes with authored UVs and normals.
   Complete compiled library is separate; decode playable assets lazily. */
WC.modularScifi=(()=>{
 'use strict';
 const source=@@MODULAR_UV_MESHES@@;
 const meshes=new Map(),used=new Map();let activeDeck=null;
 function view(s){const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new DataView(b.buffer);}
 function load(id){
  if(meshes.has(id))return meshes.get(id);
  const model=source.models[id];if(!model)throw Error('Unknown placed modular asset '+id);
  const mesh=model.parts.map(part=>{
   const v=view(part.data),i=view(part.indexData);
   if(v.byteLength!==part.vertices*44||i.byteLength!==part.indices*2)throw Error('Invalid UV mesh bytes '+id);
   const points=Array.from({length:part.vertices},(_,j)=>Array.from({length:11},(_,k)=>v.getFloat32(j*44+k*4,true)));
   const indices=Array.from({length:part.indices},(_,j)=>i.getUint16(j*2,true));
   if(indices.some(n=>n>=points.length)||points.some(p=>p.some(n=>!Number.isFinite(n))))throw Error('Invalid UV mesh values '+id);
   return {...part,points,indices};
  });meshes.set(id,mesh);return mesh;
 }
 function draw(id,x,y,z,w,h,d,angle=0){
  id=source.aliases[id]||id;
  if(![x,y,z,w,h,d,angle].every(Number.isFinite)||w<=0||h<=0||d<=0)throw Error('Invalid UV placement '+id);
  const mesh=load(id),c=Math.cos(angle),s=Math.sin(angle);
  if(activeDeck)used.get(activeDeck).add(id);
  let count=0;
  for(const part of mesh){
   const transformed=part.points.map(([a,b,e,nx,ny,nz,u,v,r,g,b2])=>{
    const X=nx/w,Z=nz/d,Y=ny/h,L=Math.hypot(X,Y,Z)||1;
    return [[x+a*w*c+e*d*s,y+b*h,z-a*w*s+e*d*c],[(X*c+Z*s)/L,Y/L,(-X*s+Z*c)/L],part.texture<0?[r,g,b2]:[u,v,part.texture]];
   });
   const glow=part.texture<0?0:1.375;
   for(const index of part.indices){const [p,n,color]=transformed[index];vertex(p,n,color,glow);}
   count+=part.indices.length/3;
  }
  return count;
 }
 function beginDeck(deck){activeDeck=deck;used.set(deck,new Set());}
 function palette(deck){return source.palettes[deck];}
 return Object.freeze({draw,beginDeck,palette,catalogCount:source.catalogCount,usage:()=>Object.fromEntries([...used].map(([k,v])=>[k,[...v].sort()])),inventory:()=>Object.entries(source.models).map(([id,m])=>({id,source:m.source,triangles:m.triangles,posed:m.posed}))});
})();
