/* Real touch direction, deliberate steering, two-thumb traversal and saved control preferences. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const angleDifference=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const length=v=>Math.hypot(v.x,v.y);
const unit=v=>{const n=length(v)||1;return {x:v.x/n,y:v.y/n};};
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const overlap=(a,b)=>Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1;

module.exports=async function verifyJoystickPrecision({browser,url,prefix='local',report,pass,settingsOnly=false}){
 const evidence={browser:browser.version(),scope:settingsOnly?'settings':'all',directions:[],steering:[],sizes:[],resizes:[],preferences:[],pointerDeliveries:[],pointerReleases:[],uiTransitions:[],editorDrags:[],editorActionChecks:[],screens:[]};
 const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[],contacts=new Map(),contactStarts=new Map();
 page.on('pageerror',error=>errors.push(error.message));
 const read=()=>page.evaluate(()=>({game:__wcRPG.snapshot(),input:__wcRPG.input(),camera:__wcRPG.cameraControl(),controls:__wcRPG.controls(),basis:__wcRPG.shipScreenInput(1,0),pointerEvent:window.__wcPrecisionPointerEvents?.at(-1)||null}));
 const layoutFrame=()=>page.evaluate(()=>({browser:{width:innerWidth,height:innerHeight},resolved:__wcRPG.controls().viewport,boxes:Object.fromEntries(['attack','jump','stick'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [id,{x:r.x,y:r.y,width:r.width,height:r.height}];}))}));
 const resize=async size=>{
  const before=await layoutFrame();await page.setViewportSize(size);const immediate=await layoutFrame();
  await page.waitForFunction(({width,height})=>{const v=__wcRPG.controls().viewport;return v.width===width&&v.height===height;},size,{polling:'raf',timeout:5000});
  evidence.resizes.push({requested:size,before,immediate,settled:await layoutFrame()});
 };
 const saved=()=>page.evaluate(()=>Object.fromEntries(['worlds-collide-v1','worlds-collide-rpg-v1','worlds-collide-v9-checkpoint','worlds-collide-v10-station-discoveries'].map(key=>[key,localStorage.getItem(key)])));
 const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
 const frame=(seconds=0,render=true)=>page.evaluate(({seconds,render})=>{__wcRPG.advance(seconds);__wcRPG.configure({running:true});if(render)__wcRPG.render();return {game:__wcRPG.snapshot(),input:__wcRPG.input(),camera:__wcRPG.cameraControl(),controls:__wcRPG.controls(),basis:__wcRPG.shipScreenInput(1,0)};},{seconds,render});
 const center=async selector=>{const b=await page.locator(selector).boundingBox();assert(b,'Visible '+selector);return {x:b.x+b.width/2,y:b.y+b.height/2,width:b.width,height:b.height};};
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const finger=(id,p)=>({id,x:p.x,y:p.y,radiusX:7,radiusY:7,force:1});
 const pointerCursor=()=>page.evaluate(()=>window.__wcPrecisionPointerEvents?.at(-1)?.sequence||0);
 async function waitPointer(type,point,after,pointerId=null){
  const handle=await page.waitForFunction(({type,point,after,pointerId})=>(window.__wcPrecisionPointerEvents||[]).find(event=>event.sequence>after&&event.type===type&&event.trusted&&(pointerId===null||event.pointerId===pointerId)&&(point===null||Math.abs(event.x-point.x)<.01&&Math.abs(event.y-point.y)<.01)),{type,point,after,pointerId},{polling:'raf',timeout:10000});
  const event=await handle.jsonValue();await handle.dispose();return event;
 }
 function allocateContactId(){
  const used=new Set([...contacts.values()].map(contact=>contact.id));
  assert.equal(used.size,contacts.size,'Every live touch owner has a distinct protocol contact ID');
  // Keep CDP contacts inside the range supported by current Chrome. ID 0 is
  // reserved for Playwright taps; a live contact is never reused.
  const id=Array.from({length:15},(_,i)=>i+1).find(value=>!used.has(value));
  assert(id!==undefined,'A released or cancelled contact ID is available');return id;
 }
 async function begin(name,p,resume=true){assert(!contacts.has(name),'No duplicate live touch owner '+name);if(resume)await run();const f=finger(allocateContactId(),p),after=await pointerCursor();contacts.set(name,f);await touch('touchStart',[f]);contactStarts.set(name,await waitPointer('pointerdown',f,after));return f;}
 async function move(name,p){
  const f={...contacts.get(name),x:p.x,y:p.y},origin=contactStarts.get(name);assert(Number.isFinite(f.id)&&origin,'Owned contact '+name);
  const after=await pointerCursor();contacts.set(name,f);await touch('touchMove',[f]);
  const immediate=await page.evaluate(()=>({at:performance.now(),joy:__wcRPG.input().joy,pointerEvent:window.__wcPrecisionPointerEvents.at(-1)}));
  // CDP acknowledgment can precede the coalesced DOM move. Observe delivery
  // to this physical pointer and position before reading gameplay state.
  const acknowledged=await waitPointer('pointermove',f,after,origin.pointerId);
  evidence.pointerDeliveries.push({name,dispatched:f,after,origin,immediate,acknowledged});return f;
 }
 async function end(name){const f=contacts.get(name);if(f){const origin=contactStarts.get(name),after=await pointerCursor();await touch('touchEnd',[f]);const acknowledged=await waitPointer('pointerup',f,after,origin.pointerId);evidence.pointerReleases.push({name,dispatched:f,after,acknowledged});contacts.delete(name);contactStarts.delete(name);}}
 async function cancelAll(){if(contacts.size)await touch('touchCancel',[]);contacts.clear();contactStarts.clear();}
 async function setup(hero=3){await cancelAll();await page.evaluate(hero=>{__wcRPG.setup(hero);__wcRPG.configure({running:true});__wcRPG.render();},hero);await page.keyboard.press('c');return frame(0);}
 async function stickPoint(vector){const b=await center('#stick');return {x:b.x+vector.x*b.width*.33,y:b.y+vector.y*b.height*.33};}
 async function holdStick(vector){return begin('stick',await stickPoint(vector));}
 async function steerStick(vector){return move('stick',await stickPoint(vector));}
 async function waitNeutral(){await page.waitForFunction(()=>__wcRPG.input().joyId===null&&__wcRPG.input().jumpPointer===null,{},{polling:30,timeout:5000});}
 async function emptyPoint(){return page.evaluate(()=>{
  const canvas=document.getElementById('world'),rect=canvas.getBoundingClientRect();
  const reserved=[...document.querySelectorAll('#status,#radar,#zone,#bossHUD,#prompt,#message')].filter(n=>n.getClientRects().length&&(n.id==='radar'||n.textContent.trim())&&getComputedStyle(n).visibility!=='hidden').map(n=>n.getBoundingClientRect());
  for(const fy of [.43,.5,.35,.58])for(const fx of [.49,.55,.43,.61]){
   const x=rect.left+rect.width*fx,y=rect.top+rect.height*fy;
   if(document.elementFromPoint(x,y)===canvas&&!reserved.some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom))return {x,y};
  }
  throw Error('No clear camera-look surface');
 });}
 async function look(dx,dy=0,hold=false){const p=await emptyPoint();await begin('look',p);await move('look',{x:p.x+dx,y:p.y+dy});const s=await frame(0);if(!hold)await end('look');return s;}
 function viewDirection(camera,vector){
  const view=camera.view;assert(view?.eye&&view?.target,'The actually rendered camera publishes its transform');
  const back=unit({x:view.eye[0]-view.target[0],y:view.eye[2]-view.target[2]});
  return unit({x:back.y*vector.x+back.x*vector.y,y:-back.x*vector.x+back.y*vector.y});
 }
 async function screenshot(label){const file=prefix+'-controls-precision-'+label+'.png';await page.screenshot({path:file});report.screens.push(file);evidence.screens.push(file);}
 const uiState=()=>page.evaluate(()=>({screen:document.documentElement.dataset.wcScreen,overlayOpen:document.getElementById('overlay').classList.contains('open'),editing:__wcRPG.controls().editing,paused:__wcRPG.snapshot().paused,clickEvents:(window.__wcPrecisionClickEvents||[]).slice(-6)}));
 async function waitScreen(screen){
  await page.waitForFunction(screen=>document.documentElement.dataset.wcScreen===screen&&(screen?document.getElementById('overlay').classList.contains('open'):!document.getElementById('overlay').classList.contains('open')&&!document.getElementById('hud').inert&&!__wcRPG.snapshot().paused),screen,{polling:'raf',timeout:10000});
  if(screen==='control-settings'){await page.locator('#wcButtonScale').waitFor({state:'visible'});await page.locator('#wcEdit-stick').waitFor({state:'detached'});}
  if(screen==='control-layout')await page.locator('#wcEdit-stick').waitFor({state:'visible'});
 }
 async function tapUI(selector,screen,replacesPanel=false){
  const previous=replacesPanel?await page.locator('#panel').evaluateHandle(el=>el.firstElementChild):null;
  const transition={selector,expectedScreen:screen,before:await uiState()};evidence.uiTransitions.push(transition);
  try{await page.locator(selector).tap();transition.immediate=await uiState();if(previous)await page.waitForFunction(node=>!node.isConnected,previous,{polling:'raf',timeout:10000});await waitScreen(screen);transition.completed=await uiState();}
  finally{if(previous)await previous.dispose();}
 }
 async function openControls(){await cancelAll();await run();await tapUI('#pause','pause');await tapUI('#controlSettings','control-settings');}
 async function closeControls(){await tapUI('#back','pause');await tapUI('#resume','');await run();return frame(0);}
 async function dragEditorStick(){
  const before=await center('#wcEdit-stick'),requested={x:before.x+18,y:before.y-18};
  await begin('edit',{x:before.x,y:before.y},false);await move('edit',requested);const moved=await center('#wcEdit-stick');
  evidence.editorDrags.push({before,requested,moved});assert(Math.hypot(moved.x-requested.x,moved.y-requested.y)<1,'The actual editor handle follows the requested 18px drag');await end('edit');
 }
 async function verifyEditorRelease(selector){
  const before=(await read()).controls.prefs,stick=await center('#wcEdit-stick'),button=await center(selector),record={selector,before,stick};evidence.editorActionChecks.push(record);
  async function unchanged(label){
   const state=await read();assert(state.game.paused&&state.controls.editing,selector+' '+label+' stays in the paused editor');assert.deepEqual(state.controls.prefs,before,selector+' '+label+' leaves saved preferences unchanged');
   const draft=await center('#wcEdit-stick');assert(Math.hypot(draft.x-stick.x,draft.y-stick.y)<1,selector+' '+label+' leaves the dragged draft unchanged');return {screen:(await uiState()).screen,draft,prefs:state.controls.prefs};
  }
  await begin('editor-action',button,false);record.held=await unchanged('held press');
  const owner=contactStarts.get('editor-action').pointerId,after=await pointerCursor();await cancelAll();record.cancelEvent=await waitPointer('pointercancel',null,after,owner);record.cancelled=await unchanged('cancelled press');
  await begin('editor-action',button,false);const viewport=page.viewportSize();await move('editor-action',{x:viewport.width*.5,y:viewport.height*.6});await end('editor-action');record.outside=await unchanged('release outside');
 }
 async function slider(selector,value){
  const range=page.locator(selector),limits=await range.evaluate(el=>({min:Number(el.min),max:Number(el.max),step:Number(el.step)||1}));
  assert(value>=limits.min&&value<=limits.max,'Requested setting lies in its usable range');
  await range.focus();await page.keyboard.press('Home');
  const steps=Math.round((value-limits.min)/limits.step);for(let i=0;i<steps;i++)await page.keyboard.press('ArrowRight');
  assert(Math.abs(Number(await range.inputValue())-value)<.001,'Native keyboard input sets '+selector);
 }
 async function layout(width,height,scale){
  const ids=['attack','jump','dash','guard','special','skill2','skill3','ultimate'],boxes={};
  for(const id of ids){
   const b=await page.locator('#'+id).boundingBox();assert(b,'Visible '+id);boxes[id]=b;
   assert(b.width>=44-.01&&b.height>=44-.01,id+' keeps a 44px touch target');
   assert(b.x>=0&&b.y>=0&&b.x+b.width<=width+.5&&b.y+b.height<=height+.5,id+' is inside the landscape viewport');
   assert(await page.locator('#'+id).evaluate(el=>{const b=el.getBoundingClientRect();return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('#'+el.id)===el;}),id+' receives a touch at its visible center');
  }
  const entries=Object.entries(boxes);for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++)assert(!overlap(entries[i][1],entries[j][1]),'Separate '+entries[i][0]+' and '+entries[j][0]+' touch targets');
  const hud=await page.evaluate(()=>Object.fromEntries(['status','topright','radar','zone','bossHUD'].map(id=>{const el=document.getElementById(id),style=getComputedStyle(el),r=el.getBoundingClientRect();return [id,r.width&&r.height&&style.visibility!=='hidden'&&Number(style.opacity)>.01?{x:r.x,y:r.y,width:r.width,height:r.height}:null];}).filter(([,r])=>r)));
  for(const [id,b]of entries)for(const [name,r]of Object.entries(hud))assert(!overlap(b,r),id+' leaves the visible '+name+' HUD clear after closing settings');
  const stick=await page.locator('#stick').boundingBox();assert(stick&&stick.width>=44&&stick.height>=44);
  assert(stick.x+stick.width<=width*.4,'Movement stays under the left thumb');
  for(const [id,b]of entries)assert(!overlap(stick,b),'The movement stick is independent from '+id);
  const jump=boxes.jump,attack=boxes.attack;
  assert(jump.x>width*.5&&attack.x>jump.x,'Jump sits on the right beside Attack');
  assert(jump.width>=55&&attack.width>=60,'Jump and Attack remain the large primary controls');
  const reach=Math.hypot(jump.x+jump.width/2-attack.x-attack.width/2,jump.y+jump.height/2-attack.y-attack.height/2);
  assert(reach<=140,'Jump is reachable beside Attack without crossing the play field');
  evidence.sizes.push({width,height,scale,boxes,stick,hud,jumpAttackReach:reach});return boxes;
 }
 try{
  await page.addInitScript(()=>{
   let sequence=0,clickSequence=0;window.__wcPrecisionPointerEvents=[];window.__wcPrecisionClickEvents=[];
   for(const capture of [true,false])document.addEventListener('click',event=>{
    const entry={sequence:++clickSequence,phase:capture?'capture':'bubble',target:event.target.id,control:event.target.closest?.('button,#stick')?.id||null,pointerId:event.pointerId,pointerType:event.pointerType,trusted:event.isTrusted,defaultPrevented:event.defaultPrevented,screen:document.documentElement.dataset.wcScreen,observedAt:performance.now()};
    window.__wcPrecisionClickEvents.push(entry);setTimeout(()=>{entry.defaultPreventedAfter=event.defaultPrevented;entry.screenAfter=document.documentElement.dataset.wcScreen;},0);
   },capture);
   for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,event=>{
    if(event.pointerType!=='touch')return;
    const trace=window.__wcPrecisionPointerEvents;
    const rect=document.getElementById('stick')?.getBoundingClientRect(),stickBounds=rect?{x:rect.x,y:rect.y,width:rect.width,height:rect.height}:null;
    trace.push({sequence:++sequence,type,target:event.target.id,control:event.target.closest?.('button,#stick')?.id||null,pointerId:event.pointerId,x:event.clientX,y:event.clientY,buttons:event.buttons,trusted:event.isTrusted,timeStamp:event.timeStamp,observedAt:performance.now(),stickBounds,joy:window.__wcRPG?.input().joy||null});
    if(trace.length>512)trace.shift();
   });
  });
  await page.goto(url,{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=>window.__wcRPG?.controls&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
  await page.evaluate(()=>__wcRPG.freezeClock(true));await tapUI('#play','');
  await setup();
  if(!settingsOnly){
  // These actual contacts check the radial input independently of the movement
  // implementation: oblique directions must not collapse into eight axes.
  for(let i=0;i<16;i++){
   const angle=i*Math.PI/8,vector={x:Math.cos(angle)*.72,y:Math.sin(angle)*.72};
   await setup();await holdStick(vector);const state=await frame(.12,false),actual=state.input.joy;
   assert(length(actual)>.5&&length(actual)<=1,'A deliberate thumb displacement has proportional usable magnitude');
   const error=Math.abs(angleDifference(Math.atan2(actual.y,actual.x),angle));
   assert(error<Math.PI/60,'Touch direction is accurate to three degrees at angle '+Math.round(angle*180/Math.PI));
   const moving=unit({x:state.game.player.moveX,y:state.game.player.moveY});
   assert(dot(moving,unit(vector))>.995,'Real ground movement follows the oblique thumb direction');
   evidence.directions.push({angle:angle*180/Math.PI,joy:actual,movement:moving,errorDegrees:error*180/Math.PI});await end('stick');
  }
  await setup();await holdStick({x:0,y:0});assert.deepEqual((await read()).input.joy,{x:0,y:0});
  const magnitudes=[];evidence.deadzone=magnitudes;
  for(const radius of [.04,.06,.08,.15,.4,.7,1.05]){
   const dispatched=await steerStick({x:radius,y:0}),sample=await read(),joy=sample.input.joy;magnitudes.push({radius,magnitude:length(joy),dispatched,pointerEvent:sample.pointerEvent,delivery:evidence.pointerDeliveries.at(-1)});
   if(radius<=.06)assert.equal(length(joy),0,'Thumb motion below the 7% radial deadzone stays neutral');
   else assert(joy.x>0&&Math.abs(joy.y)<.0001,'Thumb motion beyond the 7% boundary is accepted in its intended direction');
  }
  evidence.deadzoneEvents=await page.evaluate(()=>window.__wcPrecisionPointerEvents);
  for(let i=2;i<magnitudes.length;i++)assert(magnitudes[i].magnitude>magnitudes[i-1].magnitude,'Joystick response grows continuously toward full speed');
  assert(Math.abs(magnitudes.at(-1).magnitude-1)<.001,'Full deflection still reaches full movement speed');
  await steerStick({x:0,y:0});assert.deepEqual((await read()).input.joy,{x:0,y:0},'Returning the same finger to center becomes neutral');
  await end('stick');await waitNeutral();
  pass('Real touch preserves 16 analog directions, a 7% radial deadzone, proportional response and exact neutral release');

  await setup();await holdStick({x:.8,y:0});const held=await frame(.12),initial=unit({x:held.game.player.moveX,y:held.game.player.moveY}),oldBasis=held.basis;
  await look(180);const rotated=await frame(.12);
  assert(rotated.camera.manual&&Math.abs(rotated.camera.yaw-held.camera.yaw)>.7,'The real camera gesture materially changes the view');
  assert(dot(unit({x:rotated.game.player.moveX,y:rotated.game.player.moveY}),initial)>.999,'An unchanged movement hold stays world-stable through camera rotation');
  assert.deepEqual(rotated.basis,oldBasis,'Camera movement alone does not rebase the held thumb');
  const jitter={x:.8*Math.cos(Math.PI/36),y:.8*Math.sin(Math.PI/36)};
  await steerStick(jitter);const small=await frame(.08,false);assert.deepEqual(small.basis,oldBasis,'Five-degree thumb jitter does not cause a sudden camera rebase');
  const deliberate={x:.8*Math.cos(Math.PI/8),y:.8*Math.sin(Math.PI/8)},expected=viewDirection(rotated.camera,deliberate);
  const owner=small.input.joyId;await steerStick(deliberate);const steered=await frame(.25);
  assert.equal(steered.input.joyId,owner,'Steering retains the same physical thumb contact');
  assert(dot(unit({x:steered.game.player.moveX,y:steered.game.player.moveY}),expected)>.99,'Deliberate oblique steering follows the current rendered view without lifting');
  assert.notDeepEqual(steered.basis,oldBasis,'Deliberate direction input discards the stale camera basis');
  evidence.steering.push({kind:'manual',before:held.camera.yaw,after:rotated.camera.yaw,oldBasis,newBasis:steered.basis,expected,velocity:{x:steered.game.player.moveX,y:steered.game.player.moveY}});
  await page.keyboard.down('w');await look(75);
  await steerStick({x:0,y:.8});const mixed=await read();
  assert.deepEqual(mixed.basis,steered.basis,'Intentional touch steering cannot redirect an independently held movement key');
  await page.keyboard.up('w');assert.deepEqual((await read()).basis,steered.basis,'Releasing a key leaves the still-held joystick basis stable');
  await end('stick');await waitNeutral();

  await page.evaluate(()=>{__wcRPG.shipSetup(3,{deck:'command',x:0,y:0});__wcRPG.configure({running:true});__wcRPG.render();});await page.keyboard.press('c');const ship=await frame(0),q=ship.camera.view.quarter;
  const axes=[[0,1],[1,0],[0,-1],[-1,0]],[s,c]=axes[q],east={x:c,y:s};await holdStick(east);
  let natural=ship;for(let n=0;n<12&&natural.camera.view.quarter===q;n++)natural=await frame(.1);
  assert.notEqual(natural.camera.view.quarter,q,'The ship hallway naturally changes its camera orientation');
  const automaticBasis=natural.basis,rawAngle=Math.atan2(east.y,east.x)+Math.PI/4,newRaw={x:Math.cos(rawAngle)*.9,y:Math.sin(rawAngle)*.9};
  const autoExpected=viewDirection(natural.camera,newRaw);await steerStick(newRaw);const automatic=await frame(.22);
  assert(dot(unit({x:automatic.game.player.moveX,y:automatic.game.player.moveY}),autoExpected)>.99,'A new thumb direction also uses the actual automatic hallway view');
  assert.notDeepEqual(automatic.basis,automaticBasis,'Automatic camera changes do not leave deliberate steering on stale axes');
  evidence.steering.push({kind:'automatic',before:q,after:natural.camera.view.quarter,expected:autoExpected,velocity:{x:automatic.game.player.moveX,y:automatic.game.player.moveY}});
  await end('stick');await waitNeutral();
  pass('Held movement survives camera turns; deliberate oblique thumb steering adopts the current manual or automatic view without release');

  await setup(0);await holdStick({x:.85,y:0});const walking=await frame(.1),leftOwner=walking.input.joyId;
  await begin('jump',await center('#jump'));const charging=await frame(.3);
  assert(charging.input.jumpPointer!==null&&charging.input.joyId===leftOwner,'Left movement and right Jump have independent owners');
  assert(charging.game.movement.held&&charging.game.movement.charging,'The right thumb holds a real charged jump');
  assert.equal(charging.game.player.jumpHeight,0,'Charging does not launch prematurely');
  assert(charging.game.player.x-walking.game.player.x>20,'Faultline can make substantial walking progress while charging');
  const looking=await look(75,0,true);
  assert(looking.input.cameraPointer!==null&&looking.game.movement.held,'Looking around leaves the charged jump held');
  assert.equal(new Set([looking.input.joyId,looking.input.jumpPointer,looking.input.cameraPointer]).size,3,'Movement, charged Jump and camera look have distinct physical owners');
  await end('look');
  const stillCharging=await read();assert.equal(stillCharging.input.joyId,leftOwner);assert.equal(stillCharging.input.jumpPointer,charging.input.jumpPointer,'Releasing the look contact leaves both thumbs owned');
  await end('jump');const launched=await frame(.08);
  assert(launched.game.player.jumpHeight>1&&launched.game.player.vJump>0,'Releasing the actual right thumb launches the charged jump');
  assert.equal(launched.input.joyId,leftOwner,'Jump release leaves walking owned');
  await begin('attack',await center('#attack'));const attacking=await frame(.12);
  assert(attacking.input.attacking&&attacking.input.attackPointer!==null&&attacking.input.joyId===leftOwner,'The right thumb can move from Jump to Attack while the left keeps walking');
  await end('attack');await end('stick');await waitNeutral();
  await setup(0);await holdStick({x:.8,y:0});await begin('jump',await center('#jump'));await frame(.25);await cancelAll();await waitNeutral();const cancelled=await frame(.12);
  assert.deepEqual(cancelled.input.joy,{x:0,y:0});assert.equal(cancelled.game.movement.held,false);assert.equal(cancelled.game.player.jumpHeight,0,'Touch cancellation does not release a charged jump into an unwanted launch');
  await holdStick({x:.8,y:0});await begin('jump',await center('#jump'));await resize({width:390,height:844});await waitNeutral();
  const portrait=await read();assert.deepEqual(portrait.input.joy,{x:0,y:0});assert.equal(portrait.game.movement.held,false,'Portrait rotation clears held traversal and movement');
  await cancelAll();await resize({width:844,height:390});await run();await setup();
  evidence.twoThumb={chargeDistance:charging.game.player.x-walking.game.player.x,charge:charging.game.movement.charge,launchHeight:launched.game.player.jumpHeight,independentOwners:[charging.input.joyId,charging.input.jumpPointer]};
  pass('Right-thumb Jump supports walking, charging and independent look, release-to-launch and switching to Attack; cancel and rotation clear both controls');
  }

  const protectedSave=await saved();
  for(const size of [{width:667,height:375},{width:844,height:390}]){
   await resize(size);await run();
   for(const scale of [.85,1,1.25]){await openControls();await slider('#wcButtonScale',scale);await closeControls();await layout(size.width,size.height,scale);}
   await openControls();await slider('#wcButtonScale',1);await closeControls();await screenshot('layout-'+size.width);
  }
  const sensitivity=[];
  for(const value of [.75,1.4]){
   await openControls();await slider('#wcJoystickSensitivity',value);await closeControls();await setup();
   const angle=.61,vector={x:Math.cos(angle)*.4,y:Math.sin(angle)*.4};await holdStick(vector);const precise=(await read()).input.joy;
   assert(Math.abs(angleDifference(Math.atan2(precise.y,precise.x),angle))<Math.PI/60,'Joystick sensitivity never changes the requested angle');
   await steerStick({x:Math.cos(angle)*1.05,y:Math.sin(angle)*1.05});const full=(await read()).input.joy;assert(Math.abs(length(full)-1)<.001,'Every joystick sensitivity retains full deflection');
   sensitivity.push({value,magnitude:length(precise),full:length(full)});await end('stick');
  }
  assert(sensitivity[1].magnitude>sensitivity[0].magnitude,'Higher joystick sensitivity responds more strongly to the same short displacement');
  const cameraSensitivity=[];
  for(const value of [.5,1.5]){
   await openControls();await slider('#wcCameraSensitivity',value);await closeControls();await setup();
   const initial=(await read()).camera.yaw,changed=await look(75);cameraSensitivity.push({value,rotation:Math.abs(angleDifference(changed.camera.yaw,initial))});
  }
  assert(Math.abs(cameraSensitivity[1].rotation/cameraSensitivity[0].rotation-3)<.03,'Camera sensitivity scales a real identical drag predictably');
  await openControls();await slider('#wcButtonScale',1.15);await slider('#wcJoystickSensitivity',1.2);await slider('#wcCameraSensitivity',1.3);await closeControls();
  const customized=(await read()).controls.prefs;assert.equal(customized.buttonScale,1.15);assert.equal(customized.joystickSensitivity,1.2);assert.equal(customized.cameraSensitivity,1.3);
  assert.deepEqual(await saved(),protectedSave,'Changing control preferences leaves campaign, mastery, discoveries and checkpoints unchanged');
  await page.reload({waitUntil:'load'});await page.waitForFunction(()=>window.__wcRPG?.controls,{},{timeout:45000});await page.evaluate(()=>__wcRPG.freezeClock(true));await tapUI('#play','');
  const reloaded=(await read()).controls.prefs;assert.deepEqual(reloaded,customized,'Button size and both sensitivities persist through an actual page reload');
  assert.deepEqual(await saved(),protectedSave,'Reloading control preferences preserves the existing game save');
  evidence.preferences.push({customized,reloaded,sensitivity,cameraSensitivity});
  pass('Button sizing remains usable at both landscape sizes; real sensitivity changes preserve direction/full speed and survive reload without touching saves');

  await openControls();const editorBaseline=(await read()).controls.prefs;await tapUI('#wcEditLayout','control-layout');
  const initialDraft=await center('#wcEdit-stick');await dragEditorStick();
  for(const selector of ['#wcLayoutSave','#wcLayoutCancel','#wcLayoutReset'])await verifyEditorRelease(selector);
  await tapUI('#wcLayoutReset','control-layout',true);const resetDraft=await center('#wcEdit-stick');
  assert(Math.hypot(resetDraft.x-initialDraft.x,resetDraft.y-initialDraft.y)<1,'One Reset Layout tap restores the default draft position');assert.deepEqual((await read()).controls.prefs,editorBaseline,'Reset Layout does not save the draft');
  await dragEditorStick();await tapUI('#wcLayoutCancel','control-settings');
  assert.deepEqual((await read()).controls.prefs,editorBaseline,'Cancelling layout editing leaves stored controls unchanged');
  await tapUI('#wcEditLayout','control-layout');await dragEditorStick();
  const editing=await read();assert(editing.game.paused,'Moving layout handles never resumes combat');assert.equal(editing.input.joyId,null,'The editor handle is independent of the gameplay joystick');
  await tapUI('#wcLayoutSave','control-settings');const committed=(await read()).controls.prefs;
  assert.notDeepEqual(committed.positions,editorBaseline.positions,'Saving a dragged control records a custom position');
  await closeControls();const moved=await page.locator('#stick').boundingBox();
  await page.reload({waitUntil:'load'});await page.waitForFunction(()=>window.__wcRPG?.controls,{},{timeout:45000});await page.evaluate(()=>__wcRPG.freezeClock(true));await tapUI('#play','');
  assert.deepEqual((await read()).controls.prefs,committed,'Custom positions persist through reload');
  const restored=await page.locator('#stick').boundingBox();assert(Math.hypot(moved.x-restored.x,moved.y-restored.y)<1,'The saved joystick position is restored visually');
  await resize({width:667,height:375});await run();
  const resized=(await read()).controls;for(const id of ['stick','attack','jump','dash','guard','special','skill2','skill3','ultimate']){const b=await page.locator('#'+id).boundingBox();assert(b&&b.x>=0&&b.y>=0&&b.x+b.width<=667+.5&&b.y+b.height<=375+.5,'Saved '+id+' stays reachable after a viewport resize');}
  await openControls();await tapUI('#wcResetControls','control-settings',true);await closeControls();
  const defaults=(await read()).controls.prefs;assert.equal(defaults.buttonScale,1);assert.equal(defaults.joystickSensitivity,1);assert.equal(defaults.cameraSensitivity,1);assert.deepEqual(defaults.positions,{},'Reset removes custom positions');
  await layout(667,375,1);await screenshot('reset-defaults');assert.deepEqual(await saved(),protectedSave,'Layout editing and reset preserve game progress');
  evidence.editor={committed,resized,defaults};
  pass('Control layout edits require a valid released tap and can be cancelled, saved, resized and reset without stranded buttons or campaign changes');
  assert.deepEqual(errors,[],'No runtime errors during real joystick and control-setting acceptance');
 }catch(error){
  evidence.failure={error:String(error),state:await read().catch(()=>null),errors};
  await screenshot('failure').catch(()=>{});throw error;
 }finally{
  evidence.pointerEvents=await page.evaluate(()=>window.__wcPrecisionPointerEvents||[]).catch(()=>[]);
  evidence.clickEvents=await page.evaluate(()=>window.__wcPrecisionClickEvents||[]).catch(()=>[]);
  await cancelAll().catch(()=>{});await context.close();report.joystickPrecision=evidence;
  fs.writeFileSync(prefix+'-joystick-precision-report.json',JSON.stringify(evidence,null,2));
 }
};
