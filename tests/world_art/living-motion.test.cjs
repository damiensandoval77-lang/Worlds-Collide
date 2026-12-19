const assert=require('node:assert/strict'),test=require('node:test');
const motion=require('../../features/world_art/living-motion.js');
const step=(s,n,ratio=1,heading=0,ground=true)=>{for(let i=0;i<n;i++)motion.update(s,1/60,Math.sin(heading)*200*ratio/60,Math.cos(heading)*200*ratio/60,heading,200,ground);};
test('all heroes have distinct bounded cadence and respond to real displacement',()=>{
 const samples=[];
 for(let h=0;h<6;h++){
  const s=motion.create(h);step(s,18,.3);assert(s.phase>0&&s.run<.2&&s.gait>.3);
  step(s,18,1);assert(s.run>.85&&s.gait>.95);
  const phase=s.phase;step(s,20,0);assert.equal(s.phase,phase);assert.equal(s.ratio,0);assert(s.gait<.01);
  motion.update(s,1/60,900,900,0,200,true);assert.equal(s.phase,phase,'teleport cannot advance gait');
  step(s,20,1,0,false);assert.equal(s.phase,phase,'airborne movement cannot advance ground cycle');
  const a=motion.create(h);step(a,12,1);samples.push(a.phase);
 }
 assert.equal(new Set(samples.map(v=>v.toFixed(5))).size,6);
});
test('continuous walk-to-run pose, normalized rotations, charge and landing envelope',()=>{
 function clip(x){return {duration:1,frames:2,q:Float32Array.from(Array.from({length:38},()=>[x,0,0,Math.sqrt(1-x*x)]).flat()),tr:[0,26,0,0,27,0]};}
 const clips={idle:clip(0),walk:clip(.15),run:clip(.4)},s=motion.create(0),out=new Float32Array(4),tmp=new Float32Array(4),idle=new Float32Array(4),root=new Float32Array(3),delta=new Float32Array(3);
 s.gait=1;s.phase=.5;let before=0;
 for(let i=0;i<=100;i++){
  s.run=i/100;motion.gaitJoint(clips,s,.5,5,out,tmp,idle);
  assert(Math.abs(Math.hypot(...out)-1)<1e-6);
  if(i)assert(Math.abs(out[0]-before)<.005);before=out[0];
 }
 const ground={grounded:true,charging:true,charge:1,lastLandingAt:null};
 motion.rootOffset(s,ground,0,'idle',root);assert(root[1]<-3);
 motion.jointDelta(s,ground,0,'idle',11,false,delta);assert(delta[0]>.4);
 motion.compose(0,0,0,1,delta,out);assert(Math.abs(Math.hypot(...out)-1)<1e-6);
 assert(motion.compression(0,{grounded:false,charging:true,charge:1},0)===0);
 const landed={grounded:true,charging:false,lastLandingAt:1,landingCharge:1};
 assert(motion.compression(0,landed,1.05)>.5);assert.equal(motion.compression(0,landed,1.4),0);
 const a=motion.airElapsed(clips.run,200,200),b=motion.airElapsed(clips.run,0,200),c=motion.airElapsed(clips.run,-200,200);assert(a<b&&b<c&&c<1);
});
