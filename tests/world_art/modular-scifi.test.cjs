// Validate embedded third-party meshes, source hashes and placement envelopes.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const models=JSON.parse(fs.readFileSync('assets/environment/modular-scifi/models.json','utf8'));
test('Modular SciFi source data and runtime geometry',()=>{
 const calls=[],context={WC:{},atob:s=>Buffer.from(s,'base64').toString('binary'),tri:(...args)=>calls.push(args)};
 vm.runInNewContext(fs.readFileSync('features/world_art/modular-scifi.js','utf8').replace('@@MODULAR_SCIFI_MODELS@@',JSON.stringify(models)),context);
 for(const [id,m] of Object.entries(models)){
  assert.equal(crypto.createHash('sha256').update(Buffer.from(m.data,'base64')).digest('hex'),m.sha256);
  for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
   calls.length=0;
   const n=context.WC.modularScifi.draw(id,100,15,200,46,26,31,angle);
   assert.equal(n,m.triangles);assert.equal(calls.length,n);
   const c=Math.cos(angle),s=Math.sin(angle);
   for(const [a,b,d,color] of calls){
    for(const p of [a,b,d]){
     assert.ok(p.every(Number.isFinite));assert.ok(p[1]>=15-1e-7&&p[1]<=41+1e-7);
     const x=p[0]-100,z=p[2]-200;assert.ok(Math.abs(x*c-z*s)<=23+1e-7);assert.ok(Math.abs(x*s+z*c)<=15.5+1e-7);
    }
    assert.ok(color.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
    const u=b.map((v,i)=>v-a[i]),v=d.map((v,i)=>v-a[i]);
    assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-9);
   }
  }
 }
 assert.throws(()=>context.WC.modularScifi.draw('missing',0,0,0,1,1,1));
 assert.throws(()=>context.WC.modularScifi.draw('wall',0,0,0,-1,1,1));
});
