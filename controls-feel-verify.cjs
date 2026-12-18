/* Phone acceptance for two-thumb input, compact controls, and uninterrupted menu work. */
const assert=require('node:assert/strict');

module.exports=async function verifyControlsFeel({browser,url,prefix,report,pass}){
 const context=await browser.newContext({viewport:{width:667,height:375},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 let cdp;
 const read=()=>page.evaluate(()=>({game:__wcRPG.snapshot(),input:__wcRPG.input()}));
 const center=async selector=>{const box=await page.locator(selector).boundingBox();assert(box,'Visible target '+selector);return {x:box.x+box.width/2,y:box.y+box.height/2};};
 const finger=(id,point)=>({id,...point,radiusX:8,radiusY:8,force:1});
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const overlap=(a,b)=>Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>1&&Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>1;
 async function checkLayout(width,height){
  await page.waitForFunction(({width,height})=>{const v=__wcRPG.controls().viewport;return v.width===width&&v.height===height;},{width,height},{polling:'raf',timeout:5000});
  const ids=['attack','special','skill2','skill3','ultimate','dash','guard','jump'],boxes={};
  for(const id of ids){const b=await page.locator('#'+id).boundingBox();assert(b,'Persistent '+id+' is visible');assert(b.width>=44&&b.height>=44,id+' has a full touch target');assert(b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,id+' is inside the screen');boxes[id]=b;}
  const attack=boxes.attack,ax=attack.x+attack.width/2,ay=attack.y+attack.height/2;
  for(const id of ['jump','dash','guard']){const b=boxes[id],distance=Math.hypot(b.x+b.width/2-ax,b.y+b.height/2-ay);assert(distance<=140,id+' is within a short thumb movement of Attack');}
  for(const id of ['special','skill2','skill3']){const b=boxes[id],distance=Math.hypot(b.x+b.width/2-ax,b.y+b.height/2-ay);assert(distance<=195,id+' stays in the compact upper ability arc');}
  const list=Object.entries(boxes);for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++)assert(!overlap(list[i][1],list[j][1]),'Separate hit targets for '+list[i][0]+' and '+list[j][0]);
  const stick=await page.locator('#stick').boundingBox();assert(!overlap(stick,boxes.jump),'Jump does not intercept movement touches');assert(boxes.jump.x>width*.5,'Traversal is under the right thumb beside Attack');
  assert(Math.hypot(boxes.jump.x+boxes.jump.width/2-ax,boxes.jump.y+boxes.jump.height/2-ay)<=140,'Jump is a short right-thumb movement from Attack');
  pass('Compact, separate eight-control touch layout at '+width+'px');
 }
 try{
  await page.goto(url,{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=>window.__wcRPG&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
  await page.locator('#play').tap();
  assert.equal(await page.evaluate(()=>typeof __wcRPG.input),'function','Input verification exposes actual held state');
  await page.evaluate(()=>{__wcRPG.setup(0);__wcRPG.resume();});
  await checkLayout(667,375);

  // Chromium's default CreateWebTouchEvents backend treats this list as changed
  // points: touchEnd([finger]) releases that ID; omission from touchMove does not.
  // See content/browser/devtools/protocol/input_handler.cc in Chromium's source.
  cdp=await context.newCDPSession(page);
  await page.evaluate(()=>{
   window.__wcFeelTrace=[];
   for(const type of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','click'])document.addEventListener(type,event=>{
    const control=event.target.closest?.('#stick,#actions button,#pause,#heroes,#missions');if(!control)return;
    __wcFeelTrace.push({type,id:event.pointerId,target:control.id,primary:event.isPrimary,trusted:event.isTrusted,buttons:event.buttons});if(__wcFeelTrace.length>80)__wcFeelTrace.shift();
   },true);
  });
  const stick=await center('#stick'),attack=await center('#attack'),skill=await center('#skill2');
  const start=await read(),left=finger(11,{x:stick.x+1,y:stick.y+1});
  await touch('touchStart',[left]);
  let state=await read();assert.equal(state.input.joy.x,0);assert.equal(state.input.joy.y,0,'A relaxed center touch stays neutral');
  left.x=stick.x+29;left.y=stick.y;
  await touch('touchMove',[left]);
  const right=finger(22,attack);await touch('touchStart',[right]);
  await page.waitForFunction(x=>__wcRPG.snapshot().player.x>x+4,start.game.player.x,{timeout:5000});
  state=await read();assert(state.input.joy.x>.5&&state.input.attacking,'Movement and held attack coexist');assert(state.game.enemies.some((enemy,i)=>enemy.hp<start.game.enemies[i].hp),'The held attack deals damage while moving');
  const leftOwner=state.input.joyId,rightOwner=state.input.attackPointer;
  assert.notEqual(leftOwner,rightOwner,'The two contacts have independent pointer owners');
  await touch('touchEnd',[right]);
  await page.waitForFunction(id=>__wcFeelTrace.some(event=>event.type==='pointerup'&&event.id===id&&event.target==='attack'&&event.trusted),rightOwner,{timeout:3000});
  state=await read();assert.equal(state.input.joyId,leftOwner,'Releasing Attack retains the left pointer owner');assert(state.input.joy.x>.5,'Releasing Attack preserves movement');assert.equal(state.input.attackPointer,null,'Releasing Attack clears only its own pointer');assert.equal(state.input.attacking,false,'The real right-pointer release stops the held attack');
  assert.equal(await page.evaluate(id=>__wcFeelTrace.some(event=>(event.type==='pointerup'||event.type==='pointercancel')&&event.id===id),leftOwner),false,'The left contact was never released or cancelled');
  const skillFinger=finger(23,skill);await touch('touchStart',[skillFinger]);await touch('touchEnd',[skillFinger]);
  await page.waitForFunction(()=>__wcRPG.snapshot().statuses[1].remaining>0,{},{timeout:5000});
  state=await read();assert(state.input.joy.x>.5,'A quick skill tap preserves the other pointer');assert(state.game.player.energy<100,'The skill tap spends its resource');
  pass('Real simultaneous joystick / held attack / quick skill input without pointer interference');

  const pauseFinger=finger(24,await center('#pause'));await touch('touchStart',[pauseFinger]);await touch('touchEnd',[pauseFinger]);
  await page.locator('#resume').waitFor({state:'visible'});
  state=await read();assert(state.game.paused);assert.deepEqual(state.input.joy,{x:0,y:0});assert.equal(state.input.joyId,null);assert.equal(state.input.attackPointer,null);assert.equal(state.input.guardPointer,null);assert.equal(state.input.pending,null);assert.equal(state.input.attacking,false);assert.equal(state.input.guarding,false);
  await touch('touchEnd',[]);await page.locator('#resume').tap();
  await page.waitForTimeout(100);const stopped=(await read()).game.player;await page.waitForTimeout(150);const later=(await read()).game.player;
  assert(Math.hypot(later.x-stopped.x,later.y-stopped.y)<.5,'Resuming cannot keep a stale thumb movement alive');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'world','Closing a menu returns keyboard control to the field');
  pass('Pause clears both touch owners, holds and queued actions; resume stays still');

  // The command is contextual, but every defensive and attack input remains always available.
  const absent=await page.evaluate(()=>__wcRPG.context('none'));assert.equal(absent.available,false);assert.equal(await page.locator('#interact').isVisible(),false);
  const available=await page.evaluate(()=>__wcRPG.context('station'));assert(available.available&&available.kind==='station');assert(await page.locator('#interact').isVisible());
  const useBox=await page.locator('#interact').boundingBox();assert(useBox.width>=44&&useBox.height>=44);
  for(const id of ['attack','special','skill2','skill3','ultimate','dash','guard','jump'])assert(!overlap(useBox,await page.locator('#'+id).boundingBox()),'Context action stays clear of '+id);
  await page.locator('#interact').tap();await page.locator('#deployHero').waitFor({state:'visible'});
  state=await read();assert(state.game.paused&&!state.game.course.active,'The complete Use tap stays in the roster instead of activating Training underneath');
  assert.equal(state.input.interactPointer,null,'Use releases its pointer owner');assert(await page.locator('#back').isVisible(),'The actual roster Back control remains available');
  pass('Use appears beside a real roster station and opens its actual menu');

  // Selectors stay live while details change, and a keyboard activation cannot leak into combat.
  await page.locator('[data-hero="0"]').tap();await page.locator('[data-wc-tab="tree"]').tap();
  await page.locator('#respecTree').tap();
  await page.evaluate(()=>{window.__wcFeelMenu={header:document.querySelector('.wc-menu-header'),tabs:document.querySelector('.wc-tabs'),node:document.querySelector('[data-node]'),detail:document.querySelector('.wc-node-detail'),content:document.getElementById('wcTabContent')};});
  await page.locator('[data-node]').nth(1).tap();
  assert(await page.evaluate(()=>__wcFeelMenu.header===document.querySelector('.wc-menu-header')&&__wcFeelMenu.tabs===document.querySelector('.wc-tabs')&&__wcFeelMenu.node===document.querySelector('[data-node]')&&__wcFeelMenu.detail===document.querySelector('.wc-node-detail')),'Selecting a node keeps the menu and tree controls in place');
  await page.locator('[data-node]').first().tap();
  const points=(await read()).game.progress.points;
  await page.locator('#unlockNode').focus();await page.keyboard.press('Enter');
  assert.equal((await read()).game.progress.points,points-1,'Native keyboard activation learns one rank');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'unlockNode','Learning a rank preserves its keyboard focus');
  const pausedBefore=await read();await page.keyboard.down('w');await page.keyboard.press('1');await page.keyboard.press('r');await page.keyboard.up('w');
  const pausedAfter=await read();assert.equal(pausedAfter.game.player.energy,pausedBefore.game.player.energy);assert.equal(pausedAfter.game.player.x,pausedBefore.game.player.x);assert.equal(pausedAfter.game.player.y,pausedBefore.game.player.y);assert.equal(pausedAfter.input.pending,null,'Menu keys cannot queue a field ability');
  assert(!Object.values(pausedAfter.input.keys).some(Boolean),'Menu keys cannot remain held for resume');
  pass('Tree details update in place, rank activation keeps focus, and paused keys stay out of combat');

  await page.locator('[data-wc-tab="loadout"]').tap();
  await page.locator('[data-loadout-slot="0"]').focus();
  const loadout=await page.evaluate(()=>{const select=document.querySelector('[data-loadout-slot="0"]'),content=document.getElementById('wcTabContent');content.scrollTop=35;window.__wcFeelLoadout={select,scroll:content.scrollTop};return {value:select.options[2].value,scroll:content.scrollTop};});
  await page.locator('[data-loadout-slot="0"]').selectOption(loadout.value);
  assert(await page.evaluate(()=>document.querySelector('[data-loadout-slot="0"]')===__wcFeelLoadout.select&&document.activeElement===__wcFeelLoadout.select),'Reordering abilities preserves the active select element');
  assert.equal(await page.locator('#wcTabContent').evaluate(el=>el.scrollTop),loadout.scroll,'Reordering does not jump the scroll position');
  await page.locator('[data-hero="1"]').tap();
  await page.locator('#deployHero').focus();await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'back','Tab wraps inside the modal');
  await page.keyboard.press('Shift+Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'deployHero','Reverse Tab wraps inside the modal');
  await page.keyboard.press('Escape');assert.equal((await read()).game.paused,false);
  await page.locator('#heroes').tap();assert.equal(await page.locator('[data-wc-tab="loadout"]').getAttribute('aria-selected'),'true');assert.equal(await page.locator('[data-hero="1"]').getAttribute('aria-pressed'),'true');assert.equal((await read()).game.hero,0,'Remembered preview does not deploy a different hero');
  await page.locator('#back').tap();
  pass('Loadout focus and scroll survive changes; modal focus is contained and the last preview/tab reopen');

  await page.evaluate(()=>__wcRPG.context('none'));
  for(const [width,height] of [[667,375],[844,390]]){if(width!==667){await page.setViewportSize({width,height});await checkLayout(width,height);}const file=prefix+'-controls-feel-'+width+'.png';await page.screenshot({path:file});report.screens.push(file);}
  assert.deepEqual(errors,[],'No phone runtime errors during controls and menu interactions');
 }catch(error){
  const diagnostic=await page.evaluate(()=>({input:window.__wcRPG?.input(),paused:window.__wcRPG?.snapshot().paused,focus:document.activeElement?.id,events:(window.__wcFeelTrace||[]).slice(-32)})).catch(()=>null);
  report.controlsFeelFailure={browser:browser.version(),...diagnostic};console.error('CONTROL INPUT TRACE',JSON.stringify(report.controlsFeelFailure));
  const file=prefix+'-controls-feel-failure.png';await page.screenshot({path:file}).then(()=>report.screens.push(file)).catch(()=>{});throw error;
 }
 finally{if(cdp)await touch('touchEnd',[]).catch(()=>{});await context.close();}
};
