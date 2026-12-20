/* Source mesh batch, lazy city-only texture allocation, original game simulation. */
const wcDowntown=(()=>{
 'use strict';
 const source=WC_CITY_DATA,decoded=new Map(),verify=new URLSearchParams(location.search).has('verify');
 const samplers=[G.getUniformLocation(pr,'uCityAtlas0'),G.getUniformLocation(pr,'uCityAtlas1')],uniform=G.getUniformLocation(pr,'uCityEnabled');
 if(samplers.some(x=>x===null)||uniform===null||G.getParameter(G.MAX_TEXTURE_IMAGE_UNITS)<5)throw Error('Downtown material shader unavailable');
 let textures=null,textureStatus='unloaded',on=true,plan=null,actualTriangles=0,used=[],builds=0;
 const active=()=>stage===0||stage===1||stage===3;
 const bytes=s=>{const a=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new DataView(a.buffer);};
 function load(id){
  if(decoded.has(id))return decoded.get(id);
  const m=source.models[id],parts=m.parts.map(part=>{
   const v=bytes(part.data),ix=bytes(part.indexData),data=new Float32Array(part.vertices*8),indices=new Uint16Array(part.indices);
   if(v.byteLength!==part.vertices*20||ix.byteLength!==part.indices*2)throw Error('Invalid downtown mesh bytes '+id);
   for(let i=0;i<part.vertices;i++){
    const a=i*20,b=i*8;
    for(let j=0;j<3;j++){data[b+j]=v.getUint16(a+j*2,true)/65535;data[b+3+j]=v.getInt16(a+6+j*2,true)/32767;}
    data[b+6]=v.getFloat32(a+12,true);data[b+7]=v.getFloat32(a+16,true);
   }
   for(let i=0;i<indices.length;i++){indices[i]=ix.getUint16(i*2,true);if(indices[i]>=part.vertices)throw Error('Bad downtown index '+id);}
   return {data,indices,texture:part.texture,color:part.color};
  });
  decoded.set(id,parts);return parts;
 }
 function render(q){
  const m=source.models[q.id],c=Math.cos(q.angle),s=Math.sin(q.angle),{w,h,d}=q,ext=m.extent;
  let tri=0;
  for(const part of load(q.id)){
   const a=part.data,out=new Float32Array(a.length);
   for(let i=0;i<a.length;i+=8){
    const X=(a[i]-.5)*w,Z=(a[i+2]-.5)*d;
    const nx=a[i+3]*ext[0]/w,ny=a[i+4]*ext[1]/h,nz=a[i+5]*ext[2]/d,L=Math.hypot(nx,ny,nz)||1;
    out[i]=q.x+X*c+Z*s;out[i+1]=q.y+a[i+1]*h;out[i+2]=q.z-X*s+Z*c;
    out[i+3]=(nx*c+nz*s)/L;out[i+4]=ny/L;out[i+5]=(-nx*s+nz*c)/L;
    out[i+6]=a[i+6];out[i+7]=a[i+7];
   }
   const t=part.texture,col=part.color,glow=t<0?0:1.425;
   for(const n of part.indices){
    const i=n*8;
    verts.push(out[i],out[i+1],out[i+2],out[i+3],out[i+4],out[i+5],t<0?col[0]:out[i+6],t<0?col[1]:out[i+7],t<0?col[2]:t,glow);
   }
   tri+=part.indices.length/3;
  }
  return tri;
 }
 function loadTextures(){
  if(textures)return;
  textures=samplers.map(()=>G.createTexture());textureStatus='loading';document.documentElement.dataset.cityTextures='loading';
  const setParams=()=>{
   G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);
   G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);
  };
  for(let a=0;a<textures.length;a++){
   G.activeTexture(G.TEXTURE0+a+3);G.bindTexture(G.TEXTURE_2D,textures[a]);
   G.texImage2D(G.TEXTURE_2D,0,G.RGBA,1,1,0,G.RGBA,G.UNSIGNED_BYTE,new Uint8Array([108,108,108,255]));setParams();
  }
  G.activeTexture(G.TEXTURE0);
  Promise.all(source.images.map((b64,a)=>new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=()=>{try{
    if(image.width!==2048||image.height!==2048)throw Error('Invalid downtown atlas');
    G.activeTexture(G.TEXTURE0+a+3);G.bindTexture(G.TEXTURE_2D,textures[a]);G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,false);
    G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,image);setParams();G.activeTexture(G.TEXTURE0);
    if(G.getError()!==G.NO_ERROR)throw Error('Downtown atlas upload failed');resolve();
   }catch(error){reject(error);}};
   image.onerror=()=>reject(Error('Downtown atlas decode failed'));image.src='data:image/webp;base64,'+b64;
  }))).then(()=>{textureStatus='ready';document.documentElement.dataset.cityTextures='ready';pausedRender=false;}).catch(error=>{
   textureStatus='failed';document.documentElement.dataset.cityTextures='failed';console.error(error);pausedRender=false;
  });
 }
 // Enlarge the actual playable map, not just the background. Keep all
 // scripted mission coordinates, spawn, pickups and checkpoint schema.
 const oldMakeMap=makeMap;
 makeMap=function(hubMode){
  oldMakeMap(hubMode);
  if(hubMode||!active())return;
  const layout=wcCityLayout(stage);area=layout.area;buildings=layout.buildings;
  // Existing props are retained unless new buildings occupy their footprint.
  props=props.filter(a=>!collide(a.x,a.y,22));
  // Street furniture and combat props populate the extended city without
  // obstructing the scripted rescue groups, spawn or relay.
  for(const s of [-1,1])for(const x of [500,940,1380])for(const z of [-1100,-670,670,1100]){
   const xx=s*x+28,yy=z;
   if(!collide(xx,yy,25)&&!props.some(a=>Math.hypot(a.x-xx,a.y-yy)<46))
    props.push({x:xx,y:yy,hp:2,type:((x+Math.abs(z))%3===0?'car':'crate'),color:((x+Math.abs(z))%13)/13});
  }
 };
 const oldRebuild=rebuild;
 rebuild=function(){
  if(!active()||buildings.filter(b=>!b.landmark&&b.w>=50&&b.d>=50&&b.h>=35).length<6){
   plan=null;actualTriangles=0;used=[];return oldRebuild();
  }
  const candidate=wcPlanDowntown(source.models,stage,buildings,area);
  staticMap=buildings;verts=[];mapSeed=123+(stage+1)*133;const pal=theme();
  // Retain actual mission objects and collision; static city is a visual batch.
  box(0,-5,0,area*2+120,4,area*2+120,pal.ground);
  box(0,.86,0,530,.18,530,'#747473');
  for(const road of candidate.roadBeds)box(road.x,-.065,road.z,road.length,.092,road.width,'#343b40',0,road.angle);
  for(const b of candidate.shells)box(b.x,b.y,b.z,b.w,b.h,b.d,b.color);
  actualTriangles=0;const placed=new Set();
  for(const q of candidate.placements){const count=render(q);if(count!==source.models[q.id].triangles)throw Error('Incomplete source placement '+q.id);actualTriangles+=count;placed.add(q.id);}
  // Preserve the existing open plaza, objective beacon, skyline depth and lamps.
  for(let s of [-1,1])for(let t of [-1,1]){
   lamp(s*245,t*245,pal);tree(s*250,t*221,pal);
   box(s*251,1.22,t*125,29,3.5,65,'#747c76');
   for(let j=-1;j<=1;j++)ellipsoid([s*251,8,t*125+j*17],[8,6,8],'#536d49',0,0,4,7);
  }
  disc(0,1.35,-180,57,57,'#414d59');hoop(0,1.43,-180,54,2,missions[stage].color,.7);
  for(let side of [-1,1])for(let i=-4;i<=4;i++){
   const x=i*192+sr()*45,z=side*(area+110+sr()*60),w=86+sr()*58,d=78+sr()*40,h=112+sr()*140,col=tint(pal.building[(i+4)%4],.82);
   box(x,0,z,w,h,d,col);box(x,h,z,w*.65,12+sr()*25,d*.65,tint(col,.9));
   box(side*(area+130),0,x,w*.9,h*.9,d,col);
  }
  for(const b of buildings)if(!b.landmark)lamp(b.x+b.w+13,b.y+b.d+12,pal);
  G.bindBuffer(G.ARRAY_BUFFER,sb);G.bufferData(G.ARRAY_BUFFER,new Float32Array(verts),G.STATIC_DRAW);
  staticCount=verts.length/10;renderStats.staticTriangles=staticCount/3;verts=[];
  plan=candidate;used=[...placed].sort();builds++;
  document.documentElement.dataset.cityArtwork='downtown-153';document.documentElement.dataset.cityPlaced=String(used.length);
 };
 const oldDraw=draw;
 draw=function(){
  G.useProgram(pr);
  if(active()){
   loadTextures();
   for(let i=0;i<textures.length;i++){G.activeTexture(G.TEXTURE0+i+3);G.bindTexture(G.TEXTURE_2D,textures[i]);G.uniform1i(samplers[i],i+3);}
   G.activeTexture(G.TEXTURE0);G.uniform1f(uniform,textureStatus==='ready'&&on?1:0);
  }else G.uniform1f(uniform,0);
  return oldDraw();
 };
 if(verify)window.__wcCity=Object.freeze({
  snapshot:()=>({active:!!plan&&active(),stage,sourceCount:Object.keys(source.models).length,used:[...used],required:plan?[...plan.required]:[],placementCount:plan?.placements.length||0,sourceTriangles:actualTriangles,expectedTriangles:plan?.triangles||0,staticTriangles:renderStats.staticTriangles,textureStatus,builds,materials:on,collision:JSON.stringify(buildings),roles:plan?[...new Set(plan.placements.map(p=>p.kind))]:[],area,roadGraph:plan?.graph||null,roadBeds:plan?.roadBeds||[],blocks:buildings.filter(b=>b.cityBlock).map(b=>({...b})),roadAudit:plan?(()=>{let blocked=0,samples=0;for(const e of plan.graph.edges){const c=Math.cos(e.angle),s=Math.sin(e.angle);for(let k=-e.length/2;k<=e.length/2;k+=20){samples++;if(collide(e.x+k*c,e.z-k*s,17))blocked++;}}return {samples,blocked};})():null}),
  materials(value){on=value!==false;pausedRender=false;},
  preview(){if(!active()||!plan)throw Error('No city loaded');const b=buildings.find(x=>x.landmark)||buildings[0];p.x=b.x+b.w/2;p.y=b.y+b.d+65;p.jumpHeight=0;p.vJump=0;p.flight=0;cam.x=p.x;cam.y=p.y;shake=0;paused=true;pausedRender=false;draw();return {x:p.x,y:p.y,walkable:!collide(p.x,p.y,17)};}
 });
 return Object.freeze({active});
})();
