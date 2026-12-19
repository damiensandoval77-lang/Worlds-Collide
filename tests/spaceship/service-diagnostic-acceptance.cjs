/* Actual service-bay input, lifecycle, arm rendering and save acceptance.
 * Optional SERVICE_BASELINE_ONLY=1 captures the unchanged idle arm on this candidate.
 * Query fixtures stage scenes; asserted movement and Use use native browser input.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {assertInteriorCamera,readInteriorCamera}=require('../../camera-verify.cjs');
const {ANCHOR}=require('../../features/spaceship/service-diagnostic.js');
const ROOT=path.resolve(__dirname,'../..');
const ANGLE=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

// Read the unchanged arm's actual projected geometry and framebuffer. This is
// deliberately separate from the service state assertion: a completed timer is
// insufficient when the real arm is behind the player or outside the image.
function readArmFrame({label,compare,heroBounds}){
 __wcRPG.render();
 const {camera,geometry}=__wcRPG.shipCamera(),game=__wcRPG.snapshot(),service=__wcRPG.shipServiceDiagnostic?.(),canvas=document.querySelector('#world'),gl=canvas.getContext('webgl');
 const solid=geometry.solids.find(s=>s.id==='service-arm');if(!solid)throw Error('Missing unchanged service-arm solid');
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0),norm=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const z=norm(sub(camera.eye,camera.target)),x=norm(cross([0,1,0],z)),y=cross(z,x),scale=1/Math.tan(camera.fov*Math.PI/360);
 const project=(world,radius=0)=>{const v=sub(world,camera.eye),depth=-dot(v,z);return {world,x:(dot(v,x)*scale/(canvas.width/canvas.height)/depth*.5+.5)*canvas.width,y:(.5-dot(v,y)*scale/depth*.5)*canvas.height,depth,radius:radius*scale/depth*canvas.height/2};};
 function intersects(a,b,s){let lo=0,hi=1;for(const [i,min,max]of [[0,s.xmin,s.xmax],[1,s.ymin,s.ymax],[2,s.zmin,s.zmax]]){const d=b[i]-a[i];if(Math.abs(d)<1e-9){if(a[i]<=min||a[i]>=max)return false;}else{const p=(min-a[i])/d,q=(max-a[i])/d;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));if(lo>hi)return false;}}return hi>0&&lo<1;}
 const corners=[];for(const wx of [solid.xmin,solid.xmax])for(const wy of [solid.ymin,solid.ymax])for(const wz of [solid.zmin,solid.zmax])corners.push(project([wx,wy,wz]));
 const bounds={left:Math.floor(Math.min(...corners.map(p=>p.x))),top:Math.floor(Math.min(...corners.map(p=>p.y))),right:Math.ceil(Math.max(...corners.map(p=>p.x))),bottom:Math.ceil(Math.max(...corners.map(p=>p.y)))};
 if(corners.some(p=>p.depth<=camera.near)||bounds.left<2||bounds.top<2||bounds.right>canvas.width-2||bounds.bottom>canvas.height-2)throw Error('Full actual arm bounds leave the rendered frame: '+JSON.stringify({bounds,canvas:{width:canvas.width,height:canvas.height},camera}));
 const visual=service?.visual.override?service.visual:{elbow:[-287,72+Math.sin(game.time*.9)*4,-163],end:[-257+Math.sin(game.time*.9)*5,52,-144],clawSpan:4};
 const base=project([-270,21,-155],5),elbow=project(visual.elbow,7),end=project(visual.end,4),mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
 const core=[elbow,end,project(mid(base.world,elbow.world),4),project(mid(elbow.world,end.world),3)];
 const segments=[[base,elbow],[elbow,end]];
 for(const side of [-1,1])segments.push([project([visual.end[0]+side*visual.clawSpan,visual.end[1],visual.end[2]],1.7),project([visual.end[0]+side*visual.clawSpan*.75,visual.end[1]-9,visual.end[2]],1.3)]);
 const rect=canvas.getBoundingClientRect(),toCSS=p=>({x:rect.left+p.x*rect.width/canvas.width,y:rect.top+p.y*rect.height/canvas.height,radius:p.radius*rect.height/canvas.height});
 const overlays=[...document.querySelectorAll('#status,#radar,#zone,#bossHUD,#prompt,#message,button,.wc-world-label')].filter(n=>{const s=getComputedStyle(n);return n.getClientRects().length&&!n.hidden&&s.visibility!=='hidden'&&Number(s.opacity)>.01&&(n.id==='radar'||n.textContent.trim());}).map(n=>({id:n.id||n.className,b:n.getBoundingClientRect()}));
 const hero={left:heroBounds[0],top:canvas.height-heroBounds[3],right:heroBounds[2],bottom:canvas.height-heroBounds[1]};
 const sight=core.map(p=>{const css=toCSS(p);return {point:p,blockers:geometry.solids.filter(s=>s.id!==solid.id&&intersects(camera.eye,p.world,s)).map(s=>s.id),heroOverlap:p.x+p.radius>hero.left&&p.x-p.radius<hero.right&&p.y+p.radius>hero.top&&p.y-p.radius<hero.bottom,overlays:overlays.filter(({b})=>css.x+css.radius>b.left&&css.x-css.radius<b.right&&css.y+css.radius>b.top&&css.y-css.radius<b.bottom).map(n=>n.id)};});
 const width=bounds.right-bounds.left,height=bounds.bottom-bounds.top,data=new Uint8Array(width*height*4);gl.readPixels(bounds.left,canvas.height-bounds.bottom,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data);
 const colors=new Set();let opaquePixels=0;for(let i=0;i<data.length;i+=4){if(data[i+3]===255)opaquePixels++;colors.add((data[i]>>4)*256+(data[i+1]>>4)*16+(data[i+2]>>4));}
 const cache=window.__wcServiceArmFrames??={},previous=compare?cache[compare]:null;let motion=null;
 if(compare){
  if(!previous)throw Error('Missing arm comparison frame '+compare);
  if(JSON.stringify(previous.bounds)!==JSON.stringify(bounds))throw Error('Matched arm camera moved between timed frames '+compare+' and '+label);
  const distance=(px,py,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-a.x-dx*t,py-a.y-dy*t);};
  const mask=[...segments,...previous.segments];let comparedPixels=0,changedPixels=0,peakDelta=0;
  for(let i=0;i<data.length;i+=4){const n=i/4,px=bounds.left+n%width,py=bounds.bottom-1-Math.floor(n/width);if(!mask.some(([a,b])=>distance(px,py,a,b)<=Math.max(a.radius,b.radius)+2))continue;comparedPixels++;const delta=Math.abs(data[i]-previous.data[i])+Math.abs(data[i+1]-previous.data[i+1])+Math.abs(data[i+2]-previous.data[i+2]);peakDelta=Math.max(peakDelta,delta);if(delta>24)changedPixels++;}
  motion={from:compare,comparedPixels,changedPixels,peakDelta};
 }
 cache[label]={bounds,data,segments};
 return {solid:solid.id,bounds,canvas:{width:canvas.width,height:canvas.height},clip:{x:rect.left+bounds.left*rect.width/canvas.width,y:rect.top+bounds.top*rect.height/canvas.height,width:width*rect.width/canvas.width,height:height*rect.height/canvas.height},sight,colors:colors.size,opaquePixels,totalPixels:width*height,motion,glError:gl.getError(),time:game.time,pose:{elbow:visual.elbow,end:visual.end,clawSpan:visual.clawSpan}};
}
module.exports=async function verifyServiceDiagnostic({browser,url,prefix='local',report={checks:[],screens:[]},pass,baselineOnly=false}={}){
 assert(browser&&url);report.checks??=[];report.screens??=[];
 const record=pass||((name,detail)=>{report.checks.push({name,detail});console.log('SERVICE PASS:',name,detail||'');});
 const out=path.join(ROOT,'_qa','service-diagnostic');fs.mkdirSync(out,{recursive:true});
 const tag=path.basename(prefix).replace(/[^a-zA-Z0-9_-]/g,'-'),target=new URL(url);target.searchParams.set('verify','1');
 const evidence={scope:'Chromium desktop and native browser touch emulation; not physical iPhone/Safari or phone FPS.',baselineOnly,modes:[],screens:[],startedAt:new Date().toISOString()};report.serviceDiagnostic=evidence;
 const deadline=Date.now()+1200000; // software-rendered three-layout suite; gameplay timing assertions remain unchanged
 for(const layout of [{id:'desktop',width:1100,height:650,touch:false},{id:'touch-844',width:844,height:390,touch:true},{id:'touch-667',width:667,height:375,touch:true}]){
  const context=await browser.newContext({viewport:{width:layout.width,height:layout.height},deviceScaleFactor:1,isMobile:layout.touch,hasTouch:layout.touch,serviceWorkers:'block'});
  const page=await context.newPage(),cdp=layout.touch?await context.newCDPSession(page):null,contacts=new Map(),keys=new Set();
  const mode={layout,approaches:[],walks:[],cameraInputs:[],lifecycle:[],screens:[],errors:[]};evidence.modes.push(mode);let mouseHeld=false,useId=null,current='load';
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
    let s=__wcRPG.snapshot(),steps=0,inside=true,overlap=null,cancellation=null,service=__wcRPG.shipServiceDiagnostic?.();const startTime=s.time,initialCancellations=service?.events.cancellations||0,profile=s.movement.profile,velocity=axis==='x'?'moveX':'moveY',decay=Math.exp(-profile.braking/60),solids=__wcRPG.shipCamera().geometry.solids;
    const brake=()=>Math.abs(s.player[velocity])*profile.speed/60*decay/(1-decay);
    while((target-s.player[axis])*sign>brake()+profile.speed/120&&steps<480){
     s=__wcRPG.advance(1/60);inside=inside&&__wcRPG.shipContains(s.player.x,s.player.y,17);
     overlap??=solids.find(b=>b.ymin<1&&b.ymax>0&&s.player.x>b.xmin-16.9&&s.player.x<b.xmax+16.9&&s.player.y>b.zmin-16.9&&s.player.y<b.zmax+16.9)?.id||null;steps++;
     const next=__wcRPG.shipServiceDiagnostic?.();if(next?.events.cancellations>initialCancellations&&!cancellation)cancellation={time:s.time,elapsedBefore:service.elapsed,position:{x:s.player.x,y:s.player.y},distance:Math.hypot(s.player.x-next.anchor.x,s.player.y-next.anchor.y),events:next.events};service=next;
    }
    __wcRPG.configure({running:true});__wcRPG.refreshHUD();__wcRPG.render();return {steps,inside,overlap,cancellation,simulationSeconds:s.time-startTime};
   },{target,axis,sign});assert(walked.steps<480);assert(walked.inside);assert.equal(walked.overlap,null);
   mode.walks.push({axis,target,...walked});
   await move(0,0);state=await frame(.4);
   for(let n=0;Math.abs(state.game.player[axis]-target)>=2&&n<16;n++){const d=Math.sign(target-state.game.player[axis]);await move(axis==='x'?d:0,axis==='y'?d:0);await frame(1/60);await move(0,0);state=await frame(.4);}
   assert(Math.abs(state.game.player[axis]-target)<2,'Native walking settles at '+axis+'='+target+'; got '+state.game.player[axis]);return state;
  }
  async function dragCamera(dx,dy){
   const p=await page.evaluate(()=>{const canvas=document.querySelector('#world'),b=canvas.getBoundingClientRect(),panels=[...document.querySelectorAll('#status,#radar,#zone,#bossHUD,#prompt,#message')].filter(n=>{const s=getComputedStyle(n);return n.getClientRects().length&&s.visibility!=='hidden'&&Number(s.opacity)>.01&&(n.id==='radar'||n.textContent.trim());}).map(n=>n.getBoundingClientRect());for(const fy of [.43,.5,.34,.58])for(const fx of [.55,.62,.48,.7]){const x=b.left+b.width*fx,y=b.top+b.height*fy;if(document.elementFromPoint(x,y)===canvas&&!panels.some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom))return {x,y};}throw Error('No unobstructed camera input point');});
   if(layout.touch)await down(13,p);else{await page.mouse.move(p.x,p.y);await page.mouse.down();mouseHeld=true;}
   await page.waitForFunction(()=>__wcRPG.input().cameraPointer!==null);
   if(layout.touch){contacts.set(13,finger(13,{x:p.x+dx,y:p.y+dy}));await touch('touchMove',[contacts.get(13)]);await up(13);}
   else{await page.mouse.move(p.x+dx,p.y+dy,{steps:4});await page.mouse.up();mouseHeld=false;}
   await page.waitForFunction(()=>__wcRPG.input().cameraPointer===null&&__wcRPG.cameraControl().manual===true);return frame(0);
  }
  const orbit=()=>dragCamera(70,-10);
  async function lookTowardArm(yawOffset=-.7,pitch=.6){
   const before=await read(),eventStart=await page.evaluate(()=>window.__wcServiceEvents.length);let drags=0,desired;
   for(let n=0;n<10;n++){
    const view=await page.evaluate(()=>({p:__wcRPG.snapshot().player,c:__wcRPG.cameraControl(),arm:__wcRPG.shipCamera().geometry.solids.find(s=>s.id==='service-arm')}));assert(view.arm,'The existing arm is present');
    desired=Math.atan2(view.p.x-(view.arm.xmin+view.arm.xmax)/2,view.p.y-(view.arm.zmin+view.arm.zmax)/2)+yawOffset;
    const delta=ANGLE(desired,view.c.yaw),pitchDelta=pitch-view.c.pitch;
    if(Math.abs(delta)<.04&&Math.abs(pitchDelta)<.03&&view.c.manual){
     const after=await read(),events=await page.evaluate(start=>window.__wcServiceEvents.slice(start).filter(e=>e.target==='world'),eventStart);
     assert.equal(after.game.player.x,before.game.player.x);assert.equal(after.game.player.y,before.game.player.y);assert.equal(after.game.time,before.game.time,'Framing advances no simulation time');
     if(drags)assert(events.some(e=>e.type==='pointermove'&&e.trusted)&&events.some(e=>e.type==='pointerup'&&e.trusted),'Actual trusted camera drags frame the arm');
     mode.cameraInputs.push({yawOffset,pitch,desiredYaw:desired,actualYaw:view.c.yaw,actualPitch:view.c.pitch,drags,nativeEvents:events.length,position:{x:after.game.player.x,y:after.game.player.y}});return;
    }
    let dx=Math.abs(delta)<.04?0:Math.max(-80,Math.min(80,-delta/.006));const dy=Math.abs(pitchDelta)<.03?0:Math.max(-50,Math.min(50,pitchDelta/.005));if(!dx&&!dy)dx=8;
    await dragCamera(dx,dy);drags++;
   }
   assert.fail('Trusted camera input cannot frame the actual arm');
  }
  async function capture(label,{arm=false,compare=null,motion=false}={}){
   current=label;assert(Date.now()<deadline,'Service verifier deadline');await frame(0);
   const info=await page.evaluate(()=>{const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl'),s=__wcRPG.snapshot();return {version:s.version,position:{x:s.player.x,y:s.player.y},service:__wcRPG.shipServiceDiagnostic?.()||null,glError:gl.getError(),contextLost:gl.isContextLost(),gameError:s.gameError,perf:window.__wcPerf.snapshot().frame};});
   assert.equal(info.glError,0);assert.equal(info.contextLost,false);assert.equal(info.gameError,null);assert.deepEqual(mode.errors,[]);
   info.camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),layout.id+' service '+label);
   info.pixels=await page.evaluate(()=>{try{return __wcVerifyPixels();}finally{__wcRPG.refreshHUD();__wcRPG.render();}});assert.equal(info.pixels.glError,0);
   if(arm){
    assert(info.pixels.pixels>1500,'The hero remains visibly rendered beside the arm');
    info.arm=await page.evaluate(readArmFrame,{label,compare,heroBounds:info.pixels.bounds});assert.equal(info.arm.glError,0);
    for(const sight of info.arm.sight){assert.deepEqual(sight.blockers,[],'Actual arm joints and limbs have unobstructed sight');assert.equal(sight.heroOverlap,false,'Hero leaves the actual arm visible');assert.deepEqual(sight.overlays,[],'UI leaves the actual arm visible');}
    assert(info.arm.colors>4&&info.arm.opaquePixels>info.arm.totalPixels*.99,'The arm region contains actual rendered pixels');
    if(motion){assert(info.arm.motion?.changedPixels>=12,'Actual arm pixels change in the projected limb/joint region');assert(info.arm.motion.peakDelta>45,'Arm motion has a visible pixel contrast');}
    const armFile=path.join(out,tag+'-'+layout.id+'-'+label+'-arm.png');await page.screenshot({path:armFile,clip:info.arm.clip});info.arm.file=armFile;evidence.screens.push(armFile);report.screens.push(armFile);
   }
   const file=path.join(out,tag+'-'+layout.id+'-'+label+'.png');await page.screenshot({path:file});mode.screens.push({file,label,...info});evidence.screens.push(file);report.screens.push(file);return info;
  }
  try{
   await page.goto(target.href,{waitUntil:'load',timeout:60000});await page.waitForFunction(()=>window.__wcRPG?.shipSetup,{},{timeout:45000});
   await page.evaluate(()=>__wcRPG.freezeClock(true));
   if(layout.touch)await page.locator('#play').tap();else await page.locator('#play').click();
   await page.evaluate(()=>{window.__wcServiceEvents=[];for(const type of ['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture','keydown','keyup','click'])window.addEventListener(type,e=>window.__wcServiceEvents.push({type, trusted:e.isTrusted,pointerId:e.pointerId,target:e.target.id||'',key:e.key||''}));});
   assert(await page.evaluate(()=>typeof __wcRPG.shipServiceDiagnostic==='function'&&typeof __wcRPG.shipServiceAnchor==='function'),'Integrated service query hooks exist');
   const integratedAnchor=await page.evaluate(()=>__wcRPG.shipServiceAnchor());assert.equal(integratedAnchor.id,ANCHOR.id);assert.equal(integratedAnchor.colliderId,ANCHOR.colliderId);
   await setup();
   const sight=await page.evaluate(()=>{
    const anchor=__wcRPG.shipServiceAnchor(),geometry=__wcRPG.shipCamera().geometry,player=__wcRPG.snapshot().player;
    function intersects(a,b,s){let lo=0,hi=1;for(const [i,min,max]of [[0,s.xmin,s.xmax],[1,s.ymin,s.ymax],[2,s.zmin,s.zmax]]){const d=b[i]-a[i];if(Math.abs(d)<1e-9){if(a[i]<=min||a[i]>=max)return false;}else{const p=(min-a[i])/d,q=(max-a[i])/d;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));if(lo>hi)return false;}}return hi>0&&lo<1;}
    const end=[anchor.x,anchor.height,anchor.y],start=[player.x,55,player.y],solid=geometry.solids.find(s=>s.id===anchor.colliderId);
    const clearBlockers=geometry.solids.filter(s=>s.id!==anchor.colliderId&&intersects(start,end,s)).map(s=>s.id),candidates=[];
    for(let dx=-180;dx<=180;dx+=10)for(let dy=-180;dy<=180;dy+=10){
     const x=anchor.x+dx,y=anchor.y+dy,distance=Math.hypot(dx,dy);if(distance>190||!__wcRPG.shipContains(x,y,17))continue;
     if(geometry.solids.some(s=>s.ymin<1&&s.ymax>0&&x>s.xmin-17&&x<s.xmax+17&&y>s.zmin-17&&y<s.zmax+17))continue;
     const blockers=geometry.solids.filter(s=>s.id!==anchor.colliderId&&intersects([x,55,y],end,s)).map(s=>s.id);if(blockers.length)candidates.push({x,y,distance,blockers});
    }
    candidates.sort((a,b)=>a.distance-b.distance);return {ownSolid:solid?.id,ownSolidIntersects:!!solid&&intersects(start,end,solid),clearBlockers,visible:__wcRPG.shipServiceVisible(),blocked:candidates[0]||null};
   });
   assert.equal(sight.ownSolid,ANCHOR.colliderId);assert.equal(sight.ownSolidIntersects,true);assert.deepEqual(sight.clearBlockers,[]);assert.equal(sight.visible,true);assert(sight.blocked,'A real walkable location has an obstructed technician sight ray');
   await place(sight.blocked);assert.equal(await page.evaluate(()=>__wcRPG.shipServiceVisible()),false);assert.notEqual((await read()).interaction.activityAnchorId,ANCHOR.id);mode.visibility=sight;
   for(let hero=0;hero<6;hero++){
    current='approach-'+hero;await setup(hero,{x:-225,y:-230});await walkAxis(-230,'x');const reached=await walkAxis(-285,'y');
    assert.equal(reached.interaction.activityAnchorId,ANCHOR.id);assert.equal(reached.interaction.available,true);assert(reached.game.movement.grounded);
    mode.approaches.push({hero:reached.game.name,position:{x:reached.game.player.x,y:reached.game.player.y},grounded:reached.game.movement.grounded});
   }
   record('All six heroes walk the service-bay approach with '+layout.id+' input');
   if(baselineOnly){
    await setup();await capture('approach');await lookTowardArm();let previous=null,visibleIdleChanges=0;
    for(const [label,seconds] of [['idle',0],['idle-075',.75],['idle-150',.75],['idle-225',.75],['idle-300',.75]]){await frame(seconds);const shot=await capture(label,{arm:true,compare:previous});if(shot.arm.motion?.changedPixels>=12&&shot.arm.motion.peakDelta>45)visibleIdleChanges++;previous=label;}
    assert(visibleIdleChanges>0,'The unchanged baseline arm visibly idles in the matched view');
    await lookTowardArm(-.8,.5);await capture('manual-orbit',{arm:true});mode.passed=true;continue;
   }
   await setup();await capture('approach');await lookTowardArm();const original=await saves(),idle=await capture('idle',{arm:true});let s=await tapUse(!layout.touch);
   assert.equal(s.service.phase,'running');assert.equal(s.service.elapsed,0);assert.equal(s.service.events.starts,1);await capture('start',{arm:true});let previous='start';
   for(const [label,seconds,phase] of [['mid-075',.75,'running'],['mid-150',.75,'running'],['mid-225',.75,'running'],['complete',.75,'complete']]){
    s=await frame(seconds);assert.equal(s.service.phase,phase);const shot=await capture(label,{arm:true,compare:previous,motion:true});previous=label;
    assert.equal(shot.perf.drawCalls,idle.perf.drawCalls,'Service adds no draw call');assert.equal(shot.perf.streamBytes,idle.perf.streamBytes,'Service reuses the original arm stream');
   }
   assert.equal(s.service.elapsed,3);assert.deepEqual(s.service.events,{starts:1,completions:1,cancellations:0});assert.equal(s.interaction.available,false);assert.deepEqual(await saves(),original);
   await lookTowardArm(-.8,.5);await capture('manual-orbit',{arm:true});await place({x:0,y:200});await frame(.4);await place(ANCHOR.approach);assert.equal((await read()).service.phase,'complete');assert.deepEqual(await saves(),original);
   record('Service has one visibly rendered three-second arm cycle, unchanged render resources and no activity-only save changes on '+layout.id);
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
   current='walk-away-cancellation';await setup();await tapUse();const cancelStart=(await read()).game.time,walkStart=mode.walks.length;
   // Turn south before spare-components (expanded west edge -159), preserving
   // real ground movement and the three-second completion deadline.
   await walkAxis(-170,'x');await walkAxis(-190,'y');s=await read();assert.equal(s.service.phase,'idle');assert.equal(s.service.events.cancellations,1);assert.equal(s.service.events.completions,0);
   const cancelled=mode.walks.slice(walkStart).find(w=>w.cancellation)?.cancellation;assert(cancelled,'Native walk observes the actual cancellation tick');
   assert(cancelled.distance>140);assert(cancelled.time-cancelStart<3&&cancelled.elapsedBefore<3,'Actual walking cancels before the unchanged three-second completion');
   mode.lifecycle.push({case:'native-walk-away-before-completion',simulationSeconds:cancelled.time-cancelStart,...cancelled});await capture('cancel');
   await walkAxis(-285,'y');await walkAxis(-230,'x');assert.equal((await read()).interaction.available,true);await tapUse();assert.equal((await read()).service.events.starts,2);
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
   await setup();await tapUse();await frame(3);await page.reload({waitUntil:'load',timeout:60000});await page.waitForFunction(()=>window.__wcRPG?.shipServiceDiagnostic,{},{timeout:45000});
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
