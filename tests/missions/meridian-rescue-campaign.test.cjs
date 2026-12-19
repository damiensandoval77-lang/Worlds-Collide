const test=require('node:test'),assert=require('node:assert/strict');
const {createHarness}=require('./campaign-harness.cjs');
const key='worlds-collide-v9-checkpoint';
const ids=['east-crossing','east-transfer'];
const payload=rescued=>({id:'meridian-rescue',version:1,rescued});
const cp=(rescued,phase='task')=>({stage:0,phase,x:0,y:60,...(rescued===undefined?{}:{missionObjective:payload(rescued)})});
const place=(api,id)=>{const group=api.snapshot().objective.groups.find(group=>group.id===id);api.place(group.x,group.y+45);};
const living=state=>state.enemies.filter(enemy=>enemy.hp>0);

test('canonical Chapter 1 supports either rescue order, with one transition and the original two reinforcements',()=>{
 for(const order of [ids,[...ids].reverse()]){
  const {api,storage}=createHarness();const fresh=api.task();
  assert.equal(fresh.stage,0);assert.equal(fresh.phase,'task');assert.equal(fresh.opening,3);
  const savedCampaign=JSON.stringify(fresh.save),writes=storage.writes.length;
  place(api,order[0]);assert.equal(api.snapshot().context.kind,'mission-rescue');
  const partial=api.use();assert.equal(partial.objective.count,1);assert.equal(partial.phase,'task');
  assert.equal(storage.writes.length,writes+1,'One complete partial checkpoint write');
  assert.deepEqual(JSON.parse(storage.writes.at(-1).value).missionObjective,payload([order[0]]));
  api.use();assert.equal(api.snapshot().objective.count,1,'Repeated original-site Use cannot bypass the other group');
  assert.equal(api.snapshot().phase,'task');
  if(api.snapshot().player.carry)api.use(); // The explicit vehicle fallback remains available to Faultline.
  place(api,order[1]);const finished=api.use();
  assert.equal(finished.phase,'fight2');assert.equal(finished.transitions,1);assert.equal(living(finished).length,2);
  assert.equal(Object.hasOwn(finished.checkpoint,'missionObjective'),false);
  assert.equal(finished.message,'Null Regent reinforcements incoming!');
  api.use();api.completeAgain();assert.equal(api.snapshot().transitions,1);assert.equal(living(api.snapshot()).length,2);
  assert.equal(JSON.stringify(api.snapshot().save),savedCampaign,'Rescue grants no campaign fragments, unlocks or completion');
 }
});

test('successful 1/2 checkpoint survives canonical death retry, hub resume and a fresh engine reload',()=>{
 const {api,storage}=createHarness();api.task();place(api,ids[0]);api.use();
 assert.equal(api.retry().objective.count,1);
 assert.equal(api.hub().checkpoint.missionObjective.rescued.length,1);
 assert.equal(api.restore().objective.count,1);
 const reloaded=createHarness(new Map(storage.durable));assert.equal(reloaded.api.restore().objective.count,1);
 assert.equal(reloaded.api.snapshot().phase,'task');
 place(reloaded.api,ids[1]);assert.equal(reloaded.api.use().phase,'fight2');
});

test('old task and every malformed extension recover to 0/2 without changing base phase validation',()=>{
 const malformed=[undefined,null,{},[],{id:'wrong',version:1,rescued:ids},{id:'meridian-rescue',version:'1',rescued:ids},
  {id:'meridian-rescue',version:2,rescued:ids},{id:'meridian-rescue',version:1,rescued:'east-crossing'},payload(['east-crossing',null])];
 for(const value of malformed){
  const saved={stage:0,phase:'task',x:40,y:60};if(value!==undefined)saved.missionObjective=value;
  const {api}=createHarness(new Map([[key,JSON.stringify(saved)]]));const state=api.restore();
  assert.equal(state.phase,'task');assert.equal(state.objective.count,0);assert.equal(state.transitions,0);
 }
 for(const invalid of [{stage:-1,phase:'task',x:0,y:60},{stage:1,phase:'task',x:0,y:60},{stage:0,phase:'bad',x:0,y:60},{stage:0,phase:'task',x:'0',y:60}]){
  const {api}=createHarness(new Map([[key,JSON.stringify(invalid)]]));assert.equal(api.snapshot().checkpoint,null);
 }
});

test('valid 2/2 task restoration calls canonical completion once after reconstruction, never spawning four enemies',()=>{
 for(const rescued of [ids,[ids[1],ids[0],ids[0],'unknown']]){
  const {api}=createHarness(new Map([[key,JSON.stringify(cp(rescued))]]));
  const restored=api.restore();assert.equal(restored.phase,'fight2');assert.equal(restored.transitions,1);
  assert.equal(living(restored).length,2);assert.equal(restored.checkpoint.phase,'fight2');
  api.completeAgain();api.use();assert.equal(api.snapshot().transitions,1);assert.equal(living(api.snapshot()).length,2);
 }
});

test('old and extended later-phase checkpoints retain their canonical encounters without replaying rescue',()=>{
 for(const phase of ['fight2','relay','boss'])for(const rescued of [undefined,ids]){
  const {api}=createHarness(new Map([[key,JSON.stringify(cp(rescued,phase))]]));const state=api.restore();
  assert.equal(state.phase,phase);assert.equal(state.objective.active,false);assert.equal(state.transitions,0);
  assert.equal(living(state).length,phase==='fight2'?2:phase==='boss'?1:0);
 }
});

