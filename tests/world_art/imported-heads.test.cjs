const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('_site/index.html','utf8');
const start=html.indexOf('const WC_IMPORTED_HEADS=');
assert(start>=0,'Compiled source heads must be in actual assembled game');
const end=html.indexOf(';\n',start),data=JSON.parse(html.slice(start+'const WC_IMPORTED_HEADS='.length,end));
assert.equal(data.sourceSHA256,'fdbf1804c90dfc1ea03e992bff7da2dfd1a79318e13270a660180f9308455f40');
assert.equal(data.heads.length,6);assert.equal(data.joint,3);
for(const h of data.heads)for(const l of h.levels){
 const v=Buffer.from(l.data,'base64'),i=Buffer.from(l.indices,'base64');
 assert.equal(v.length,l.vertices*28);assert.equal(i.length,l.triangles*6);assert(l.triangles>0);
 for(let j=0;j<v.length;j+=28){for(let k=0;k<24;k+=4)assert(Number.isFinite(v.readFloatLE(j+k)));assert(Math.abs(Math.hypot(v.readFloatLE(j+12),v.readFloatLE(j+16),v.readFloatLE(j+20))-1)<.001);}
 for(let j=0;j<i.length;j+=2)assert(i.readUInt16LE(j)<l.vertices);
}
const bs=html.indexOf('const WC_IMPORTED_BODIES='),be=html.indexOf(';\n',bs);
assert(bs>=0);const bodies=JSON.parse(html.slice(bs+'const WC_IMPORTED_BODIES='.length,be));assert.equal(bodies.bodies.length,6);assert.equal(bodies.sourceJoints,65);assert.equal(bodies.targetJoints,19);
for(const b of bodies.bodies)for(const level of b.levels){
 const v=Buffer.from(level.data,'base64'),idx=Buffer.from(level.indices,'base64');assert.equal(v.length,level.vertices*44);assert.equal(idx.length,level.triangles*6);
 let blended=0;
 for(let i=0;i<v.length;i+=44){
  for(let k=0;k<24;k+=4)assert(Number.isFinite(v.readFloatLE(i+k)));
  const weights=[0,1,2,3].map(k=>v.readFloatLE(i+28+k*4));assert(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<.001);
  assert([0,1,2,3].every(k=>v[i+24+k]<=15));if(weights[1]>0)blended++;
 }assert(blended>0,'Source mesh retains blended influences');
 for(let i=0;i<idx.length;i+=2)assert(idx.readUInt16LE(i)<level.vertices);
}
const library=JSON.parse(fs.readFileSync('_site/assets/characters/source-catalog.json','utf8'));assert.equal(library.models.length,18);assert(fs.statSync('_site/assets/characters/universal-base-characters-gltf.zip').size>1000000);
const rig=JSON.parse(html.match(/<script[^>]*id=["']rigdata["'][^>]*>([\s\S]*?)<\/script>/)[1]);
const ctx={atob:s=>Buffer.from(s,'base64').toString('binary')};vm.createContext(ctx);
vm.runInContext('const WC_IMPORTED_HEADS='+JSON.stringify(data)+';\nconst WC_IMPORTED_BODIES='+JSON.stringify(bodies)+';\n'+fs.readFileSync('features/world_art/nightglass-materials.js','utf8')+'\n'+fs.readFileSync('portrait-mesh.js','utf8')+'\nglobalThis.make=wcMesh;',ctx);
for(const [h,m] of rig.models.entries()){
 const [v,i]=ctx.make(null,null,h,m.pos);assert(i.length/3>=4000&&i.length/3<=12000,'Hero geometry budget '+h);assert(v.length%16===0);assert(i.every(x=>x<v.length/16));
 assert(v.every(Number.isFinite));assert(v.some((x,j)=>j%16===8&&x===3));assert(v.some((x,j)=>j%16===13&&x>0),'Weighted body in actual assembled mesh');
}
console.log('PASS: six source-derived heads and weighted bodies fitted to actual hero mesh budget');
