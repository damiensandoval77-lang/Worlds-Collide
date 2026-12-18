/* Acceptance for generated artwork, semantic mappings and readable failure fallbacks. */
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
module.exports=async function verifySkillArt({page,context,browser,url,kits,prefix,report,pass}){
 const art=await page.evaluate(()=>__wcRPG.art());
 assert.equal(art.catalog.length,96,'All six heroes have sixteen generated icon mappings');
 assert.equal(new Set(art.catalog.map(a=>a.token)).size,96,'Every mapping is unique');
 const build=JSON.parse(fs.readFileSync('_site/build.json','utf8'));
 for(const kit of kits){
  const entries=art.catalog.filter(a=>a.hero===kit.id);
  assert.deepEqual(entries.map(a=>a.slot).sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i));
  assert(entries.every(a=>typeof a.name==='string'&&a.name.trim()),'Every icon has a skill/control name');
  assert.equal(await page.evaluate(id=>__wcRPG.loadArt(id),kit.id),true,kit.name+' atlas decodes');
  const actual=(await page.evaluate(()=>__wcRPG.art())).status[kit.id];
  assert.equal(actual.state,'ready');assert(actual.width>=1024&&actual.width===actual.height);
  const response=await context.request.get(new URL(actual.url,url).href);
  assert(response.ok(),kit.name+' atlas returns HTTP success');
  assert.equal(crypto.createHash('sha256').update(await response.body()).digest('hex'),build.skillArt[kit.id].sha256,kit.name+' serves the exact generated image bytes');
 }
 pass('96 named icon mappings and six decoded, byte-verified production textures');

 await page.evaluate(()=>{__wcRPG.setup(0);__wcRPG.resume();});
 await page.locator('#heroes').click();
 const check=async(hero,slots,scope)=>{
  for(const slot of slots){
   const token='art:'+hero+':'+slot;
   const icon=page.locator(scope+' [data-art="'+token+'"]').first();
   assert.equal(await icon.count(),1,'Rendered icon '+token+' in '+scope);
   const style=await icon.locator('.wc-art-paint').evaluate(el=>({opacity:getComputedStyle(el).opacity,image:getComputedStyle(el).backgroundImage,position:getComputedStyle(el).backgroundPosition,size:getComputedStyle(el).backgroundSize,rect:{width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height}}));
   assert.equal(style.opacity,'1','Loaded generated artwork is visible');
   const [x,y]=style.position.split(' ').map(parseFloat);
   const sourceSlot=hero==='faultline'&&slot===3?12:slot;
   assert(Math.abs(x-(sourceSlot%4)*100/3)<.001&&Math.abs(y-Math.floor(sourceSlot/4)*100/3)<.001,'Correct sprite cell for '+token);
   assert.equal(style.size,'400% 400%','Uniform four-by-four atlas scale');
   assert(style.image.includes(hero+'.png'),'Correct hero texture');
   assert(style.rect.width>=24&&style.rect.height>=24,'Artwork remains readable at its intended size');
  }
 };
 for(const [i,kit] of kits.entries()){
  await page.locator('[data-hero="'+i+'"]').click();
  for(const [tab,slots] of [['overview',[0,5,6]],['abilities',[1,2,3,4]],['tree',[8,9,10,11,12,13]],['loadout',[1,2,3,4]]]){
   await page.locator('[data-wc-tab="'+tab+'"]').click();
   await check(kit.id,slots,'#wcTabContent');
   if(tab==='tree')assert.equal(await page.locator('.wc-node.locked .wc-node-lock').count(),await page.locator('.wc-node.locked').count(),'Locked upgrades keep both artwork and a lock badge');
   if(tab==='abilities'&&(i===2||i===3)){
    const file=prefix+'-rpg-art-'+kit.id+'.png';await page.screenshot({path:file});report.screens.push(file);
   }
  }
 }
 await page.locator('#deployHero').click();
 for(const [i,kit] of kits.entries()){
  await page.evaluate(i=>{__wcRPG.switch(i);__wcRPG.render();},i);
  await check(kit.id,[0,1,2,3,4,7,14,15],'#actions');
 }
 pass('Generated art displayed in all hero overviews, abilities, trees, loadouts and eight combat controls');

 await page.locator('#heroes').click();
 await page.locator('[data-hero="0"]').click();
 await page.locator('[data-wc-tab="loadout"]').click();
 await page.locator('[data-loadout-slot="0"]').selectOption(kits[0].skills[2].id);
 assert.equal(await page.locator('.wc-loadout-row').first().locator('[data-art]').getAttribute('data-art'),'art:faultline:3');
 await page.locator('[data-loadout-slot="0"]').selectOption(kits[0].skills[0].id);
 await page.locator('#deployHero').click();
 pass('Loadout reordering moves the corresponding generated icon');

 const fallbackContext=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block'});
 try{
  const fallback=await fallbackContext.newPage();
  await fallback.route('**/assets/skills/faultline.png*',route=>route.abort());
  await fallback.goto(url,{waitUntil:'load',timeout:60000});
  await fallback.waitForFunction(()=>window.__wcRPG&&document.documentElement.dataset.heroRenderer==='portrait-v16');
  await fallback.locator('#play').click();await fallback.locator('#heroes').click();
  await fallback.locator('[data-wc-tab="abilities"]').click();
  await fallback.waitForFunction(()=>document.documentElement.getAttribute('data-wc-art-faultline')==='error');
  const icon=fallback.locator('[data-ability="0"] [data-art]');
  assert.equal(await icon.locator('.wc-art-fallback').evaluate(el=>getComputedStyle(el).opacity),'1');
  assert.equal(await icon.locator('.wc-art-paint').evaluate(el=>getComputedStyle(el).opacity),'0');
  assert((await fallback.locator('[data-ability="0"]').innerText()).includes('Seismic Wave'));
  pass('Failed art download preserves readable names and a usable fallback symbol');
 }finally{await fallbackContext.close();}
};
