'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createAttackDirector}=require('../../features/enemies/attack-director.js');
const {harness,actor}=require('./campaign-loop-harness.cjs');
const rows=s=>s.events.filter(e=>e.kind==='enemy:windup');
const contacts=s=>s.events.filter(e=>e.kind==='enemy:contact');
function checkTurns(trace){
 const starts=rows(trace),ends=trace.events.filter(e=>e.kind==='enemy:end'||e.kind==='enemy:cancel');
 for(let n=1;n<starts.length;n++){
  const prior=ends.find(e=>e.id===starts[n-1].id);
  assert(prior,'Every prior turn must resolve or cancel before another starts.');
  assert(starts[n].time-prior.time>=.25-1e-7,'A complete simulation gap separates turns.');
 }
 for(const e of contacts(trace))assert(e.time-e.started>=e.windup-1e-7,'Original minimum tell precedes real contact.');
 assert.equal(new Set(contacts(trace).map(e=>e.id)).size,contacts(trace).length,'Each intent resolves at most once.');
}
test('complete eligible set, least-recently-served fairness, stable actor order and isolated snapshots',()=>{
 const a=[{name:'first'},{name:'second'},{name:'third'}],original=a.slice(),world={},d=createAttackDirector();
 let at=1;
 const order=[];
 for(let i=0;i<6;i++){
  const visited=[];d.prepare({enabled:true,world,phase:'fight',time:at,actors:a,eligible:e=>(visited.push(e),true)});
  assert.deepEqual(visited,a,'Preparation examines all actors, not the first caller.');
  const chosen=a.find(e=>d.allowed(e,true));order.push(chosen.name);
  const id=d.commit(chosen,{eligible:true,mode:'melee',windup:.42,target:{x:3,y:4}});
  assert(id);assert(!d.allowed(a[(i+1)%3],true));assert(!d.resolve(chosen,id,at+.41),'An early callback cannot truncate the tell.');
  const copy=d.snapshot();copy.active.target.x=900;copy.events[0].target.x=900;
  assert.equal(d.snapshot().active.target.x,3);
  assert(d.resolve(chosen,id,at+.42,{attempted:false,hpLoss:0}));
  assert(!d.resolve(chosen,id,at+.42),'Duplicate contact cannot resolve again.');
  d.prepare({enabled:true,world,phase:'fight',time:at+.66,actors:a,eligible:()=>true});
  assert(!a.some(e=>d.allowed(e,true)));at+=.67;
 }
 assert.deepEqual(order,['first','second','third','first','second','third']);assert.deepEqual(a,original);
 checkTurns(d.snapshot());
});
test('recheck rejection consumes no attack and changing eligibility cannot starve an unserved actor',()=>{
 const a=[{},{}],world={},d=createAttackDirector();
 d.prepare({enabled:true,world,phase:'fight',time:0,actors:a,eligible:()=>true});
 assert.equal(d.commit(a[0],{eligible:false}),false);
 assert.equal(d.snapshot().events.length,0);
 d.prepare({enabled:true,world,phase:'fight',time:.02,actors:a,eligible:e=>e===a[1]});
 const id=d.commit(a[1],{eligible:true,mode:'beam',windup:.72,target:{x:0,y:0}});
 assert(d.resolve(a[1],id,.74));
 d.prepare({enabled:true,world,phase:'fight',time:.99,actors:a,eligible:()=>true});assert(d.allowed(a[0],true));
});
test('cancel, world replacement, clock reset and stale tokens cannot own a subsequent intent',()=>{
 const a={},b={},world={},d=createAttackDirector();
 const prepare=(time,more={})=>d.prepare({enabled:true,world,phase:'fight',time,actors:[a,b],eligible:()=>true,...more});
 prepare(1);const old=d.commit(a,{eligible:true,mode:'melee',windup:.42,target:{x:0,y:0}});
 assert.equal(prepare(1.1,{interruption:e=>e===a?'stunned':null}).cancelled,a);
 assert(!d.resolve(a,old,1.5));prepare(1.35);const next=d.commit(b,{eligible:true,mode:'beam',windup:.72,target:{x:1,y:1}});assert(next>old);
 assert.equal(prepare(1.4,{world:{}}).cancelled,b);assert.equal(d.snapshot().active,null);
 assert(!d.resolve(b,next,2.1));prepare(1.41);const newest=d.commit(a,{eligible:true,mode:'melee',windup:.42,target:{x:0,y:0}});
 assert.equal(prepare(.5).reason,'clock-reset');assert(!d.resolve(a,newest,2));
 d.reset('hub',.5);assert.equal(d.snapshot().enabled,false);
});
test('12-second real campaign mixed-role loop serves all three before repeating, without overlap or mutation of roster',()=>{
 const h=harness(),roster=h.context.enemies.slice(),trace=h.step(12),starts=rows(trace),resolved=contacts(trace);
 assert.deepEqual(starts.slice(0,3).map(e=>e.enemyId),[1,2,3]);assert.deepEqual(starts.slice(0,3).map(e=>e.mode),['melee','beam','blast']);
 assert(starts.length>=10);assert.deepEqual(h.context.enemies,roster);
 assert(h.context.enemies.every(e=>e.attackCount>=3));assert(resolved.every(e=>e.windup===(e.mode==='beam'?.72:.42)));
 assert(h.calls.filter(e=>e.kind==='damage').every(e=>e.amount===9&&e.inv===.55),'Original damage expression stays intact.');
 assert(h.context.p.hp>0);checkTurns(trace);
});
test('original cooldown/stun projection is used and waiting never resets cooldown or consumes attack count',()=>{
 const a=actor(),b=actor('ranged',120);a.stun=.01;a.cool=.01;b.cool=-3;
 const h=harness({enemies:[a,b]});h.step(1/60);
 assert.equal(a.attackCount,1);assert.equal(b.attackCount,0);assert.equal(a.wind,.42);assert.equal(a.cool,1.45);
 assert(Math.abs(b.cool-(-3-1/60))<1e-8);assert.equal(b.wind,0);
 const cool=a.cool;a.stun=.1;const trace=h.step(1/60);
 assert.equal(a.wind,0);assert.equal(a.mode,null);assert(Math.abs(a.stun-(.1-1/60))<1e-8);assert.equal(a.cool,cool,'Stun retains the original cooldown early continue.');
 assert(trace.events.some(e=>e.kind==='enemy:cancel'&&e.reason==='stunned'));
 h.step(3);assert(rows(h.snapshot()).filter(e=>e.enemyId===1).every(e=>e.windup===.42));checkTurns(h.snapshot());
});
test('movement-only root permits an in-range attack; death and removal cancel without stale contact',()=>{
 const a=actor(),b=actor('ranged',120);a.wcRootUntil=20;const h=harness({enemies:[a,b]});h.step(.2);
 assert.equal(a.attackCount,1);assert(a.wind>0);a.hp=0;h.step(.05);
 assert(h.snapshot().events.some(e=>e.kind==='enemy:cancel'&&e.reason==='enemy-dead'));assert.equal(contacts(h.snapshot()).length,0);
 h.step(.3);const pending=h.snapshot().active;assert(pending);h.context.enemies=[];h.step(1/60);
 assert(h.snapshot().events.some(e=>e.kind==='enemy:cancel'&&e.reason==='actor-removed'));assert.equal(h.snapshot().active,null);
});
test('miss, blocked line of sight and defenses that prevent HP loss each resolve the same turn once',()=>{
 for(const outcome of ['miss','wall','absorbed','invulnerable']){
  const a=actor('ranged',120),b=actor('brute',90);const h=harness({enemies:[a,b],damage:ctx=>{ctx.p.inv=.55;return true;}});
  h.step(.1);
  if(outcome==='miss')h.context.p.y=80;
  if(outcome==='wall')a.blocked=true;
  if(outcome==='invulnerable')h.context.p.inv=2;
  const trace=h.step(.7),first=contacts(trace)[0];assert(first,outcome+' produced a contact event');assert.equal(first.hpLoss,0);
  assert.equal(first.attempted,!['miss','wall'].includes(outcome));assert.equal(trace.active,null);
  h.context.p.y=0;h.step(.25);assert.equal(rows(h.snapshot())[1]?.enemyId,2,'Next eligible enemy receives a full new warning.');
  assert.equal(contacts(h.snapshot()).filter(e=>e.id===first.id).length,1);checkTurns(h.snapshot());
 }
});
test('pause uses unchanged simulation time and leaves the active tell intact',()=>{
 const h=harness();h.step(.2);const before=h.snapshot();h.context.paused=true;
 h.context.WC.enemyTurns.prepare(0);h.context.WC.enemyTurns.prepare(0);
 assert.equal(h.snapshot().time,before.time);assert.deepEqual(h.snapshot().active,before.active);assert.deepEqual(h.snapshot().events,before.events);
 h.context.paused=false;h.step(.3);assert.equal(contacts(h.snapshot()).length,1);
});
test('bosses, other chapters, verification phase, and practice stay outside the coordinator',()=>{
 for(const options of [{stage:1},{phase:'boss'},{phase:'verification'},{training:true}]){
  const h=harness(options);h.step(1/60);assert.equal(h.snapshot().enabled,false);assert.equal(h.snapshot().events.length,0);
  assert.equal(h.context.enemies.filter(e=>e.wind>0).length,3,'Original independent commitments remain outside the pilot.');
 }
 const boss=actor('melee',100);boss.boss=true;const h=harness({enemies:[boss],phase:'boss'});h.step(1/60);assert.equal(boss.wind,.9);assert.equal(boss.cool,2);
});
