/* Actual enclosed-deck views and real-input camera motion. Full gameplay gates remain in pages.yml. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {assertInteriorCamera,readInteriorCamera}=require('./camera-verify.cjs');
const output=path.join('_qa','ship-visual-preview');
const report={screens:[],motions:[],errors:[],framingViolations:[],materialChecks:[],startedAt:new Date().toISOString()};
fs.mkdirSync(output,{recursive:true});
const tagged=(scene,tag)=>scene.kind===tag||scene.tags?.includes(tag);

(async()=>{
 let server,browser,currentPage;
 try{
  let url=process.env.GAME_URL;
  if(!url){
   server=require('./qa-server.cjs')();
   await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
   url='http://127.0.0.1:'+server.address().port+'/';
  }
  url+=(url.includes('?')?'&':'?')+'verify=1';report.url=url;
  browser=await chromium.launch({headless:true,
   ...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),
   args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  // Collect every static view on both layouts before motion acceptance begins.
  // Framing violations remain failing results, but do not hide later evidence.
  for(const phase of ['static','motion'])for(const mode of ['keyboard','touch']){
   const context=await browser.newContext({viewport:mode==='touch'?{width:844,height:390}:{width:1100,height:650},
    deviceScaleFactor:1,isMobile:mode==='touch',hasTouch:mode==='touch',serviceWorkers:'block'});
   try{
    const page=await context.newPage();currentPage=page;
    const testedTextures=new Set();
    const keys=new Set(),contacts=new Map(),cdp=mode==='touch'?await context.newCDPSession(page):null;
    const touch=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[point]});
    const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
    const step=seconds=>page.evaluate(seconds=>__wcRPG.advance(seconds),seconds);
    const center=async selector=>{const b=await page.locator(selector).boundingBox();assert(b,'Visible '+selector);return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width};};
    async function move(x,y){
     await run();
     // Convert the desired world route to actual camera-relative hardware input.
     ({x,y}=await page.evaluate(({x,y})=>{const a=__wcRPG.shipScreenInput(x,y);return {x:Math.round(a.x),y:Math.round(a.y)};},{x,y}));
     if(mode==='keyboard'){
      const wanted=new Set([x>0?'d':x<0?'a':null,y>0?'s':y<0?'w':null].filter(Boolean));
      for(const key of ['w','a','s','d'])if(keys.has(key)&&!wanted.has(key)){await page.keyboard.up(key);keys.delete(key);}
      for(const key of wanted)if(!keys.has(key)){await page.keyboard.down(key);keys.add(key);}
     }else{
      const prior=contacts.get('stick');
      if(!x&&!y){if(prior){await touch('touchEnd',prior);contacts.delete('stick');await page.waitForFunction(()=>__wcRPG.input().joyId===null&&__wcRPG.input().joy.x===0&&__wcRPG.input().joy.y===0);}}
      else{const b=await center('#stick'),n=Math.hypot(x,y),point={id:11,x:b.x+x/n*b.w*.335,y:b.y+y/n*b.w*.335,radiusX:7,radiusY:7,force:1};await touch(prior?'touchMove':'touchStart',point);contacts.set('stick',point);}
     }
     return step(0);
    }
    async function jump(held){
     await run();
     if(mode==='keyboard'){
      if(held){await page.keyboard.down('j');keys.add('j');}else{await page.keyboard.up('j');keys.delete('j');}
     }else if(held){
      const b=await center('#jump'),point={id:12,x:b.x,y:b.y,radiusX:7,radiusY:7,force:1};contacts.set('jump',point);await touch('touchStart',point);
     }else{
      const point=contacts.get('jump');if(point){await touch('touchEnd',point);contacts.delete('jump');}
     }
     await page.waitForFunction(held=>{const i=__wcRPG.input();return held?i.movement.held:!i.movement.held&&i.jumpPointer===null;},held,{timeout:5000});
     return step(0);
    }
    async function release(){
     if(mode==='keyboard'){for(const key of keys)await page.keyboard.up(key);keys.clear();}
     else{for(const point of contacts.values())await touch('touchEnd',point);contacts.clear();await page.waitForFunction(()=>{const i=__wcRPG.input();return i.joyId===null&&i.jumpPointer===null&&!i.movement.held;});}
    }
    async function setup(hero,scene){
     await release();await page.evaluate(({hero,scene})=>{__wcRPG.shipSetup(hero,{deck:scene.deck,caseId:scene.id});__wcRPG.advance(.1);__wcRPG.render();},{hero,scene});
    }
    async function capture(label,scene,{ordinary=false,motion=false}={}){
     report.currentCase={phase,mode,label,scene:scene.id};
     const observation=await page.evaluate(()=>{
      __wcRPG.render();
      const s=__wcRPG.shipSnapshot(),canvas=document.getElementById('world'),gl=canvas.getContext('webgl');
      return {version:s.game.version,hero:s.game.name,deck:s.deck.id,position:{x:s.game.player.x,y:s.game.player.y,z:s.game.player.jumpHeight},
       active:s.active,insideHull:s.insideHull,artwork:document.documentElement.dataset.shipArtwork,
       frozen:__wcRPG.input().verificationFrozen,gameError:s.game.gameError,glError:gl?gl.getError():null,
       contextLost:!gl||gl.isContextLost()||window.__wcPreviewContextLost,
       canvas:{width:canvas.width,height:canvas.height}};
     });
     assert(observation.active&&observation.insideHull,'Capture shows the actual playable enclosed ship');
     assert.equal(observation.deck,scene.deck);assert.equal(observation.artwork,'ready');
     assert.equal(observation.frozen,true);assert.equal(observation.gameError,null);assert.equal(observation.glError,0);
     if(phase==='static'&&!testedTextures.has(scene.deck)){
      const proof=await page.evaluate(()=>{
       const visual=window.__wcModularVisual,canvas=document.getElementById('world'),gl=canvas.getContext('webgl');
       const state=visual.snapshot();
       const a=new Uint8Array(canvas.width*canvas.height*4),b=new Uint8Array(a.length);
       visual.enabled(true);__wcRPG.render();gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,a);
       visual.enabled(false);__wcRPG.render();gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,b);
       visual.enabled(true);__wcRPG.render();
       let changed=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)changed++;
       return {...state,changed,total:a.length/4,glError:gl.getError(),status:document.documentElement.dataset.modularTextures};
      });
      assert.equal(proof.status,'ready');assert.equal(proof.readyCount,8);assert.equal(proof.modelCount,93);assert.equal(proof.catalogCount,190);assert(proof.used[scene.deck]?.length>=15,'Deck must actually draw diverse source meshes');assert.equal(proof.glError,0);
      assert(proof.changed>proof.total*.01,'Actual source texture sampling must visibly affect at least 1% of this deck view');
      report.materialChecks.push({deck:scene.deck,mode,...proof});testedTextures.add(scene.deck);
     }
     assert.equal(observation.contextLost,false);assert(observation.canvas.width>0&&observation.canvas.height>0);
     const camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),mode+' '+label);
     const pixels=await page.evaluate(()=>__wcVerifyPixels());
     assert.equal(pixels.glError,0,'Hero pixel measurement has no WebGL error');
     const framing=[];
     if(ordinary){
      if(camera.heroOpacity!==1)framing.push('Ordinary room/corridor view fades the hero');
      if(pixels.pixels<=1500)framing.push('Ordinary enclosed view has at most1500 visible hero pixels');
      if(!(pixels.bounds[0]>1&&pixels.bounds[1]>1&&pixels.bounds[2]<observation.canvas.width-2&&pixels.bounds[3]<observation.canvas.height-2))framing.push('Ordinary interior framing clips the hero at the screen edge');
     }else if(camera.heroOpacity===1&&pixels.pixels<=1000)framing.push('Opaque hero has at most1000 visible pixels');
     if(scene.id==='command-lift-bank'){
      const heroWidth=pixels.bounds[2]-pixels.bounds[0],heroHeight=pixels.bounds[3]-pixels.bounds[1];
      if(heroWidth<heroHeight*.4)framing.push('Command lift approach frames the hero edge-on in a narrow wall slot');
      if(camera.boomDistance<100)framing.push('Command lift approach has no useful third-person camera distance');
     }
     assert.deepEqual(report.errors,[]);
     const file='preview-ship-'+mode+'-'+label+'.png';await page.screenshot({path:path.join(output,file)});
     report.screens.push({file,mode,scene:scene.id,kind:scene.kind,tags:scene.tags,motion,...observation,camera,heroPixels:pixels.pixels,heroBounds:pixels.bounds,framingPassed:framing.length===0,framingViolations:framing});
     if(framing.length)report.framingViolations.push({file,mode,scene:scene.id,label,motion,violations:framing,heroPixels:pixels.pixels,heroBounds:pixels.bounds,canvas:observation.canvas,camera});
     console.log('SHIP PREVIEW:',mode,label,JSON.stringify({deck:observation.deck,...observation.position,boom:camera.boomDistance}));
     if(framing.length)console.error('SHIP FRAMING:',mode,label,JSON.stringify(framing));
     if(motion)assert.equal(framing.length,0,'Motion capture framing violations: '+framing.join('; '));
     return {observation,camera,pixels};
    }
    async function motion(seconds,label){
     const samples=[];let remaining=seconds;
     while(remaining>1e-6){
      const dt=Math.min(.1,remaining);remaining-=dt;
      const game=await page.evaluate(dt=>{const s=__wcRPG.advance(dt);__wcRPG.render();return {name:s.name,player:s.player,inside:__wcRPG.shipContains(s.player.x,s.player.y,17),error:s.gameError};},dt);
      assert(game.inside&&game.error===null,'Moving camera keeps the playable hero inside the station');
      const camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),mode+' '+label+' sample '+samples.length);
      samples.push({x:game.player.x,y:game.player.y,z:game.player.jumpHeight,moveX:game.player.moveX,moveY:game.player.moveY,camera});
     }
     report.motions.push({mode,label,samples});return samples;
    }
    page.on('pageerror',error=>report.errors.push({mode,kind:'pageerror',message:error.message}));
    page.on('console',message=>{if(/(?:WebGL|GL_INVALID|context lost)/i.test(message.text())&&message.type()==='error')report.errors.push({mode,kind:'webgl-console',message:message.text()});});
    await page.addInitScript(()=>{
     localStorage.setItem('worlds-collide-v1',JSON.stringify({unlocked:4,completed:[0,1,2],hero:0,fragments:71}));
     localStorage.setItem('worlds-collide-v10-station-discoveries',JSON.stringify(['east','west','south','north','observatory']));
     window.__wcPreviewContextLost=false;
     document.addEventListener('webglcontextlost',()=>{window.__wcPreviewContextLost=true;},true);
    });
    await page.goto(url,{waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>window.__wcRPG?.shipCamera&&document.documentElement.dataset.heroRenderer==='portrait-v16'&&document.documentElement.dataset.shipArtwork==='ready',{},{timeout:45000});
    await page.evaluate(()=>__wcRPG.freezeClock(true));
    if(mode==='touch')await page.locator('#play').tap();else await page.locator('#play').click();
    await page.evaluate(async()=>{__wcRPG.shipSetup(0,'spawn');await __wcRPG.loadArt('faultline');});
    const catalog=await page.evaluate(()=>__wcRPG.shipSnapshot()),cases=catalog.visualCases;
    assert.deepEqual(catalog.decks.map(d=>d.id).sort(),['command','engineering','operations']);
    assert(cases.length>=12&&new Set(cases.map(c=>c.id)).size===cases.length,'Ship owns a complete, uniquely named visual case catalog');
    for(const deck of catalog.decks){
     for(const kind of ['room','corridor','doorway','boundary'])assert(cases.some(c=>c.deck===deck.id&&tagged(c,kind)),deck.id+' has a '+kind+' visual case');
    }
    assert(cases.some(c=>c.deck==='engineering'&&tagged(c,'outer-engineering')),'Catalog covers the exact outer Engineering hull problem');
    if(!report.catalog)report.catalog={decks:catalog.decks,cases};
    if(phase==='static')for(const scene of cases){
     await page.evaluate(scene=>{__wcRPG.shipPlace(scene);__wcRPG.advance(.1);__wcRPG.render();},scene);
     await capture(scene.id,scene,{ordinary:tagged(scene,'room')||tagged(scene,'corridor')||tagged(scene,'doorway')});
    }
    if(phase==='static')continue;

    // Trusted hardware events drive each motion sequence. No renderer flags,
    // geometry removal or camera overrides are used for these screenshots.
    const doorway=cases.find(c=>c.deck==='operations'&&tagged(c,'doorway'));
    await setup(3,doorway);await move(doorway.dx,doorway.dy);
    const forward=await motion(.28,'nightglass-doorway-forward');
    assert(Math.hypot(forward.at(-1).x-doorway.x,forward.at(-1).y-doorway.y)>20,'Nightglass actually traverses toward the doorway');
    await capture('nightglass-doorway-forward',doorway,{motion:true});
    await move(-doorway.dx,-doorway.dy);const reversed=await motion(.22,'nightglass-doorway-reversal');
    assert(reversed.at(-1).moveX*doorway.dx+reversed.at(-1).moveY*doorway.dy<-.2,'Actual reverse input changes Nightglass movement direction');
    await capture('nightglass-doorway-reversal',doorway,{motion:true});await release();

    const outer=cases.find(c=>c.deck==='engineering'&&tagged(c,'outer-engineering'));
    await setup(3,outer);await move(outer.dx,outer.dy);await motion(.4,'nightglass-engineering-wall');
    await capture('nightglass-engineering-boundary',outer,{motion:true});
    await jump(true);await step(.08);await jump(false);const jumpSamples=await motion(.22,'nightglass-engineering-jump');
    assert(Math.max(...jumpSamples.map(s=>s.z))>10,'Nightglass actually jumps at the enclosed outer boundary');
    await capture('nightglass-engineering-roof',outer,{motion:true});
    await move(-outer.dx,-outer.dy);await motion(.3,'nightglass-engineering-reversal');
    await capture('nightglass-engineering-reversal',outer,{motion:true});await release();

    const leapRoom=cases.find(c=>c.deck==='operations'&&tagged(c,'room'));
    await setup(0,leapRoom);const charge=await page.evaluate(()=>__wcRPG.snapshot().movement.profile.jumpChargeSeconds);
    await jump(true);await step(charge);await jump(false);const ascent=await motion(.35,'faultline-charged-ascent');
    await capture('faultline-charged-ascent',leapRoom,{motion:true});
    const apex=await motion(.4,'faultline-charged-apex');
    assert(Math.max(...ascent.concat(apex).map(s=>s.z))>120,'Faultline full charge still produces a high leap below the roof');
    await capture('faultline-charged-apex',leapRoom,{motion:true});await release();

    const flightRoom=cases.find(c=>c.deck==='command'&&tagged(c,'room'));
    await setup(1,flightRoom);await jump(true);await motion(.8,'daybreak-liftoff');await jump(false);
    const hover=await motion(.3,'daybreak-sustained-flight');
    assert(hover.at(-1).z>60,'Daybreak sustains indoor flight');
    await capture('daybreak-command-flight',flightRoom,{motion:true});
    await move(flightRoom.dx||0,flightRoom.dy||-1);await motion(.35,'daybreak-command-glide');
    await capture('daybreak-command-glide',flightRoom,{motion:true});await release();
   }catch(error){
    report.failureCase={...report.currentCase,phase,mode,error:String(error)};
    if(currentPage){
     const file='preview-ship-'+mode+'-'+phase+'-failure.png';
     await currentPage.screenshot({path:path.join(output,file)}).then(()=>{report.failureCase.file=file;}).catch(()=>{});
     report.failureCase.state=await currentPage.evaluate(()=>({ship:__wcRPG.shipSnapshot(),input:__wcRPG.input(),camera:__wcRPG.shipCamera()})).catch(()=>null);
    }
    throw error;
   }finally{currentPage=null;await context.close();}
  }
  assert.deepEqual(report.errors,[]);
  assert.equal(report.framingViolations.length,0,'Preview framing failed in '+report.framingViolations.length+' captured views; inspect recorded metrics and screenshots');
  report.passed=true;
  console.log('SHIP VISUAL PREVIEW COMPLETE:',report.screens.length,'screenshots',report.motions.length,'real-input sequences');
 }catch(error){
  report.passed=false;
  report.failure=error.stack||String(error);
  if(currentPage)await currentPage.screenshot({path:path.join(output,'preview-ship-failure.png')}).catch(()=>{});
  throw error;
 }finally{
  report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(output,'ship-visual-preview.json'),JSON.stringify(report,null,2));
  if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
