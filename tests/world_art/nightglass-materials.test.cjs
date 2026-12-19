/* Full-array ART-001 contract: every unapproved component remains exact. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const surfaces=require('./nightglass-surfaces.cjs'),golden=require('./nightglass-baseline.json');
const source=fs.readFileSync('portrait-mesh.js','utf8'),moduleSource=fs.readFileSync('features/world_art/nightglass-materials.js','utf8');
const html=fs.readFileSync('_site/index.html','utf8');
const data=JSON.parse(html.match(/<script[^>]*id=["']rigdata["'][^>]*>([\s\S]*?)<\/script>/)[1]);
const hash=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
let traced=source.replace('const out=[],faces=[],','const ranges=[];const out=[],faces=[],');
assert.notEqual(traced,source,'Known mesh entry point remains present');
for(const s of surfaces){
 assert.equal(traced.split(s.candidate).length-1,1,'One exact semantic hook: '+s.id);
 traced=traced.replace(s.candidate,`{const first=out.length/16;${s.candidate}if(hero===3)ranges.push({surface:${JSON.stringify(s.id)},first,end:out.length/16});}`);
}
traced=traced.replace('return [new Float32Array(out),new Uint16Array(faces)];','globalThis.__ranges=ranges;return [new Float32Array(out),new Uint16Array(faces)];');
function load(search){
 const ctx={Float32Array,Uint16Array,Math,URLSearchParams,location:{search}};
 vm.createContext(ctx);vm.runInContext(moduleSource+'\n'+traced+'\nglobalThis.mesh=wcMesh;globalThis.materials=wcNightglassMaterials;',ctx);return ctx;
}
const baseline=load('?verify=1&artStudy=baseline'),candidate=load('?verify=1');
assert.equal(baseline.materials.profile(),'baseline');assert.equal(candidate.materials.profile(),'candidate');
assert.equal(load('?artStudy=baseline').materials.profile(),'candidate','Baseline is not a normal-play override');
assert.equal(load('?verify=1&artStudy=other').materials.profile(),'candidate');
assert(Object.isFrozen(candidate.materials)&&Object.isFrozen(candidate.materials.colors));
for(const id of ['unknown','__proto__','constructor'])assert.equal(candidate.materials.color(3,id,0x123456),0x123456,'Unknown surface uses its real fallback');
for(const hero of [-1,0,1,2,4,5,6,'3',null])assert.equal(candidate.materials.color(hero,'head',0x123456),0x123456,'Other hero is unchanged');
const changedBySurface={},models=[];
for(let hero=0;hero<6;hero++){
 const [a,ai]=baseline.mesh(null,null,hero,data.models[hero].pos),[b,bi]=candidate.mesh(null,null,hero,data.models[hero].pos),expected=golden.heroes[hero];
 assert.equal(hash(a),expected.vSha256,expected.name+' baseline model matches the pre-authored array');
 assert.equal(hash(ai),expected.iSha256,expected.name+' baseline indices match');
 assert.equal(hash(bi),expected.iSha256,expected.name+' candidate indices are identical');
 assert.equal(b.byteLength,expected.vertexBytes);assert.equal(bi.byteLength,expected.indexBytes);
 assert.equal(b.length/16*10*4,expected.heroFrameBytes,'Same hero stream bytes');
 const rigHash=crypto.createHash('sha256').update(JSON.stringify({parents:data.parents,pos:data.models[hero].pos,local:data.models[hero].local,anim:data.models[hero].anim})).digest('hex');
 assert.equal(rigHash,expected.rigSha256,expected.name+' rig, weights inputs and clips remain intact');
 const ranges=JSON.parse(JSON.stringify(candidate.__ranges));
 if(hero===3){assert.deepEqual(ranges,golden.ranges,'Permitted ranges were recorded before material authoring');assert.equal(ranges.length,9);}
 const aBits=new Uint32Array(a.buffer,a.byteOffset,a.length),bBits=new Uint32Array(b.buffer,b.byteOffset,b.length);
 let changed=0;
 for(let i=0;i<a.length;i++){
  assert(Number.isFinite(b[i]));
  if(aBits[i]!==bBits[i]){
   assert.equal(hero,3,'Only Nightglass may change');assert.equal(i%16,6,'Only packed-color components may change');
   const vertex=Math.floor(i/16),range=ranges.find(r=>vertex>=r.first&&vertex<r.end);
   assert(range,'Changed vertex belongs to an approved semantic surface');
   changed++;changedBySurface[range.surface]=(changedBySurface[range.surface]||0)+1;
  }
  if(i%16===6){const decoded=Math.round((-b[i]-1)*16777216);assert.equal(decoded&1,0,'Existing even-blue-bit encoding is preserved');}
 }
 if(hero!==3)assert.equal(hash(a),hash(b),expected.name+' is byte-identical');
 else assert(changed>0,'Candidate must contain an actual permitted material change');
 models.push({hero,name:expected.name,vertices:b.length/16,triangles:bi.length/3,heroFrameBytes:expected.heroFrameBytes,changedColorComponents:changed,
  baselineVertexSha256:hash(a),candidateVertexSha256:hash(b),indexSha256:hash(bi)});
}
for(const s of surfaces)assert(changedBySurface[s.id]>0,'The reviewed material candidate changes '+s.id);
const textHash=s=>crypto.createHash('sha256').update(s).digest('hex');
const report={baselineCommit:golden.baselineCommit,integratedMeshSourceSha256:textHash(source),materialModuleSha256:textHash(moduleSource),
 candidateColors:candidate.materials.colors,models,changedBySurface,geometryNormalsIndicesBonesWeightsClipsUnchanged:true,otherColorsUnchanged:true};
fs.mkdirSync('_qa/art-001',{recursive:true});fs.writeFileSync('_qa/art-001/material-array-report.json',JSON.stringify(report,null,2)+'\n');
console.log('ART-001 ARRAY PASS',JSON.stringify(report));
