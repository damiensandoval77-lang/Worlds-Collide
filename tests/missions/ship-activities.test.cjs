'use strict';
const assert=require('node:assert/strict');
const {createShipActivities}=require('../../features/missions/ship-activities.js');
const anchors=[
 {id:'greenhouse-flow',activity:'greenhouse',control:'flow',deck:'command',room:'conservatory',x:-930,y:660,solidId:'district-greenhouse-flow'},
 {id:'greenhouse-light',activity:'greenhouse',control:'light',deck:'command',room:'conservatory',x:-760,y:660,solidId:'district-greenhouse-light'},
 {id:'greenhouse-nutrients',activity:'greenhouse',control:'nutrients',deck:'command',room:'conservatory',x:-590,y:660,solidId:'district-greenhouse-nutrients'},
 {id:'cargo-align',activity:'cargo',deck:'engineering',room:'cargo-foundry',x:-890,y:670,solidId:'district-cargo-align'},
 {id:'stellar-select',activity:'stellar',deck:'command',room:'stellar-lounge',x:680,y:400,solidId:'district-stellar-select'},
 {id:'crew-ready',activity:'crew',deck:'operations',room:'crew-ready-room',x:-850,y:-530,solidId:'district-crew-ready'}
];
function at(id,extra={}){
 const a=anchors.find(a=>a.id===id);
 return {active:true,deck:a.deck,worldId:10,canonical:{kind:'none'},player:{x:a.x,y:a.y-60,jumpHeight:0,flight:0,carry:null},canSee:()=>true,...extra};
}
function step(api,view,seconds=.2){for(let remaining=seconds;remaining>1e-9;){const dt=Math.min(.05,remaining);api.update(dt,view);remaining-=dt;}}
function setAt(view,id){const a=anchors.find(a=>a.id===id);view.deck=a.deck;view.player.x=a.x;view.player.y=a.y-60;}
function completeGarden(api,view){
 for(const id of ['greenhouse-flow','greenhouse-light','greenhouse-nutrients']){
  setAt(view,id);step(api,view);assert(api.activate(view).accepted);
 }
}
let passed=0;
function test(name,fn){fn();passed++;console.log('PASS',name);}
test('anchor registry validates identity and preserves collider contract',()=>{
 assert.throws(()=>createShipActivities([anchors[0],anchors[0]]),/duplicate/);
 assert.throws(()=>createShipActivities([{...anchors[0],control:'invented'}]),/greenhouse/);
 const api=createShipActivities(anchors),view=at('greenhouse-flow');
 let seen=null;view.canSee=a=>(seen=a,true);
 assert.equal(api.context(view).activityAnchorId,'greenhouse-flow');
 assert.equal(seen.colliderId,'district-greenhouse-flow');
 const copy=api.anchors();copy[0].x=999;
 assert.equal(api.anchors()[0].x,-930);
});
test('greenhouse requires distinct controls in the stated order',()=>{
 const api=createShipActivities(anchors),view=at('greenhouse-nutrients');
 assert.equal(api.activate(view).event,'greenhouse-hint');
 assert.equal(api.snapshot().greenhouse.progress,0);
 setAt(view,'greenhouse-flow');step(api,view);
 assert.equal(api.activate(view).event,'greenhouse-step');
 assert.equal(api.snapshot().greenhouse.progress,1);
 step(api,view);assert.equal(api.activate(view).event,null);
 assert.equal(api.snapshot().greenhouse.progress,1);
 setAt(view,'greenhouse-light');step(api,view);api.activate(view);
 setAt(view,'greenhouse-nutrients');step(api,view);
 assert.equal(api.activate(view).event,'greenhouse-complete');
 step(api,view);api.activate(view);
 assert.equal(api.snapshot().greenhouse.completed,true);
 assert.equal(api.snapshot().events.greenhouseComplete,1);
});
test('cargo timing challenge has miss, retry and exactly-once success',()=>{
 const api=createShipActivities(anchors),view=at('cargo-align');
 assert.equal(api.activate(view).event,'cargo-start');
 assert.equal(api.activate(view).accepted,false);
 assert.equal(api.snapshot().events.cargoStarts,1);
 step(api,view,.35);assert.equal(api.activate(view).event,'cargo-miss');
 assert.equal(api.snapshot().cargo.phase,'retry');
 step(api,view,.2);assert.equal(api.activate(view).event,'cargo-start');
 step(api,view,.9);
 assert(api.snapshot().cargo.cursor>=.34&&api.snapshot().cargo.cursor<=.66);
 assert.equal(api.activate(view).event,'cargo-complete');
 step(api,view,.3);api.activate(view);
 assert.deepEqual(api.snapshot().events,{greenhouseComplete:0,cargoStarts:2,cargoMisses:1,cargoComplete:1,stellarSelections:0,crewTalks:0});
});
test('paused, hidden and portrait states neither advance nor accept actions',()=>{
 const api=createShipActivities(anchors),view=at('cargo-align');
 api.activate(view);step(api,view,.5);
 for(const flag of ['paused','hidden','portrait','suspended']){
  const before=api.snapshot();view[flag]=true;
  step(api,view,2);assert.equal(api.context(view),null);assert.equal(api.activate(view).handled,false);
  assert.equal(api.snapshot().clock,before.clock);
  assert.equal(api.snapshot().cargo.cursor,before.cargo.cursor);
  view[flag]=false;
 }
 step(api,view,.2);assert(api.snapshot().cargo.elapsed>.5);
});
test('canonical locked contexts, carry, air, range and obstruction retain priority',()=>{
 const api=createShipActivities(anchors),view=at('greenhouse-flow');
 for(const kind of ['station','gate','transit','carry','training']){
  view.canonical={kind,available:false};assert.equal(api.context(view),null);assert.equal(api.activate(view).handled,false);
 }
 view.canonical={kind:'none'};
 for(const change of [{carry:{}},{jumpHeight:4},{flight:1},{grounded:false},{x:-1030}]){
  const old={...view.player};Object.assign(view.player,change);
  assert.equal(api.context(view),null);assert.equal(api.activate(view).handled,false);view.player=old;
 }
 view.canSee=()=>false;
 assert.equal(api.context(view),null);assert.equal(api.activate(view).handled,false);
 assert.deepEqual(api.labels(view),[]);
 assert.equal(api.snapshot().greenhouse.progress,0);
});
test('release revalidates moved and stale activity contexts',()=>{
 const api=createShipActivities(anchors),view=at('greenhouse-flow');
 const expected=api.context(view);
 view.player.x-=120;assert.equal(api.activate(view,expected).accepted,false);
 setAt(view,'greenhouse-light');assert.equal(api.activate(view,expected).accepted,false);
 setAt(view,'greenhouse-flow');view.worldId++;
 assert.equal(api.activate(view,expected).accepted,false);
 assert.equal(api.snapshot().greenhouse.progress,0);
});
test('cargo walk-away cancellation is single and leaves movement state untouched',()=>{
 const api=createShipActivities(anchors),view=at('cargo-align');
 api.activate(view);step(api,view,.4);view.player.x-=151;
 const before={...view.player};
 assert.equal(api.update(.05,view).event,'cargo-cancelled');
 assert.equal(api.update(.05,view),null);
 assert.equal(api.snapshot().cargo.phase,'idle');
 assert.deepEqual(view.player,before);
});
test('completed state survives same-visit walking but resets on world transitions',()=>{
 for(const transition of ['deck','world','inactive','training','transit']){
  const api=createShipActivities(anchors),view=at('greenhouse-flow');completeGarden(api,view);
  view.player.x=0;view.player.y=0;step(api,view,.5);
  assert.equal(api.snapshot().greenhouse.completed,true);
  if(transition==='deck')view.deck='operations';
  else if(transition==='world')view.worldId++;
  else if(transition==='inactive')view.active=false;
  else view[transition]=true;
  api.update(.05,view);
  assert.equal(api.snapshot().greenhouse.progress,0);
  assert.equal(api.snapshot().events.greenhouseComplete,0);
 }
});
test('stellar selector cycles three visibly different targets with no extra grants',()=>{
 const api=createShipActivities(anchors),view=at('stellar-select'),targets=new Set();
 for(let i=0;i<3;i++){step(api,view);assert.equal(api.activate(view).event,'stellar-selected');targets.add(api.visualState().stellar.target);}
 assert.equal(targets.size,3);assert.equal(api.visualState().stellar.variant,0);
 assert.equal(api.snapshot().events.stellarSelections,3);
 assert.equal(api.snapshot().events.cargoComplete,0);
});
test('crew has concise optional responses without a blocking mode',()=>{
 const api=createShipActivities(anchors),view=at('crew-ready'),messages=new Set();
 for(let i=0;i<3;i++){step(api,view);const r=api.activate(view);assert.equal(r.event,'crew-response');assert(r.message.length<90);messages.add(r.message);}
 assert.equal(messages.size,3);assert.equal(api.snapshot().crew.talks,3);
 assert.equal(api.context(view).available,true);
});
test('identical configuration is idempotent and snapshots cannot mutate runtime state',()=>{
 const api=createShipActivities(anchors),view=at('greenhouse-flow');api.activate(view);
 const before=api.snapshot();api.configure(JSON.parse(JSON.stringify(anchors)));
 assert.equal(api.snapshot().greenhouse.progress,1);assert.equal(api.snapshot().visitId,before.visitId);
 const snapshot=api.snapshot();snapshot.greenhouse.progress=999;snapshot.events.cargoComplete=999;
 assert.equal(api.snapshot().greenhouse.progress,1);assert.equal(api.snapshot().events.cargoComplete,0);
 api.reset('reload');assert.equal(api.snapshot().greenhouse.progress,0);
});
test('activity calls do not mutate supplied player, progression, or save-bearing state',()=>{
 const api=createShipActivities(anchors),view=at('greenhouse-flow');
 view.player=Object.freeze(view.player);view.progression=Object.freeze({xp:90,fragments:71,hero:0,ranks:[1,0]});
 const before=JSON.stringify(view);
 Object.freeze(view.canonical);Object.freeze(view);
 api.context(view);api.activate(view);api.update(.05,view);api.labels(view);api.visualState();api.snapshot();
 assert.equal(JSON.stringify(view),before);
});
console.log(JSON.stringify({suite:'ship-activities',passed,total:12,scope:'pure activity state and adapter contract; no browser or rendered acceptance'},null,2));