test('a failed first-rescue write retains in-session and retry progress while reload receives the last durable 0/2 snapshot',()=>{
 const {api,storage}=createHarness();api.task();const before=storage.durable.get(key),writes=storage.writes.length;
 storage.fail=true;place(api,ids[0]);const partial=api.use();
 assert.equal(partial.objective.count,1);assert.equal(partial.checkpoint.missionObjective.rescued.length,1);assert.equal(partial.storageOK,false);
 assert.equal(storage.writes.length,writes+1);assert.equal(storage.durable.get(key),before);
 assert.equal(api.retry().objective.count,1,'The in-memory checkpoint is available to same-session retry');
 const reloaded=createHarness(new Map(storage.durable));assert.equal(reloaded.api.restore().objective.count,0,'Reload cannot invent a successful write');
 storage.fail=false;place(api,ids[1]);const finished=api.use();assert.equal(finished.phase,'fight2');assert.equal(finished.storageOK,false,'Saving failure stays sticky');
});

test('carry/throw wins, while the entire task owns rescued-site handling and preserves Faultline vehicle fallback',()=>{
 const {api}=createHarness();api.task();place(api,ids[0]);api.set({carry:{type:'car'}});
 assert.equal(api.snapshot().context.kind,'throw');assert.equal(api.use().objective.count,0);assert.equal(api.snapshot().player.carry,null);
 api.set({car:{x:440,y:45,hp:2,type:'car'}});
 assert.equal(api.snapshot().context.kind,'mission-rescue');assert.equal(api.use().objective.count,1,'An eligible group has priority over an uncarried nearby car');
 assert.equal(api.snapshot().context.kind,'vehicle');assert(api.use().player.carry);assert.equal(api.snapshot().phase,'task');
 api.use();api.place(600,600);assert.equal(api.snapshot().context.available,false);assert.equal(api.use().phase,'task');
});

test('execution revalidates range, sight and intent, and a blocked source site cannot use the legacy rescue branch',()=>{
 const {api}=createHarness();api.task();place(api,ids[0]);const key=api.snapshot().context.intentKey;
 api.place(440,100);assert.equal(api.directUse(key).accepted,false);assert.equal(api.snapshot().objective.count,0);
 place(api,ids[1]);assert.equal(api.directUse(key).accepted,false);
 place(api,ids[0]);api.set({wall:{x:420,y:15,w:40,d:10,h:70}});
 assert.notEqual(api.snapshot().context.kind,'mission-rescue');assert.equal(api.directUse(key).accepted,false);api.use();
 assert.equal(api.snapshot().phase,'task');assert.equal(api.snapshot().objective.count,0);
});

test('paused direct activation cannot progress; hero change preserves state and explicit replay clears it',()=>{
 const {api}=createHarness();api.task();place(api,ids[0]);api.set({paused:true});assert.equal(api.directUse().accepted,false);
 api.use();assert.equal(api.switchHero(5).objective.count,1);
 const replay=api.start();assert.equal(replay.phase,'fight');assert.equal(replay.objective.count,0);assert.equal(replay.checkpoint,null);
});

test('all six actual seeded-map ground grids reach both groups, relay and boss with player-radius clearance',()=>{
 for(let hero=0;hero<6;hero++){
  const {api}=createHarness();api.task(hero);
  for(const target of [...api.snapshot().objective.groups,{id:'relay',x:0,y:-180},{id:'boss',x:0,y:-230}]){
   const path=api.reach(target);assert(path&&path.length>1,'Hero '+hero+' reaches '+target.id+' on the actual map');
  }
 }
});

test('state-driven world geometry, labels, HUD, prompts and minimap data agree before and after one rescue',()=>{
 const {api}=createHarness();api.task();place(api,ids[0]);const before=api.draw();
 assert.equal(before.hud,'Rescue the civilian groups · 0/2');assert.equal(before.prompt,'USE · FREE CIVILIANS');
 assert.equal(before.markers.length,2);assert(before.geometry.some(item=>item.kind==='label'&&item.args[1]==='TRANSFER STOP · CIVILIANS'));
 api.use();api.advance(.1);const after=api.draw();
 assert.equal(after.hud,'Rescue the civilian groups · 1/2');assert.equal(after.markers.filter(group=>group.rescued).length,1);
 assert(after.geometry.some(item=>item.kind==='label'&&item.args[1]==='EAST CROSSING · SAFE'));
 assert(after.geometry.filter(item=>item.kind==='ellipsoid').length<before.geometry.filter(item=>item.kind==='ellipsoid').length);
});

test('canonical reinforcement, relay, boss and finish continue after the rescue without an extra mission award',()=>{
 const {api}=createHarness();api.task();for(const id of ids){place(api,id);api.use();}
 assert.equal(api.defeat().phase,'relay');api.place(0,-125);assert.equal(api.use().phase,'boss');
 const finished=api.defeat();assert.equal(finished.phase,'complete');assert.deepEqual(finished.save.completed,[0]);assert.equal(finished.save.unlocked,2);
 assert.equal(finished.checkpoint,null);assert.equal(finished.transitions,1);
});
