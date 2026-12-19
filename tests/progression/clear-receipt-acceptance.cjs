/* Actual assembled-game clear/replay acceptance. Setup defeats real enemies and
 * completes the canonical objective; completion navigation uses trusted browser
 * mouse, touch and keyboard input. This is Chromium emulation, not device QA. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..');
const LAYOUTS=[{id:'desktop',width:1100,height:650,touch:false},{id:'touch-844',width:844,height:390,touch:true},{id:'touch-667',width:667,height:375,touch:true}];
function initialMastery(xp) {
 return {version:1,heroes:{
  faultline:{xp,ranks:{'faultline-force':1,'faultline-reach':1},loadout:['stoneguard','faultstep','seismic']},
  daybreak:{xp:0,ranks:{'daybreak-force':1},loadout:['nova','lance','sunstrike']},
  stormwright:{xp:-100,ranks:{'stormwright-force':50,'stormwright-reach':2},loadout:['chain','chain','unknown','tempest']},
  nightglass:{xp:250,ranks:{'nightglass-force':1,'nightglass-reach':1},loadout:['smoke','darts','ambush']},
  silkshift:{xp:500,ranks:{'silkshift-force':1},loadout:['cocoon','zipkick','bind']},
  aegis:{xp:999999,ranks:{'aegis-force':1},loadout:['ricochet','ricochet','bad','bastion']}
 }};
}
module.exports=async function verifyProgression({browser,url,prefix='local',report={checks:[],screens:[]},pass}={}) {
 assert(browser&&url,'Progression verifier requires an actual assembled-game browser and URL');
 report.checks??=[];report.screens??=[];
 const record=pass||((name,detail)=>{report.checks.push({name,detail});console.log('PROGRESSION PASS:',name,detail?JSON.stringify(detail):'');});
 const out=path.join(ROOT,'_qa','progression'),tag=path.basename(prefix).replace(/[^a-zA-Z0-9_-]/g,'-');fs.mkdirSync(out,{recursive:true});
 const evidence={scope:'Real campaign lifecycle, native Chromium menu input, desktop and emulated-touch screenshots. Combat is deterministically staged; this is not a human playtime or physical-device claim.',cases:[],screens:[],startedAt:new Date().toISOString()};
 report.progression=evidence;const target=new URL(url);target.searchParams.set('verify','1');target.searchParams.set('progression','1');
 const saveReport=()=>fs.writeFileSync(path.join(out,tag+'-acceptance-report.json'),JSON.stringify(evidence,null,2));
 async function inGame(name,{layout=LAYOUTS[0],xp=0,legacy=false}={},run) {
  const context=await browser.newContext({viewport:{width:layout.width,height:layout.height},deviceScaleFactor:1,isMobile:layout.touch,hasTouch:layout.touch,serviceWorkers:'block'});
  const page=await context.newPage(),entry={name,layout,errors:[]};evidence.cases.push(entry);page.setDefaultTimeout(8000);
  page.on('pageerror',error=>entry.errors.push(error.message));
  await page.addInitScript(({campaign,mastery})=>{
   // Session-only setup marker prevents reload from hiding failed writes.
   if(sessionStorage.getItem('wc-progression-qa-seeded'))return;
   localStorage.clear();localStorage.setItem('worlds-collide-v1',JSON.stringify(campaign));
   if(mastery)localStorage.setItem('worlds-collide-rpg-v1',JSON.stringify(mastery));
   sessionStorage.setItem('wc-progression-qa-seeded','1');
  },{campaign:legacy?{unlocked:3,completed:[0,1],hero:4,fragments:31}:{unlocked:1,completed:[],hero:0,fragments:17},mastery:legacy?null:initialMastery(xp)});
  const ready=()=>page.waitForFunction(()=>document.documentElement.dataset.heroRenderer==='portrait-v16'&&window.__wcRPG&&window.__wcProgression,null,{timeout:60000});
  const read=()=>page.evaluate(()=>__wcProgression.snapshot());
  const native=async selector=>{if(layout.touch)await page.locator(selector).tap();else await page.locator(selector).click();};
  const capture=async suffix=>{const file=path.join(out,tag+'-'+name+'-'+suffix+'.png');await page.screenshot({path:file});report.screens.push(file);evidence.screens.push(file);return file;};
  try {
   await page.goto(target.href,{waitUntil:'load',timeout:60000});await ready();
   await native('#play');await page.evaluate(()=>__wcRPG.freezeClock(true));entry.initial=await read();
   await run({page,entry,read,native,capture,ready,layout});
   assert.deepEqual(entry.errors,[],'No browser errors during '+name);entry.passed=true;
  }catch(error){entry.failure={message:error.message,stack:error.stack,state:await read().catch(()=>null)};await capture('failure').catch(()=>{});throw error;}
  finally{saveReport();await context.close();}
 }
 function checkClear(before,after,{xp,earned,points}) {
  assert.equal(before.stage,0);assert.equal(before.phase,'boss');assert.equal(before.cleared,false);assert.equal(before.progress[0].xp,xp);
  assert.equal(after.stage,0);assert.equal(after.phase,'complete');assert.equal(after.cleared,true);assert.equal(after.hero,0);
  const receipt=after.completion?.receipt;assert(receipt,'Actual finish produced the Chapter 1 receipt');
  assert.equal(receipt.hero,0);assert.equal(receipt.heroName,'Faultline');assert.equal(receipt.before.xp,xp);assert.equal(receipt.after.xp,Math.min(1200,xp+90));
  assert.equal(receipt.xpEarned,earned);assert.equal(receipt.pointsEarned,points);assert.equal(receipt.before.spent,2);
  assert.deepEqual(receipt.before.ranks,before.progress[0].ranks);assert.deepEqual(receipt.after.ranks,before.progress[0].ranks);assert.deepEqual(receipt.after.loadout,before.progress[0].loadout);
  assert.equal(after.events.grants.length,before.events.grants.length+1);assert.equal(after.events.grants.at(-1).amount,90);assert.equal(after.events.grants.at(-1).hero,0);
  assert.equal(after.progress[0].xp-before.progress[0].xp,earned);for(let hero=1;hero<6;hero++)assert.deepEqual(after.progress[hero],before.progress[hero],'Clear preserves other hero '+hero);
  assert(after.campaign.completed.includes(0));assert.equal(after.campaign.unlocked,2);assert.equal(after.checkpoint,null);
  assert.deepEqual(after.events.phases.slice(-4).map(value=>[value.phase,value.count??value.interactions]),[['fight',3],['task',before.objective?2:1],['fight2',2],['boss',1]],'Real phase path retains enemy counts');return receipt;
 }
 async function readable(page,layout) {
  const geometry=await page.evaluate(()=>['#wcClearReceiptTitle','#wcClearXP','#wcClearPoints','#wcClearProgress','.wc-completion-feedback','#next','#replayChapter','#home'].map(selector=>{
   const node=document.querySelector(selector),rect=node.getBoundingClientRect(),style=getComputedStyle(node),hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
   return {selector,text:node.textContent,rect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height,right:rect.right,bottom:rect.bottom},fontSize:parseFloat(style.fontSize),overflow:node.scrollWidth>node.clientWidth+1,uncovered:!!hit&&(node===hit||node.contains(hit))};
  }));
  for(const item of geometry){
   assert(item.rect.x>=-1&&item.rect.y>=-1&&item.rect.right<=layout.width+1&&item.rect.bottom<=layout.height+1,item.selector+' remains inside the native viewport: '+JSON.stringify(item));
   assert(item.fontSize>=12,item.selector+' has readable text');assert.equal(item.overflow,false,item.selector+' has no horizontal clipping');
   if(['#next','#replayChapter','#home'].includes(item.selector)){assert(item.rect.height>=44,item.selector+' provides a 44px native action');assert(item.uncovered,item.selector+' is not covered');}
  }return geometry;
 }
 async function remember(page,key='old') {
  await page.evaluate(key=>{window.__wcProgressionOld??={};window.__wcProgressionOld[key]=['replayChapter','next','home'].map(id=>({button:document.getElementById(id),handler:document.getElementById(id).onclick}));},key);
 }
 async function stale(page,key='old') {
  const before=await page.evaluate(()=>__wcProgression.snapshot());
  const results=await page.evaluate(key=>window.__wcProgressionOld[key].map(value=>value.handler.call(value.button,new MouseEvent('click',{detail:0}))),key);
  assert.deepEqual(results,[false,false,false],'All detached completion actions reject stale activation');
  const after=await page.evaluate(()=>__wcProgression.snapshot());assert.equal(after.events.starts.length,before.events.starts.length);assert.equal(after.events.grants.length,before.events.grants.length);assert.equal(after.stage,before.stage);
 }
 try {
  for(const [xp,earned,points] of [[0,90,0],[100,90,1],[1190,10,1],[1200,0,0]]) {
   await inGame('boundary-'+xp,{xp},async({page,entry,read,native,capture,layout})=>{
    assert.equal(entry.initial.progress[2].xp,0);assert.equal(entry.initial.progress[2].ranks['stormwright-force'],2);assert.equal(entry.initial.progress[2].ranks['stormwright-reach'],0);
    assert.deepEqual(entry.initial.progress[2].loadout,['chain','tempest','conductor']);assert.equal(entry.initial.progress[5].xp,1200);assert.deepEqual(entry.initial.progress[5].loadout,['ricochet','bastion','counter']);
    const before=await page.evaluate(()=>__wcProgression.prepareClear({hero:0,combatHero:1}));
    const after=await page.evaluate(()=>__wcProgression.complete());const receipt=checkClear(before,after,{xp,earned,points});entry.receipt=receipt;
    assert.equal(after.stored.checkpoint,null);assert.equal(JSON.parse(after.stored.mastery).heroes.faultline.xp,receipt.after.xp);assert(JSON.parse(after.stored.campaign).completed.includes(0));
    assert.match(after.panel,xp>=1190?/Max mastery/:xp===100?/70 \/ 120 XP/:/90 \/ 120 XP/);assert.match(after.panel,/Progress saved locally\./);
    entry.geometry=await readable(page,layout);await capture('clear');
    const duplicate=await page.evaluate(()=>{__wcProgression.repeatFinish();__wcProgression.refresh();return __wcProgression.repeatFinish();});
    assert.deepEqual(duplicate.completion.receipt,receipt);assert.equal(duplicate.events.grants.length,after.events.grants.length);assert.equal(duplicate.writes.length,after.writes.length);
    await remember(page);const box=await page.locator('#replayChapter').boundingBox();await page.mouse.click(box.x+box.width/2,box.y+box.height/2,{clickCount:2});
    const replay=await read();assert.equal(replay.stage,0);assert.equal(replay.phase,'fight');assert.equal(replay.events.starts.length,after.events.starts.length+1);assert.equal(replay.events.grants.length,after.events.grants.length);assert.equal(replay.completion,null);await stale(page);
    if(xp===0){
     const againBefore=await page.evaluate(()=>__wcProgression.prepareClear({hero:0,combatHero:1,continueRun:true}));const again=await page.evaluate(()=>__wcProgression.complete());
     assert.equal(again.progress[0].xp,180);assert.equal(again.completion.receipt.xpEarned,90);assert.equal(again.events.starts.length,replay.events.starts.length,'Actual replay completes without a second fixture start');assert.equal(again.events.grants.length,againBefore.events.grants.length+1);await stale(page);
     await remember(page,'second');await native('#next');const next=await read();assert.equal(next.stage,1);assert.equal(next.phase,'fight');assert.equal(next.events.grants.length,again.events.grants.length);await stale(page,'second');
     await page.evaluate(()=>{__wcProgression.prepareClear({hero:0});__wcProgression.complete();});await remember(page,'station');
     const stationBefore=await read();await native('#home');const station=await read();assert.equal(station.stage,-1);assert.equal(station.phase,'hub');assert.equal(station.events.grants.length,stationBefore.events.grants.length);await stale(page,'station');
     for(const method of ['dismiss','replace']){await page.evaluate(()=>{__wcProgression.prepareClear({hero:0});__wcProgression.complete();});await remember(page,method);await page.evaluate(method=>__wcProgression[method](),method);await stale(page,method);assert.equal((await read()).completion,null);}
     await page.evaluate(()=>{__wcProgression.prepareClear({hero:0});__wcProgression.complete();});await remember(page,'keyboard');
     const keyboardBefore=await read();await page.locator('#replayChapter').focus();await page.keyboard.down('Enter');await page.keyboard.down('Enter');await page.keyboard.up('Enter');
     const keyboard=await read();assert.equal(keyboard.events.starts.length,keyboardBefore.events.starts.length+1);assert.equal(keyboard.events.grants.length,keyboardBefore.events.grants.length);await stale(page,'keyboard');
     entry.navigation='Native Replay double click, Next, Station and keyboard repeat; old callbacks rejected after navigation, dismissal, replacement and later completion.';
    }record('Chapter 1 actual clear boundary '+xp,{earned,points,hero:receipt.heroName});
   });
  }
  for(const kind of ['mastery','campaign','checkpoint']) {
   await inGame('saving-'+kind,{xp:100},async({page,entry,read,capture,ready,layout})=>{
    const before=await page.evaluate(()=>__wcProgression.prepareClear({hero:0}));await page.evaluate(kind=>__wcProgression.fault(kind),kind);
    const after=await page.evaluate(()=>__wcProgression.complete());checkClear(before,after,{xp:100,earned:90,points:1});
    assert.equal(after.storageOK,false);assert.equal(after.completion.storageOK,false);assert.equal(after.completion.receipt.xpEarned,90);
    assert.match(after.panel,/Local saving unavailable in this browser\./);assert.doesNotMatch(after.panel,/Progress saved locally\./);
    const failedKey=kind==='mastery'?'worlds-collide-rpg-v1':kind==='campaign'?'worlds-collide-v1':'worlds-collide-v9-checkpoint';
    assert(after.writes.some(write=>write.failed&&write.key===failedKey),'Injected failure reached the actual storage operation');
    if(kind==='mastery')assert.equal(after.stored.mastery,before.stored.mastery);else assert.equal(JSON.parse(after.stored.mastery).heroes.faultline.xp,190);
    if(kind==='campaign')assert.equal(after.stored.campaign,before.stored.campaign);else assert(JSON.parse(after.stored.campaign).completed.includes(0));
    assert.equal(after.stored.checkpoint,kind==='checkpoint'?before.stored.checkpoint:null);
    await page.evaluate(()=>{__wcProgression.fault(null);__wcProgression.refresh();__wcProgression.repeatFinish();});
    const sticky=await read();assert.equal(sticky.storageOK,false);assert.match(sticky.panel,/Local saving unavailable/);assert.equal(sticky.events.grants.length,after.events.grants.length);
    entry.geometry=await readable(page,layout);entry.persisted=after.stored;await capture('warning');
    await page.reload({waitUntil:'load'});await ready();const reloaded=await read();
    assert.equal(reloaded.completion,null);assert.equal(reloaded.events.grants.length,0);assert.equal(await page.locator('#wcClearReceipt').count(),0);
    assert.equal(reloaded.progress[0].xp,kind==='mastery'?100:190);assert.deepEqual(reloaded.stored,after.stored,'Reload reflects exactly the writes that succeeded, without repair or retry');
    entry.reloaded={xp:reloaded.progress[0].xp,checkpoint:reloaded.checkpoint,campaign:reloaded.campaign};record('Truthful partial saving after '+kind+' failure');
   });
  }
  await inGame('failure-retry-legacy',{legacy:true},async({page,entry,read,native,ready})=>{
   assert.equal(entry.initial.campaign.unlocked,3);assert.deepEqual(entry.initial.campaign.completed,[0,1]);assert.equal(entry.initial.campaign.fragments,31);
   for(const progress of entry.initial.progress){assert.equal(progress.xp,0);assert.equal(progress.points,2);}
   const task=await page.evaluate(()=>__wcProgression.prepareTask(0));assert.equal(task.phase,'task');assert.equal(task.progress[0].xp,54);assert(task.checkpoint);
   const failed=await page.evaluate(()=>__wcProgression.fail());assert.match(failed.panel,/MISSION FAILED/);assert.deepEqual(failed.progress,task.progress);assert.equal(failed.completion,null);
   await native('#retry');const retried=await read();assert.equal(retried.phase,'task');assert.deepEqual(retried.progress,task.progress);assert.equal(retried.events.grants.length,task.events.grants.length);
   const abandoned=await page.evaluate(()=>__wcProgression.abandon());assert.equal(abandoned.stage,-1);assert.deepEqual(abandoned.progress,task.progress);assert.equal(abandoned.completion,null);
   await page.reload({waitUntil:'load'});await ready();const reloaded=await read();assert.equal(reloaded.progress[0].xp,54);assert.equal(reloaded.completion,null);assert.equal(reloaded.events.grants.length,0);
   assert.equal(reloaded.campaign.unlocked,3);assert.deepEqual(reloaded.campaign.completed,[0,1]);
   await native('#continueCheckpoint');const resumed=await read();assert.equal(resumed.phase,'task');assert.equal(resumed.progress[0].xp,54);assert.equal(resumed.events.grants.length,0);assert.equal(resumed.completion,null);
   entry.lifecycle='Legacy campaign, death, native checkpoint retry, abandon, reload and native checkpoint continue preserve prior progression without a clear grant.';
   record('Failure, abandonment and checkpoint reload never manufacture clear XP');
  });
  for(const layout of LAYOUTS.slice(1)) {
   await inGame(layout.id,{layout,xp:100},async({page,entry,read,native,capture})=>{
    const before=await page.evaluate(()=>__wcProgression.prepareClear({hero:0}));const after=await page.evaluate(()=>__wcProgression.complete());checkClear(before,after,{xp:100,earned:90,points:1});
    entry.geometry=await readable(page,layout);await capture('clear');await remember(page);
    const box=await page.locator('#replayChapter').boundingBox();await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    const replay=await read();assert.equal(replay.events.starts.length,after.events.starts.length+1);assert.equal(replay.events.grants.length,after.events.grants.length);assert.equal(replay.phase,'fight');await stale(page);
    await page.evaluate(()=>{__wcProgression.prepareClear({hero:0,continueRun:true});__wcProgression.fault('mastery');__wcProgression.complete();});
    assert.match((await read()).panel,/Local saving unavailable/);entry.warningGeometry=await readable(page,layout);await capture('warning');
    await page.setViewportSize({width:layout.height,height:layout.width});await page.waitForTimeout(120);
    await page.setViewportSize({width:layout.width,height:layout.height});await page.waitForTimeout(120);
    entry.recoveredGeometry=await readable(page,layout);await capture('orientation-recovered');
    const beforeHome=await read();await native('#home');const home=await read();assert.equal(home.stage,-1);assert.equal(home.events.grants.length,beforeHome.events.grants.length);
    record('Native touch receipt, Replay and orientation recovery '+layout.width+'×'+layout.height);
   });
  }
  evidence.passed=true;evidence.completedAt=new Date().toISOString();saveReport();return evidence;
 }finally{saveReport();}
};
if(require.main===module){
 (async()=>{
  process.chdir(ROOT);let browser,server;
  try{
   let url=process.env.GAME_URL;if(!url){server=require('../../qa-server.cjs')();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port+'/';}
   const {chromium}=require('playwright');browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
   await module.exports({browser,url,prefix:process.env.QA_PREFIX||'progression'});
  }finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
 })().catch(error=>{console.error(error);process.exitCode=1;});
}
