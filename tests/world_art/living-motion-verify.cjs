/* Actual game animation evidence: all six imported bodies move through real simulation. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const path=require('node:path');const output='_qa/living-motion';
(async()=>{
 let browser,server;
 const report={scope:'Actual browser simulation and rendering; not physical iPhone acceptance',heroes:[],errors:[]};
 fs.mkdirSync(output,{recursive:true});
 try{
  let url=process.env.GAME_URL;
  if(!url){server=require('../../qa-server.cjs')();await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port+'/';}
  const target=new URL(url);target.searchParams.set('verify','1');
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
  await page.goto(target.href,{waitUntil:'load',timeout:90000});
  await page.waitForFunction(()=>window.__wcMotionVisual&&document.documentElement.dataset.importedCharacterBodies==='weighted-65-to-19'&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:60000});
  await page.evaluate(()=>__wcRPG.freezeClock(true));
  for(let h=0;h<6;h++){
   const frames=await page.evaluate(hero=>{
    __wcRPG.routeSetup(hero,'sprint');__wcRPG.configure({input:[0,0]});
    const take=()=>{__wcRPG.render();const pose=__wcMotionVisual.snapshot(),g=__wcRPG.snapshot();return {pose,player:g.player,gameError:g.gameError};};
    const idle=take(),walk=[],run=[],stop=[];
    __wcRPG.configure({input:[0,-.35]});for(let i=0;i<4;i++){__wcRPG.advance(.08);walk.push(take());}
    __wcRPG.configure({input:[0,-1]});for(let i=0;i<5;i++){__wcRPG.advance(.08);run.push(take());}
    __wcRPG.configure({input:[0,0]});for(let i=0;i<4;i++){__wcRPG.advance(.08);stop.push(take());}
    __wcRPG.routeSetup(hero,'sprint');__wcRPG.action('jumpPress');__wcRPG.advance(.14);const charge=take();
    __wcRPG.action('jumpRelease');__wcRPG.advance(.10);const air=take();
    return {idle,walk,run,stop,charge,air};
   },h);
   const {idle,walk,run,stop,charge,air}=frames;
   const all=[idle,...walk,...run,...stop,charge,air];assert(all.every(f=>f.pose&&f.pose.body==='weighted-65-to-19'&&f.pose.skin.every(Number.isFinite)&&!f.gameError));
   const end=run.at(-1).pose;assert(end.style.run>.5&&end.style.gait>.5,'Running pose responds to velocity '+h);
   assert(walk.concat(run).some(f=>f.pose.key==='locomotion'),'Shared locomotion blend '+h);
   assert(new Set(run.map(f=>f.pose.style.phase.toFixed(4))).size>=3,'Stride advances '+h);
   assert(run.some(f=>f.pose.skin.some((v,i)=>Math.abs(v-idle.pose.skin[i])>.08)),'Animated bone matrices '+h);
   assert(stop.at(-1).pose.style.ratio<.05,'Stops do not play gait against no displacement '+h);
   if(h!==1)assert(charge.pose.compression>0,'Charge visible '+h);
   assert(air.player.jumpHeight>0,'Actual airborne player '+h);
   const pixels=await page.evaluate(()=>__wcVerifyPixels());assert(pixels.pixels>500&&pixels.glError===0,'Imported hero is rendered '+h);
   await page.screenshot({path:path.join(output,'hero-'+h+'-air.png')});
   report.heroes.push({hero:h,gait:run.map(f=>({phase:f.pose.style.phase,run:f.pose.style.run})),charge:charge.pose.compression,air:air.pose.elapsed,pixels:pixels.pixels});
  }
  assert.deepEqual(report.errors,[]);report.passed=true;console.log('LIVING MOTION PASS',JSON.stringify(report));
 }catch(e){report.passed=false;report.failure=String(e.stack||e);console.error(e);process.exitCode=1;}
 finally{fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));}
})();
