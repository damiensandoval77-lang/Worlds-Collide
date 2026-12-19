'use strict';
const assert=require('node:assert/strict');
const {createServiceDiagnostic,ANCHOR,ARM_BOUNDS,DURATION,TIMING_EPSILON}=require('../../features/spaceship/service-diagnostic.js');
function state(extra={}){return {active:true,deck:'engineering',worldId:'engineering:7',transit:false,training:false,canonical:{kind:'none'},player:{x:-230,y:-285,grounded:true,jumpHeight:0,flight:0,carry:false},canSee:()=>true,...extra};}
function step(api,view,seconds,dt=1/60){const events=[];for(let left=seconds;left>1e-11;){const n=Math.min(dt,left),event=api.update(n,view);if(event)events.push(event);left-=n;}return events;}
let passed=0;
function test(name,fn){fn();passed++;console.log('PASS',name);}
test('existing technician identity, target-only collider and fixed use boundary',()=>{
 const api=createServiceDiagnostic(),view=state();let target;
 view.canSee=a=>(target=a,true);
 assert.equal(api.context(view).activityAnchorId,'drone-service-technician');assert.equal(target.colliderId,'working-crew-0');
 assert.equal(api.context(view).prompt,'DRAG TO VIEW ARM · DIAGNOSE');assert.equal(api.context(view).label,'DIAGNOSE');
 assert.deepEqual([target.x,target.y,target.height,target.radius],[-286,-285,60,72]);
 assert(Object.isFrozen(api.anchor()));assert(Object.isFrozen(api.anchor().approach));
 view.player.x=ANCHOR.x+72;assert.equal(api.context(view).available,true);
 view.player.x+=.0001;assert.equal(api.context(view),null);assert.equal(api.activate(view).accepted,false);
});
test('grounding, carry, range and obstruction fail closed at start',()=>{
 for(const patch of [{grounded:false},{grounded:undefined},{jumpHeight:4},{flight:1},{carry:true},{x:NaN},{y:Infinity}]){
  const api=createServiceDiagnostic(),view=state();Object.assign(view.player,patch);
  assert.equal(api.context(view),null);assert.equal(api.activate(view).accepted,false);assert.equal(api.snapshot().events.starts,0);
 }
 for(const sight of [undefined,()=>false,()=>undefined]){const api=createServiceDiagnostic(),view=state({canSee:sight});assert.equal(api.context(view),null);assert.equal(api.activate(view).accepted,false);}
});
test('only canonical kind:none allows the service fallback',()=>{
 for(const kind of ['station','gate','transit','throw','vehicle','relay','decoding','destroy','rescue','ship-activity']){
  const api=createServiceDiagnostic(),view=state({canonical:{kind,available:false}});
  assert.equal(api.context(view),null);assert.equal(api.activate(view).handled,false);assert.equal(api.snapshot().phase,'idle');
 }
 const api=createServiceDiagnostic();assert.equal(api.context(state({canonical:undefined})),null);
});
test('one accepted activation starts exactly one simulation cycle',()=>{
 const api=createServiceDiagnostic(),view=state(),expected=api.context(view);
 const result=api.activate(view,expected);assert.equal(result.event,'service-start');assert.equal(result.accepted,true);assert(result.message.length<90);
 assert.equal(api.snapshot().elapsed,0);assert.equal(api.context(view).available,false);
 for(let n=0;n<10;n++){assert.equal(api.activate(view,expected).accepted,false);api.context(view);api.labels(view);}
 assert.deepEqual(api.snapshot().events,{starts:1,completions:0,cancellations:0});
});
test('completion occurs once at three simulation seconds, without early rounding',()=>{
 for(const dt of [1/30,1/60,1/120]){
  const api=createServiceDiagnostic(),view=state();api.activate(view);
  const events=step(api,view,DURATION-.00001,dt);assert.equal(events.length,0);assert.equal(api.snapshot().phase,'running');
  assert.equal(api.update(.00001,view).event,'service-complete');assert.equal(api.snapshot().elapsed,3);
  assert.equal(api.snapshot().events.completions,1);assert.equal(step(api,view,1,dt).length,0);assert.equal(api.activate(view).accepted,false);
 }
 assert(TIMING_EPSILON<=1e-9);
});
test('oversized, invalid or negative ticks cannot skip or reverse the cycle',()=>{
 const api=createServiceDiagnostic(),view=state();api.activate(view);
 for(const dt of [NaN,Infinity,-1,0,undefined])api.update(dt,view);
 assert.equal(api.snapshot().elapsed,0);
 api.update(1000,view);assert.equal(api.snapshot().elapsed,.1);assert.equal(api.snapshot().phase,'running');
});
test('pause, hidden-page, portrait and suspension freeze elapsed and pose',()=>{
 for(const flag of ['paused','hidden','portrait','suspended']){
  const api=createServiceDiagnostic(),view=state();api.activate(view);step(api,view,.6);
  const before=api.snapshot();view[flag]=true;step(api,view,10);
  assert.equal(api.context(view),null);assert.equal(api.activate(view).accepted,false);assert.deepEqual(api.labels(view),[]);
  assert.equal(api.snapshot().elapsed,before.elapsed);assert.deepEqual(api.snapshot().visual,before.visual);
  view[flag]=false;step(api,view,.1);assert(api.snapshot().elapsed>before.elapsed);assert.equal(api.snapshot().events.starts,1);
 }
});
test('grounding is only a start condition; ordinary jump or attack does not cancel service',()=>{
 const api=createServiceDiagnostic(),view=state();api.activate(view);
 Object.assign(view.player,{grounded:false,jumpHeight:50,flight:1,attack:.3});
 step(api,view,3);assert.equal(api.snapshot().phase,'complete');assert.equal(api.snapshot().events.completions,1);
});
test('running cancellation is strictly outside 140 and emits once',()=>{
 const api=createServiceDiagnostic(),view=state();api.activate(view);step(api,view,.4);
 view.player.x=ANCHOR.x+140;assert.equal(api.update(.05,view),null);assert.equal(api.snapshot().phase,'running');
 view.player.x+=.0001;assert.equal(api.update(.05,view).event,'service-cancelled');
 assert.equal(api.snapshot().phase,'idle');assert.equal(api.snapshot().elapsed,0);assert.equal(api.snapshot().visual.override,false);
 assert.equal(api.update(.05,view),null);assert.equal(api.snapshot().events.cancellations,1);
 view.player.x=-230;assert.equal(api.context(view).available,true);assert.equal(api.snapshot().events.starts,1);
 assert.equal(api.activate(view).event,'service-start');assert.equal(api.snapshot().events.starts,2);
});
test('a missing player cancels a running cycle instead of completing remotely',()=>{
 const api=createServiceDiagnostic(),view=state();api.activate(view);view.player=null;
 assert.equal(api.update(.05,view).event,'service-cancelled');assert.equal(api.snapshot().elapsed,0);
});
test('completed walk-away and return is retained for the same engineering visit',()=>{
 const api=createServiceDiagnostic(),view=state();api.activate(view);step(api,view,3);
 view.player.x=600;view.player.y=300;step(api,view,10);assert.equal(api.context(view),null);
 view.player.x=-230;view.player.y=-285;assert.equal(api.context(view).available,false);assert.equal(api.snapshot().phase,'complete');
 assert.equal(api.activate(view).accepted,false);assert.equal(api.snapshot().events.completions,1);
});
test('transit, decks, hub exit, training and rebuild invalidate both state and pressed context',()=>{
 for(const change of [{transit:true},{deck:'operations'},{active:false},{training:true},{worldId:'engineering:8'},{worldId:null}]){
  const api=createServiceDiagnostic(),view=state(),expected=api.context(view);api.activate(view);step(api,view,.3);
  Object.assign(view,change);api.observe(view);assert.equal(api.snapshot().phase,'idle');assert.equal(api.snapshot().visual.override,false);
  Object.assign(view,state());assert.equal(api.activate(view,expected).accepted,false);assert.equal(api.snapshot().events.starts,0);
  assert.equal(api.activate(view,api.context(view)).accepted,true);
 }
});
test('a reset observed during a context read still enforces grounding for the new idle visit',()=>{
 const api=createServiceDiagnostic(),view=state();api.activate(view);view.worldId='engineering:9';view.player.grounded=false;
 assert.equal(api.context(view),null);assert.equal(api.snapshot().phase,'idle');assert.equal(api.activate(view).accepted,false);
});
test('same-world roster pause and hero switching do not duplicate lifecycle events',()=>{
 const api=createServiceDiagnostic(),view=state();api.activate(view);step(api,view,1);
 view.paused=true;view.player.hero=5;api.context(view);step(api,view,2);assert.equal(api.snapshot().phase,'running');
 view.paused=false;step(api,view,2);assert.equal(api.snapshot().phase,'complete');
 assert.deepEqual(api.snapshot().events,{starts:1,completions:1,cancellations:0});
});
test('old v0.29 activities and wrong provider identities cannot start the diagnostic',()=>{
 const api=createServiceDiagnostic(),view=state(),current=api.context(view);
 for(const expected of [{...current,activityAnchorId:'cargo-align'},{...current,activityAnchorId:'greenhouse-flow'},{...current,kind:'station'},{...current,activityVisit:current.activityVisit-1}])assert.equal(api.activate(view,expected).accepted,false);
 assert.equal(api.snapshot().events.starts,0);
 view.player.x+=100;assert.equal(api.activate(view,current).accepted,false);
 view.player.x=-230;view.player.grounded=false;assert.equal(api.activate(view,current).accepted,false);
});
test('visual endpoints and all existing arm radii fit the unchanged authoritative volume',()=>{
 const api=createServiceDiagnostic(),view=state();api.activate(view);
 const ref=api.visualState(),elbow=ref.elbow,end=ref.end;
 const within=(point,r)=>{
  for(const [axis,min,max] of [[0,'xmin','xmax'],[1,'ymin','ymax'],[2,'zmin','zmax']])assert(point[axis]-r>=ARM_BOUNDS[min]-1e-9&&point[axis]+r<=ARM_BOUNDS[max]+1e-9,JSON.stringify({point,r,axis}));
 };
 let minY=Infinity,maxY=-Infinity;
 for(let n=0;n<=360;n++){
  const v=api.visualState();assert.strictEqual(v,ref);assert.strictEqual(v.elbow,elbow);assert.strictEqual(v.end,end);
  within([-270,21,-155],5);within(v.elbow,7);within(v.end,4);
  for(const sign of [-1,1]){within([v.end[0]+sign*v.clawSpan,v.end[1],v.end[2]],1.7);within([v.end[0]+sign*v.clawSpan*.75,v.end[1]-9,v.end[2]],1.3);}
  minY=Math.min(minY,v.elbow[1]);maxY=Math.max(maxY,v.elbow[1]);api.update(1/120,view);
 }
 assert(maxY-minY>11,'Diagnostic has a deliberate excursion distinct from the old eight-unit idle range');
 assert.equal(api.snapshot().phase,'complete');const complete=JSON.stringify(api.visualState());step(api,view,3);assert.equal(JSON.stringify(api.visualState()),complete);
});
test('snapshot copies are isolated and a new instance starts idle after reload',()=>{
 const api=createServiceDiagnostic(),view=state();api.activate(view);step(api,view,.5);
 const copy=api.snapshot();copy.events.starts=999;copy.visual.elbow[0]=999;copy.anchor.approach.x=999;
 assert.equal(api.snapshot().events.starts,1);assert.notEqual(api.visualState().elbow[0],999);assert.equal(api.anchor().approach.x,-230);
 const reloaded=createServiceDiagnostic();assert.equal(reloaded.snapshot().phase,'idle');assert.equal(reloaded.snapshot().events.starts,0);
});
test('no activity mutation reaches caller-owned gameplay, progress or save fields',()=>{
 const api=createServiceDiagnostic(),view=state();view.player=Object.freeze(view.player);view.canonical=Object.freeze(view.canonical);
 view.progression=Object.freeze({hero:0,hp:240,energy:100,xp:90,shards:15,ranks:Object.freeze([1,0]),loadout:Object.freeze(['faultstep'])});
 const before=JSON.stringify(view);Object.freeze(view);api.context(view);api.activate(view);step(api,view,3);api.labels(view);api.visualState();api.snapshot();assert.equal(JSON.stringify(view),before);
});
console.log(JSON.stringify({suite:'service-diagnostic',passed,total:18,scope:'Pure lifecycle, interaction contract and bounded existing-arm pose. Actual browser routing, input, rendering and save comparisons require the integrated verifier.'},null,2));
