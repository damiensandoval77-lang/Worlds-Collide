/* Three enclosed decks, actual room/lift input, and intact canonical hub state. */
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function verifySpaceship({browser,url,prefix='local',report,pass}){
 const evidence={routes:[],walks:[],lifts:[],boundaries:[],bulkheads:[],stations:[],gates:[],screens:[]},routes=[];
 const {assertInteriorCamera,readInteriorCamera}=require('./camera-verify.cjs');
 for(const mode of ['keyboard','touch']){
  const context=await browser.newContext({viewport:mode==='touch'?{width:844,height:390}:{width:1100,height:650},deviceScaleFactor:1,isMobile:mode==='touch',hasTouch:mode==='touch',serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],keys=new Set(),contacts=new Map();
  page.on('pageerror',error=>errors.push(error.message));
  const cdp=mode==='touch'?await context.newCDPSession(page):null;
  const state=()=>page.evaluate(()=>__wcRPG.snapshot());
  const ship=()=>page.evaluate(()=>__wcRPG.shipSnapshot());
  const step=seconds=>page.evaluate(seconds=>__wcRPG.advance(seconds),seconds);
  const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
  const keyMap={jump:'j',dash:'Shift',interact:'e',attack:'Space'};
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
     // Resolve the displayed camera before planning the next hardware gesture.
     // Frozen simulation can move around a corner before its queued RAF draws.
     ({x,y}=await page.evaluate(({x,y})=>{if(x||y)__wcRPG.render();const a=__wcRPG.shipScreenInput(x,y);return {x:Math.round(a.x),y:Math.round(a.y)};},{x,y}));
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
   if(Math.abs(target-before.player[axis])<2)return;
   await move(axis==='x'?sign:0,axis==='y'?sign:0);
   const result=await page.evaluate(({target,axis,sign})=>{
    let s=__wcRPG.snapshot(),frames=0,inside=true;
    const q=s.movement.profile,velocity=axis==='x'?'moveX':'moveY';
    // Predict the discrete 60 Hz braking steps, rather than the continuous
    // integral, so fast heroes do not stop several units before a tight corner.
    const brakingStep=Math.exp(-q.braking/60);
    const brakingDistance=()=>Math.abs(s.player[velocity])*q.speed/60*brakingStep/(1-brakingStep);
    while((target-s.player[axis])*sign>brakingDistance()+q.speed/120&&frames<720){
     s=__wcRPG.advance(1/60);inside=inside&&__wcRPG.shipContains(s.player.x,s.player.y,17);frames++;
    }
    return {game:s,frames,inside};
   },{target,axis,sign});
   assert(result.frames<720,'The real '+mode+' input reaches the next room waypoint: '+JSON.stringify({target,axis,player:result.game.player}));
   assert(result.inside,'The doorway walk stays inside the hull');
   await move(0,0);let stopped=await step(.4);
   assert(Math.abs(stopped.player[axis]-target)<13,'Normal braking stops near the room waypoint');
   // BFS certifies exact grid segments. Finish a corner with bounded hardware
   // taps instead of carrying a tolerated offset into the next narrow segment.
   // This never stages coordinates or changes collision/acceleration rules.
   for(let correction=0;Math.abs(stopped.player[axis]-target)>=2&&correction<12;correction++){
    const direction=Math.sign(target-stopped.player[axis]);
    await move(axis==='x'?direction:0,axis==='y'?direction:0);
    await step(1/60);await move(0,0);stopped=await step(.4);
    assert(await page.evaluate(()=>{const s=__wcRPG.snapshot();return __wcRPG.shipContains(s.player.x,s.player.y,17);}),
     'Real input correction stays inside the hull');
   }
   assert(Math.abs(stopped.player[axis]-target)<2,'Real hardware input settles at the room waypoint before turning');
  }
  async function home(){await release();await run();await page.locator('#pause').click();await page.locator('#home').click();return ship();}
  const tagged=(scene,tag)=>scene.kind===tag||scene.tags?.includes(tag);
  const route=(hero,deck)=>{const found=routes.find(r=>r.heroIndex===hero&&r.deck.id===deck);assert(found,'Cached ground route '+hero+'/'+deck);return found;};
  const path=id=>{
   for(const result of routes.filter(r=>r.heroIndex===0)){const found=result.paths.find(p=>p.id===id);if(found)return {...found,deck:result.deck.id};}
   assert.fail('Ground route '+id);
  };
  async function place(id){await release();const found=path(id);return page.evaluate(point=>__wcRPG.shipPlace(point),{...found.approach,deck:found.deck});}
  async function walkPath(points){
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    if(Math.abs(a.x-b.x)>.01)await walkAxis(b.x,'x');
    if(Math.abs(a.y-b.y)>.01)await walkAxis(b.y,'y');
   }
  }
  async function liftLeg(to){
   const beforeDeck=await ship(),lift=beforeDeck.lifts.find(l=>l.to===to);
   assert(lift,'A physical lift connects '+beforeDeck.deck.id+' to '+to);
   assert(lift.approach&&lift.arrival&&lift.useRadius>=50,'Lift exposes its actual cabin approach and arrival');
   await page.evaluate(point=>__wcRPG.shipPlace(point),{...lift.approach,deck:beforeDeck.deck.id,dx:0,dy:1});
   const outside=await page.evaluate(()=>__wcRPG.interaction());
   assert(!(outside.kind==='lift'&&outside.liftId===lift.id),'Lift approach begins outside its Use radius');
   await walkAxis(lift.x,'x');await walkAxis(lift.y-lift.useRadius*.5,'y');
   const offered=await page.evaluate(()=>__wcRPG.interaction());
   assert(offered.available&&offered.kind==='lift'&&offered.to===to,'Real '+mode+' movement reaches the correct lift');
   // Simulation stepping is faster than the wall-clock HUD throttle. Allow a
   // normal rendered refresh before inspecting or tapping its visible control.
   let liftControlReady=false;
   for(let refresh=0;refresh<3&&!liftControlReady;refresh++){
    await page.evaluate(()=>__wcRPG.render());
    liftControlReady=await page.evaluate(direction=>{const use=document.getElementById('interact');
     return !use.hidden&&use.querySelector('.wc-action-label')?.textContent===direction;
    },lift.direction);
    if(!liftControlReady)await page.waitForTimeout(110);
   }
   assert(liftControlReady,'A normally rendered lift control shows its exact destination direction');
   assert.match(await page.locator('#interact').textContent(),/UP|DOWN/i,'The existing Use control describes the lift direction');
   await page.evaluate(()=>{__wcRPG.configure({energy:73});__wcRPG.hit(7);});
   const before=await ship(),progress=await page.evaluate(()=>__wcRPG.progress(0));
   await tap('interact');
   const departure=await ship();
   assert(departure.transit?.active,'The actual '+mode+' Use gesture starts an in-world lift transit');
   assert.equal(departure.transit.from,before.deck.id);assert.equal(departure.transit.to,to);
   const cleared=await page.evaluate(()=>__wcRPG.input());
   assert(!cleared.movement.held&&!cleared.attacking&&cleared.joy.x===0&&cleared.joy.y===0,'Lift departure clears traversal/combat/stick ownership');
   // Newly delivered hardware input is also inert during the journey.
   await move(1,0);await tap('attack');await down('jump');
   const transition=await page.evaluate(()=>{
    const samples=[];let s=__wcRPG.shipSnapshot(),frames=0;
    while(s.transit?.active&&frames<120){
     __wcRPG.advance(1/60);s=__wcRPG.shipSnapshot();frames++;
     samples.push({deck:s.deck.id,transit:!!s.transit?.active,x:s.game.player.x,y:s.game.player.y,
      z:s.game.player.jumpHeight,attack:s.game.player.attack,dash:s.game.player.dash,
      flight:s.game.player.flight,hp:s.game.player.hp,energy:s.game.player.energy});
    }
    return {frames,samples,ship:s,input:__wcRPG.input()};
   });
   await release();
   assert(transition.frames>=30&&transition.frames<120,'Lift has a bounded visible journey');
   assert.equal(transition.ship.deck.id,to);assert.equal(transition.ship.transit,null,'Lift completes once at its destination');
   let previous=before.deck.id,changes=0;
   for(const sample of transition.samples){
    if(sample.deck!==previous){changes++;previous=sample.deck;}
    assert([before.deck.id,to].includes(sample.deck),'Lift does not visit an unrelated deck');
    const expected=sample.transit?{x:lift.x,y:lift.y}:lift.arrival;
    assert(Math.hypot(sample.x-expected.x,sample.y-expected.y)<.1,'Movement cannot leak through transit');
    assert.equal(sample.z,0,'Transit clears airborne height');assert.equal(sample.attack,0,'Transit prevents attacks');
    assert.equal(sample.dash,0);assert(!sample.flight,'Transit prevents flight');
    assert.equal(sample.hp,before.game.player.hp,'Lift preserves exact HP');
    assert.equal(sample.energy,before.game.player.energy,'Lift preserves exact energy');
   }
   assert.equal(changes,1,'Each lift changes deck exactly once');
   assert(!transition.input.movement.held&&!transition.input.attacking&&transition.input.joy.x===0&&transition.input.joy.y===0,'Lift arrival clears held controls');
   assert.deepEqual(transition.ship.storage,before.storage,'Lift preserves campaign, checkpoint, mastery, loadout and discoveries');
   assert.deepEqual(await page.evaluate(()=>__wcRPG.progress(0)),progress,'Lift preserves skill tree and equipped slots');
   assert(transition.ship.insideHull,'Lift arrives in the enclosed destination cabin');
   evidence.lifts.push({mode,id:lift.id,from:before.deck.id,to,frames:transition.frames,changes,
    departure:{x:before.game.player.x,y:before.game.player.y},arrival:{x:transition.ship.game.player.x,y:transition.ship.game.player.y},
    hp:transition.ship.game.player.hp,energy:transition.ship.game.player.energy,interaction:offered});
  }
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
   await page.waitForFunction(()=>window.__wcRPG?.shipCamera&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
   if(mode==='touch')await page.locator('#play').tap();else await page.locator('#play').click();
   await page.evaluate(()=>__wcRPG.freezeClock(true));
   const initial=await ship(),savedProgress=await page.evaluate(()=>__wcRPG.progress(0));
   assert(initial.active&&initial.insideHull,'Normal play begins inside the actual spaceship');
   assert.equal(initial.deck.id,'operations','New saves start on the operations deck');
   assert.deepEqual(initial.decks.map(d=>d.id).sort(),['command','engineering','operations']);
   assert.equal(new Set(initial.decks.map(d=>d.level)).size,3,'Deck metadata exposes three distinct floors');
   assert.deepEqual(initial.allStations.map(a=>a.id).sort(),['east','north','observatory','south','west']);
   assert(initial.allStations.every(s=>initial.decks.some(d=>d.id===s.deck)),'Every canonical station belongs to a real deck');
   assert(initial.visualCases.length>=12,'Source-owned camera cases cover the enclosed station');
   assert.equal(savedProgress.ranks['faultline-force'],1);assert.equal(savedProgress.ranks['faultline-reach'],1);
   assert.deepEqual(savedProgress.loadout,['faultstep','seismic','stoneguard'],'Existing skill IDs and slot order load unchanged');
   await screenshot('operations-spawn');

   // Logical reachability has no input-device dependency. Run all 18 BFS graphs
   // once; real keyboard and touch walks/lift journeys below cover each deck.
   if(mode==='keyboard')for(const deck of initial.decks)for(let hero=0;hero<6;hero++){
    const result=await page.evaluate(({hero,deck})=>__wcRPG.shipReachability(hero,deck),{hero,deck:deck.id});
    const expected=[...result.ship.stations.map(s=>'station:'+s.id),...result.ship.portals.map(p=>'portal:'+p.i),
     ...result.ship.rooms.map(r=>'room:'+r.id),...result.ship.lifts.map(l=>'lift:'+l.id)];
    assert.deepEqual([...result.targets].sort(),expected.sort(),'Every active room, console, gate and lift approach is included');
    assert.deepEqual([...result.reachable].sort(),[...result.targets].sort(),result.hero+' reaches every '+deck.id+' destination on foot');
    assert.equal(result.ship.deck.id,deck.id);
    assert(result.ship.stations.every(s=>s.deck===deck.id),'Inactive deck consoles cannot appear as local stations');
    assert(result.ship.doors.length>0&&result.ship.doors.every(d=>['x','y'].includes(d.axis)&&d.width>=100),'Rooms connect through explicit hero-width doorways');
    if(hero===0){
     const openingChecks=await page.evaluate(()=>__wcRPG.shipSnapshot().doors.map(d=>({id:d.id,clear:[-36,0,36].every(offset=>__wcRPG.shipContains(d.x+(d.axis==='y'?offset:0),d.y+(d.axis==='x'?offset:0),17))})));
     assert(openingChecks.every(d=>d.clear),'Every doorway has floor on both sides of its real opening: '+JSON.stringify(openingChecks));
    }
    routes.push({...result,heroIndex:hero});
    evidence.routes.push({hero:result.hero,deck:deck.id,reachable:result.reachable,groundCells:result.groundCells,paths:result.paths});
   }
   if(mode==='keyboard'){
    const first=routes.filter(r=>r.heroIndex===0);
    assert.equal(first.flatMap(r=>r.ship.portals).length,8,'All eight existing chapter gates remain on the station');
    assert.deepEqual(first.flatMap(r=>r.ship.stations).map(s=>s.id).sort(),['east','north','observatory','south','west'],'The canonical five station actions are present exactly once');
    pass('All six heroes reach every room, station, gate and lift approach on all three decks without traversal powers',{graphs:18,destinations:routes.filter(r=>r.heroIndex===0).map(r=>({deck:r.deck.id,count:r.targets.length}))});
   }
   for(const [index,deck] of initial.decks.entries()){
    const hero=[0,3,5][index],result=route(hero,deck.id);
    const candidates=result.paths.filter(p=>p.id.startsWith('station:')&&p.distance>180).sort((a,b)=>b.distance-a.distance);
    const target=candidates[0]||result.paths.filter(p=>p.id.startsWith('room:')).sort((a,b)=>b.distance-a.distance)[0];
    assert(target&&target.distance>180,'A meaningful room route exists on '+deck.id);
    await setup(hero,{deck:deck.id,scene:'spawn'});
    const before=await state();await walkPath(target.points);const after=await state(),offered=await page.evaluate(()=>__wcRPG.interaction());
    assert.equal(after.player.jumpHeight,0,'Actual room route uses no traversal shortcut');
    assert(Math.hypot(after.player.x-target.approach.x,after.player.y-target.approach.y)<19,'Real '+mode+' controls reach the source-owned room route');
    assert(after.movement.distance>target.distance*.7,'Actual input traverses the deck instead of staging its destination');
    if(target.id.startsWith('station:'))assert(offered.available&&offered.kind==='station'&&offered.targetName===target.name,'Actual movement reaches the intended station console');
    evidence.walks.push({mode,hero:after.name,deck:deck.id,target:target.id,start:{x:before.player.x,y:before.player.y},end:{x:after.player.x,y:after.player.y},distance:after.movement.distance,interaction:offered});
    await screenshot(deck.id+'-room-route');
   }
   pass('Actual '+mode+' controls traverse doorways and room routes on all three enclosed decks',evidence.walks.filter(w=>w.mode===mode));

   await setup(0,{deck:'operations',scene:'spawn'});
   for(const to of ['command','operations','engineering','operations'])await liftLeg(to);
   pass('Actual '+mode+' Use completes both lift roundtrips with no combat/input leakage or saved-state changes',evidence.lifts.filter(l=>l.mode===mode));

   await setup(0);const preserved=(await ship()).storage;
   for(const id of ['east','north','south','observatory','west']){
    await place('station:'+id);const offered=await page.evaluate(()=>__wcRPG.interaction()),stationDeck=(await ship()).deck.id;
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
     const training=await ship();assert.equal(training.active,false,'Holodeck enters the real training course');assert(training.game.course.active);
     const returned=await home();assert(returned.active&&returned.insideHull,'Return reconstructs the enclosed ship');assert.equal(returned.game.course.active,false);
     assert.equal(returned.deck.id,stationDeck,'Training return restores the originating deck');
     assert.deepEqual({x:returned.game.player.x,y:returned.game.player.y},returned.spawn,'Return uses the active deck spawn');
    }
    evidence.stations.push({mode,id,deck:stationDeck,interaction:offered});
   }
   assert.deepEqual((await ship()).storage,preserved,'Station actions and training preserve campaign, discoveries, mastery, loadout and checkpoint');
   for(let gate=0;gate<8;gate++){
    await place('portal:'+gate);const offered=await page.evaluate(()=>__wcRPG.interaction());
    assert.equal(offered.kind,'gate');assert.equal(offered.targetName,path('portal:'+gate).name);
    assert.equal(offered.available,gate<4,'Chapter gate retains saved unlock state');evidence.gates.push({mode,gate,deck:path('portal:'+gate).deck,...offered});
   }
   await place('portal:4');
   assert(await page.locator('#interact').isHidden(),'The phone Use control stays hidden at a locked gate');
   if(mode==='keyboard')await tap('interact');else await page.evaluate(()=>__wcRPG.action('interact'));
   assert.equal((await state()).stage,-1,'Locked gate cannot deploy even if interaction is requested');
   assert.deepEqual((await ship()).storage,preserved,'Locked gate cannot modify progress');
   await place('portal:0');const missionDeck=(await ship()).deck.id;await tap('interact');
   const deployed=await state();assert.equal(deployed.stage,0,'Unlocked gate starts its actual chapter');assert(deployed.enemies.length>0);
   const returned=await home();assert.equal(returned.deck.id,missionDeck,'Mission return restores the departure deck');
   const afterMission=returned.storage;
   for(const key of ['campaign','mastery','claims'])assert.equal(afterMission[key],preserved[key],'Mission transition retains '+key);
   assert.equal(afterMission.checkpoint,null,'Starting a chapter consumes the previous checkpoint normally');
   pass('The five stations and eight gates retain their actions, unlocks and saved progress across decks with '+mode+' controls');

   for(const deck of initial.decks){
    const boundary=initial.visualCases.find(c=>c.deck===deck.id&&tagged(c,deck.id==='engineering'?'outer-engineering':'boundary'));
    assert(boundary,'Source-owned exterior boundary case for '+deck.id);
    for(const hero of [0,1,2]){
     await setup(hero,{deck:deck.id,caseId:boundary.id});
     const before=await state(),geometry=(await page.evaluate(()=>__wcRPG.shipCamera())).geometry;
     assert.equal(geometry.ceilingY,320,'Every station deck has a physical enclosed roof');
     if(hero===0){await down('jump');await step(before.movement.profile.jumpChargeSeconds);await up('jump');}
     else if(hero===1){await down('jump');await step(.8);await up('jump');}
     await move(boundary.dx,boundary.dy);if(hero===2)await tap('dash');
     const result=await page.evaluate(()=>{
      let s=__wcRPG.snapshot(),maxHeight=s.player.jumpHeight,inside=true,frames=0;
      const start={x:s.player.x,y:s.player.y};let maxDistance=0;
      for(;frames<100;frames++){
       s=__wcRPG.advance(1/60);maxHeight=Math.max(maxHeight,s.player.jumpHeight);
       inside=inside&&__wcRPG.shipContains(s.player.x,s.player.y,17);
       maxDistance=Math.max(maxDistance,Math.hypot(s.player.x-start.x,s.player.y-start.y));
      }
      __wcRPG.render();return {inside,maxHeight,maxDistance,game:s};
     });
     assert(result.inside,'Flight, charged leap and burst stay inside the full-height '+deck.id+' hull');
     assert(result.maxDistance>1,'Outward hardware input actually advances toward the hull');
     assert(result.maxHeight<=geometry.ceilingY-110+.1,'The complete airborne hero stays below the physical roof');
     if(hero===0)assert(result.maxHeight>120,'Faultline still performs a powerful charged leap indoors');
     if(hero===1)assert(result.maxHeight>60&&result.game.player.flight,'Daybreak still sustains flight indoors');
     const camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),deck.id+' airborne boundary '+hero);
     const item={mode,deck:deck.id,caseId:boundary.id,hero:result.game.name,maxDistance:result.maxDistance,maxHeight:result.maxHeight,inside:result.inside,camera};
     evidence.boundaries.push(item);await release();
     if(hero===0)await screenshot(deck.id+'-closed-boundary');
    }
   }
   // A real reactor-top launch would penetrate the roof without its physical
   // vertical collision. Only the starting pose is staged; Jump is real input.
   await setup(0,'ceiling-launch');await step(.05);
   const roof=await page.evaluate(()=>({game:__wcRPG.snapshot(),geometry:__wcRPG.shipCamera().geometry}));
   assert(Number.isFinite(roof.geometry.playerFootCeiling)&&roof.geometry.ceilingBodyClearance>=110,'Ship exposes its physical player/body ceiling clearance');
   assert(roof.game.movement.grounded&&roof.game.movement.floor>80,'Ceiling regression starts on actual raised furniture');
   await down('jump');await step(roof.game.movement.profile.jumpChargeSeconds);await up('jump');
   const capped=await page.evaluate(()=>{
    let s=__wcRPG.snapshot(),maxHeight=s.player.jumpHeight,hitCeiling=false;const cap=__wcRPG.shipCamera().geometry.playerFootCeiling;
    for(let n=0;n<120;n++){s=__wcRPG.advance(1/60);maxHeight=Math.max(maxHeight,s.player.jumpHeight);if(Math.abs(s.player.jumpHeight-cap)<.05&&s.player.vJump<=0)hitCeiling=true;}
    return {maxHeight,hitCeiling,game:s};
   });
   assert(capped.hitCeiling&&Math.abs(capped.maxHeight-roof.geometry.playerFootCeiling)<.1,'Actual charged launch contacts the ceiling and cancels upward speed');
   assert(capped.maxHeight+roof.geometry.ceilingBodyClearance<=roof.geometry.ceilingY+.1,'Whole hero stays below the visible roof');
   assert(capped.game.movement.grounded&&Math.abs(capped.game.player.jumpHeight-capped.game.movement.floor)<.1,'After ceiling contact the carried leap lands on the actual collision floor');
   evidence.bulkheads.push({mode,ceilingY:roof.geometry.ceilingY,footCeiling:roof.geometry.playerFootCeiling,maxHeight:capped.maxHeight,launchFloor:roof.game.movement.floor,landing:capped.game.player.jumpHeight,landingFloor:capped.game.movement.floor,grounded:capped.game.movement.grounded});
   pass('Full-height walls and roofs contain charged leaps, sustained flight and bursts on every deck with '+mode+' controls',evidence.boundaries.filter(b=>b.mode===mode));

   await setup(0,{deck:'operations',scene:'spawn'});await liftLeg('engineering');const beforeReload=await ship();
   await page.reload({waitUntil:'load'});
   await page.waitForFunction(()=>window.__wcRPG?.shipSnapshot&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
   if(mode==='touch')await page.locator('#play').tap();else await page.locator('#play').click();
   const reloaded=await ship();assert(reloaded.active&&reloaded.insideHull,'Reload restores the enclosed ship');
   assert.equal(reloaded.deck.id,'engineering','Reload preserves the selected deck in its own save key');
   assert.equal(reloaded.deckStorage,beforeReload.deckStorage,'Deck persistence is stable across reload');
   assert.deepEqual(reloaded.storage,beforeReload.storage,'Campaign, discoveries, checkpoint and mastery survive reload');
   assert.deepEqual(await page.evaluate(()=>__wcRPG.progress(0)),savedProgress,'Skill tree and reordered loadout survive every ship transition');
   assert.deepEqual(errors,[],'No spaceship runtime errors');
   pass('The three-deck station and original hero progress survive a normal reload on '+mode);
  }catch(error){
   const ui=await page.evaluate(()=>({screen:document.documentElement.dataset.wcScreen,overlayOpen:document.getElementById('overlay').classList.contains('open'),input:__wcRPG.input(),events:window.__wcShipPointerTrace||[]})).catch(()=>null);
   evidence.failure={mode,error:String(error),state:await ship().catch(()=>null),ui,errors};report.spaceshipFailure=evidence.failure;
   const file=prefix+'-spaceship-failure-'+mode+'.png';await page.screenshot({path:file}).then(()=>report.screens.push(file)).catch(()=>{});throw error;
  }finally{await release().catch(()=>{});await context.close();fs.writeFileSync(prefix+'-spaceship-report.json',JSON.stringify(evidence,null,2));}
 }
 report.spaceship=evidence;
};
