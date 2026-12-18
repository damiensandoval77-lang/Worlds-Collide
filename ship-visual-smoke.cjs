/* Focused visual evidence for the real ship camera. Full gameplay gates stay in pages.yml. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const output=path.join('_qa','ship-visual-preview');
const positions=[60,-80,-200,-320,-400,-460,-520,-640];
const report={screens:[],errors:[],startedAt:new Date().toISOString()};
fs.mkdirSync(output,{recursive:true});

(async()=>{
 let server,browser,currentPage;
 try{
  let url=process.env.GAME_URL;
  if(!url){
   server=require('./qa-server.cjs')();
   await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
   url='http://127.0.0.1:'+server.address().port+'/';
  }
  url+=(url.includes('?')?'&':'?')+'verify=1';
  report.url=url;
  browser=await chromium.launch({headless:true,
   ...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),
   args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});

  for(const mode of ['keyboard','touch']){
   const context=await browser.newContext({
    viewport:mode==='touch'?{width:844,height:390}:{width:1100,height:650},
    deviceScaleFactor:1,isMobile:mode==='touch',hasTouch:mode==='touch',serviceWorkers:'block'});
   try{
    const page=await context.newPage();currentPage=page;
    page.on('pageerror',error=>report.errors.push({mode,kind:'pageerror',message:error.message}));
    page.on('console',message=>{
     if(/(?:WebGL|GL_INVALID|context lost)/i.test(message.text())&&message.type()==='error')
      report.errors.push({mode,kind:'webgl-console',message:message.text()});
    });
    await page.addInitScript(()=>{
     // This context is disposable. No user's saved game is read or modified.
     localStorage.setItem('worlds-collide-v1',JSON.stringify({unlocked:4,completed:[0,1,2],hero:0,fragments:71}));
     localStorage.setItem('worlds-collide-v10-station-discoveries',JSON.stringify(['east','west','south','north','observatory']));
     window.__wcPreviewContextLost=false;
     document.addEventListener('webglcontextlost',()=>{window.__wcPreviewContextLost=true;},true);
    });
    await page.goto(url,{waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>window.__wcRPG?.shipSetup&&
     document.documentElement.dataset.heroRenderer==='portrait-v16'&&
     document.documentElement.dataset.shipArtwork==='ready',{},{timeout:45000});
    await page.evaluate(()=>__wcRPG.freezeClock(true));
    if(mode==='touch')await page.locator('#play').tap();else await page.locator('#play').click();
    await page.evaluate(async()=>{__wcRPG.shipSetup(0,'spawn');await __wcRPG.loadArt('faultline');});

    for(const scene of [...positions.map(y=>({label:'y'+(y<0?'minus'+Math.abs(y):y),point:{x:0,y,dx:0,dy:-1}})),
     ...[-170,270].flatMap(y=>[-120,-155,-200,120,155,200].map(x=>({
      label:(y<0?(x<0?'armory':'holodeck'):(x<0?'medical':'engineering-door'))+'-x'+(x<0?'minus'+Math.abs(x):x),
      point:{x,y,dx:Math.sign(x),dy:0}}))),
     {label:'engineering',named:'engineering'}]){
     const observation=await page.evaluate(scene=>{
      if(scene.named)__wcRPG.shipSetup(0,scene.named);else __wcRPG.shipPlace(scene.point);
      // Refresh the normal throttled HUD and idle pose, with no hardware input held.
      __wcRPG.advance(.1);__wcRPG.render();
      const state=__wcRPG.shipSnapshot(),canvas=document.getElementById('world'),gl=canvas.getContext('webgl');
      return {version:state.game.version,hero:state.game.name,position:{x:state.game.player.x,y:state.game.player.y},
       active:state.active,insideHull:state.insideHull,artwork:document.documentElement.dataset.shipArtwork,
       frozen:__wcRPG.input().verificationFrozen,gameError:state.game.gameError,
       glError:gl?gl.getError():null,contextLost:!gl||gl.isContextLost()||window.__wcPreviewContextLost,
       visibility:window.__wcVisibility?.snapshot(),canvas:{width:canvas.width,height:canvas.height}};
     },scene);
     assert(observation.active&&observation.insideHull,'Capture must show the actual playable ship');
     assert.equal(observation.hero,'Faultline');
     assert.equal(observation.artwork,'ready','Ship artwork must finish decoding');
     assert.equal(observation.frozen,true,'Logical clock stays frozen during camera captures');
     assert.equal(observation.gameError,null,'Renderer reported a WebGL error');
     assert.equal(observation.glError,0,'WebGL draw must complete without errors');
     assert.equal(observation.contextLost,false,'WebGL context remains available');
     assert(observation.canvas.width>0&&observation.canvas.height>0,'Game canvas has drawable dimensions');
     assert.deepEqual(report.errors,[],'No page or WebGL errors');
     const file='preview-ship-'+mode+'-'+scene.label+'.png';
     await page.screenshot({path:path.join(output,file)});
     report.screens.push({file,mode,scene:scene.label,...observation});
     console.log('SHIP PREVIEW:',mode,scene.label,JSON.stringify(observation.position));
    }
   }finally{currentPage=null;await context.close();}
  }
  assert.deepEqual(report.errors,[],'No page or WebGL errors');
  report.passed=true;
  console.log('SHIP VISUAL PREVIEW COMPLETE:',report.screens.length,'screenshots');
 }catch(error){
  report.failure=error.stack||String(error);
  if(currentPage)await currentPage.screenshot({path:path.join(output,'preview-ship-failure.png')}).catch(()=>{});
  throw error;
 }finally{
  report.finishedAt=new Date().toISOString();
  fs.writeFileSync(path.join(output,'ship-visual-preview.json'),JSON.stringify(report,null,2));
  if(browser)await browser.close();
  if(server)await new Promise(resolve=>server.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
