/* Actual rendered player gait evidence on desktop and emulated touch. */
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 let server,browser;
 const out='_qa/imported-motion';fs.mkdirSync(out,{recursive:true});const report={cases:[],errors:[]};
 try{
  let url=process.env.GAME_URL;if(!url){server=require('../../qa-server.cjs')();await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port+'/';}
  const target=new URL(url);target.searchParams.set('verify','1');
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const viewport of [{width:1100,height:650},{width:844,height:390}]){
   const phone=viewport.width<1000,context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:phone,hasTouch:phone,serviceWorkers:'block'}),page=await context.newPage();
   page.on('pageerror',e=>report.errors.push(e.message));
   try{
    await page.goto(target.href,{waitUntil:'load',timeout:90000});
    await page.waitForFunction(()=>window.__wcRPG&&window.__wcMotion&&document.documentElement.dataset.heroRenderer==='portrait-v16'&&document.documentElement.dataset.animationPack==='ual1-standard-cc0',{},{timeout:60000});
    await page.locator('#play').click();await page.evaluate(()=>__wcRPG.freezeClock(true));
    for(let hero=0;hero<6;hero++){
     const row=await page.evaluate(h=>{
      __wcRPG.routeSetup(h,'sprint');__wcRPG.advance(.15);__wcRPG.render();
      const idle=__wcMotion.snapshot();__wcRPG.configure({input:[0,-1],running:true});
      const samples=[];
      for(let i=0;i<5;i++){const game=__wcRPG.advance(.10);__wcRPG.render();samples.push({...__wcMotion.snapshot(),position:[game.player.x,game.player.y]});}
      const last=samples.at(-1),delta=Math.max(...samples.slice(1).map((b,i)=>Math.max(...b.samples.map((v,j)=>Math.abs(v-samples[i].samples[j])))));
      const pixels=__wcVerifyPixels();
      __wcRPG.configure({input:[0,0]});__wcRPG.advance(.3);__wcRPG.render();const stopped=__wcMotion.snapshot();
      return {hero:idle.hero,idle:idle.source,run:samples.map(s=>s.source),movingMeshDelta:delta,sampleCount:last.samples.length,travel:Math.hypot(last.position[0]-samples[0].position[0],last.position[1]-samples[0].position[1]),stopped:stopped.clip,pixels:pixels.pixels,glError:pixels.glError,pack:idle.pack};
     },hero);
     assert.equal(row.pack,'ual1-standard-cc0');assert.equal(row.idle,'Idle_Loop');
     assert(row.run.some(s=>s==='Jog_Fwd_Loop'||s==='Sprint_Loop'),'Displacement drives an actual imported running clip');
     assert(row.sampleCount>0&&row.movingMeshDelta>.25,'Weighted body vertices deform between rendered gait frames');
     assert(row.travel>15);assert.equal(row.stopped,'idle');assert(row.pixels>500);assert.equal(row.glError,0);
     const file=path.join(out,viewport.width+'-'+hero+'-idle.png');await page.screenshot({path:file});report.cases.push({...row,viewport,file});console.log('UAL MOTION PASS',JSON.stringify(row));
    }
   }finally{await context.close();}
  }
  assert.equal(report.cases.length,12);assert.deepEqual(report.errors,[]);report.passed=true;
 }catch(e){report.passed=false;report.failure=String(e.stack||e);throw e;}
 finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
