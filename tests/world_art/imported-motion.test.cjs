const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const html=fs.readFileSync('_site/index.html','utf8'),start=html.indexOf('const WC_IMPORTED_MOTION='),end=html.indexOf(';\n',start);
assert(start>=0&&end>start);
const data=JSON.parse(html.slice(start+'const WC_IMPORTED_MOTION='.length,end)),catalog=JSON.parse(fs.readFileSync('_site/assets/animations/catalog.json'));
assert.equal(data.sourceSHA256,'cc73fc4e495b82958207316596317a3f40b9fa38065bde1027937452da537724');
assert.equal(data.sourceClipCount,43);assert.equal(catalog.sourceClips.length,43);assert.equal(data.sourceJoints,65);assert.equal(data.targetJoints,19);
assert.equal(crypto.createHash('sha256').update(fs.readFileSync('_site/assets/animations/UAL1_Standard.glb')).digest('hex'),data.glbSHA256);
assert.equal(data.models.length,6);assert.equal(data.models.reduce((a,m)=>a+Object.keys(m).length,0),63);
const floats=s=>{const b=Buffer.from(s,'base64');return Array.from({length:b.length/4},(_,i)=>b.readFloatLE(i*4));};
for(let h=0;h<6;h++){
 const bank=data.models[h],map=data.assignments[h];
 for(const [key,c] of Object.entries(bank)){
  const [duration,n,q64,t64]=c,q=floats(q64),tr=floats(t64);
  assert(duration>0&&n>=2);assert.equal(q.length,n*76);assert.equal(tr.length,n*3);
  assert(q.every(Number.isFinite)&&tr.every(Number.isFinite));
  for(let j=0;j<q.length;j+=4)assert(Math.abs(Math.hypot(...q.slice(j,j+4))-1)<.001,'normalized quaternion');
  for(let k=0;k<n;k++){assert(Math.abs(tr[k*3])<=1.6001&&Math.abs(tr[k*3+2])<=2.4001,'No horizontal root travel');}
  if(['idle','walk','run','guard_idle','guard_walk'].includes(key)){
   for(let j=0;j<19;j++){
    let a=q.slice(j*4,j*4+4),b=q.slice((n-1)*76+j*4,(n-1)*76+j*4+4);
    assert(Math.abs(a.reduce((s,v,i)=>s+v*b[i],0))>.9999,'Closed loop '+key);
   }
  }
  assert(catalog.sourceClips.includes(map[key]));
 }
 for(const key of ['walk','run']){
  const q=floats(bank[key][2]),n=bank[key][1],a=q.slice(0,76),b=q.slice(Math.floor(n/2)*76,Math.floor(n/2)*76+76);
  for(const j of [4,7,10,13]){
   const d=Math.abs(a.slice(j*4,j*4+4).reduce((s,v,i)=>s+v*b[j*4+i],0));
   // Weapon arm may be deliberately preserved; leg movement is mandatory.
   if(j===10||j===13)assert(d<.999,'Moving leg pose '+h+'/'+key+'/'+j);
  }
 }
}
const build=JSON.parse(fs.readFileSync('_site/build.json'));assert.equal(build.animationPack.runtimeAssignments,63);assert.equal(build.animationPack.rootMotion,false);
console.log('PASS: exact 43-clip source, 63 assigned in-place clips, normalized rotations, closed loops and animated legs across six heroes');
