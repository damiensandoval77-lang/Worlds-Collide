const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const test=require('node:test');
test('compiled UV models retain geometry, normals, texture indices and finite transforms',()=>{
 const html=fs.readFileSync('_site/index.html','utf8');
 const start=html.indexOf('/* Quaternius CC0 source meshes with authored UVs and normals.');
 const end=html.indexOf('\n/* Original procedural Zenith artwork.',start);
 assert(start>=0&&end>start);
 // Extract just the adapter, not unrelated game initialization.
 const code=html.slice(start,html.indexOf('\n})();',start)+6);
 const calls=[],ctx={WC:{},atob:s=>Buffer.from(s,'base64').toString('binary'),vertex:(...v)=>calls.push(v)};
 vm.runInNewContext(code,ctx);
 const inventory=ctx.WC.modularScifi.inventory();
 assert.equal(inventory.length,93);assert.equal(ctx.WC.modularScifi.catalogCount,190);ctx.WC.modularScifi.beginDeck('test');
 for(const m of inventory){
  calls.length=0;const triangles=ctx.WC.modularScifi.draw(m.id,10,20,30,80,60,40,.3);
  assert.equal(triangles,m.triangles);assert.equal(calls.length,triangles*3);
  assert(calls.length>0);
  for(const [p,n,c,g] of calls){
   assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&c.every(Number.isFinite));
   assert(p[1]>=19.99&&p[1]<=80.01);assert(Math.abs(Math.hypot(...n)-1)<.01);
   if(g===1.375)assert(c[2]>=0&&c[2]<=7&&Number.isInteger(c[2]));
  }
 }
 const build=JSON.parse(fs.readFileSync('_site/build.json','utf8'));
 assert.equal(build.modularScifi.materialMode,'authored-base-color-UV');assert.equal(build.modularScifi.textureCount,8);assert.equal(build.modularScifi.catalogCount,190);assert.equal(ctx.WC.modularScifi.usage().test.length,inventory.length);
 const catalog=JSON.parse(fs.readFileSync('_site/assets/modular-scifi/catalog.json','utf8'));assert.equal(Object.keys(catalog.models).length,190);assert.equal(Object.values(catalog.models).filter(m=>m.posed).length,5);assert.equal(Object.values(catalog.models).reduce((n,m)=>n+m.triangles,0),113175);
 for(const [id,m] of Object.entries(catalog.models))for(const p of m.parts){const v=Buffer.from(p.data,'base64'),ix=Buffer.from(p.indexData,'base64');assert.equal(v.length,p.vertices*44,id);assert.equal(ix.length,p.indices*2,id);assert(p.texture>=-1&&p.texture<=7,id);for(let i=0;i<ix.length;i+=2)assert(ix.readUInt16LE(i)<p.vertices,id);}
});
