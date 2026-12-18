/* Real mouse/touch orbit, independent camera containment, and input ownership. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const {assertInteriorCamera,readInteriorCamera}=require('./camera-verify.cjs');
const angleDifference=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const direction=p=>{const length=Math.hypot(p.moveX,p.moveY)||1;return {x:p.moveX/length,y:p.moveY/length};};
const dot=(a,b)=>a.x*b.x+a.y*b.y;

module.exports=async function verifyManualCamera({browser,url,prefix='local',report,pass}){
 const evidence={modes:[],screens:[]};
 for(const mode of ['mouse','touch']){
  const viewport=mode==='touch'?{width:844,height:390}:{width:1100,height:650};
  const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:mode==='touch',hasTouch:mode==='touch',serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],contacts=new Map();
  const cdp=mode==='touch'?await context.newCDPSession(page):null;
  let mouseDown=false,moveHeld=false;
  page.on('pageerror',error=>errors.push(error.message));
  const read=()=>page.evaluate(()=>({game:__wcRPG.snapshot(),input:__wcRPG.input(),camera:__wcRPG.cameraControl()}));
  const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
  const frame=seconds=>page.evaluate(seconds=>{const running=!__wcRPG.snapshot().paused;__wcRPG.advance(seconds);if(running)__wcRPG.configure({running:true});__wcRPG.render();return {game:__wcRPG.snapshot(),input:__wcRPG.input(),camera:__wcRPG.cameraControl()};},seconds);
  const saved=()=>page.evaluate(()=>Object.fromEntries(['worlds-collide-v1','worlds-collide-rpg-v1','worlds-collide-v9-checkpoint','worlds-collide-v10-station-discoveries'].map(key=>[key,localStorage.getItem(key)])));
  const center=async selector=>{const b=await page.locator(selector).boundingBox();assert(b,'Visible '+selector);return {x:b.x+b.width/2,y:b.y+b.height/2,width:b.width,height:b.height};};
  const finger=(id,point)=>({id,x:point.x,y:point.y,radiusX:7,radiusY:7,force:1});
  const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  // Only start over the real canvas. Existing buttons and labels retain their
  // actual hit testing; a gesture never bypasses an overlay to force orbit.
  const emptyPoint=()=>page.evaluate(()=>{
   const c=document.querySelector('#world'),b=c.getBoundingClientRect();
   const panels=[...document.querySelectorAll('#status,#radar,#zone,#bossHUD,#prompt,#message')].filter(node=>{
    const style=getComputedStyle(node);return node.getClientRects().length&&style.visibility!=='hidden'&&Number(style.opacity)>.01&&(node.id==='radar'||node.textContent.trim());
   }).map(node=>node.getBoundingClientRect());
   for(const fy of [.43,.5,.34,.58])for(const fx of [.55,.62,.48,.7]){
    const x=b.left+b.width*fx,y=b.top+b.height*fy;
    if(document.elementFromPoint(x,y)===c&&!panels.some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom))return {x,y};
   }
   throw Error('No unobstructed canvas point is available for looking around');
  });
  async function waitReleased(){await page.waitForFunction(()=>__wcRPG.input().cameraPointer===null,{},{polling:40,timeout:5000});}
  async function beginLook(button='left'){
   await run();const p=await emptyPoint();
   if(mode==='mouse'){await page.mouse.move(p.x,p.y);await page.mouse.down({button});mouseDown=button;}
   else{const contact=finger(1,p);contacts.set('look',contact);await touch('touchStart',[contact]);}
   await page.waitForFunction(()=>__wcRPG.input().cameraPointer!==null,{},{polling:40,timeout:5000});return p;
  }
  async function moveLook(p){
   if(mode==='mouse')await page.mouse.move(p.x,p.y,{steps:4});
   else{const contact={...contacts.get('look'),x:p.x,y:p.y};contacts.set('look',contact);await touch('touchMove',[contact]);}
   return frame(0);
  }
  async function endLook(){
   if(mode==='mouse'&&mouseDown){await page.mouse.up({button:mouseDown});mouseDown=false;}
   else if(mode==='touch'&&contacts.has('look')){await touch('touchEnd',[contacts.get('look')]);contacts.delete('look');}
   await waitReleased();return frame(0);
  }
  async function drag(dx,dy=0,button='left'){
   const p=await beginLook(button);await moveLook({x:p.x+dx,y:p.y+dy});return endLook();
  }
  async function recenter(keyboard=false){
   await run();
   if(keyboard)await page.keyboard.press('c');
   else if((await read()).camera.manual){if(mode==='touch')await page.locator('#cameraReset').tap();else await page.locator('#cameraReset').click();}
   const state=await frame(0);assert.equal(state.camera.manual,false,'The camera returns to automatic framing');return state;
  }
  async function setup(deck='operations'){
   await page.evaluate(deck=>{__wcRPG.shipSetup(3,{deck,scene:'spawn'});__wcRPG.render();},deck);await recenter(true);return read();
  }
  async function holdMovement(){
   await run();
   if(mode==='mouse')await page.keyboard.down('d');
   else{const b=await center('#stick'),p=finger(2,{x:b.x+b.width*.335,y:b.y});contacts.set('stick',p);await touch('touchStart',[p]);}
   moveHeld=true;return frame(.1);
  }
  async function releaseMovement(){
   if(!moveHeld)return;
   if(mode==='mouse')await page.keyboard.up('d');
   else if(contacts.has('stick')){await touch('touchEnd',[contacts.get('stick')]);contacts.delete('stick');await page.waitForFunction(()=>__wcRPG.input().joyId===null,{},{polling:40,timeout:5000});}
   moveHeld=false;
  }
  async function screenshot(label){const file=prefix+'-camera-manual-'+mode+'-'+label+'.png';await page.screenshot({path:file});report.screens.push(file);evidence.screens.push(file);}
  try{
   await page.goto(url,{waitUntil:'load',timeout:60000});
   await page.waitForFunction(()=>window.__wcRPG?.cameraControl&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
   if(mode==='touch')await page.locator('#play').tap();else await page.locator('#play').click();
   await page.evaluate(()=>__wcRPG.freezeClock(true));
   await setup();const before=await read(),storage=await saved();
   assert.equal(before.camera.manual,false,'New play begins with the adaptive camera');
   // A relaxed tap or small finger jitter is neither a look command nor an attack.
   const tapStart=await beginLook();await moveLook({x:tapStart.x+2,y:tapStart.y+2});const tapped=await endLook();
   assert.equal(tapped.camera.manual,false,'A canvas tap stays below the intentional drag threshold');
   assert.equal(tapped.game.player.attack,before.game.player.attack,'A canvas tap cannot attack');
   assert.equal(tapped.input.attacking,false);assert.equal(tapped.input.cameraDragging,false);

   const rotations=[];let totalRotation=0,lastYaw=tapped.camera.yaw;
   for(let i=0;i<6;i++){
    const state=await drag(viewport.width*.25);
    assert.equal(state.camera.manual,true,'Dragging enables manual look');
    const delta=angleDifference(state.camera.yaw,lastYaw);assert(Math.abs(delta)>.1,'Each real horizontal drag changes the camera angle');
    totalRotation+=Math.abs(delta);lastYaw=state.camera.yaw;
    const camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),mode+' orbit '+i);
    rotations.push({yaw:state.camera.yaw,pitch:state.camera.pitch,...camera});
   }
   assert(totalRotation>Math.PI*2,'Real drags can rotate through a complete 360-degree view');
   const released=await read(),settled=await frame(.8);
   assert(Math.abs(angleDifference(settled.camera.yaw,released.camera.yaw))<.001,'The chosen view remains after releasing the look control');
   assert.equal(settled.camera.manual,true,'Movement-free idle does not force automatic recentering');
   assert.equal(settled.input.cameraPointer,null);assert.equal(settled.input.attacking,false);
   const pitches=[];
   for(const sign of [-1,1])for(let i=0;i<3;i++){
    const state=await drag(0,sign*viewport.height*.32);pitches.push(state.camera.pitch);
    assert(state.camera.pitch>=state.camera.minPitch-1e-6&&state.camera.pitch<=state.camera.maxPitch+1e-6,'Vertical look stays within usable pitch limits');
    assertInteriorCamera(await page.evaluate(readInteriorCamera),mode+' pitch '+sign+'/'+i);
   }
   const bounded=await read();
   assert(Math.abs(Math.min(...pitches)-bounded.camera.minPitch)<.001,'Downward look reaches its safe lower limit');
   assert(Math.abs(Math.max(...pitches)-bounded.camera.maxPitch)<.001,'Upward look reaches its safe upper limit');
   assert.deepEqual(await saved(),storage,'Looking around does not change progression or saves');
   await recenter();
   assert.equal((await read()).input.cameraPointer,null,'The recenter button does not capture a look gesture');
   await drag(viewport.width*.12,0,mode==='mouse'?'right':'left');await recenter(true);
   pass('Real '+mode+' drag supports full orbit, bounded pitch, persistent view and button/keyboard recentering');

   // Read the independently rendered geometry at arbitrary angles, on all decks.
   const decks=[];
   for(const deck of ['command','operations','engineering']){
    await setup(deck);const savedBefore=await saved(),views=[];
    for(let i=0;i<4;i++){
     const s=await drag(viewport.width*.25,i===1?-viewport.height*.08:0);
     const camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),mode+' '+deck+' manual view '+i);
     assert.equal(s.camera.view.kind,'interior');views.push({yaw:s.camera.yaw,pitch:s.camera.pitch,...camera});
    }
    await screenshot(deck);assert.deepEqual(await saved(),savedBefore,'Manual '+deck+' views preserve saved progress');decks.push({deck,views});
   }
   await page.evaluate(()=>{__wcRPG.cameraScene('mission',{hero:3});__wcRPG.configure({running:true});__wcRPG.render();});
   await recenter(true);const missionBefore=await read(),missionSave=await saved();
   const wallView=await drag(viewport.width*.14,-viewport.height*.04);
   assert(Number.isFinite(wallView.camera.view.heroOpacity)&&wallView.camera.view.heroOpacity>=0&&wallView.camera.view.heroOpacity<=1,'A close mission wall keeps hero opacity bounded');
   if(wallView.camera.view.boomDistance<56)assert(wallView.camera.view.blockedBy,'A shortened mission view has a real blocking object');
   // The fixture intentionally stands against a foreground building. Turn
   // around it before requiring a readable third-person hero: looking into
   // that wall is allowed to use the camera's physical proximity fade.
   await recenter(true);let mission=await read();
   for(let turn=0;Math.abs(angleDifference(Math.PI,mission.camera.yaw))>.04&&turn<8;turn++){
    const remaining=angleDifference(Math.PI,mission.camera.yaw);
    // Bound each genuine swipe to the available canvas; both layouts put
    // the camera north of the hero, away from the same foreground building.
    const dx=Math.max(-viewport.width*.25,Math.min(viewport.width*.25,-remaining/.006));
    mission=await drag(dx);
   }
   assert(Math.abs(angleDifference(Math.PI,mission.camera.yaw))<=.04,'Both layouts reach the same unobstructed mission viewing direction through real drags');
   assert.equal(mission.camera.manual,true);assert.equal(mission.camera.view.kind,'world');
   assert(Math.abs(angleDifference(mission.camera.yaw,missionBefore.camera.yaw))>.1,'The same real drag rotates the mission camera');
   for(const key of ['eye','target'])assert(mission.camera.view[key].length===3&&mission.camera.view[key].every(Number.isFinite),'Finite mission '+key);
   const pixels=await page.evaluate(()=>{__wcVisibility.enable(true);return __wcVerifyPixels();});
   assert.equal(pixels.glError,0);assert(pixels.pixels>500,'Manual mission view still renders the hero through its building visibility system');
   assert.deepEqual(await saved(),missionSave,'Mission look leaves the campaign unchanged');await screenshot('mission');
   pass('Manual '+mode+' camera remains inside all three enclosed decks and preserves rendered mission visibility');

   await setup('command');const protectedSave=await saved();
   const held=await holdMovement(),initialDirection=direction(held.game.player),heldBasis=await page.evaluate(()=>__wcRPG.shipScreenInput(1,0));
   const lookStart=await beginLook();await moveLook({x:lookStart.x+viewport.width*.25,y:lookStart.y});
   let concurrent=await frame(.12);
   assert(concurrent.input.cameraPointer!==null,'The look contact is owned while movement is held');
   assert(dot(direction(concurrent.game.player),initialDirection)>.995,'Looking while holding movement preserves its world direction');
   assert.deepEqual(await page.evaluate(()=>__wcRPG.shipScreenInput(1,0)),heldBasis,'Manual rotation retains the uninterrupted input basis');
   if(mode==='touch'){
    const attack=finger(3,await center('#attack'));contacts.set('attack',attack);await touch('touchStart',[attack]);
    concurrent=await frame(.1);
    assert(concurrent.input.attacking&&concurrent.input.joyId!==null&&concurrent.input.cameraPointer!==null,'Movement, looking and held attack have simultaneous independent owners');
    assert.equal(new Set([concurrent.input.joyId,concurrent.input.cameraPointer,concurrent.input.attackPointer]).size,3);
    await touch('touchEnd',[attack]);contacts.delete('attack');
    await page.waitForFunction(()=>__wcRPG.input().attackPointer===null,{},{polling:40,timeout:5000});
    assert((await read()).input.cameraPointer!==null,'Releasing Attack leaves the camera contact alone');
   }
   await endLook();await releaseMovement();
   const neutral=await read(),yaw=neutral.camera.yaw;
   await holdMovement();const rebased=await frame(.1),expected={x:Math.cos(yaw),y:-Math.sin(yaw)};
   assert(dot(direction(rebased.game.player),expected)>.995,'A fresh movement press follows the newly chosen camera angle');
   assert(dot(expected,initialDirection)<.95,'The movement rebase is checked after a material camera turn');
   if(mode==='touch'){
    const reset=finger(4,await center('#cameraReset'));await touch('touchStart',[reset]);await touch('touchEnd',[reset]);
   }else await page.keyboard.press('c');
   const recenteredWhileHeld=await frame(.12);
   assert.equal(recenteredWhileHeld.camera.manual,false,'Recenter remains available while moving');
   assert(dot(direction(recenteredWhileHeld.game.player),expected)>.9999,'Recentering preserves the direction of the still-held movement control');
   if(mode==='touch')assert(recenteredWhileHeld.input.joyId!==null,'Touch recenter leaves the movement thumb owned');
   await releaseMovement();await frame(.2);
   assert.deepEqual(await saved(),protectedSave,'Simultaneous look and controls preserve saved progress');
   pass('Manual '+mode+' orbit preserves an unchanged movement hold and rebases on a fresh press without stealing combat input');

   // A gesture started on Attack belongs to Attack even when dragged into the world.
   await setup();const menuBaseline=await read(),attackPoint=await center('#attack'),worldPoint=await emptyPoint();
   if(mode==='mouse'){
    await page.mouse.move(attackPoint.x,attackPoint.y);await page.mouse.down();await page.mouse.move(worldPoint.x,worldPoint.y);await page.mouse.up();
   }else{
    const attack=finger(3,attackPoint);await touch('touchStart',[attack]);await touch('touchMove',[{...attack,...worldPoint}]);await touch('touchEnd',[{...attack,...worldPoint}]);
   }
   assert.equal((await read()).camera.manual,menuBaseline.camera.manual,'Dragging an existing control cannot begin camera orbit');
   assert.equal((await read()).input.cameraPointer,null,'Existing control captures do not become camera captures');
   const cancelStart=await beginLook();await moveLook({x:cancelStart.x+80,y:cancelStart.y});
   const cancelledView=(await read()).camera;
   if(mode==='touch'){await touch('touchCancel',[]);contacts.clear();}
   else{
    await page.evaluate(()=>{const id=__wcRPG.input().cameraPointer;document.getElementById('world').releasePointerCapture(id);});
    // Capture release is pending until the browser processes its next native
    // pointer event. That event must clear ownership before its movement runs.
    await page.mouse.move(cancelStart.x+160,cancelStart.y);
   }
   await waitReleased();assert.equal((await read()).input.cameraDragging,false,'Cancellation/lost capture releases camera drag state');
   if(mode==='mouse'){await page.mouse.up();mouseDown=false;}
   const cancelled=await frame(0);assert(Math.abs(angleDifference(cancelled.camera.yaw,cancelledView.yaw))<.001,'An unowned contact cannot continue rotating the camera');
   const blurStart=await beginLook();await moveLook({x:blurStart.x+80,y:blurStart.y});
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await waitReleased();
   assert.equal((await read()).input.cameraDragging,false,'Window blur clears look ownership');
   if(mode==='mouse'){await page.mouse.up();mouseDown=false;}else{await touch('touchCancel',[]);contacts.clear();}
   const pauseStart=await beginLook();await moveLook({x:pauseStart.x+80,y:pauseStart.y});
   await page.keyboard.press('Escape');await page.locator('#resume').waitFor({state:'visible'});
   const paused=await read();assert(paused.game.paused);assert.equal(paused.input.cameraPointer,null);assert.equal(paused.input.cameraDragging,false);
   await page.keyboard.press('c');assert.equal((await read()).camera.manual,paused.camera.manual,'Camera shortcuts stay inactive inside menus');
   if(mode==='mouse'){await page.mouse.up();mouseDown=false;}else{await touch('touchCancel',[]);contacts.clear();}
   if(mode==='touch')await page.locator('#resume').tap();else await page.locator('#resume').click();
   if(mode==='touch'){
    await beginLook();await page.setViewportSize({width:390,height:844});await waitReleased();
    assert.equal((await read()).input.cameraPointer,null,'Portrait rotation releases an active look gesture');
    await touch('touchCancel',[]);contacts.clear();await page.setViewportSize(viewport);await run();
    for(const size of [{width:667,height:375},viewport]){
     await page.setViewportSize(size);await run();const b=await page.locator('#cameraReset').boundingBox();
     assert(b&&b.width>=44&&b.height>=44,'Recenter has a full touch target');
     assert(b.x>=0&&b.y>=0&&b.x+b.width<=size.width+1&&b.y+b.height<=size.height+1,'Recenter stays inside the landscape viewport');
     for(const other of await page.locator('#topright button:not(#cameraReset)').all()){
      const q=await other.boundingBox();if(q)assert(Math.min(b.x+b.width,q.x+q.width)-Math.max(b.x,q.x)<=1||Math.min(b.y+b.height,q.y+q.height)-Math.max(b.y,q.y)<=1,'Recenter has a separate top-bar hit target');
     }
     const hit=await page.locator('#cameraReset').evaluate(button=>{const b=button.getBoundingClientRect();return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('#cameraReset')===button;});
     assert(hit,'Recenter is not covered by another overlay');
    }
    await drag(viewport.width*.12);await recenter();
   }
   assert.deepEqual(errors,[],'No runtime errors during manual camera and ownership checks');
   evidence.modes.push({mode,totalRotation,pitchRange:[Math.min(...pitches),Math.max(...pitches)],rotations,decks,missionPixels:pixels.pixels});
   pass('Manual '+mode+' look respects UI capture and clears safely on '+(mode==='touch'?'touch cancellation and portrait rotation':'lost capture')+', blur and pause');
  }catch(error){
   evidence.failure={mode,error:String(error),state:await read().catch(()=>null),errors};
   const file=prefix+'-camera-manual-failure-'+mode+'.png';await page.screenshot({path:file}).then(()=>report.screens.push(file)).catch(()=>{});throw error;
  }finally{
   if(cdp)await touch('touchCancel',[]).catch(()=>{});
   if(mouseDown)await page.mouse.up({button:mouseDown}).catch(()=>{});
   await context.close();fs.writeFileSync(prefix+'-manual-camera-report.json',JSON.stringify(evidence,null,2));
  }
 }
 report.manualCamera=evidence;
};
