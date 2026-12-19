/* Actual service-bay input, lifecycle, arm rendering and save acceptance.
 * Optional SERVICE_BASELINE_ONLY=1 captures the unchanged v0.29 idle arm.
 * Query fixtures stage scenes; asserted movement and Use use native browser input.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {assertInteriorCamera,readInteriorCamera}=require('../../camera-verify.cjs');
const {ANCHOR}=require('../../features/spaceship/service-diagnostic.js');
const ROOT=path.resolve(__dirname,'../..');
module.exports=async function verifyServiceDiagnostic({browser,url,prefix='local',report={checks:[],screens:[]},pass,baselineOnly=false}={}){
 assert(browser&&url);report.checks??=[];report.screens??=[];
 const record=pass||((name,detail)=>{report.checks.push({name,detail});console.log('SERVICE PASS:',name,detail||'');});
 const out=path.join(ROOT,'_qa','service-diagnostic');fs.mkdirSync(out,{recursive:true});
 const tag=path.basename(prefix).replace(/[^a-zA-Z0-9_-]/g,'-'),target=new URL(url);target.searchParams.set('verify','1');
 const evidence={scope:'Chromium desktop and native browser touch emulation; not physical iPhone/Safari or phone FPS.',baselineOnly,modes:[],screens:[],startedAt:new Date().toISOString()};report.serviceDiagnostic=evidence;
 const deadline=Date.now()+540000;
 for(const layout of [{id:'desktop',width:1100,height:650,touch:false},{id:'touch-844',width:844,height:390,touch:true},{id:'touch-667',width:667,height:375,touch:true}]){
  const context=await browser.newContext({viewport:{width:layout.width,height:layout.height},deviceScaleFactor:1,isMobile:layout.touch,hasTouch:layout.touch,serviceWorkers:'block'});
  const page=await context.newPage(),cdp=layout.touch?await context.newCDPSession(page):null,contacts=new Map(),keys=new Set();
  const mode={layout,approaches:[],lifecycle:[],screens:[],errors:[]};evidence.modes.push(mode);let mouseHeld=false,useId=null,current='load';
  page.setDefaultTimeout(6000);page.on('pageerror',e=>mode.errors.push(e.message));
  const read=()=>page.evaluate(()=>({game:__wcRPG.snapshot(),service:__wcRPG.shipServiceDiagnostic?.()||null,input:__wcRPG.input(),interaction:__wcRPG.interaction()}));
  const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
  const frame=seconds=>page.evaluate(seconds=>{__wcRPG.advance(seconds);__wcRPG.configure({running:true});__wcRPG.refreshHUD();__wcRPG.render();return {game:__wcRPG.snapshot(),service:__wcRPG.shipServiceDiagnostic?.()||null,input:__wcRPG.input(),interaction:__wcRPG.interaction()};},seconds);
  const saves=()=>page.evaluate(()=>({storage:Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])),campaign:__wcRPG.snapshot().campaign,progress:__wcRPG.snapshot().progress,hp:__wcRPG.snapshot().player.hp,energy:__wcRPG.snapshot().player.energy}));
  const center=async selector=>{const b=await page.locator(selector).boundingBox();assert(b,'Visible '+selector);return {x:b.x+b.width/2,y:b.y+b.height/2,width:b.width,height:b.height};};
  const finger=(id,p)=>({id,x:p.x,y:p.y,radiusX:7,radiusY:7,force:1});
  // Chromium consumes changed contacts, matching the existing two-thumb acceptance helper.
  const touch=(type,points=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  async function down(id,p){const point=finger(id,p);contacts.set(id,point);await touch('touchStart',[point]);}
  async function up(id){const point=contacts.get(id);assert(point,'Tracked contact '+id);await touch('touchEnd',[point]);contacts.delete(id);}
  async function release(){
   if(layout.touch){if(contacts.size){await touch('touchCancel');contacts.clear();}}
   else{if(mouseHeld){await page.mouse.up();mouseHeld=false;}for(const key of keys)await page.keyboard.up(key);keys.clear();}
   useId=null;
  }
  async function setup(hero=0,point={x:-230,y:-285}){
   await release();await page.evaluate(({hero,point})=>__wcRPG.shipSetup(hero,{deck:'engineering',...point}),{hero,point});await page.keyboard.press('c');return frame(.1);
  }
  async function place(point){await page.evaluate(point=>__wcRPG.shipPlace(point),{deck:'engineering',...point});return frame(0);}
  async function useDown(){
   await run();assert((await read()).interaction.available);const p=await center('#interact');
   if(layout.touch)await down(11,p);else{await page.mouse.move(p.x,p.y);await page.mouse.down();mouseHeld=true;}
   await page.waitForFunction(()=>__wcRPG.input().interactPointer!==null);useId=await page.evaluate(()=>__wcRPG.input().interactPointer);return p;
  }
  async function useUp(outside=false){
   const seen=await page.evaluate(()=>window.__wcServiceEvents.length),pointerId=useId;
   if(layout.touch){if(outside){contacts.set(11,finger(11,{x:layout.width/2,y:layout.height/2}));await touch('touchMove',[contacts.get(11)]);}await up(11);}
   else{if(outside)await page.mouse.move(layout.width/2,layout.height/2);await page.mouse.up();mouseHeld=false;}
   await page.waitForFunction(({seen,pointerId})=>window.__wcServiceEvents.slice(seen).some(e=>e.type==='pointerup'&&e.pointerId===pointerId),{seen,pointerId});
   await page.waitForFunction(()=>__wcRPG.input().interactPointer===null);useId=null;return frame(0);
  }
  async function tapUse(keyboard=false){if(keyboard&&!layout.touch){await run();await page.keyboard.press('e');return frame(0);}await useDown();return useUp();}
  async function move(x,y){
   await run();const input=await page.evaluate(({x,y})=>__wcRPG.shipScreenInput(x,y),{x,y});
   if(layout.touch){
    if(!x&&!y){if(contacts.has(12))await up(12);}
    else{const b=await center('#stick'),n=Math.hypot(input.x,input.y),p=finger(12,{x:b.x+input.x/n*b.width*.335,y:b.y+input.y/n*b.width*.335}),held=contacts.has(12);contacts.set(12,p);await touch(held?'touchMove':'touchStart',[p]);}
    await page.waitForFunction(held=>(__wcRPG.input().joyId!==null)===held,!!(x||y));
   }else{
    const wanted=new Set([Math.round(input.x)>0?'d':Math.round(input.x)<0?'a':null,Math.round(input.y)>0?'s':Math.round(input.y)<0?'w':null].filter(Boolean));
    for(const key of keys)if(!wanted.has(key)){await page.keyboard.up(key);keys.delete(key);}for(const key of wanted)if(!keys.has(key)){await page.keyboard.down(key);keys.add(key);}
   }
  }
  async function walkAxis(target,axis){
   let state=await read();const distance=target-state.game.player[axis],sign=Math.sign(distance);if(Math.abs(distance)<2)return state;
   await move(axis==='x'?sign:0,axis==='y'?sign:0);
   const walked=await page.evaluate(({target,axis,sign})=>{
    let s=__wcRPG.snapshot(),steps=0,inside=true,overlap=null;const profile=s.movement.profile,velocity=axis==='x'?'moveX':'moveY',decay=Math.exp(-profile.braking/60),solids=__wcRPG.shipCamera().geometry.solids;
    const brake=()=>Math.abs(s.player[velocity])*profile.speed/60*decay/(1-decay);
    while((target-s.player[axis])*sign>brake()+profile.speed/120&&steps<480){
     s=__wcRPG.advance(1/60);inside=inside&&__wcRPG.shipContains(s.player.x,s.player.y,17);
     overlap??=solids.find(b=>b.ymin<1&&b.ymax>0&&s.player.x>b.xmin-16.9&&s.player.x<b.xmax+16.9&&s.player.y>b.zmin-16.9&&s.player.y<b.zmax+16.9)?.id||null;steps++;
    }
    __wcRPG.configure({running:true});__wcRPG.refreshHUD();__wcRPG.render();return {steps,inside,overlap};
   },{target,axis,sign});assert(walked.steps<480);assert(walked.inside);assert.equal(walked.overlap,null);
   await move(0,0);state=await frame(.4);
   for(let n=0;Math.abs(state.game.player[axis]-target)>=2&&n<16;n++){const d=Math.sign(target-state.game.player[axis]);await move(axis==='x'?d:0,axis==='y'?d:0);await frame(1/60);await move(0,0);state=await frame(.4);}
   assert(Math.abs(state.game.player[axis]-target)<2,'Native walking settles at '+axis+'='+target+'; got '+state.game.player[axis]);return state;
  }
  async function orbit(){
   const p=await page.evaluate(()=>{const canvas=document.querySelector('#world');for(const fy of [.45,.5,.35])for(const fx of [.55,.48,.62]){const x=innerWidth*fx,y=innerHeight*fy;if(document.elementFromPoint(x,y)===canvas)return {x,y};}throw Error('No unobstructed camera input point');});
   if(layout.touch){await down(13,p);contacts.set(13,finger(13,{x:p.x+70,y:p.y-10}));await touch('touchMove',[contacts.get(13)]);await up(13);}
   else{await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+70,p.y-10,{steps:4});await page.mouse.up();}
   await page.waitForFunction(()=>__wcRPG.input().cameraPointer===null&&__wcRPG.cameraControl().manual===true);return frame(0);
  }
  async function capture(label){
   current=label;assert(Date.now()<deadline,'Service verifier deadline');await frame(0);
   const info=await page.evaluate(()=>{const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl'),s=__wcRPG.snapshot();return {version:s.version,position:{x:s.player.x,y:s.player.y},service:__wcRPG.shipServiceDiagnostic?.()||null,glError:gl.getError(),contextLost:gl.isContextLost(),gameError:s.gameError,perf:window.__wcPerf.snapshot().frame};});
   assert.equal(info.glError,0);assert.equal(info.contextLost,false);assert.equal(info.gameError,null);assert.deepEqual(mode.errors,[]);
   info.camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),layout.id+' service '+label);
   info.pixels=await page.evaluate(()=>{try{return __wcVerifyPixels();}finally{__wcRPG.refreshHUD();__wcRPG.render();}});assert.equal(info.pixels.glError,0);
   const file=path.join(out,tag+'-'+layout.id+'-'+label+'.png');await page.screenshot({path:file});mode.screens.push({file,label,...info});evidence.screens.push(file);report.screens.push(file);return info;
  }
  try{
   await page.goto(target.href,{waitUntil:'load',timeout:60000});await page.waitForFunction(()=>window.__wcRPG?.shipSetup,{},{timeout:45000});
   if(layout.touch)await page.locator('#play').tap();else await page.locator('#play').click();
   await page.evaluate(()=>{__wcRPG.freezeClock(true);window.__wcServiceEvents=[];for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture','keydown','keyup','click'])window.addEventListener(type,e=>window.__wcServiceEvents.push({type, trusted:e.isTrusted,pointerId:e.pointerId,target:e.target.id||'',key:e.key||''}));});
   if(baselineOnly){
    await setup();for(const [label,seconds] of [['idle',0],['idle-075',.75],['idle-150',.75],['idle-225',.75],['idle-300',.75]]){await frame(seconds);await capture(label);}await orbit();await capture('manual-orbit');mode.passed=true;continue;
   }
   assert(await page.evaluate(()=>typeof __wcRPG.shipServiceDiagnostic==='function'&&typeof __wcRPG.shipServiceAnchor==='function'),'Integrated service query hooks exist');
   const integratedAnchor=await page.evaluate(()=>__wcRPG.shipServiceAnchor());assert.equal(integratedAnchor.id,ANCHOR.id);assert.equal(integratedAnchor.colliderId,ANCHOR.colliderId);
   for(let hero=0;hero<6;hero++){
    current='approach-'+hero;await setup(hero,{x:-225,y:-230});await walkAxis(-230,'x');const reached=await walkAxis(-285,'y');
    assert.equal(reached.interaction.activityAnchorId,ANCHOR.id);assert.equal(reached.interaction.available,true);assert(reached.game.movement.grounded);
    mode.approaches.push({hero:reached.game.name,position:{x:reached.game.player.x,y:reached.game.player.y},grounded:reached.game.movement.grounded});
   }
   record('All six heroes walk the service-bay approach with '+layout.id+' input');
   await setup();const original=await saves(),idle=await capture('idle');let s=await tapUse(!layout.touch);
   assert.equal(s.service.phase,'running');assert.equal(s.service.elapsed,0);assert.equal(s.service.events.starts,1);await capture('start');
   for(const [label,seconds,phase] of [['mid-075',.75,'running'],['mid-150',.75,'running'],['mid-225',.75,'running'],['complete',.75,'complete']]){
    s=await frame(seconds);assert.equal(s.service.phase,phase);const shot=await capture(label);
    assert.equal(shot.perf.drawCalls,idle.perf.drawCalls,'Service adds no draw call');assert.equal(shot.perf.streamBytes,idle.perf.streamBytes,'Service reuses the original arm stream');
   }
   assert.equal(s.service.elapsed,3);assert.deepEqual(s.service.events,{starts:1,completions:1,cancellations:0});assert.equal(s.interaction.available,false);assert.deepEqual(await saves(),original);
   await orbit();await capture('manual-orbit');await place({x:0,y:200});await frame(.4);await place(ANCHOR.approach);assert.equal((await read()).service.phase,'complete');assert.deepEqual(await saves(),original);
   record('Service has one three-second cycle, unchanged render resources and no activity-only save changes on '+layout.id);
   await setup();await tapUse();await frame(.5);const beforePause=await read();
   if(layout.touch)await page.locator('#pause').tap();else await page.locator('#pause').click();
   await page.waitForFunction(()=>__wcRPG.snapshot().paused===true);await page.waitForTimeout(100);const paused=await read();assert.equal(paused.service.elapsed,beforePause.service.elapsed);assert.deepEqual(paused.service.visual,beforePause.service.visual);
   if(layout.touch)await page.locator('#resume').tap();else await page.locator('#resume').click();await page.waitForFunction(()=>__wcRPG.snapshot().paused===false);
   assert.equal((await read()).service.elapsed,beforePause.service.elapsed);await frame(2.5);assert.equal((await read()).service.phase,'complete');
   await setup();await tapUse();await frame(.5);const beforeRotate=await read();await page.setViewportSize({width:layout.height,height:layout.width});
   await page.waitForFunction(()=>{const c=document.querySelector('#world');return innerHeight>innerWidth&&c.height>c.width;});await page.evaluate(()=>__wcRPG.advance(1));assert.equal((await read()).service.elapsed,beforeRotate.service.elapsed);
   await page.setViewportSize({width:layout.width,height:layout.height});await page.waitForFunction(()=>{const c=document.querySelector('#world');return innerWidth>innerHeight&&c.width>c.height;});await run();await frame(0);assert.equal((await read()).service.elapsed,beforeRotate.service.elapsed);
   await frame(2.5);assert.equal((await read()).service.phase,'complete');
   mode.lifecycle.push({case:'real-pause-and-portrait',passed:true});
   await setup();await tapUse();await walkAxis(-140,'x');s=await read();assert.equal(s.service.phase,'idle');assert.equal(s.service.events.cancellations,1);await capture('cancel');
   await walkAxis(-230,'x');assert.equal((await read()).interaction.available,true);await tapUse();assert.equal((await read()).service.events.starts,2);
   record('Real pause, portrait suspension, walk-away cancellation and explicit restart pass on '+layout.id);
   await setup();await useDown();await useUp(true);assert.equal((await read()).service.events.starts,0);
   if(layout.touch){await useDown();contacts.clear();await touch('touchCancel');useId=null;await page.waitForFunction(()=>__wcRPG.input().interactPointer===null);assert.equal((await read()).service.events.starts,0);}
   await setup();await useDown();await move(1,0);await frame(.3);await useUp();await move(0,0);assert.equal((await read()).service.events.starts,0,'Release outside start range cannot activate');
   await setup();await useDown();
   if(layout.touch){const jump=await center('#jump');await down(13,jump);await up(13);}else await page.keyboard.press('j');
   await frame(.15);assert((await read()).game.player.jumpHeight>3);await useUp();assert.equal((await read()).service.events.starts,0,'Airborne release cannot activate');
   await setup();await move(1,0);await useDown();await frame(.02);s=await useUp();await move(0,0);assert.equal(s.service.events.starts,1,'A movement thumb does not block a valid service Use');
   await orbit();assert.equal((await read()).service.events.starts,1);await frame(3);assert.equal((await read()).service.events.completions,1);
   record('Cancelled, outside and airborne releases reject; movement and look stay independent on '+layout.id);
   const cargo=await page.evaluate(()=>__wcRPG.shipActivityAnchors().find(a=>a.id==='cargo-align'));assert(cargo?.approach);
   await setup();await place({x:cargo.approach.x,y:cargo.approach.y});await useDown();await place(ANCHOR.approach);await useUp();assert.equal((await read()).service.events.starts,0,'Old cargo press cannot start service');
   await setup();await useDown();await place(cargo.approach);await useUp();assert.equal(await page.evaluate(()=>__wcRPG.shipActivities().events.cargoStarts),0,'Old service press cannot start cargo');
   for(const transition of ['rebuild','deck','training','mission']){
    await setup();await useDown();
    await page.evaluate(transition=>{if(transition==='rebuild')__wcRPG.shipSetup(0,{deck:'engineering',x:-230,y:-285});else if(transition==='deck')__wcRPG.shipPlace({deck:'operations',x:0,y:0});else if(transition==='training')__wcRPG.training();else __wcRPG.setup(0);},transition);
    await useUp();const after=await read();assert.equal(after.service.phase,'idle');assert.equal(after.service.events.starts,0);assert.equal(after.service.visual.override,false);mode.lifecycle.push({case:transition+'-stale-release',passed:true});
   }
   await setup();await tapUse();await frame(3);await page.reload({waitUntil:'load'});await page.waitForFunction(()=>window.__wcRPG?.shipServiceDiagnostic);
   if(layout.touch)await page.locator('#play').tap();else await page.locator('#play').click();await page.evaluate(()=>__wcRPG.freezeClock(true));await setup();assert.equal((await read()).service.phase,'idle');
   record('Provider, deck, rebuild, training, mission and reload transitions reset service safely on '+layout.id);
   assert.deepEqual(mode.errors,[]);mode.passed=true;
  }catch(error){
   mode.failure={at:current,message:String(error),stack:error.stack,state:await read().catch(()=>null)};
   const file=path.join(out,tag+'-'+layout.id+'-failure.png');await page.screenshot({path:file}).then(()=>{mode.failure.screenshot=file;report.screens.push(file);evidence.screens.push(file);}).catch(()=>{});console.error('SERVICE FAILURE',layout.id,JSON.stringify(mode.failure));throw error;
  }finally{
   await release().catch(()=>{});await context.close();evidence.updatedAt=new Date().toISOString();fs.writeFileSync(path.join(out,tag+'-acceptance-report.json'),JSON.stringify(evidence,null,2));
  }
 }
 evidence.passed=true;evidence.completedAt=new Date().toISOString();fs.writeFileSync(path.join(out,tag+'-acceptance-report.json'),JSON.stringify(evidence,null,2));return evidence;
};
if(require.main===module)(async()=>{
 process.chdir(ROOT);let browser,server;
 try{let url=process.env.GAME_URL;if(!url){server=require('../../qa-server.cjs')();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port+'/';}
  browser=await require('playwright').chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  await module.exports({browser,url,prefix:process.env.QA_PREFIX||'service',baselineOnly:process.env.SERVICE_BASELINE_ONLY==='1'});
 }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
