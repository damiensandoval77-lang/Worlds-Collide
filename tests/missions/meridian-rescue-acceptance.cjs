/* Real campaign routes and pointer ownership. Query staging never substitutes for route input. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const CHECKPOINT='worlds-collide-v9-checkpoint',GROUPS=['east-crossing','east-transfer'];
const living=state=>state.game.enemies.filter(enemy=>enemy.hp>0);
const progressOnly=state=>Object.fromEntries(Object.entries(state.storage).filter(([key])=>key!==CHECKPOINT));

module.exports=async function verifyMeridianRescue({browser,url,prefix='local',report,pass}){
 const evidence={routes:[],states:[],screens:[],views:[],cameraDrags:[],scope:'Real Chapter 1. Canonical hurt resolves fixture waves; all navigation and rescue/relay input uses native keyboard or CDP touch.'};
 for(const mode of ['keyboard','touch']){
  const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:mode==='touch',hasTouch:mode==='touch',serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],keys=new Set(),contacts=new Map();
  const cdp=mode==='touch'?await context.newCDPSession(page):null;
  page.on('pageerror',error=>errors.push(error.message));
  const state=()=>page.evaluate(()=>__wcRPG.mission.snapshot());
  const game=()=>page.evaluate(()=>__wcRPG.snapshot());
  const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
  const step=seconds=>page.evaluate(seconds=>__wcRPG.advance(seconds),seconds);
  const touch=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  const center=async selector=>{const b=await page.locator(selector).boundingBox();assert(b,'Visible '+selector);return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width};};
  const waitOwner=(name,present)=>page.waitForFunction(({name,present})=>(__wcRPG.input()[name]!==null)===present,{name,present},{timeout:5000});
  async function load(resume=false){
   await page.goto(url,{waitUntil:'load',timeout:60000});
   await page.waitForFunction(()=>window.__wcRPG?.mission&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
   await page.evaluate(()=>__wcRPG.freezeClock(true));
   if(resume)await page.locator('#continueCheckpoint').click();else await page.locator('#play').click();
   return state();
  }
  async function reloadCheckpoint(){
   await release();await page.reload({waitUntil:'load',timeout:60000});
   await page.waitForFunction(()=>window.__wcRPG?.mission&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
   await page.evaluate(()=>__wcRPG.freezeClock(true));await page.locator('#continueCheckpoint').click();
   await page.evaluate(()=>__wcRPG.mission.render());return state();
  }
  async function downUse(){
   await run();await page.evaluate(()=>__wcRPG.mission.render());
   if(mode==='keyboard'){await page.keyboard.down('e');keys.add('e');}
   else{const b=await center('#interact'),point={id:14,x:b.x,y:b.y,radiusX:7,radiusY:7,force:1};contacts.set('use',point);await touch('touchStart',point);await waitOwner('interactPointer',true);}
  }
  async function upUse(){
   if(mode==='keyboard'){await page.keyboard.up('e');keys.delete('e');}
   else if(contacts.has('use')){await touch('touchEnd',contacts.get('use'));contacts.delete('use');await waitOwner('interactPointer',false);}
   return state();
  }
  async function use(){await downUse();return upUse();}
  async function move(x,y){
   await run();
   ({x,y}=await page.evaluate(({x,y})=>{if(x||y)__wcRPG.render();const direction=__wcRPG.mission.screenInput(x,y);return {x:Math.round(direction.x),y:Math.round(direction.y)};},{x,y}));
   if(mode==='keyboard'){
    const wanted=new Set([x>0?'d':x<0?'a':null,y>0?'s':y<0?'w':null].filter(Boolean));
    for(const key of ['w','a','s','d'])if(keys.has(key)&&!wanted.has(key)){await page.keyboard.up(key);keys.delete(key);}
    for(const key of wanted)if(!keys.has(key)){await page.keyboard.down(key);keys.add(key);}
   }else{
    const previous=contacts.get('stick');
    if(!x&&!y){if(previous){await touch('touchEnd',previous);contacts.delete('stick');await waitOwner('joyId',false);}}
    else{const b=await center('#stick'),length=Math.hypot(x,y),point={id:11,x:b.x+x/length*b.w*.335,y:b.y+y/length*b.w*.335,radiusX:7,radiusY:7,force:1};await touch(previous?'touchMove':'touchStart',point);contacts.set('stick',point);await waitOwner('joyId',true);}
   }
  }
  async function release(){
   for(const key of keys)await page.keyboard.up(key);keys.clear();
   if(mode==='touch'){
    const held=[...contacts.keys()];for(const point of contacts.values())await touch('touchEnd',point);contacts.clear();
    for(const id of held)if(id==='use')await waitOwner('interactPointer',false);else if(id==='stick')await waitOwner('joyId',false);else if(id==='look')await waitOwner('cameraPointer',false);
   }
  }
  async function setup(hero=1){await release();return page.evaluate(hero=>__wcRPG.mission.setup(hero),hero);}
  async function place(id,keepContacts=false){return page.evaluate(({id,keepContacts})=>__wcRPG.mission.place(id,keepContacts),{id,keepContacts});}
  async function walkAxis(target,axis){
   const before=await game(),sign=Math.sign(target-before.player[axis]);
   if(Math.abs(target-before.player[axis])<2)return;
   await move(axis==='x'?sign:0,axis==='y'?sign:0);
   const result=await page.evaluate(({target,axis,sign})=>{
    let current=__wcRPG.snapshot(),frames=0,ground=true,clear=true;
    const q=current.movement.profile,velocity=axis==='x'?'moveX':'moveY',brakingStep=Math.exp(-q.braking/60);
    const brakingDistance=()=>Math.abs(current.player[velocity])*q.speed/60*brakingStep/(1-brakingStep);
    while((target-current.player[axis])*sign>brakingDistance()+q.speed/120&&frames<720){
     current=__wcRPG.advance(1/60);ground=ground&&Math.abs(current.player.jumpHeight)<1&&!current.player.flight;
     clear=clear&&__wcRPG.mission.walkable();frames++;
    }
    return {game:current,frames,ground,clear};
   },{target,axis,sign});
   assert(result.frames<720,'Actual '+mode+' movement reaches '+axis+'='+target);
   assert(result.ground&&result.clear,'All mandatory navigation remains on clear ground without a hero power');
   await move(0,0);let stopped=await step(.4);
   assert(Math.abs(stopped.player[axis]-target)<13,'Normal braking stays near the planned corner');
   for(let correction=0;Math.abs(stopped.player[axis]-target)>=2&&correction<12;correction++){
    const direction=Math.sign(target-stopped.player[axis]);await move(axis==='x'?direction:0,axis==='y'?direction:0);
    await step(1/60);await move(0,0);stopped=await step(.4);
    assert(await page.evaluate(()=>__wcRPG.mission.walkable()),'Native correction remains on clear campaign ground');
   }
   assert(Math.abs(stopped.player[axis]-target)<2,'Native input settles before the route turns');
  }
  async function walkTo(id){
   const route=await page.evaluate(id=>__wcRPG.mission.pathTo(id),id);
   for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i];
    if(Math.abs(a.x-b.x)>.01)await walkAxis(b.x,'x');
    if(Math.abs(a.y-b.y)>.01)await walkAxis(b.y,'y');
   }
   const arrived=await state();assert(arrived.walkable);assert.equal(arrived.game.player.flight,0);assert(Math.abs(arrived.game.player.jumpHeight)<1);
   return route;
  }
  async function screenshot(label){
   await release();await page.evaluate(()=>__wcRPG.mission.render());
   const file=prefix+'-meridian-'+label+'.png';await page.screenshot({path:file});report.screens.push(file);evidence.screens.push(file);
   const observed=await state();evidence.views.push({label,file,viewport:page.viewportSize(),position:{x:observed.game.player.x,y:observed.game.player.y},camera:observed.camera,phase:observed.game.phase,count:observed.objective.count,prompt:observed.prompt});return observed;
  }
  async function orbit(dx){
   await run();const start=await page.evaluate(()=>{
    const canvas=document.querySelector('#world'),rect=canvas.getBoundingClientRect();
    const overlays=[...document.querySelectorAll('#status,#radar,#zone,#bossHUD,#prompt,#message')].filter(node=>node.getClientRects().length&&(node.id==='radar'||node.textContent.trim())).map(node=>node.getBoundingClientRect());
    for(const y of [.43,.5,.34,.58])for(const x of [.55,.62,.48,.7]){
     const point={x:rect.left+rect.width*x,y:rect.top+rect.height*y};
     if(document.elementFromPoint(point.x,point.y)===canvas&&!overlays.some(r=>point.x>=r.left&&point.x<=r.right&&point.y>=r.top&&point.y<=r.bottom))return point;
    }
    throw Error('No empty canvas area for native mission camera drag.');
   });
   const initial=(await state()).camera.yaw,point={id:15,...start,radiusX:7,radiusY:7,force:1};
   contacts.set('look',point);await touch('touchStart',point);await waitOwner('cameraPointer',true);
   const changed={...point,x:point.x+dx};contacts.set('look',changed);await touch('touchMove',changed);
   await page.waitForFunction(yaw=>Math.abs(__wcRPG.cameraControl().yaw-yaw)>.1,initial,{timeout:5000});
   await touch('touchEnd',changed);contacts.delete('look');await waitOwner('cameraPointer',false);await page.evaluate(()=>__wcRPG.mission.render());
   const after=await state(),delta=Math.atan2(Math.sin(after.camera.yaw-initial),Math.cos(after.camera.yaw-initial));
   assert(Math.abs(delta+dx*.006)<.02,'Native camera drag reaches the same angular change at both phone sizes');
   evidence.cameraDrags.push({viewport:page.viewportSize(),dx,beforeYaw:initial,afterYaw:after.camera.yaw,delta,position:{x:after.game.player.x,y:after.game.player.y}});
  }
  try{
   await load();
   for(let hero=0;hero<6;hero++){
    const fresh=await setup(hero),order=(hero+(mode==='touch'?1:0))%2?[...GROUPS].reverse():GROUPS;
    assert.equal(fresh.metrics.opening,3);assert.equal(fresh.game.stage,0);assert.equal(fresh.game.phase,'task');assert.equal(fresh.game.movement.course,false);
    const paths=[];
    for(let groupIndex=0;groupIndex<2;groupIndex++){
     paths.push(await walkTo(order[groupIndex]));assert.equal((await state()).context.groupId,order[groupIndex]);
     const rescued=await use();assert.equal(rescued.objective.count,groupIndex+1);assert.equal(rescued.game.phase,groupIndex===0?'task':'fight2');
    }
    const reinforced=await state();assert.equal(reinforced.metrics.completeTransitions,1);assert.equal(living(reinforced).length,2);
    await page.evaluate(()=>__wcRPG.mission.defeatWave());paths.push(await walkTo('relay'));await use();assert.equal((await state()).game.phase,'boss');
    paths.push(await walkTo('boss'));const finished=await page.evaluate(()=>__wcRPG.mission.defeatWave());assert.equal(finished.game.phase,'complete');
    assert.equal(finished.metrics.completeTransitions,1);assert.equal(finished.checkpoint,null);
    evidence.routes.push({mode,hero,name:finished.game.name,order,paths,opening:3,reinforcements:2,canonicalCompleteTransitions:1});
   }
   pass('All six heroes take actual '+mode+' ground routes to both Meridian groups, relay and boss, with either rescue order and one two-enemy reinforcement transition');
   if(mode==='touch'){
    // Native pointer state, persistence and rendered acceptance follow below.
    await verifyStateAndRenders();
   }
   assert.deepEqual(errors,[],'No mission route or fixture runtime errors');
  }catch(error){
   evidence.failure={mode,error:String(error),state:await state().catch(()=>null),errors};
   const file=prefix+'-meridian-failure-'+mode+'.png';await page.screenshot({path:file}).then(()=>report.screens.push(file)).catch(()=>{});throw error;
  }finally{await context.close();fs.writeFileSync(prefix+'-meridian-report.json',JSON.stringify(evidence,null,2));}

  async function verifyStateAndRenders(){
   await setup(1);await place(GROUPS[0]);const before=await state();
   const partial=await use();assert.equal(partial.objective.count,1);assert.equal(partial.game.phase,'task');
   assert.equal(partial.metrics.checkpointWrites.length,before.metrics.checkpointWrites.length+1);
   assert.deepEqual(JSON.parse(partial.metrics.checkpointWrites.at(-1)).missionObjective,{id:'meridian-rescue',version:1,rescued:[GROUPS[0]]});
   assert.deepEqual(progressOnly(partial),progressOnly(before),'A rescue grants no shards/mastery/unlocks and writes no control/discovery data');
   await run();await page.keyboard.press('e');assert.equal((await state()).objective.count,1,'A repeated action at the rescued original site cannot skip the second group');
   assert.notEqual((await state()).context.kind,'mission-rescue');
   await page.evaluate(()=>__wcRPG.switch(5));assert.equal((await state()).objective.count,1,'Canonical hero switching retains the partial objective');
   await page.evaluate(()=>__wcRPG.mission.die());await page.locator('#retry').click();assert.equal((await state()).objective.count,1);
   await run();await page.locator('#pause').click();await page.locator('#home').click();assert.equal((await state()).game.stage,-1);
   await page.evaluate(()=>__wcRPG.mission.restore());assert.equal((await state()).objective.count,1);
   const durableResume=await reloadCheckpoint();assert.equal(durableResume.objective.count,1);assert.equal(durableResume.game.phase,'task');
   const replay=await setup(1);assert.equal(replay.objective.count,0);assert.equal(replay.metrics.opening,3);
   evidence.states.push({case:'one-write-and-durable-partial',partial:partial.checkpoint,reloaded:durableResume.checkpoint});

   await setup(1);await place(GROUPS[0]);await downUse();
   await touch('touchCancel');contacts.delete('use');await waitOwner('interactPointer',false);
   assert.equal((await state()).objective.count,0,'Canceled native Use cannot rescue');
   await downUse();await place(GROUPS[1],true);await upUse();assert.equal((await state()).objective.count,0,'A held press cannot rescue a different eligible group');
   await place(GROUPS[0]);await downUse();await place({x:0,y:60},true);await upUse();assert.equal((await state()).objective.count,0,'Leaving range invalidates native Use release');
   await place(GROUPS[0]);await downUse();await run();await page.locator('#pause').click();await waitOwner('interactPointer',false);
   assert.equal((await state()).game.paused,true,'Native Pause owns the suspended state');
   await upUse();assert.equal((await state()).game.paused,true,'Releasing the canceled contact must not unpause the game');
   await page.locator('#resume').click();assert.equal((await state()).game.paused,false,'Only native Resume clears the pause');
   assert.equal((await state()).objective.count,0,'Pausing clears the pending Use without progressing');
   await setup(0);await place(GROUPS[0]);await downUse();await place({x:0,y:60},true);await page.evaluate(()=>__wcRPG.mission.addCar());await upUse();
   assert.equal((await state()).game.carrying,false,'A rescue press cannot release into an unkeyed vehicle interaction');
   assert.equal((await state()).objective.count,0);
   await setup(1);await place(GROUPS[0]);await page.evaluate(id=>__wcRPG.mission.wallBetween(id),GROUPS[0]);
   assert.notEqual((await state()).context.kind,'mission-rescue');await run();await page.keyboard.press('e');
   assert.equal((await state()).objective.count,0);assert.equal((await state()).game.phase,'task');
   evidence.states.push({case:'native-cancel-stale-target-range-pause-vehicle-and-sight',passed:true});

   await setup(0);await place({x:0,y:60});await page.evaluate(()=>__wcRPG.mission.addCar());
   assert.equal((await state()).context.kind,'vehicle');await use();assert.equal((await state()).game.carrying,true);
   await place(GROUPS[0]);assert.equal((await state()).context.kind,'throw');await use();
   assert.equal((await state()).game.carrying,false);assert.equal((await state()).objective.count,0);
   await use();assert.equal((await state()).objective.count,1);
   evidence.states.push({case:'canonical-carry-throw-before-rescue',passed:true});

   await setup(1);await place(GROUPS[0]);const durableBefore=(await state()).storage[CHECKPOINT];
   const failureStart=await page.evaluate(()=>__wcRPG.mission.failCheckpointWrites(true));const failedPartial=await use();
   assert.equal(failedPartial.objective.count,1);assert.equal(failedPartial.storageOK,false);assert.equal(failedPartial.storage[CHECKPOINT],durableBefore);
   assert.equal(failedPartial.metrics.checkpointWrites.length,failureStart.metrics.checkpointWrites.length+1);
   await page.evaluate(()=>__wcRPG.mission.die());await page.locator('#retry').click();assert.equal((await state()).objective.count,1,'Failed storage retains valid same-session retry state');
   const failedReload=await reloadCheckpoint();assert.equal(failedReload.objective.count,0,'A real reload uses only the last successfully written snapshot');
   evidence.states.push({case:'checkpoint-storage-failure',sessionCount:1,reloadedCount:0,durableUnchanged:true});

   const valid=rescued=>({id:'meridian-rescue',version:1,rescued});
   const resumes=[
    {name:'old-task',phase:'task',count:0},
    {name:'duplicate-known-and-unknown',phase:'task',payload:valid([GROUPS[1],GROUPS[1],'unknown']),count:1},
    {name:'wrong-id',phase:'task',payload:{...valid(GROUPS),id:'different'},count:0},
    {name:'wrong-version',phase:'task',payload:{...valid(GROUPS),version:'1'},count:0},
    {name:'non-string-element',phase:'task',payload:valid([GROUPS[0],null]),count:0},
    {name:'complete-task',phase:'task',payload:valid([GROUPS[1],GROUPS[0],GROUPS[0]]),count:2,finalPhase:'fight2',transitions:1},
    {name:'old-fight2',phase:'fight2',count:0},
    {name:'old-relay',phase:'relay',count:0},
    {name:'old-boss',phase:'boss',count:0}
   ];
   for(const item of resumes){
    const saved={stage:0,phase:item.phase,x:0,y:60};if(item.payload)saved.missionObjective=item.payload;
    await page.evaluate(saved=>__wcRPG.mission.writeCheckpoint(saved),saved);const restored=await reloadCheckpoint();
    assert.equal(restored.game.phase,item.finalPhase||item.phase,item.name);assert.equal(restored.objective.count,item.count,item.name);
    assert.equal(restored.metrics.completeTransitions,item.transitions||0,item.name);
    assert.equal(living(restored).length,restored.game.phase==='fight2'?2:restored.game.phase==='boss'?1:0,item.name);
    if(item.transitions){await page.evaluate(()=>__wcRPG.mission.completeAgain());assert.equal(living(await state()).length,2);assert.equal((await state()).metrics.completeTransitions,1);}
    evidence.states.push({case:item.name,phase:restored.game.phase,count:restored.objective.count,transitions:restored.metrics.completeTransitions,livingEnemies:living(restored).length});
   }
   pass('Actual campaign checkpoints survive partial retry/reload, normalize old/malformed/2-of-2 payloads, and distinguish failed writes from durable state');
   pass('Native mission Use cancels stale targets, lost range and paused contacts, preserves Carry/Throw and vehicle priority, and grants no extra reward');

   for(const viewport of [{width:844,height:390},{width:667,height:375}]){
    await release();const previous=await page.locator('#world').evaluate(canvas=>({width:canvas.width,height:canvas.height}));
    await page.setViewportSize(viewport);
    await page.waitForFunction(({viewport,previous})=>{
     const canvas=document.querySelector('#world'),bounds=canvas.getBoundingClientRect();
     return Math.round(bounds.width)===viewport.width&&Math.round(bounds.height)===viewport.height&&
      (viewport.width===844||canvas.width!==previous.width||canvas.height!==previous.height);
    },{viewport,previous},{timeout:5000});
    const size=viewport.width+'x'+viewport.height;
    await setup(3);await walkTo(GROUPS[0]);let capture=await screenshot(size+'-crossing-0of2');
    assert.equal(capture.objectiveText,'Rescue the civilian groups · 0/2');assert.equal(capture.prompt,'USE · FREE CIVILIANS');
    await orbit(-844*.16);await screenshot(size+'-crossing-rotated-0of2');
    await run();await page.keyboard.press('c');await use();capture=await screenshot(size+'-crossing-safe-1of2');
    assert.equal(capture.objectiveText,'Rescue the civilian groups · 1/2');
    await walkTo(GROUPS[1]);capture=await screenshot(size+'-transfer-prompt-1of2');assert.equal(capture.prompt,'USE · FREE CIVILIANS');
    await orbit(844*.16);await screenshot(size+'-transfer-rotated-1of2');
    await run();await page.keyboard.press('c');await use();assert.equal((await state()).game.phase,'fight2');
    await walkTo(GROUPS[0]);capture=await screenshot(size+'-reinforcements');
    assert.equal(living(capture).length,2);assert.equal(capture.metrics.completeTransitions,1);
   }
   pass('Captured 12 native-size Meridian world/HUD/prompt/camera/reinforcement views at 844×390 and 667×375; independent visual review remains required');
  }
 }
 report.meridianRescue=evidence;
};
