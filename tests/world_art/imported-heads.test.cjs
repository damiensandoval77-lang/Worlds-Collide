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
const rig=JSON.parse(html.match(/<script[^>]*id=["']rigdata["'][^>]*>([\s\S]*?)<\/script>/)[1]);
const ctx={atob:s=>Buffer.from(s,'base64').toString('binary')};vm.createContext(ctx);
vm.runInContext('const WC_IMPORTED_HEADS='+JSON.stringify(data)+';\n'+fs.readFileSync('features/world_art/nightglass-materials.js','utf8')+'\n'+fs.readFileSync('portrait-mesh.js','utf8')+'\nglobalThis.make=wcMesh;',ctx);
for(const [h,m] of rig.models.entries()){
 const [v,i]=ctx.make(null,null,h,m.pos);assert(i.length/3>=4000&&i.length/3<=12000,'Hero geometry budget '+h);assert(v.length%16===0);assert(i.every(x=>x<v.length/16));
 assert(v.every(Number.isFinite));assert(v.some((x,j)=>j%16===8&&x===3));
}
console.log('PASS: six source-derived heads compiled and fitted to actual hero mesh budget');
