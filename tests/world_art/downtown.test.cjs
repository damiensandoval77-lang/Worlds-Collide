const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const plan=require('../../features/world_art/city-plan.js'),catalog=JSON.parse(fs.readFileSync('_site/assets/city/catalog.json')),build=JSON.parse(fs.readFileSync('_site/build.json'));
assert.equal(catalog.meshCount,153);assert.equal(catalog.sourceTriangles,111098);assert.equal(catalog.sourceTextures,29);assert.equal(catalog.runtimeColorTextures,13);
const root='_site/assets/city/source',files=fs.readdirSync(root).sort(),hash=crypto.createHash('sha256');
for(const name of files){const digest=crypto.createHash('sha256').update(fs.readFileSync(root+'/'+name)).digest('hex');hash.update('Exports/glTF (Godot)/'+name+'\0'+digest+'\n');}
assert.equal(files.length,335);assert.equal(hash.digest('hex'),'536a372f8ef968205f0705d34875d19dc2f11b3a106449956828f500f65afb7a');
const html=fs.readFileSync('_site/index.html','utf8'),marker='const WC_CITY_DATA=',start=html.indexOf(marker),end=html.indexOf(';\n',start);
assert(start>=0&&end>start);const data=JSON.parse(html.slice(start+marker.length,end)),ids=Object.keys(data.models);
assert.equal(ids.length,153);assert.equal(data.images.length,2);
for(const [id,m] of Object.entries(data.models)){
 assert(m.extent.every(x=>Number.isFinite(x)&&x>0));assert.equal(m.triangles,catalog.models[id].triangles);
 let count=0;
 for(const p of m.parts){const v=Buffer.from(p.data,'base64'),idx=Buffer.from(p.indexData,'base64');
  assert.equal(v.length,p.vertices*20);assert.equal(idx.length,p.indices*2);assert(p.indices%3===0);
  for(let j=0;j<idx.length;j+=2)assert(idx.readUInt16LE(j)<p.vertices);
  for(let j=0;j<v.length;j+=20){assert(Number.isFinite(v.readFloatLE(j+12))&&Number.isFinite(v.readFloatLE(j+16)));}
  count+=p.indices/3;
 }
 assert.equal(count,m.triangles);
}
// Exercise the expanded collision map and its native-origin road network.
const union=new Set(),rows=[];
for(const stage of [0,1,3]){
 const layout=plan.layout(stage),b=layout.buildings,before=JSON.stringify(b),p=plan(catalog.models,stage,b,layout.area);
 assert.equal(layout.area,1600);assert(b.length>=30);assert(b.every(x=>x.h>=174&&x.w>=180&&x.d>=180||x.landmark));
 assert.equal(JSON.stringify(b),before);assert(p.triangles<=330000);assert.equal(p.placements.filter(x=>x.kind==='landmark').length,1);
 assert(p.required.every(x=>p.used.includes(x)));for(const id of p.used)union.add(id);
 assert.deepEqual(plan(catalog.models,stage,b,layout.area),p);
 const g=p.graph,seen=new Set([g.nodes[0].id]),queue=[g.nodes[0].id];
 for(let i=0;i<queue.length;i++)for(const e of g.edges){const next=e.a===queue[i]?e.b:e.b===queue[i]?e.a:null;if(next&&!seen.has(next)){seen.add(next);queue.push(next);}}
 assert.equal(seen.size,g.nodes.length,'Every arterial intersection is connected');
 function roadCovered(x,z){return p.roadBeds.some(r=>{const dx=x-r.x,dz=z-r.z,c=Math.cos(r.angle),s=Math.sin(r.angle);return Math.abs(dx*c-dz*s)<=r.length/2+.01&&Math.abs(dx*s+dz*c)<=r.width/2+.01;});}
 let samples=0;
 for(const e of g.edges){
  const c=Math.cos(e.angle),s=Math.sin(e.angle);
  for(let k=-e.length/2;k<=e.length/2;k+=10)for(const offset of [-50,0,50]){
   const x=e.x+k*c+offset*s,z=e.z-k*s+offset*c;samples++;
   assert(roadCovered(x,z),'No road bed gap');
   assert(!b.some(b=>x>b.x-8&&x<b.x+b.w+8&&z>b.y-8&&z<b.y+b.d+8),'Road clear of collision footprints');
  }
 }
 for(const a of [{x:0,z:60},{x:0,z:-180},{x:0,z:-230},{x:440,z:0},{x:440,z:285},{x:-440,z:0}])assert(!b.some(b=>a.x>b.x-17&&a.x<b.x+b.w+17&&a.z>b.y-17&&a.z<b.y+b.d+17),'Scripted mission point remains walkable');
 rows.push({stage,area:layout.area,blocks:b.length,roadNodes:g.nodes.length,roadEdges:g.edges.length,samples,placements:p.placements.length,unique:p.used.length,triangles:p.triangles});
}
assert.equal(union.size,153);assert.equal(plan(catalog.models,2,[],730),null);
assert.equal(build.cityRelease.allModelsRequiredInPlacements,true);
console.log('DOWNTOWN MATH PASS',JSON.stringify({sourceModels:153,sourceTextures:29,placementUnion:union.size,rows}));
