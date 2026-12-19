const test=require('node:test'),assert=require('node:assert/strict');
const {OBJECTIVE_ID,VERSION,GROUPS,normalize,createMeridianRescue}=require('../../features/missions/meridian-rescue.js');
const payload=rescued=>({id:OBJECTIVE_ID,version:VERSION,rescued});
const checkpoint=rescued=>({stage:0,phase:'task',x:0,y:60,missionObjective:payload(rescued)});
const view=(id=GROUPS[0].id,extra={})=>({stage:0,phase:'task',player:{...GROUPS.find(group=>group.id===id)},canSee:()=>true,...extra});

test('old, wrong and malformed payloads safely normalize to zero; known strings are bounded and deduplicated',()=>{
 for(const value of [undefined,null,[],{},'bad',payload(null),payload('east-crossing'),payload(['east-crossing',null]),
  {...payload(['east-crossing']),id:'different'}, {...payload(['east-crossing']),version:'1'}, {...payload(['east-crossing']),version:2}])assert.deepEqual(normalize(value),[]);
 assert.deepEqual(normalize(payload(['unknown','east-transfer','east-crossing','east-transfer'])),['east-crossing','east-transfer']);
 assert.deepEqual(normalize(payload(['unknown'])),[]);
});

test('either order requires two distinct groups and consumes one completion claim',()=>{
 for(const order of [GROUPS,[...GROUPS].reverse()]){
  const rescue=createMeridianRescue();rescue.begin(view());
  assert.equal(rescue.objectiveText(view()),'Rescue the civilian groups · 0/2');
  const first=rescue.activate(view(order[0].id));
  assert.equal(first.count,1);assert.equal(first.complete,false);
  assert.equal(rescue.activate(view(order[0].id)).accepted,false);
  assert.equal(rescue.claimCompletion(view()),false);
  assert.equal(rescue.objectiveText(view()),'Rescue the civilian groups · 1/2');
  assert.equal(rescue.activate(view(order[1].id)).complete,true);
  assert.equal(rescue.claimCompletion(view()),true);
  assert.equal(rescue.claimCompletion(view()),false);
  assert.equal(rescue.context(view(order[1].id)),null);
 }
});

test('context and activation share range, sight, stage, phase, carry and training eligibility',()=>{
 const rescue=createMeridianRescue();rescue.begin(view());
 const denied=[{stage:1},{phase:'fight2'},{training:true},{canSee:()=>false},{canSee:null},
  {player:{x:440,y:85}},{player:{x:NaN,y:0}},{player:{x:440,y:0,carry:{}}}];
 for(const change of denied){assert.equal(rescue.context(view(undefined,change)),null);assert.equal(rescue.activate(view(undefined,change)).accepted,false);}
 const near=view(undefined,{player:{x:440,y:84.999}});
 assert.equal(rescue.context(near).groupId,'east-crossing');
 assert.equal(rescue.activate(near).groupId,'east-crossing');
});

test('stale group and reset-generation intents do not rescue the current eligible group',()=>{
 const rescue=createMeridianRescue();rescue.begin(view());
 const first=rescue.context(view()).intentKey;
 assert.equal(rescue.activate(view('east-transfer'),first).reason,'changed-intent');
 rescue.reset();rescue.begin(view());
 assert.notEqual(rescue.context(view()).intentKey,first);
 assert.equal(rescue.activate(view(),first).accepted,false);
 assert.equal(rescue.snapshot().count,0);
});

test('pause, hidden and portrait states do not mutate progress',()=>{
 const rescue=createMeridianRescue();rescue.begin(view());
 for(const key of ['paused','hidden','portrait'])assert.equal(rescue.activate(view(undefined,{[key]:true})).accepted,false);
 assert.equal(rescue.snapshot().count,0);
});

test('one complete checkpoint object carries only a normalized optional task extension',()=>{
 const rescue=createMeridianRescue();rescue.begin(view());rescue.activate(view());
 const base={stage:0,phase:'task',x:410,y:0};
 const complete=rescue.checkpoint(base,view());
 assert.deepEqual(complete,{...base,missionObjective:payload(['east-crossing'])});
 assert.equal(Object.hasOwn(base,'missionObjective'),false);
 assert.deepEqual(rescue.checkpoint({...complete,phase:'fight2'},view(undefined,{phase:'fight2'})),{...base,phase:'fight2'});
 assert.deepEqual(rescue.checkpoint({...complete,stage:1},view(undefined,{stage:1})),{...base,stage:1});
 complete.missionObjective.rescued.length=0;
 assert.equal(rescue.snapshot().count,1);
});

test('old task resets safely, 1/2 restores, and a valid 2/2 task has one completion claim',()=>{
 const rescue=createMeridianRescue();
 rescue.restore({stage:0,phase:'task',x:0,y:60},view());assert.equal(rescue.snapshot().count,0);
 rescue.restore(checkpoint(['east-transfer']),view());assert.deepEqual(rescue.snapshot().rescued,['east-transfer']);
 rescue.begin(view());assert.equal(rescue.snapshot().count,1,'A repeated begin notification cannot erase partial progress');
 rescue.restore(checkpoint(['east-transfer','east-crossing']),view());
 assert.equal(rescue.claimCompletion(view()),true);assert.equal(rescue.claimCompletion(view()),false);
});

test('later phases and other chapters ignore rescue payload and cannot issue completion',()=>{
 for(const change of [{stage:1},{phase:'fight2'},{phase:'relay'},{phase:'boss'}]){
  const rescue=createMeridianRescue();rescue.restore({...checkpoint(GROUPS.map(group=>group.id)),...change},view(undefined,change));
  assert.equal(rescue.snapshot().count,0);assert.equal(rescue.claimCompletion(view(undefined,change)),false);
  assert.equal(rescue.objectiveText(view(undefined,change)),null);
 }
});

test('public snapshots cannot mutate authoritative groups or rescued IDs',()=>{
 const rescue=createMeridianRescue();rescue.begin(view());rescue.activate(view());
 const snapshot=rescue.snapshot();snapshot.groups[0].x=0;snapshot.rescued.push('east-transfer');
 assert.equal(rescue.snapshot().groups[0].x,440);assert.equal(rescue.snapshot().count,1);
});
