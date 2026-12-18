/* Connected Zenith rooms, actual input through a doorway, and intact hub state. */
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function verifySpaceship({browser,url,prefix='local',report,pass}){
 const evidence={routes:[],walks:[],boundaries:[],bulkheads:[],stations:[],gates:[],screens:[]};
 for(const mode of ['keyboard','touch']){
  const context=await browser.newContext({viewport:mode==='touch'?{width:844,height:390}:{width:1100,height:650},deviceScaleFactor:1,isMobile:mode==='touch',hasTouch:mode==='touch',serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],keys=new Set(),contacts=new Map();
  page.on('pageerror',error=>errors.push(error.message));
  const cdp=mode==='touch'?await context.newCDPSession(page):null;
  const state=()=>page.evaluate(()=>__wcRPG.snapshot());
  const ship=()=>page.evaluate(()=>__wcRPG.shipSnapshot());
  const step=seconds=>page.evaluate(seconds=>__wcRPG.advance(seconds),seconds);
  const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
  const keyMap={jump:'j',dash:'Shift',interact:'e'};
  const center=async selector=>{const b=await page.locator(selector).boundingBox();assert(b,'Visible '+selector);return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width};};
  const touch=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[point]});
  const released=id=>page.waitForFunction(id=>{
   const input=__wcRPG.input();
   if(id==='interact')return input.interactPointer===null;
   return id==='jump'?input.jumpPointer===null&&!input.movement.held:input.joyId===null&&input.joy.x===0&&input.joy.y===0;
  },id,{timeout:5000});
  async function down(id){
   await run();
   if(mode==='keyboard'){const key=keyMap[id]||id;await page.keyboard.down(key);keys.add(key);}
   else{const b=await center('#'+id),point={id:id==='jump'?12:14,x:b.x,y:b.y,radiusX:7,radiusY:7,force:1};contacts.set(id,point);await touch('touchStart',point);if(id==='interact')await page.waitForFunction(()=>__wcRPG.input().interactPointer!==null,{},{timeout:5000});}
   return step(0);
  }
  async function up(id){
   if(mode==='keyboard'){const key=keyMap[id]||id;await page.keyboard.up(key);keys.delete(key);}
   else{const point=contacts.get(id);if(point){if(id==='interact')await run();await touch('touchEnd',point);contacts.delete(id);if(id==='jump'||id==='interact')await released(id);}}
   return step(0);
  }
  async function tap(id){await down(id);return up(id);}
  async function move(x,y){
   await run();
   if(mode==='keyboard'){
    const wanted=new Set([x>0?'d':x<0?'a':null,y>0?'s':y<0?'w':null].filter(Boolean));
    for(const key of ['w','a','s','d'])if(keys.has(key)&&!wanted.has(key)){await page.keyboard.up(key);keys.delete(key);}
    for(const key of wanted)if(!keys.has(key)){await page.keyboard.down(key);keys.add(key);}
   }else{
    const previous=contacts.get('stick');
    if(!x&&!y){if(previous){await touch('touchEnd',previous);contacts.delete('stick');await released('stick');}}
    else{const b=await center('#stick'),length=Math.hypot(x,y),point={id:11,x:b.x+x/length*b.w*.335,y:b.y+y/length*b.w*.335,radiusX:7,radiusY:7,force:1};await touch(previous?'touchMove':'touchStart',point);contacts.set('stick',point);}
   }
   return step(0);
  }
  async function release(){
   if(mode==='keyboard'){for(const key of keys)await page.keyboard.up(key);keys.clear();}
   else{
    const owned=[...contacts.keys()];for(const point of contacts.values())await touch('touchEnd',point);contacts.clear();
    // CDP acknowledgement can precede delivery of the trusted pointerup event.
    // Wait for the game's real ownership state before simulating the next frame.
    for(const id of owned)if(id==='jump'||id==='stick'||id==='interact')await released(id);
   }
  }
  async function setup(hero,scene='spawn'){await release();await page.evaluate(({hero,scene})=>__wcRPG.shipSetup(hero,scene),{hero,scene});return step(0);}
  async function screenshot(label){
   // Placement changes the world; advance past the normal 80 ms HUD throttle
   // with cleared input so room and prompt text describe the rendered location.
   await release();await page.evaluate(()=>{__wcRPG.advance(.1);__wcRPG.render();});
   const file=prefix+'-spaceship-'+mode+'-'+label+'.png';await page.screenshot({path:file});report.screens.push(file);evidence.screens.push(file);
  }
  async function walkAxis(target,axis){
   const before=await state(),sign=Math.sign(target-before.player[axis]);
   if(Math.abs(target-before.player[axis])<8)return;
   await move(axis==='x'?sign:0,axis==='y'?sign:0);
   const result=await page.evaluate(({target,axis,sign})=>{
    let s=__wcRPG.snapshot(),frames=0,inside=true;
    const q=s.movement.profile,velocity=axis==='x'?'moveX':'moveY';
    // Release the real key/stick just before the target and let normal braking stop it.
    while((target-s.player[axis])*sign>Math.abs(s.player[velocity])*q.speed/q.braking+2.5&&frames<720){
     s=__wcRPG.advance(1/60);inside=inside&&__wcRPG.shipContains(s.player.x,s.player.y,17);frames++;
    }
    return {game:s,frames,inside};
   },{target,axis,sign});
   assert(result.frames<720,'The real '+mode+' input reaches the next room waypoint: '+JSON.stringify({target,axis,player:result.game.player}));
   assert(result.inside,'The doorway walk stays inside the hull');
   await move(0,0);const stopped=await step(.4);
   assert(Math.abs(stopped.player[axis]-target)<13,'Normal braking stops near the room waypoint');
  }
  async function home(){await release();await run();await page.locator('#pause').click();await page.locator('#home').click();return ship();}
  try{
   await page.addInitScript(()=>{
    window.__wcShipPointerTrace=[];
    for(const type of ['pointerdown','pointerup','pointercancel','mousedown','mouseup','click'])window.addEventListener(type,event=>{
     const target=event.target.closest?.('#actions button,#panel button,#heroes,#missions,#pause,#stick');if(!target)return;
     const item={type,target:target.id||target.getAttribute('data-wc-tab')||target.getAttribute('data-hero'),pointerId:event.pointerId,pointerType:event.pointerType,detail:event.detail,trusted:event.isTrusted,fromTouch:event.sourceCapabilities?.firesTouchEvents,screen:document.documentElement.dataset.wcScreen,overlayOpen:document.getElementById('overlay')?.classList.contains('open')};
     __wcShipPointerTrace.push(item);if(__wcShipPointerTrace.length>60)__wcShipPointerTrace.shift();queueMicrotask(()=>{item.prevented=event.defaultPrevented;});
    },true);
    if(localStorage.getItem('wc-ship-qa-seeded'))return;
    localStorage.setItem('worlds-collide-v1',JSON.stringify({unlocked:4,completed:[0,1,2],hero:0,fragments:71}));
    localStorage.setItem('worlds-collide-v10-station-discoveries',JSON.stringify(['east','west','south','north','observatory']));
    localStorage.setItem('worlds-collide-v9-checkpoint',JSON.stringify({stage:1,phase:'task',x:0,y:60}));
    localStorage.setItem('worlds-collide-rpg-v1',JSON.stringify({version:1,heroes:{faultline:{xp:240,ranks:{'faultline-force':1,'faultline-reach':1},loadout:['faultstep','seismic','stoneguard']}}}));
    localStorage.setItem('wc-ship-qa-seeded','yes');
   });
   await page.goto(url,{waitUntil:'load',timeout:60000});
   await page.waitForFunction(()=>window.__wcRPG?.shipSnapshot&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
   await page.locator('#play').click();await page.evaluate(()=>__wcRPG.freezeClock(true));
   const initial=await ship(),savedProgress=await page.evaluate(()=>__wcRPG.progress(0));
   assert(initial.active&&initial.insideHull,'Normal play begins inside the actual spaceship');
   assert.equal(initial.rooms.length,9);assert.equal(initial.doors.length,10);assert.equal(initial.portals.length,8);
   assert.deepEqual(initial.stations.map(a=>a.id).sort(),['east','north','observatory','south','west']);
   const roomIDs=new Set(initial.rooms.map(a=>a.id));
   assert(initial.doors.every(d=>roomIDs.has(d.from)&&roomIDs.has(d.to)&&d.width>=100),'Ship doorways connect named rooms and fit a ground hero');
   assert.equal(savedProgress.ranks['faultline-force'],1);assert.equal(savedProgress.ranks['faultline-reach'],1);
   assert.deepEqual(savedProgress.loadout,['faultstep','seismic','stoneguard'],'Existing skill IDs and chosen slot order load unchanged');
   await screenshot('concourse');
   const routes=[];
   for(let hero=0;hero<6;hero++){
    const result=await page.evaluate(hero=>__wcRPG.shipReachability(hero),hero);
    assert.equal(result.targets.length,22,'Every station, gate and room is included');
    assert.deepEqual([...result.reachable].sort(),[...result.targets].sort(),result.hero+' reaches the whole ship on the ground');
    routes.push(result);
    evidence.routes.push({mode,hero:result.hero,reachable:result.reachable,groundCells:result.groundCells,paths:result.paths});
    await setup(hero);
    const door=result.ship.doors.find(d=>d.id==='armory'),room=result.ship.rooms.find(r=>r.id==='armory'),approach=room.waypoints.at(-1);
    const before=await state();await walkAxis(door.y,'y');await walkAxis(approach[0],'x');await walkAxis(approach[1],'y');
    const after=await state(),offered=await page.evaluate(()=>__wcRPG.interaction());
    assert.equal(after.player.jumpHeight,0,'Room route uses no hero traversal shortcut');
    assert(offered.available&&offered.kind==='station'&&offered.targetName===result.ship.stations.find(a=>a.id==='east').name,'Actual '+mode+' input enters the armory and reaches its console');
    assert(after.movement.distance>450,'The real input walked from the concourse through the door');
    evidence.walks.push({mode,hero:after.name,start:{x:before.player.x,y:before.player.y},end:{x:after.player.x,y:after.player.y},distance:after.movement.distance,interaction:offered});
    if(hero===0)await screenshot('armory');
   }
   pass('All six heroes reach all 22 spaceship destinations on the ground and walk through the armory doorway with '+mode+' controls',{destinations:22,heroes:6});

   // The painted side wall is 111 units high. Ordinary flight must use its
   // doorway; a charged leap can cross only after its feet clear the actual top.
   // Placement stages the approach; movement/flight/charge use trusted input.
   await setup(1,{x:100,y:20,dx:1,dy:0});
   await down('jump');await page.waitForFunction(()=>__wcRPG.input().movement.held,{},{timeout:5000});
   await step(.8);await up('jump');const hovering=await step(.6);
   assert(hovering.player.flight&&hovering.player.jumpHeight>60&&hovering.player.jumpHeight<72,'Daybreak reaches ordinary sustained flight before the solid-wall check');
   await move(1,0);await page.waitForFunction(()=>{const i=__wcRPG.input();return i.keys.d||i.joy.x>.5;},{},{timeout:5000});
   const blocked=await page.evaluate(()=>{
    let s=__wcRPG.snapshot(),maxX=s.player.x,maxHeight=s.player.jumpHeight;
    for(let n=0;n<84;n++){s=__wcRPG.advance(1/60);maxX=Math.max(maxX,s.player.x);maxHeight=Math.max(maxHeight,s.player.jumpHeight);}
    return {maxX,maxHeight,game:s};
   });
   assert(blocked.maxX>120,'The real flight input advances to the solid bulkhead');
   assert(blocked.maxX<=129.05,'Daybreak cannot fly through a side bulkhead below its visible 111-unit top');
   assert(blocked.maxHeight<78,'The wall check did not gain height by entering a hidden 60-unit collision surface');
   await move(0,0);await step(.3);await walkAxis(-170,'y');await walkAxis(245,'x');
   const throughDoor=await state();
   assert(throughDoor.player.flight&&throughDoor.player.x>225&&Math.abs(throughDoor.player.y+170)<13,'The same flight enters the open holodeck doorway with real controls');
   await setup(0,{x:80,y:20,dx:1,dy:0});
   const leapProfile=(await state()).movement.profile;
   await down('jump');await page.waitForFunction(()=>__wcRPG.input().movement.held,{},{timeout:5000});
   await step(leapProfile.jumpChargeSeconds);await up('jump');await move(1,0);
   const cleared=await page.evaluate(()=>{
    let s=__wcRPG.snapshot(),crossing=null,maxHeight=s.player.jumpHeight;
    for(let n=0;n<85;n++){s=__wcRPG.advance(1/60);maxHeight=Math.max(maxHeight,s.player.jumpHeight);if(!crossing&&s.player.x>177)crossing={x:s.player.x,y:s.player.y,z:s.player.jumpHeight};}
    return {crossing,maxHeight,game:s};
   });
   assert(cleared.crossing&&cleared.crossing.z>=109,'Faultline clears the visible side-wall top before crossing its full collision footprint');
   assert(cleared.maxHeight>111,'The charged leap genuinely rises over the solid bulkhead');
   await setup(0,{x:153,y:20,z:145,dx:1,dy:0});const wallLanding=await step(1);
   assert(Math.abs(wallLanding.player.jumpHeight-111)<.05,'Natural gravity lands on the visible 111-unit wall top');
   await setup(0,{x:-460,y:-162,z:90,dx:1,dy:0});const rackLanding=await step(.8);
   assert(Math.abs(rackLanding.player.jumpHeight-66)<.05,'Natural gravity lands on the raised 66-unit armory rack top');
   const wallEvidence={mode,flight:{maxX:blocked.maxX,maxHeight:blocked.maxHeight},door:{x:throughDoor.player.x,y:throughDoor.player.y,z:throughDoor.player.jumpHeight},leap:{crossing:cleared.crossing,maxHeight:cleared.maxHeight},wallLanding:wallLanding.player.jumpHeight,rackLanding:rackLanding.player.jumpHeight};
   evidence.bulkheads.push(wallEvidence);
   pass('Solid ship walls match their visible height: ordinary flight uses a doorway and charged Leap clears the actual top with '+mode+' controls',wallEvidence);

   await setup(0);const preserved=(await ship()).storage;
   const path=id=>{const result=routes[0].paths.find(a=>a.id===id);assert(result,'Ground route '+id);return result;};
   async function place(id){await release();return page.evaluate(point=>__wcRPG.shipPlace(point),path(id).approach);}
   for(const id of ['east','north','south','observatory','west']){
    await place('station:'+id);const offered=await page.evaluate(()=>__wcRPG.interaction());
    assert(offered.available&&offered.kind==='station','The '+id+' station offers its existing Use action');
    if(id==='south')await page.evaluate(()=>{__wcRPG.configure({energy:40});__wcRPG.hit(20);});
    await tap('interact');
    if(id==='east'){
     await page.locator('#back').waitFor({state:'visible'});
     assert.equal(await page.locator('[data-wc-tab]').count(),4,'Armory opens the existing roster');
     assert.equal((await state()).course.active,false,'A roster-opening tap cannot also enter Training');
     await page.locator('#back').click();
    }
    if(id==='north'){assert.equal(await page.locator('#deploy').count(),1,'Bridge opens campaign briefing');await page.locator('#back').click();}
    if(id==='south'){const healed=await state();assert.equal(healed.player.hp,initial.game.player.hp);assert.equal(healed.player.energy,100,'Medical console restores energy');}
    if(id==='observatory')assert.match(await page.locator('#message').textContent(),/Observation lounge/i);
    if(id==='west'){
     const training=await ship();assert.equal(training.active,false,'Holodeck enters the real training course');assert(training.game.course.active,'Training collision course is active');
     const returned=await home();assert(returned.active&&returned.insideHull,'Return to Zenith reconstructs the ship');assert.equal(returned.game.course.active,false,'Training geometry is no longer active');
     assert.deepEqual({x:returned.game.player.x,y:returned.game.player.y},returned.spawn,'Return uses the ship spawn');
    }
    evidence.stations.push({mode,id,interaction:offered});
   }
   assert.deepEqual((await ship()).storage,preserved,'Station actions and training/return preserve campaign, discoveries, mastery, loadout and checkpoint');

   for(let gate=0;gate<8;gate++){
    await place('portal:'+gate);const offered=await page.evaluate(()=>__wcRPG.interaction());
    assert.equal(offered.kind,'gate');assert.equal(offered.targetName,path('portal:'+gate).name,'The intended gate is the nearest interaction');
    assert.equal(offered.available,gate<4,'Chapter gate retains the saved unlock state');evidence.gates.push({mode,gate,...offered});
   }
   await place('portal:4');
   assert(await page.locator('#interact').isHidden(),'The phone Use control stays hidden at a locked gate');
   if(mode==='keyboard')await tap('interact');
   else await page.evaluate(()=>__wcRPG.action('interact'));
   assert.equal((await state()).stage,-1,'Locked gate cannot deploy even if interaction is requested');
   assert.deepEqual((await ship()).storage,preserved,'Locked gate cannot modify progress');
   await place('portal:0');await tap('interact');const deployed=await state();assert.equal(deployed.stage,0,'Unlocked gate starts its actual chapter');
   assert(deployed.enemies.length>0,'Mission enemies replace the hub');await home();
   const afterMission=(await ship()).storage;
   for(const key of ['campaign','mastery','claims'])assert.equal(afterMission[key],preserved[key],'Mission transition retains '+key);
   assert.equal(afterMission.checkpoint,null,'Starting a chapter consumes the previous checkpoint normally');
   pass('The five ship stations and eight gates retain their actions, unlocks and saved progress with '+mode+' controls');

   for(const hero of [0,1,2]){
    await setup(hero,'boundary');const before=await move(0,1);
    if(hero===0){await down('jump');await step(before.movement.profile.jumpChargeSeconds);await up('jump');}
    else if(hero===1){await down('jump');await step(.34);await up('jump');}
    else await tap('dash');
    const boundary=await page.evaluate(()=>{
     let s=__wcRPG.snapshot(),maxHeight=s.player.jumpHeight,maxY=s.player.y,inside=true;
     for(let n=0;n<100;n++){s=__wcRPG.advance(1/60);maxHeight=Math.max(maxHeight,s.player.jumpHeight);maxY=Math.max(maxY,s.player.y);inside=inside&&__wcRPG.shipContains(s.player.x,s.player.y,17);}
     return {inside,maxHeight,maxY,game:s};
    });
    assert(boundary.inside,'Flight, charged leap and burst remain inside the ship hull');
    assert(boundary.maxY>before.player.y+20,'The outward input actually reached the hull');
    if(hero!==2)assert(boundary.maxHeight>30,'The traversal rose above the low hull wall');
    evidence.boundaries.push({mode,hero:boundary.game.name,maxY:boundary.maxY,maxHeight:boundary.maxHeight,inside:boundary.inside});await release();
   }
   await setup(0,'briefing');await screenshot('bridge');
   await setup(0,'hangar');await screenshot('hangar');
   await setup(0,'engineering');await screenshot('engineering');
   const beforeReload=(await ship()).storage;await page.reload({waitUntil:'load'});
   await page.waitForFunction(()=>window.__wcRPG?.shipSnapshot&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
   await page.locator('#play').click();const reloaded=await ship();
   assert(reloaded.active&&reloaded.insideHull,'Reload restores the real ship');
   assert.deepEqual(reloaded.storage,beforeReload,'Saved campaign, discoveries and mastery survive ship reload');
   assert.deepEqual(await page.evaluate(()=>__wcRPG.progress(0)),savedProgress,'Skill tree and reordered loadout survive every ship transition');
   assert.deepEqual(errors,[],'No spaceship runtime errors');
   pass('The hull contains charged leaps, sustained flight and bursts; ship state survives reload on '+mode,evidence.boundaries.filter(a=>a.mode===mode));
  }catch(error){
   const ui=await page.evaluate(()=>({screen:document.documentElement.dataset.wcScreen,overlayOpen:document.getElementById('overlay').classList.contains('open'),input:__wcRPG.input(),events:window.__wcShipPointerTrace||[]})).catch(()=>null);
   evidence.failure={mode,error:String(error),state:await ship().catch(()=>null),ui,errors};report.spaceshipFailure=evidence.failure;
   const file=prefix+'-spaceship-failure-'+mode+'.png';await page.screenshot({path:file}).then(()=>report.screens.push(file)).catch(()=>{});throw error;
  }finally{await release().catch(()=>{});await context.close();fs.writeFileSync(prefix+'-spaceship-report.json',JSON.stringify(evidence,null,2));}
 }
 report.spaceship=evidence;
};
