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
// The exact original city grid, with low, medium and tall collision fixtures.
const union=new Set(),rows=[];
for(const h of [48,100,148])for(const stage of [0,1,3]){
 const b=[];
 for(const x of [-427.5,-142.5,142.5,427.5])for(const z of [-427.5,-142.5,142.5,427.5])if(Math.abs(x)>=300||Math.abs(z)>=300)b.push({x:x-60,y:z-55,w:120,d:110,h,c:.4,lit:.2});
 b.push({x:-72,y:-398,w:144,d:78,h:72,landmark:true});
 const before=JSON.stringify(b),p=plan(catalog.models,stage,b,730);
 assert.equal(JSON.stringify(b),before);assert(p.triangles<=170000);assert.equal(p.placements.filter(x=>x.kind==='landmark').length,1);
 assert(p.required.every(x=>p.used.includes(x)));for(const id of p.used)union.add(id);
 assert.deepEqual(plan(catalog.models,stage,b,730),p);
 rows.push({stage,height:h,placements:p.placements.length,unique:p.used.length,triangles:p.triangles});
}
assert.equal(union.size,153);assert.equal(plan(catalog.models,2,[],730),null);
assert.equal(build.cityRelease.allModelsRequiredInPlacements,true);
console.log('DOWNTOWN MATH PASS',JSON.stringify({sourceModels:153,sourceTextures:29,placementUnion:union.size,rows}));
