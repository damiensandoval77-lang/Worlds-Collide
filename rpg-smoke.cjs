/* Behavior and phone-layout acceptance for the real assembled / deployed game. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http');
const report={checks:[],screens:[]};
const pass=(name,detail)=>{report.checks.push({name,detail});console.log('RPG PASS:',name,detail?JSON.stringify(detail):'');};

(async()=>{
 let server,browser,page;
 const prefix=process.env.GAME_URL?'live':'local';
 try{
  let url=process.env.GAME_URL;
  if(!url){server=require('./qa-server.cjs')();await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port+'/';}
  url+=(url.includes('?')?'&':'?')+'verify=1';
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  await require('./movement-response-verify.cjs')({browser,url,prefix,report,pass});
  await require('./joystick-precision-verify.cjs')({browser,url,prefix,report,pass});
  await require('./jump-charge-verify.cjs')({browser,url,prefix,report,pass});
  await require('./ship-input-verify.cjs')({browser,url,prefix,report,pass});
  await require('./manual-camera-verify.cjs')({browser,url,prefix,report,pass});
  await require('./spaceship-verify.cjs')({browser,url,prefix,report,pass});
  await require('./tests/spaceship/ship-expansion-acceptance.cjs')({browser,url,prefix,report,pass});
  await require('./controls-feel-verify.cjs')({browser,url,prefix,report,pass});
  await require('./hero-route-verify.cjs')({browser,url,prefix,report,pass});
  const context=await browser.newContext({viewport:{width:1100,height:650},serviceWorkers:'block'});
  page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('RPG PAGE ERROR',e.stack);});
  await page.addInitScript(()=>{if(!localStorage.getItem('wc-qa-seeded')){localStorage.setItem('worlds-collide-v1',JSON.stringify({unlocked:4,completed:[0,1,2],hero:0,fragments:71}));localStorage.setItem('wc-qa-seeded','yes');}});
  await page.goto(url,{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=>document.documentElement.dataset.heroRenderer==='portrait-v16'&&window.__wcRPG,{},{timeout:45000});
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.gameVersion),'0.29-expanded-zenith');
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.shipArtwork),'ready','The original space vista decodes before entering the game');
  await page.locator('#play').click();
  await require('./camera-verify.cjs')({page,prefix,report,pass});
  await require('./cargo-prompt-verify.cjs')({page,pass});
  const kits=await page.evaluate(()=>__wcRPG.kits());
  assert.equal(kits.length,6);assert.equal(new Set(kits.flatMap(k=>k.skills.map(s=>s.id))).size,18);
  for(const [i,kit] of kits.entries()){
   const basic=await page.evaluate(i=>{__wcRPG.setup(i);const start=__wcRPG.snapshot();__wcRPG.action('attack');return {start,after:__wcRPG.advance(.2)};},i);
   assert(basic.after.enemies.some((e,n)=>e.hp<basic.start.enemies[n].hp),kit.name+' basic attack must hit');
   assert(basic.after.state.charge>0,kit.name+' earns ultimate from combat');
   for(let slot=0;slot<3;slot++){
    const outcome=await page.evaluate(({i,slot})=>{
     const before=__wcRPG.setup(i),first=__wcRPG.action('skill',slot),second=__wcRPG.action('skill',slot);
     const after=__wcRPG.advance(.6);
     return {before,first,second,after};
    },{i,slot});
    assert.equal(outcome.first.result,true,kit.name+' skill '+slot+' activates');
    assert.equal(outcome.second.result,false,'Immediate duplicate cast rejected');
    assert.equal(outcome.second.snapshot.player.energy,outcome.first.snapshot.player.energy,'Duplicate cast does not spend energy');
    assert(outcome.first.snapshot.player.energy<outcome.before.player.energy,'Ability spends energy');
    const affected=outcome.after.enemies.some((e,n)=>e.hp<outcome.before.enemies[n].hp || e.stun>0 || (e.wcRootUntil||0)>outcome.after.time);
    assert(affected || outcome.first.snapshot.state.buff,kit.name+' skill '+slot+' must have a gameplay effect');
    assert(outcome.after.statuses[slot].remaining>0,'Cooldown is active');
    const swapped=await page.evaluate(({i,slot})=>{__wcRPG.switch((i+1)%6);__wcRPG.switch(i);return __wcRPG.snapshot().statuses[slot];},{i,slot});
    assert(swapped.remaining>0,'Switching heroes cannot reset cooldown');
    const ready=await page.evaluate(seconds=>__wcRPG.advance(seconds),outcome.after.statuses[slot].remaining+.1);
    assert.equal(ready.statuses[slot].remaining,0,'Cooldown expires with game time');
   }
   const ultimate=await page.evaluate(()=>{__wcRPG.setup(__wcRPG.snapshot().hero);__wcRPG.configure({charge:100});const before=__wcRPG.snapshot();const first=__wcRPG.action('ultimate');const after=__wcRPG.advance(.6);return {before,first,after,second:__wcRPG.action('ultimate')};});
   assert.equal(ultimate.first.result,true,kit.name+' ultimate can activate at full charge');
   assert.equal(ultimate.first.snapshot.state.charge,0,'Ultimate consumes charge');
   assert.equal(ultimate.second.result,false,'Ultimate cannot be reused without charge');
   assert(ultimate.after.enemies.some((e,n)=>e.hp<ultimate.before.enemies[n].hp),kit.name+' ultimate damages targets');
   pass(kit.name+' basic, 3 skills, ultimate and cooldown protection');
  }
  // An input during a held combo should cancel into the requested skill.
  const cancel=await page.evaluate(()=>{__wcRPG.setup(0);__wcRPG.action('attack');return __wcRPG.action('skill',0);});
  assert.equal(cancel.result,true,'Skill input during basic attack must not silently disappear');
  pass('Basic attack can transition into a skill');

  for(const [hero,slot] of [[1,0],[2,1],[4,1]]){
   const wall=await page.evaluate(({hero,slot})=>{const before=__wcRPG.setup(hero,{wall:true});__wcRPG.action('skill',slot);const after=__wcRPG.advance(1);return {before,after};},{hero,slot});
   assert.deepEqual(wall.after.enemies.map(e=>e.hp),wall.before.enemies.map(e=>e.hp),'Offensive skills cannot damage through a wall');
  }
  pass('Beam and placed fields respect blocking walls');

  const mastery=await page.evaluate(()=>{
   __wcRPG.setup(0);__wcRPG.respec(0);const kit=__wcRPG.kits()[0],root=kit.nodes[0],child=kit.nodes[1];
   const locked=__wcRPG.unlock(0,child.id),before=__wcRPG.progress(0),base=__wcRPG.action('skill',0).snapshot.enemies[0].hp;
   const unlock=__wcRPG.unlock(0,root.id),after=__wcRPG.progress(0);
   __wcRPG.setup(0);const boosted=__wcRPG.action('skill',0).snapshot.enemies[0].hp;
   const second=__wcRPG.unlock(0,child.id),overspend=__wcRPG.unlock(0,root.id),spent=__wcRPG.progress(0);
   const reset=__wcRPG.respec(0),refunded=__wcRPG.progress(0);
   return {locked,before,base,unlock,after,boosted,second,overspend,spent,reset,refunded};
  });
  assert.equal(mastery.locked.ok,false);assert.equal(mastery.unlock.ok,true);
  assert.equal(mastery.after.points,mastery.before.points-1);assert(mastery.boosted<mastery.base,'Damage upgrade must actually increase damage');
  assert.equal(mastery.second.ok,true);assert.equal(mastery.overspend.ok,false);
  assert.equal(mastery.refunded.points,mastery.before.points);assert.equal(mastery.refunded.spent,0);
  pass('Prerequisites, spend limits, real damage upgrade and free respec');

  const xp=await page.evaluate(()=>{
   __wcRPG.setup(0,{mission:true});const before=__wcRPG.progress(0);__wcRPG.defeatOne();const after=__wcRPG.progress(0);
   __wcRPG.setup(0);__wcRPG.defeatOne();return {before,after,practice:__wcRPG.progress(0)};
  });
  assert(xp.after.xp>xp.before.xp);assert.equal(xp.practice.xp,xp.after.xp);
  pass('Real enemies award mastery; practice drones do not');

  await require('./combat-feel-verify.cjs')({page,pass});
  await require('./identity-combat-verify.cjs')({page,pass});
  await require('./performance-verify.cjs')({page,pass,prefix,report});
  await require('./skill-art-verify.cjs')({page,context,browser,url,kits,prefix,report,pass});

  await page.evaluate(()=>{__wcRPG.setup(0);__wcRPG.resume();});
  await page.locator('#heroes').click();
  await page.locator('[data-hero="2"]').click();
  assert.equal((await page.evaluate(()=>__wcRPG.snapshot())).hero,0,'Browsing a hero does not equip it');
  await page.locator('#deployHero').click();
  assert.equal((await page.evaluate(()=>__wcRPG.snapshot())).hero,2);
  await page.locator('#heroes').click();
  const tabs=await page.locator('[data-wc-tab]').count();assert.equal(tabs,4);
  const desktopShot=prefix+'-rpg-hero-desktop.png';await page.screenshot({path:desktopShot});report.screens.push(desktopShot);
  await page.locator('[data-wc-tab]').filter({hasText:/skill tree/i}).click();
  assert.equal(await page.locator('[data-node]').count(),6);
  await page.locator('[data-node]').first().click();
  await page.locator('#unlockNode').click();
  const treeShot=prefix+'-rpg-tree-desktop.png';await page.screenshot({path:treeShot});report.screens.push(treeShot);
  const equipped=await page.evaluate(()=>{const k=__wcRPG.kits()[2];__wcRPG.equip(2,0,k.skills[2].id);return __wcRPG.progress(2);});
  await page.reload({waitUntil:'load'});
  await page.waitForFunction(()=>document.documentElement.dataset.heroRenderer==='portrait-v16'&&window.__wcRPG);
  assert.deepEqual(await page.evaluate(()=>__wcRPG.progress(2)),equipped,'Mastery and ability order must survive reload');
  const preserved=await page.evaluate(()=>__wcRPG.snapshot().campaign);
  assert.equal(preserved.unlocked,4);assert.deepEqual(preserved.completed,[0,1,2]);assert.equal(preserved.fragments,71);
  pass('Roster preview / equip, real tree UI, reload persistence and existing campaign preservation');
  assert.deepEqual(errors,[]);

  // Separate touch contexts check both supported landscape widths and portrait recovery.
  for(const width of [844,667]){
   const touch=await browser.newContext({viewport:{width,height:width===844?390:375},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const mobile=await touch.newPage();const mobileErrors=[];mobile.on('pageerror',e=>mobileErrors.push(e.message));
   await mobile.goto(url,{waitUntil:'load',timeout:60000});
   await mobile.waitForFunction(()=>document.documentElement.dataset.heroRenderer==='portrait-v16'&&window.__wcRPG,{},{timeout:45000});
   await mobile.locator('#play').tap();
   await mobile.locator('#heroes').tap();
   await mobile.locator('[data-hero="1"]').tap();
   for(const text of [/overview/i,/abilities/i,/skill tree/i,/loadout/i]){
    await mobile.locator('[data-wc-tab]').filter({hasText:text}).tap();
    const bounds=await mobile.locator('#panel').boundingBox();assert(bounds.x>=-1&&bounds.y>=-1&&bounds.x+bounds.width<=width+1,'Menu stays inside viewport');
    assert(await mobile.locator('#deployHero').isVisible(),'Deploy remains reachable');
    if(/abilities/.test(text.source)){
     await mobile.evaluate(()=>__wcRPG.loadArt('daybreak'));
     const artFile=prefix+'-rpg-abilities-'+width+'.png';await mobile.screenshot({path:artFile});report.screens.push(artFile);
    }
    if(/skill/.test(text.source)){
     const clip=await mobile.locator('#wcTabContent').boundingBox();
     for(const node of await mobile.locator('[data-node]').all()){const b=await node.boundingBox();assert(b.y>=clip.y-1&&b.y+b.height<=clip.y+clip.height+1,'Every skill node fits above the roster footer');}
     for(let node=0;node<6;node++){
      await mobile.locator('[data-node]').nth(node).tap();
      const upgrade=await mobile.locator('#unlockNode').boundingBox();assert(upgrade.y>=clip.y&&upgrade.y+upgrade.height<=clip.y+clip.height+1,'Learn button visible for every selected node without scrolling');
     }
     await mobile.locator('[data-node]').first().tap();
     await mobile.locator('#unlockNode').tap();assert.equal((await mobile.evaluate(()=>__wcRPG.progress(1))).spent,1,'Phone tree upgrade works with touch');
     await mobile.locator('#wcNotice.show').waitFor({state:'hidden',timeout:5000});
     const file=prefix+'-rpg-tree-'+width+'.png';await mobile.screenshot({path:file});report.screens.push(file);
    }
   }
   await mobile.locator('[data-wc-tab]').filter({hasText:/overview/i}).tap();
   const rosterFile=prefix+'-rpg-roster-'+width+'.png';await mobile.screenshot({path:rosterFile});report.screens.push(rosterFile);
   await mobile.locator('#deployHero').tap();
   const ids=['attack','special','skill2','skill3','ultimate','dash','jump','guard','interact'];
   const boxes=[];for(const id of ids){const loc=mobile.locator('#'+id);if(id==='interact'&&!await loc.isVisible())continue;const box=await loc.boundingBox();assert(box,'Visible control '+id);assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<= (width===844?390:375)+1,'Control '+id+' stays onscreen');assert(box.width>=40&&box.height>=38,'Touch control '+id+' large enough');boxes.push({id,...box});}
   for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j],overlapX=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x),overlapY=Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y);assert(overlapX<=1||overlapY<=1,'Touch controls overlap: '+a.id+' '+b.id);}
   const labels=await mobile.locator('#actions .wc-action:not([hidden]) .wc-action-label').evaluateAll(elements=>elements.map(el=>({text:el.textContent,height:el.getBoundingClientRect().height,lineHeight:parseFloat(getComputedStyle(el).lineHeight),bottom:el.getBoundingClientRect().bottom,controlBottom:el.parentElement.getBoundingClientRect().bottom})));
   for(const label of labels){assert(label.height+.5>=label.lineHeight,'Full label height for '+label.text);assert(label.bottom<=label.controlBottom+1,'Label remains inside '+label.text+' control');}
   await mobile.locator('#skill2').tap();await mobile.locator('#attack').tap();
   const hud=prefix+'-rpg-hud-'+width+'.png';await mobile.screenshot({path:hud});report.screens.push(hud);
   await mobile.setViewportSize({width:390,height:844});assert(await mobile.locator('#rotateNotice').isVisible());
   await mobile.setViewportSize({width,height:width===844?390:375});await mobile.locator('#heroes').tap();
   assert(await mobile.locator('#deployHero').isVisible());assert.deepEqual(mobileErrors,[]);
   pass('Touch layout '+width+'px, four tabs, eight persistent controls, contextual Use and rotate recovery');
   await touch.close();
  }
  pass('No JavaScript errors or renderer regressions');
 }catch(error){report.failure=String(error);if(page){console.error('RPG STATE',await page.evaluate(()=>({dataset:{...document.documentElement.dataset},text:document.body.innerText.slice(0,2500)})).catch(()=>null));await page.screenshot({path:prefix+'-rpg-failure.png'}).catch(()=>{});}throw error;}
 finally{fs.writeFileSync('rpg-results.json',JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exit(1);});
