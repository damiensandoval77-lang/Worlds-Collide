/* Expanded Zenith: actual browser input, room renders and optional-activity contracts.
 * Run from the repo: node tests/spaceship/ship-expansion-acceptance.cjs
 * Or require this verifier from rpg-smoke.cjs with {browser,url,prefix,report,pass}.
 * Verification may stage a scene; all asserted walking and Use actions use hardware
 * input. No renderer bypass, fabricated PointerEvent, reward or activity action API.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {assertInteriorCamera,readInteriorCamera}=require('../../camera-verify.cjs');
const ROOT=path.resolve(__dirname,'../..'),VERSION='0.29-expanded-zenith';
const ROOM_IDS=['conservatory','stellar-lounge','research-lab','crew-ready-room','cargo-foundry','sensor-workshop'];
const ANCHOR_IDS=['greenhouse-flow','greenhouse-light','greenhouse-nutrients','cargo-align','stellar-select','crew-ready'];
const ANGLE=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

// Independent finite-segment/AABB test, without calling the adapter's sight code.
function intersects(a,b,s){
 let lo=0,hi=1;
 for(const [i,min,max] of [[0,s.xmin,s.xmax],[1,s.ymin,s.ymax],[2,s.zmin,s.zmax]]){
  const d=b[i]-a[i];
  if(Math.abs(d)<1e-9){if(a[i]<=min||a[i]>=max)return false;}
  else{const p=(min-a[i])/d,q=(max-a[i])/d;lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q));if(lo>hi)return false;}
 }
 return hi>0&&lo<1;
}

module.exports=async function verifyShipExpansion({browser,url,prefix='local',report={checks:[],screens:[]},pass}={}){
 assert(browser&&url,'Ship expansion verifier requires the assembled-game browser and URL');
 report.screens??=[];report.checks??=[];
 const record=pass||((name,detail)=>{report.checks.push({name,detail});console.log('EXPANSION PASS:',name,detail||'');});
 const out=path.join(ROOT,'_qa','ship-expansion'),tag=path.basename(prefix).replace(/[^a-zA-Z0-9_-]/g,'-');
 fs.mkdirSync(out,{recursive:true});
 const evidence={version:VERSION,scope:'Trusted Chromium desktop and emulated touch; actual WebGL. Not physical iPhone/Safari or phone FPS certification.',modes:[],screens:[],startedAt:new Date().toISOString()};
 report.shipExpansion=evidence;
 const target=new URL(url);target.searchParams.set('verify','1');
 const deadline=Date.now()+720000;
 for(const layout of [{id:'desktop',width:1100,height:650,touch:false},{id:'touch-844',width:844,height:390,touch:true},{id:'touch-667',width:667,height:375,touch:true}]){
  const context=await browser.newContext({viewport:{width:layout.width,height:layout.height},deviceScaleFactor:1,isMobile:layout.touch,hasTouch:layout.touch,serviceWorkers:'block'});
  const page=await context.newPage(),cdp=layout.touch?await context.newCDPSession(page):null;
  const mode={layout,rooms:[],landmarks:[],approaches:[],activities:[],rejections:[],screens:[],errors:[]};evidence.modes.push(mode);
  const contacts=new Map(),keys=new Set();let mouseHeld=false,usePointerId=null,current='load';
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>mode.errors.push({kind:'pageerror',message:e.message}));
  page.on('console',m=>{if(m.type()==='error'&&/(?:WebGL|GL_INVALID|context lost)/i.test(m.text()))mode.errors.push({kind:'webgl-console',message:m.text()});});
  const checkpoint=name=>{current=name;assert(Date.now()<deadline,'Expansion acceptance exceeds its twelve-minute bound at '+layout.id+'/'+name);};
  const read=()=>page.evaluate(()=>({game:__wcRPG.snapshot(),activities:__wcRPG.shipActivities(),input:__wcRPG.input(),interaction:__wcRPG.interaction()}));
  const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
  // advance() deliberately leaves the verifier paused. Restore running before
  // real input, context/HUD reads and draws; pause tests never use this helper.
  const frame=seconds=>page.evaluate(seconds=>{__wcRPG.advance(seconds);__wcRPG.configure({running:true});__wcRPG.render();return {game:__wcRPG.snapshot(),activities:__wcRPG.shipActivities(),input:__wcRPG.input(),interaction:__wcRPG.interaction()};},seconds);
  const saved=()=>page.evaluate(()=>{const s=__wcRPG.snapshot();return {storage:Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])),hero:s.hero,campaign:s.campaign,progress:s.progress,hp:s.player.hp,energy:s.player.energy,charge:s.state.charge,stage:s.stage,phase:s.phase};});
  const center=async selector=>{const b=await page.locator(selector).boundingBox();assert(b,'Visible '+selector);return {x:b.x+b.width/2,y:b.y+b.height/2,width:b.width,height:b.height};};
  const finger=(id,p)=>({id,x:p.x,y:p.y,radiusX:7,radiusY:7,force:1});
  const touch=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
  const owner=async(kind,held)=>page.waitForFunction(({kind,held})=>{const i=__wcRPG.input();return kind==='use'?(i.interactPointer!==null)===held:held?i.joyId!==null&&Math.hypot(i.joy.x,i.joy.y)>.1:i.joyId===null&&i.joy.x===0&&i.joy.y===0;},{kind,held},{timeout:5000});
  async function useDown(){
   await run();const s=await read();assert(s.interaction.available,'Use is available before trusted press: '+JSON.stringify(s.interaction));
   const p=await center('#interact');
   if(layout.touch){const f=finger(11,p);contacts.set('use',f);await touch('touchStart',f);}
   else{await page.mouse.move(p.x,p.y);await page.mouse.down();mouseHeld=true;}
   await owner('use',true);usePointerId=await page.evaluate(()=>__wcRPG.input().interactPointer);return p;
  }
  async function useUp(outside=false){
   const eventStart=await page.evaluate(()=>window.__wcExpansionEvents.length),pointerId=usePointerId;
   if(layout.touch){let p=contacts.get('use');assert(p,'A real Use touch is held');if(outside){p={...p,x:layout.width/2,y:layout.height/2};await touch('touchMove',p);}await touch('touchEnd',p);contacts.delete('use');}
   else{if(outside)await page.mouse.move(layout.width/2,layout.height/2);await page.mouse.up();mouseHeld=false;}
   // A scene transition may already have cleared the game's owner. In that
   // case owner===null alone does not prove that CDP delivered this release.
   await page.waitForFunction(({eventStart,pointerId})=>window.__wcExpansionEvents.slice(eventStart).some(e=>e.type==='pointerup'&&e.pointerId===pointerId),{eventStart,pointerId});
   await owner('use',false);usePointerId=null;await page.evaluate(()=>__wcRPG.render());return read();
  }
  async function tapUse(keyboard=false){
   if(keyboard&&!layout.touch){await run();await page.keyboard.press('e');await page.evaluate(()=>__wcRPG.render());return read();}
   await useDown();return useUp();
  }
  async function move(x,y){
   await run();
   const a=await page.evaluate(({x,y})=>{if(x||y)__wcRPG.render();return __wcRPG.shipScreenInput(x,y);},{x,y});
   if(layout.touch){
    const prior=contacts.get('stick');
    if(!x&&!y){if(prior){await touch('touchEnd',prior);contacts.delete('stick');await owner('stick',false);}}
    else{const b=await center('#stick'),n=Math.hypot(a.x,a.y),p=finger(12,{x:b.x+a.x/n*b.width*.335,y:b.y+a.y/n*b.width*.335});await touch(prior?'touchMove':'touchStart',p);contacts.set('stick',p);await owner('stick',true);}
   }else{
    const wanted=new Set([Math.round(a.x)>0?'d':Math.round(a.x)<0?'a':null,Math.round(a.y)>0?'s':Math.round(a.y)<0?'w':null].filter(Boolean));
    for(const k of ['w','a','s','d'])if(keys.has(k)&&!wanted.has(k)){await page.keyboard.up(k);keys.delete(k);}
    for(const k of wanted)if(!keys.has(k)){await page.keyboard.down(k);keys.add(k);}
   }
  }
  async function release(){
   if(layout.touch){for(const p of contacts.values())await touch('touchEnd',p);contacts.clear();await owner('use',false);await owner('stick',false);}
   else{if(mouseHeld){await page.mouse.up();mouseHeld=false;}for(const k of keys)await page.keyboard.up(k);keys.clear();}
  }
  async function setup(scene,hero=0){await release();await page.evaluate(({scene,hero})=>__wcRPG.shipSetup(hero,scene),{scene,hero});await page.keyboard.press('c');return frame(.12);}
  async function place(anchor){await release();await page.evaluate(a=>__wcRPG.shipPlace({deck:a.deck,...a.approach}),anchor);return frame(.22);}
  async function walkAxis(target,axis){
   const before=await read(),sign=Math.sign(target-before.game.player[axis]);if(Math.abs(target-before.game.player[axis])<2)return;
   await move(axis==='x'?sign:0,axis==='y'?sign:0);
   const result=await page.evaluate(({target,axis,sign})=>{
    let s=__wcRPG.snapshot(),frames=0,inside=true,overlap=null;
    const q=s.movement.profile,velocity=axis==='x'?'moveX':'moveY',decay=Math.exp(-q.braking/60),solids=__wcRPG.shipCamera().geometry.solids;
    const stop=()=>Math.abs(s.player[velocity])*q.speed/60*decay/(1-decay);
    while((target-s.player[axis])*sign>stop()+q.speed/120&&frames<480){
     s=__wcRPG.advance(1/60);inside=inside&&__wcRPG.shipContains(s.player.x,s.player.y,17);
     overlap??=solids.find(b=>b.ymin<1&&b.ymax>0&&s.player.x>b.xmin-16.9&&s.player.x<b.xmax+16.9&&s.player.y>b.zmin-16.9&&s.player.y<b.zmax+16.9)?.id||null;frames++;
    }
    __wcRPG.configure({running:true});__wcRPG.render();return {s,frames,inside,overlap};
   },{target,axis,sign});
   assert(result.frames<480,'Trusted walking reaches '+axis+'='+target+'; last '+result.s.player[axis]);
   assert(result.inside,'Walking stays inside the true deck footprint');assert.equal(result.overlap,null,'Walking cannot overlap a real ground solid');
   await move(0,0);let stopped=await frame(.4);
   assert(Math.abs(stopped.game.player[axis]-target)<13,'Actual braking stops close to its waypoint');
   for(let n=0;Math.abs(stopped.game.player[axis]-target)>=2&&n<12;n++){
    const d=Math.sign(target-stopped.game.player[axis]);await move(axis==='x'?d:0,axis==='y'?d:0);await frame(1/60);await move(0,0);stopped=await frame(.4);
   }
   assert(Math.abs(stopped.game.player[axis]-target)<2,'Actual movement settles within two units before turning');return stopped;
  }
  async function walk(points){for(const p of points.slice(1)){await walkAxis(p.x,'x');await walkAxis(p.y,'y');}}
  async function capture(label,ordinary=false){
   checkpoint(label);
   const observed=await page.evaluate(()=>{
    __wcRPG.render();const s=__wcRPG.shipSnapshot(),c=document.querySelector('#world'),g=c.getContext('webgl');
    return {version:s.game.version,hero:s.game.name,deck:s.deck.id,position:{x:s.game.player.x,y:s.game.player.y},active:s.active,inside:s.insideHull,
     artwork:document.documentElement.dataset.shipArtwork,gameError:s.game.gameError,glError:g?.getError(),contextLost:!g||g.isContextLost()||!!window.__wcExpansionContextLost,
     canvas:{width:c.width,height:c.height},perf:window.__wcPerf?.snapshot()?.frame||null};
   });
   assert.equal(observed.version,VERSION);assert(observed.active&&observed.inside,'Render shows the real enclosed ship');assert.equal(observed.artwork,'ready');
   assert.equal(observed.gameError,null);assert.equal(observed.glError,0);assert.equal(observed.contextLost,false);assert.deepEqual(mode.errors,[]);
   const camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),layout.id+' '+label);
   const pixels=await page.evaluate(()=>{
    // The pixel probe draws its final HUD while temporarily paused. Refresh
    // only after its finally block restores the actual running state.
    try{return __wcVerifyPixels();}finally{__wcRPG.refreshHUD();__wcRPG.render();}
   });assert.equal(pixels.glError,0);
   const ui=await page.evaluate(()=>({paused:__wcRPG.snapshot().paused,interaction:__wcRPG.interaction()}));
   assert.equal(ui.paused,false,'Screenshot observes the restored running state');
   if(ui.interaction.available)await page.locator('#interact').waitFor({state:'visible'});
   ui.useVisible=await page.locator('#interact').isVisible();assert.equal(ui.useVisible,!!ui.interaction.available,'Visible Use agrees with the actual running interaction');
   if(ordinary){assert.equal(camera.heroOpacity,1,'Ordinary expanded room keeps the hero opaque');assert(pixels.pixels>1500,'Ordinary expanded room visibly renders the hero');assert(pixels.bounds[0]>1&&pixels.bounds[1]>1&&pixels.bounds[2]<observed.canvas.width-2&&pixels.bounds[3]<observed.canvas.height-2,'Expanded room does not clip the hero at the screen edge');}
   if(observed.perf){for(const k of ['streamBytes','drawCalls'])assert(Number.isFinite(observed.perf[k])&&observed.perf[k]>0,'Measured render counter '+k);}
   const file=path.join(out,tag+'-'+layout.id+'-'+label+'.png');await page.screenshot({path:file});
   report.screens.push(file);evidence.screens.push(file);mode.screens.push({file,label,...observed,camera,ui,heroPixels:pixels.pixels,heroBounds:pixels.bounds});return mode.screens.at(-1);
  }
  async function approachRoute(anchor){
   // Existing geometry gates connect every room waypoint for six heroes. This
   // small graph joins that waypoint to its authored activity approach only.
   return page.evaluate(a=>{
    const ship=__wcRPG.shipSnapshot(),room=ship.rooms.find(r=>r.id===a.room),solids=__wcRPG.shipCamera().geometry.solids.filter(s=>s.ymin<1&&s.ymax>0);
    if(!room)throw Error('Missing anchor room '+a.room);
    const origin=room.waypoints.at(-1),start={x:origin[0],y:origin[1]},goal=a.approach,radius=20,grid=10;
    const clear=(x,y)=>__wcRPG.shipContains(x,y,radius)&&x>=room.bounds.x+radius&&x<=room.bounds.x+room.w-radius&&y>=room.bounds.y+radius&&y<=room.bounds.y+room.d-radius&&!solids.some(b=>x>b.xmin-radius&&x<b.xmax+radius&&y>b.zmin-radius&&y<b.zmax+radius);
    if(!clear(start.x,start.y)||!clear(goal.x,goal.y))throw Error('Room waypoint or authored approach overlaps a real solid: '+a.id);
    const nodes=[{...start,parent:-1}],seen=new Set([start.x+','+start.y]);let found=-1;
    for(let i=0;i<nodes.length&&nodes.length<10000;i++){
     const p=nodes[i];if(Math.hypot(p.x-goal.x,p.y-goal.y)<.1){found=i;break;}
     for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx*grid,y=p.y+dy*grid,key=x+','+y;if(!seen.has(key)&&clear(x,y)&&clear(p.x+dx*grid/2,p.y+dy*grid/2)){seen.add(key);nodes.push({x,y,parent:i});}}
    }
    if(found<0)throw Error('No ground route from the published room waypoint to '+a.id+'; refine the authored approach or room geometry, not the assertion');
    const raw=[];for(let i=found;i>=0;i=nodes[i].parent)raw.push({x:nodes[i].x,y:nodes[i].y});raw.reverse();
    const points=raw.filter((p,i)=>i===0||i===raw.length-1||(p.x-raw[i-1].x)!==(raw[i+1].x-p.x)||(p.y-raw[i-1].y)!==(raw[i+1].y-p.y));
    return {points,cells:seen.size,distance:(raw.length-1)*grid,planningRadius:radius};
   },anchor);
  }
  async function clearApproach(anchor){
   const o=await page.evaluate(()=>({game:__wcRPG.snapshot(),geometry:__wcRPG.shipCamera().geometry,visibility:__wcRPG.shipActivityVisibility(),canonical:__wcRPG.shipCanonicalInteraction(),interaction:__wcRPG.interaction()})),p=o.game.player;
   assert(Math.hypot(p.x-anchor.approach.x,p.y-anchor.approach.y)<3,'Actual walking reaches the authored approach');
   assert(Math.hypot(p.x-anchor.x,p.y-anchor.y)<=anchor.radius,'Approach lies inside the real interaction radius');
   assert(o.geometry.solids.some(s=>s.id===anchor.colliderId),'Activity keeps its substantial real collider');
   const blocking=o.geometry.solids.filter(s=>s.id!==anchor.colliderId&&intersects([p.x,55,p.y],[anchor.x,anchor.height,anchor.y],s)).map(s=>s.id);
   assert.deepEqual(blocking,[],'Independent sight ray has no intervening solid');
   assert.equal(o.visibility.find(a=>a.id===anchor.id)?.visible,true,'Adapter agrees that the approach can see its control');
   assert.equal(o.canonical.kind,'none');assert.equal(o.interaction.activityAnchorId,anchor.id);assert.equal(o.interaction.available,true);
   return {x:p.x,y:p.y,visible:true,colliderId:anchor.colliderId,canonical:o.canonical.kind,interaction:o.interaction};
  }
  async function lookToward(targetPoint){
   for(let n=0;n<10;n++){
    const s=await page.evaluate(()=>({p:__wcRPG.snapshot().player,c:__wcRPG.cameraControl()})),desired=Math.atan2(s.p.x-targetPoint.x,s.p.y-targetPoint.z),delta=ANGLE(desired,s.c.yaw),pitchDelta=Number.isFinite(targetPoint.pitch)?targetPoint.pitch-s.c.pitch:0;
    if(Math.abs(delta)<.04&&Math.abs(pitchDelta)<.03&&s.c.manual)return;
    const point=await page.evaluate(()=>{const c=document.querySelector('#world'),b=c.getBoundingClientRect(),panels=[...document.querySelectorAll('#status,#radar,#zone,#bossHUD,#prompt,#message')].filter(n=>{const s=getComputedStyle(n);return n.getClientRects().length&&s.visibility!=='hidden'&&Number(s.opacity)>.01&&(n.id==='radar'||n.textContent.trim());}).map(n=>n.getBoundingClientRect());for(const fy of [.43,.5,.34,.58])for(const fx of [.55,.62,.48,.7]){const x=b.left+b.width*fx,y=b.top+b.height*fy;if(document.elementFromPoint(x,y)===c&&!panels.some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom))return {x,y};}throw Error('No real empty canvas for manual orbit');});
    let dx=Math.abs(delta)<.04?0:Math.max(-80,Math.min(80,-delta/.006));
    const dy=Math.abs(pitchDelta)<.03?0:Math.max(-50,Math.min(50,pitchDelta/.005));if(!dx&&!dy)dx=8;
    if(layout.touch){const p=finger(13,point);contacts.set('look',p);await touch('touchStart',p);}
    else{await page.mouse.move(point.x,point.y);await page.mouse.down();mouseHeld=true;}
    await page.waitForFunction(()=>__wcRPG.input().cameraPointer!==null);
    if(layout.touch){const p={...contacts.get('look'),x:point.x+dx,y:point.y+dy};contacts.set('look',p);await touch('touchMove',p);await touch('touchEnd',p);contacts.delete('look');}
    else{await page.mouse.move(point.x+dx,point.y+dy,{steps:4});await page.mouse.up();mouseHeld=false;}
    await page.waitForFunction(()=>__wcRPG.input().cameraPointer===null);await frame(0);
   }
   assert.fail('Trusted camera drag cannot frame the actual landmark');
  }
  async function captureLandmark(label,id,pitch){
   checkpoint(label);
   const before=(await read()).game.player,solid=await page.evaluate(id=>__wcRPG.shipCamera().geometry.solids.find(s=>s.id===id),id);
   assert(solid,'Authored landmark solid '+id);
   await lookToward({x:(solid.xmin+solid.xmax)/2,z:(solid.zmin+solid.zmax)/2,pitch});
   const observed=await page.evaluate(id=>{
    __wcRPG.render();const {camera,geometry}=__wcRPG.shipCamera(),solid=geometry.solids.find(s=>s.id===id),canvas=document.querySelector('#world');
    const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0),norm=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const z=norm(sub(camera.eye,camera.target)),x=norm(cross([0,1,0],z)),y=cross(z,x),scale=1/Math.tan(camera.fov*Math.PI/360),corners=[];
    for(const wx of [solid.xmin,solid.xmax])for(const wy of [solid.ymin,solid.ymax])for(const wz of [solid.zmin,solid.zmax]){
     const v=sub([wx,wy,wz],camera.eye),depth=-dot(v,z);
     corners.push({x:(dot(v,x)*scale/(canvas.width/canvas.height)/depth*.5+.5)*canvas.width,y:(.5-dot(v,y)*scale/depth*.5)*canvas.height,depth});
    }
    return {camera,geometry,solid,center:[(solid.xmin+solid.xmax)/2,(solid.ymin+solid.ymax)/2,(solid.zmin+solid.zmax)/2],canvas:{width:canvas.width,height:canvas.height},corners,
     bounds:{left:Math.min(...corners.map(p=>p.x)),top:Math.min(...corners.map(p=>p.y)),right:Math.max(...corners.map(p=>p.x)),bottom:Math.max(...corners.map(p=>p.y))}};
   },id);
   const b=observed.bounds;
   assert(observed.corners.every(p=>p.depth>observed.camera.near),'Every landmark bound is in front of the camera');
   assert(b.left>2&&b.top>2&&b.right<observed.canvas.width-2&&b.bottom<observed.canvas.height-2,'Full '+label+' bounds fit inside the actual render: '+JSON.stringify(b));
   assert.deepEqual(observed.geometry.solids.filter(s=>s.id!==id&&intersects(observed.camera.eye,observed.center,s)).map(s=>s.id),[],'Landmark center has independent clear sight through the real solids');
   const after=(await read()).game.player;assert.equal(after.x,before.x);assert.equal(after.y,before.y);
   const shot=await capture(label);mode.landmarks.push({label,id,position:{x:after.x,y:after.y},bounds:b,canvas:observed.canvas,solid,camera:shot.camera,file:shot.file});
  }
  async function stellarPixels(){
   return page.evaluate(()=>{
    __wcRPG.render();const {camera:c,geometry:g}=__wcRPG.shipCamera(),b=g.solids.find(s=>s.id==='district-stellar-lounge-orrery');
    if(!b)throw Error('Missing real stellar display solid');
    const center=[(b.xmin+b.xmax)/2,103,(b.zmin+b.zmax)/2],sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const z=norm(sub(c.eye,c.target)),x=norm(cross([0,1,0],z)),y=cross(z,x),v=sub(center,c.eye),depth=-dot(v,z),canvas=document.querySelector('#world'),gl=canvas.getContext('webgl'),scale=1/Math.tan(c.fov*Math.PI/360);
    const px=(dot(v,x)*scale/(canvas.width/canvas.height)/depth*.5+.5)*canvas.width,py=(dot(v,y)*scale/depth*.5+.5)*canvas.height;
    const half=Math.max(3,Math.floor(12*scale/depth*canvas.height/2)),left=Math.floor(px-half),bottom=Math.floor(py-half),size=half*2;
    if(!(depth>0&&left>=0&&bottom>=0&&left+size<canvas.width&&bottom+size<canvas.height))throw Error('Actual stellar orb is outside the rendered frame: '+JSON.stringify({px,py,depth,left,bottom,size}));
    const data=new Uint8Array(size*size*4);gl.readPixels(left,bottom,size,size,gl.RGBA,gl.UNSIGNED_BYTE,data);
    return {pixels:Array.from(data),bounds:{left,bottom,size},glError:gl.getError(),camera:c,solid:b,center};
   });
  }
  try{
   await page.addInitScript(()=>{window.__wcExpansionEvents=[];window.__wcExpansionResumeEvents=[];window.__wcExpansionContextLost=false;
    for(const kind of ['pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','keydown'])addEventListener(kind,e=>{if(window.__wcExpansionEvents.length<2500)window.__wcExpansionEvents.push({type:e.type,trusted:e.isTrusted,target:e.target.closest?.('button')?.id||e.target.id||e.target.tagName,key:e.key,pointerType:e.pointerType,pointerId:e.pointerId});},true);
    // Observe the actual click after the Resume handler, before another RAF.
    addEventListener('click',e=>{if(e.target.closest?.('#resume')){
     const button=document.querySelector('#interact');
     window.__wcExpansionResumeEvents.push({trusted:e.isTrusted,paused:__wcRPG.snapshot().paused,overlayOpen:document.querySelector('#overlay').classList.contains('open'),hudInert:document.querySelector('#hud').inert,available:__wcRPG.interaction().available,useVisible:!!button&&!button.hidden&&button.getClientRects().length>0});
    }});
    addEventListener('webglcontextlost',()=>{window.__wcExpansionContextLost=true;},true);
   });
   await page.goto(target.href,{waitUntil:'load',timeout:60000});
   await page.waitForFunction(()=>window.__wcRPG?.shipActivities&&document.documentElement.dataset.heroRenderer==='portrait-v16',null,{timeout:45000});
   if(layout.touch)await page.locator('#play').tap();else await page.locator('#play').click();
   await page.evaluate(()=>__wcRPG.freezeClock(true));await setup({deck:'operations',scene:'spawn'});
   const anchors=await page.evaluate(()=>__wcRPG.shipActivityAnchors());assert.deepEqual(anchors.map(a=>a.id).sort(),[...ANCHOR_IDS].sort());
   for(const a of anchors)assert(a.approach&&Number.isFinite(a.approach.x)&&Number.isFinite(a.approach.y)&&Number.isFinite(a.height)&&a.colliderId,'Authored approach and target solid are queryable');
   const anchor=id=>{const a=anchors.find(a=>a.id===id);assert(a,'Anchor '+id);return a;};
   const rooms=await page.evaluate(()=>__wcRPG.shipSnapshot().visualCases.filter(c=>c.kind==='room'&&c.tags?.includes('expansion')));
   assert.deepEqual(rooms.map(r=>r.room).sort(),[...ROOM_IDS].sort());
   for(const room of rooms){
    checkpoint(room.id);await setup({deck:room.deck,caseId:room.id});const rendered=await capture('room-'+room.room,true);mode.rooms.push({room:room.room,deck:room.deck,file:rendered.file});
    if(room.room==='sensor-workshop')await captureLandmark('sensor-dish','district-sensor-workshop-dish');
   }
   record('Six furnished expansion rooms render with enclosed cameras at '+layout.width+'×'+layout.height,{mode:layout.id,rooms:mode.rooms.length});
   for(const a of anchors){
    checkpoint('approach-'+a.id);await setup({deck:a.deck,scene:'spawn'});const route=await approachRoute(a);
    await page.evaluate(p=>__wcRPG.shipPlace(p),{deck:a.deck,...route.points[0]});await frame(.12);await walk(route.points);
    const observed=await clearApproach(a);const shot=await capture('approach-'+a.id);mode.approaches.push({id:a.id,...route,...observed,file:shot.file});
   }
   record('Real '+layout.id+' movement reaches all six activity approaches without solid overlap and with independent clear sight',{anchors:mode.approaches.map(a=>a.id)});
   checkpoint('greenhouse-order-and-input');
   const flow=anchor('greenhouse-flow'),light=anchor('greenhouse-light'),nutrients=anchor('greenhouse-nutrients');
   await setup({deck:flow.deck,...flow.approach});const gardenSaved=await saved();
   await place(light);let s=await tapUse(true);
   assert.equal(s.activities.greenhouse.progress,0);assert.equal(s.activities.greenhouse.feedback,'wrong-order');
   await place(flow);
   for(const kind of ['outside','cancel']){
    const before=(await read()).activities,eventStart=await page.evaluate(()=>window.__wcExpansionEvents.length),pressed=await useDown();
    if(kind==='outside')await useUp(true);
    else if(layout.touch){await touch('touchCancel');contacts.delete('use');await owner('use',false);}
    else{
     // set/releasePointerCapture change a pending override. The browser applies
     // it when processing the next real pointer event (Pointer Events 3, 4.1.3
     // and 9.3). First establish native capture, then process its native loss.
     await page.mouse.move(pressed.x+1,pressed.y);
     await page.waitForFunction(start=>window.__wcExpansionEvents.slice(start).some(e=>e.type==='gotpointercapture'&&e.target==='interact'),eventStart);
     await page.evaluate(()=>{const b=document.querySelector('#interact');b.releasePointerCapture(__wcRPG.input().interactPointer);});
     await page.mouse.move(pressed.x+2,pressed.y);await owner('use',false);
     assert(await page.evaluate(start=>window.__wcExpansionEvents.slice(start).some(e=>e.type==='lostpointercapture'&&e.target==='interact'),eventStart),'Actual native capture loss precedes release');
     await useUp();
    }
    s=await read();assert.equal(s.activities.revision,before.revision,kind+' release cannot activate');assert.deepEqual(s.activities.events,before.events);
    mode.rejections.push({kind:kind==='cancel'&&!layout.touch?'native-lost-capture':kind,anchor:flow.id,events:s.activities.events});await frame(.22);
   }
   // Keep the original press owned while actual walking changes the selected
   // anchor. Release must not activate either the old or the new control.
   await useDown();const heldBefore=(await read()).activities;
   await walkAxis(light.approach.x,'x');s=await read();assert.equal(s.interaction.activityAnchorId,light.id);
   await useUp();s=await read();assert.equal(s.activities.revision,heldBefore.revision);assert.equal(s.activities.greenhouse.progress,0);
   mode.rejections.push({kind:'held-across-actual-anchor-walk',from:flow.id,to:light.id,events:s.activities.events});
   await place(flow);await move(1,0);const movingBefore=await frame(.03),movementOwner=movingBefore.input.joyId;
   s=await tapUse();assert.equal(s.activities.greenhouse.progress,1,'Use accepts once while movement remains held');
   if(layout.touch){assert.equal(s.input.joyId,movementOwner);assert(s.input.joyId!==null&&Math.hypot(s.input.joy.x,s.input.joy.y)>.1,'Use does not steal the movement thumb');}
   const movingAfter=await frame(.06);assert(movingAfter.game.player.x-movingBefore.game.player.x>.1,'Actual movement continues through Use');
   await move(0,0);await frame(.4);await place(flow);s=await tapUse();assert.equal(s.activities.greenhouse.progress,1,'Repeated flow does not advance light');
   await place(nutrients);s=await tapUse();assert.equal(s.activities.greenhouse.progress,1,'A future control cannot skip light');
   await place(light);s=await tapUse();assert.equal(s.activities.greenhouse.progress,2);
   await place(nutrients);s=await tapUse();assert.equal(s.activities.greenhouse.progress,3);assert.equal(s.activities.greenhouse.completed,true);assert.equal(s.activities.events.greenhouseComplete,1);
   await frame(.22);s=await tapUse();assert.equal(s.activities.events.greenhouseComplete,1,'Completion is exactly once for this visit');
   await capture('greenhouse-complete');assert.deepEqual(await saved(),gardenSaved,'Garden-only activity does not alter canonical state or any saved key');
   mode.activities.push({kind:'greenhouse',state:s.activities.greenhouse,events:s.activities.events,simultaneousMovement:true,savesUnchanged:true});
   // A genuine obstruction stays in the sight path. The target's own console
   // is the only excluded solid; nothing is made transparent for this check.
   const sight=await page.evaluate(()=>({geometry:__wcRPG.shipCamera().geometry,room:__wcRPG.shipSnapshot().rooms.find(r=>r.id==='conservatory')}));
   let blockedFixture;
   for(let y=sight.room.bounds.y+30;y<sight.room.bounds.y+sight.room.d-30&&!blockedFixture;y+=30)for(let x=sight.room.bounds.x+30;x<sight.room.bounds.x+sight.room.w-30;x+=30){
    if(sight.geometry.solids.some(b=>b.ymin<1&&b.ymax>0&&x>b.xmin-20&&x<b.xmax+20&&y>b.zmin-20&&y<b.zmax+20))continue;
    const blocker=sight.geometry.solids.find(b=>b.id!==flow.colliderId&&intersects([x,55,y],[flow.x,flow.height,flow.y],b));if(blocker){blockedFixture={x,y,blocker:blocker.id};break;}
   }
   assert(blockedFixture,'An actual furnished-room obstruction must provide a negative sight fixture');
   await page.evaluate(p=>__wcRPG.shipPlace(p),blockedFixture);await frame(.12);
   assert.equal((await page.evaluate(()=>__wcRPG.shipActivityVisibility())).find(a=>a.id===flow.id).visible,false,'Intervening real furniture blocks the optional control');
   mode.rejections.push({kind:'actual-solid-obstructs-sight',anchor:flow.id,...blockedFixture});
   record('Greenhouse order, repetition, simultaneous movement, cancellation and stale anchor release pass on '+layout.id);

   checkpoint('cargo-timing-pause-and-walk-away');
   const cargo=anchor('cargo-align');await setup({deck:cargo.deck,...cargo.approach});const cargoSaved=await saved();
   s=await tapUse();assert.equal(s.activities.cargo.phase,'running');assert.equal(s.activities.events.cargoStarts,1);
   await frame(.35);s=await tapUse();assert.equal(s.activities.cargo.phase,'retry');assert.equal(s.activities.events.cargoMisses,1);
   await frame(.22);s=await tapUse();assert.equal(s.activities.cargo.phase,'running');assert.equal(s.activities.cargo.attempts,2);
   await frame(.3);if(layout.touch)await page.locator('#pause').tap();else await page.locator('#pause').click();
   const paused=await read();assert.equal(paused.game.paused,true);assert.equal(paused.input.interactPointer,null);assert.equal(paused.input.joyId,null);
   // Run the real RAF while the actual pause menu is open. advance() would
   // bypass paused state, so it is deliberately absent from this assertion.
   await page.evaluate(()=>__wcRPG.freezeClock(false));await page.waitForTimeout(320);await page.evaluate(()=>__wcRPG.freezeClock(true));
   const stillPaused=await read();assert.equal(stillPaused.game.paused,true);assert.equal(stillPaused.activities.clock,paused.activities.clock);assert.equal(stillPaused.activities.cargo.elapsed,paused.activities.cargo.elapsed);assert.equal(stillPaused.activities.cargo.cursor,paused.activities.cargo.cursor);
   const resumeEventStart=await page.evaluate(()=>window.__wcExpansionResumeEvents.length);
   if(layout.touch)await page.locator('#resume').tap();else await page.locator('#resume').click();
   // Observe the real Resume result before frame() restores verifier run state.
   await page.waitForFunction(start=>window.__wcExpansionResumeEvents.length>start,resumeEventStart);
   const resume=await page.evaluate(()=>window.__wcExpansionResumeEvents.at(-1));
   assert.deepEqual(resume,{trusted:true,paused:false,overlayOpen:false,hudInert:false,available:true,useVisible:true},'The native Resume handler synchronously restores the cargo control');
   await page.waitForFunction(()=>!__wcRPG.snapshot().paused&&!document.querySelector('#overlay').classList.contains('open')&&!document.querySelector('#hud').inert);
   assert(await page.locator('#interact').isVisible(),'Resume immediately restores the available cargo control');
   await frame(.6);s=await tapUse();assert.equal(s.activities.cargo.phase,'complete');assert.equal(s.activities.events.cargoComplete,1);
   await frame(.22);s=await tapUse();assert.equal(s.activities.events.cargoComplete,1);assert.equal(s.activities.events.cargoStarts,2);
   await capture('cargo-locked');
   // The nearby freight shortens the boom. A real upward look includes the
   // tall gantry while preserving the cargo approach and collision geometry.
   await captureLandmark('cargo-gantry','district-cargo-foundry-crane',-.08);
   assert.deepEqual(await saved(),cargoSaved,'Cargo-only activity and pause do not change canonical saves or rewards');
   mode.activities.push({kind:'cargo',state:s.activities.cargo,events:s.activities.events,pauseElapsed:paused.activities.cargo.elapsed,resume,savesUnchanged:true});
   await setup({deck:cargo.deck,...cargo.approach});const walkingSaved=await saved();await tapUse();
   const escape=await page.evaluate(a=>{
    const solids=__wcRPG.shipCamera().geometry.solids.filter(b=>b.ymin<1&&b.ymax>0),clear=(x,y)=>__wcRPG.shipContains(x,y,20)&&!solids.some(b=>x>b.xmin-20&&x<b.xmax+20&&y>b.zmin-20&&y<b.zmax+20);
    for(const [dx,dy] of [[0,-180],[180,0],[-180,0],[0,180]]){const q={x:a.approach.x+dx,y:a.approach.y+dy};let ok=Math.hypot(q.x-a.x,q.y-a.y)>160;for(let n=0;n<=36&&ok;n++)ok=clear(a.approach.x+dx*n/36,a.approach.y+dy*n/36);if(ok)return {point:q,axis:dx?'x':'y'};}
    throw Error('No authored clear cargo walk-away fixture; correct the room approach rather than teleporting the walk');
   },cargo);
   await walkAxis(escape.point[escape.axis],escape.axis);s=await read();assert.equal(s.activities.cargo.phase,'idle');assert.equal(s.activities.cargo.feedback,'cancelled');assert.equal(s.activities.events.cargoComplete,0);
   assert(Math.hypot(s.game.player.x-cargo.x,s.game.player.y-cargo.y)>150,'Cancellation follows actual walking out of range');
   await walkAxis(cargo.approach[escape.axis],escape.axis);s=await read();assert.equal(s.activities.cargo.phase,'idle','Returning does not silently restart');
   s=await tapUse();assert.equal(s.activities.cargo.phase,'running');assert.equal(s.activities.cargo.attempts,2);
   assert.deepEqual(await saved(),walkingSaved);mode.activities.push({kind:'cargo-walk-away',escape,state:s.activities.cargo,savesUnchanged:true});
   record('Cargo miss, retry, exact lock, real pause and actual walk-away cancellation pass on '+layout.id);

   checkpoint('stellar-visible-variants');
   const stellar=anchor('stellar-select');await setup({deck:stellar.deck,...stellar.approach});const stellarSaved=await saved();
   const orb=await page.evaluate(()=>{const b=__wcRPG.shipCamera().geometry.solids.find(s=>s.id==='district-stellar-lounge-orrery');return {x:(b.xmin+b.xmax)/2,z:(b.zmin+b.zmax)/2};});await lookToward(orb);
   const variants=[];
   for(const expected of ['Ringed world','Ion nebula','Binary stars']){
    await frame(.22);const before=await stellarPixels();assert.equal(before.glError,0);
    const geometry=await page.evaluate(()=>__wcRPG.shipCamera().geometry);
    assert.deepEqual(geometry.solids.filter(b=>b.id!==before.solid.id&&intersects(before.camera.eye,before.center,b)).map(b=>b.id),[],'Stellar display is actually visible from the rendered camera');
    s=await tapUse();assert.equal(s.activities.stellar.target,expected);const after=await stellarPixels();assert.equal(after.glError,0);assert.deepEqual(after.bounds,before.bounds,'Pixel comparison uses the same physical display and camera');
    let changed=0,totalDifference=0;for(let i=0;i<after.pixels.length;i+=4){const d=Math.abs(after.pixels[i]-before.pixels[i])+Math.abs(after.pixels[i+1]-before.pixels[i+1])+Math.abs(after.pixels[i+2]-before.pixels[i+2]);if(d>6)changed++;totalDifference+=d;}
    const samples=after.pixels.length/4,meanDifference=totalDifference/(samples*3);
    assert(changed>Math.max(8,samples*.1)&&meanDifference>1,'Selecting '+expected+' visibly changes real stellar-orb pixels without advancing animation time');
    const shot=await capture('stellar-'+s.activities.stellar.variant);variants.push({target:expected,variant:s.activities.stellar.variant,changedPixels:changed,samples,meanDifference,bounds:after.bounds,file:shot.file});
   }
   assert.equal(s.activities.events.stellarSelections,3);assert.equal(s.activities.stellar.selections,3);assert.deepEqual(await saved(),stellarSaved);
   mode.activities.push({kind:'stellar',variants,savesUnchanged:true});
   const crew=anchor('crew-ready');await setup({deck:crew.deck,...crew.approach});const crewSaved=await saved(),responses=[];
   for(const expected of [/garden needs water, then light, then nutrients/i,/cargo console.*marker reaches green/i,/three stellar views.*lounge/i]){
    await frame(.22);s=await tapUse();const text=await page.locator('#message').innerText();assert.match(text,expected,'Ready-room crew visibly supplies its authored response');responses.push(text);
   }
   assert.equal(s.activities.crew.talks,3);assert.equal(s.activities.crew.responseIndex,0);assert.equal(s.activities.events.crewTalks,3);await capture('crew-response');assert.deepEqual(await saved(),crewSaved);
   mode.activities.push({kind:'crew',responses,events:s.activities.events,savesUnchanged:true});
   record('Three visibly different stellar renders and contextual crew responses pass on '+layout.id,{variants:variants.map(v=>v.target),responses:responses.length});

   checkpoint('stale-use-across-scene-transitions');
   for(const transition of ['deck','same-deck-rebuild','canonical','mission']){
    await setup({deck:flow.deck,...flow.approach});await useDown();const from=(await read()).activities.visitId;
    if(transition==='deck')await page.evaluate(a=>__wcRPG.shipPlace({deck:a.deck,...a.approach}),cargo);
    else if(transition==='same-deck-rebuild')await page.evaluate(a=>__wcRPG.shipSetup(0,{deck:a.deck,...a.approach}),flow);
    else if(transition==='canonical')await page.evaluate(()=>{const s=__wcRPG.shipSnapshot().allStations.find(s=>s.action==='roster');__wcRPG.shipPlace({deck:s.deck,x:s.x+45,y:s.y+40});});
    else await page.evaluate(()=>__wcRPG.setup(0,{mission:true}));
    await frame(.12);const before=await read(),beforeSave=await saved();
    if(transition==='mission')assert(before.game.stage>=0);else if(transition==='canonical')assert.notEqual(before.interaction.kind,'ship-activity');
    else assert.equal(before.interaction.kind,'ship-activity','Transition fixture ends at a currently usable activity');
    assert.notEqual(before.activities.visitId,from,'Scene transition creates a new activity visit');
    await useUp();s=await read();assert.equal(s.activities.revision,before.activities.revision,'Held Use cannot activate a replacement scene');assert.deepEqual(s.activities.events,before.activities.events);assert.deepEqual(await saved(),beforeSave);
    assert.equal(s.game.player.attack,before.game.player.attack);assert.equal(s.input.attacking,false);assert.equal(s.input.interactPointer,null);
    assert.equal(await page.locator('#overlay').evaluate(e=>e.classList.contains('open')),false,'Stale release cannot open an unrelated canonical menu');
    mode.rejections.push({kind:'held-across-'+transition,fromVisit:from,toVisit:s.activities.visitId,context:s.interaction.kind,events:s.activities.events});
   }
   mode.trustedEvents=await page.evaluate(()=>window.__wcExpansionEvents);
   assert(mode.trustedEvents.length>20&&mode.trustedEvents.every(e=>e.trusted),'Acceptance uses trusted browser events throughout');
   assert(mode.trustedEvents.some(e=>e.type==='pointerdown'&&e.target==='interact'),'Real rendered Use button receives trusted presses');
   assert.deepEqual(mode.errors,[]);record('Stale Use is rejected across deck, world rebuild, canonical and mission transitions on '+layout.id);
   mode.passed=true;
  }catch(error){
   mode.failure={at:current,error:String(error),stack:error.stack,state:await read().catch(()=>null),ui:await page.locator('body').innerText().then(t=>t.slice(0,4000)).catch(()=>null)};
   const file=path.join(out,tag+'-'+layout.id+'-failure.png');await page.screenshot({path:file}).then(()=>{mode.failure.screenshot=file;report.screens.push(file);evidence.screens.push(file);}).catch(()=>{});
   console.error('SHIP EXPANSION FAILURE',layout.id,current,JSON.stringify(mode.failure));throw error;
  }finally{
   await release().catch(()=>{});await context.close();evidence.updatedAt=new Date().toISOString();
   fs.writeFileSync(path.join(out,tag+'-acceptance-report.json'),JSON.stringify(evidence,null,2));
  }
 }
 evidence.passed=true;evidence.completedAt=new Date().toISOString();fs.writeFileSync(path.join(out,tag+'-acceptance-report.json'),JSON.stringify(evidence,null,2));return evidence;
};

if(require.main===module){
 (async()=>{
  process.chdir(ROOT);let browser,server;
  try{
   let url=process.env.GAME_URL;
   if(!url){server=require('../../qa-server.cjs')();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port+'/';}
   const {chromium}=require('playwright');browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
   await module.exports({browser,url,prefix:process.env.QA_PREFIX||'ship-expansion'});
  }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
 })().catch(e=>{console.error(e);process.exitCode=1;});
}
