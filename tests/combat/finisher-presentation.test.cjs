'use strict';
const assert = require('node:assert/strict');
const presentation = require('../../features/combat/finisher-presentation.js');
const {ANGLE_COUNT, WINDUP, CONTACT, sampleInto, composeInto} = presentation;
let passed = 0;
function check(name, run) { run(); passed++; console.log('PASS:', name); }
const fresh = changes => ({id:1,action:'basic',hero:0,step:2,started:10,at:10.16,until:10.64,hit:false,confirmedHits:0,...changes});
const angles = new Float32Array(ANGLE_COUNT), quaternion = new Float32Array(4);
const zero = value => Array.from(value).every(x => x === 0);
const near = (actual, expected, tolerance=1e-6) => assert(Math.abs(actual-expected)<=tolerance, `${actual} != ${expected}`);

check('Anticipation is inside the authoritative windup and never mutates its input', () => {
  const swing = Object.freeze(fresh()), before=JSON.stringify(swing);
  assert.equal(sampleInto(swing,10,angles),0);
  assert.equal(sampleInto(swing,10.104,angles),WINDUP);
  assert(angles[2*3+1] < -.21, 'Visible torso coil at the windup peak');
  assert(angles[7*3] < -.24, 'Visible shoulder draw-back');
  assert.equal(sampleInto(swing,10.16,angles),0);
  assert(zero(angles));
  assert.equal(JSON.stringify(swing),before);
});

check('A processed phase, miss or prop/site-only contact cannot claim enemy impact', () => {
  for(const confirmedHits of [0,undefined,null,false,-1,NaN,Infinity,.5]) {
    assert.equal(sampleInto(fresh({hit:true,confirmedHits}),10.19,angles),0);
    assert(zero(angles));
  }
  assert.equal(sampleInto(fresh({hit:false,confirmedHits:1}),10.19,angles),0);
});

check('Confirmed contact produces one short accent that settles before recovery ends', () => {
  const swing=fresh({hit:true,confirmedHits:1});
  assert.equal(sampleInto(swing,swing.at,angles),0);
  assert.equal(sampleInto(swing,10.1951,angles),CONTACT);
  near(angles[7*3],.24);
  for(const now of [10.295,10.32,10.63,10.64,11]) {
    assert.equal(sampleInto(swing,now,angles),0);
    assert(zero(angles));
  }
});

check('Other heroes, the first two basics, skills and ultimate have no contribution', () => {
  for(const hero of [1,2,3,4,5]) {
    assert.equal(sampleInto(fresh({hero}),10.1,angles),0); assert(zero(angles));
  }
  for(const change of [{step:0},{step:1},{action:'skill'},{action:'ultimate'},{action:'power'}, {action:undefined}]) {
    assert.equal(sampleInto(fresh({...change,hit:true,confirmedHits:2}),10.2,angles),0); assert(zero(angles));
  }
});

check('Ineligible frames clear the same retained buffer after a confirmed hit', () => {
  for(const next of [null,undefined,fresh({cancelled:true}),fresh({paused:true}),fresh({dead:true}),fresh({cleared:true}),fresh({guarding:true})]) {
    assert.equal(sampleInto(fresh({hit:true,confirmedHits:2}),10.1951,angles),CONTACT);
    assert(!zero(angles));
    assert.equal(sampleInto(next,10.1951,angles),0);
    assert(zero(angles));
  }
});

check('Malformed identity/time inputs fail closed instead of leaving a stale pose', () => {
  for(const change of [{id:0},{id:-1},{id:NaN},{id:'1'},{id:.25},{started:NaN},{at:Infinity},{until:NaN},{at:10},{until:10.15},{started:11}]) {
    angles.fill(1);
    assert.equal(sampleInto(fresh(change),10.1,angles),0); assert(zero(angles));
  }
  for(const now of [NaN,Infinity,-Infinity,9.99,10.64]) {
    assert.equal(sampleInto(fresh(),now,angles),0); assert(zero(angles));
  }
});

check('Root, hips, legs, hands and gear bones remain exactly unmodified', () => {
  const allowed=new Set([1,2,3,4,5,7,8]);
  for(const [swing,now] of [[fresh(),10.104],[fresh({hit:true,confirmedHits:4}),10.1951]]) {
    sampleInto(swing,now,angles);
    for(let bone=0;bone<19;bone++) if(!allowed.has(bone)) assert.deepEqual(Array.from(angles.slice(bone*3,bone*3+3)),[0,0,0],`Unchanged bone ${bone}`);
  }
});

function multiply(a,b) {
  return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1], a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0], a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3], a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
}
check('Composition agrees with independent sequential axis rotations and stays normalized', () => {
  angles.fill(0); angles[6]=.12;angles[7]=-.22;angles[8]=.09;
  const source=[.2,-.1,.3,Math.sqrt(.86)];
  let expected=source;
  for(let axis=0;axis<3;axis++) {
    const rotation=[0,0,0,Math.cos(angles[6+axis]/2)];rotation[axis]=Math.sin(angles[6+axis]/2);
    expected=multiply(rotation,expected);
  }
  assert.equal(composeInto(angles,2,...source,quaternion),quaternion);
  for(let k=0;k<4;k++)near(quaternion[k],expected[k]);
  near(Math.hypot(...quaternion),1);
  assert.deepEqual(source,[.2,-.1,.3,Math.sqrt(.86)],'Source baseline quaternion is untouched');
});

check('Zero contribution preserves the exact supplied baseline quaternion', () => {
  const base=new Float32Array([.1,.2,.3,.9]);angles.fill(0);
  composeInto(angles,0,...base,quaternion);assert.deepEqual(quaternion,base);
});

check('Identical relative phase is deterministic across independent swing identities', () => {
  sampleInto(fresh(),10.104,angles);const expected=Array.from(angles);
  sampleInto(fresh({id:92,started:1000,at:1000.16,until:1000.64}),1000.104,angles);
  for(let k=0;k<ANGLE_COUNT;k++)near(angles[k],expected[k]);
});

check('The contact accent obeys a shorter authoritative recovery without extending it', () => {
  const swing=fresh({hit:true,confirmedHits:1,until:10.20});
  assert.equal(sampleInto(swing,10.17,angles),CONTACT);
  assert.equal(sampleInto(swing,10.20,angles),0);assert(zero(angles));
});

check('Hot-path calls reuse caller buffers and enforce the rig contract', () => {
  const swing=fresh({hit:true,confirmedHits:3}), savedAngles=angles,savedQuaternion=quaternion;
  for(let n=0;n<10000;n++) {
    sampleInto(swing,10.19,angles);
    assert.equal(composeInto(angles,n%19,0,0,0,1,quaternion),savedQuaternion);
    assert.equal(angles,savedAngles);
  }
  assert.throws(()=>sampleInto(swing,10.19,new Float32Array(3)),RangeError);
  assert(Object.isFrozen(presentation));
});

console.log(`Finisher presentation: ${passed} focused groups passed. Integrated resolver, rendered motion and live acceptance remain separate gates.`);
