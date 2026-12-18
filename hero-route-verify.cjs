/* The same physical route, driven through real keyboard and multi-touch inputs. */
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function verifyHeroRoute({browser,url,prefix,report,pass}){
 const rows=[],campaign=[];
 for(const mode of ['keyboard','touch']){
  const context=await browser.newContext({viewport:mode==='touch'?{width:844,height:390}:{width:1100,height:650},deviceScaleFactor:1,isMobile:mode==='touch',hasTouch:mode==='touch',serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const cdp=mode==='touch'?await context.newCDPSession(page):null;
  const keys=new Set(),contacts=new Map();
  const keyMap={attack:'Space',jump:'j',dash:'Shift',guard:'f',special:'q',skill2:'2',skill3:'3',interact:'e'};
  const state=()=>page.evaluate(()=>__wcRPG.snapshot());
  const step=seconds=>page.evaluate(seconds=>__wcRPG.advance(seconds),seconds);
  const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
  const center=async selector=>{const b=await page.locator(selector).boundingBox();assert(b,'Visible '+selector);return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width};};
  const dispatch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  async function down(id){
   await run();
   if(mode==='keyboard'){const key=keyMap[id]||id;await page.keyboard.down(key);keys.add(key);}
   else{const b=await center('#'+id),point={id:id==='jump'?12:id==='guard'?13:14,x:b.x,y:b.y,radiusX:7,radiusY:7,force:1};contacts.set(id,point);await dispatch('touchStart',[point]);if(id==='interact')await page.waitForFunction(()=>__wcRPG.input().interactPointer!==null,{},{timeout:5000});}
   return step(0);
  }
  async function up(id){
   if(mode==='keyboard'){const key=keyMap[id]||id;await page.keyboard.up(key);keys.delete(key);}
   else{const point=contacts.get(id);if(point){if(id==='interact')await run();await dispatch('touchEnd',[point]);contacts.delete(id);if(id==='interact')await page.waitForFunction(()=>__wcRPG.input().interactPointer===null,{},{timeout:5000});}}
   return step(0);
  }
  async function tap(id){await down(id);return up(id);}
  async function move(x,y){
   await run();
   if(mode==='keyboard'){
    const wanted=new Set([x>0?'d':x<0?'a':null,y>0?'s':y<0?'w':null].filter(Boolean));
    for(const key of ['w','a','s','d'])if(keys.has(key)&&!wanted.has(key)){await page.keyboard.up(key);keys.delete(key);}
    for(const key of wanted)if(!keys.has(key)){await page.keyboard.down(key);keys.add(key);}
   }else{
    let point=contacts.get('stick');
    if(!x&&!y){if(point){await dispatch('touchEnd',[point]);contacts.delete('stick');}}
    else{const b=await center('#stick'),length=Math.hypot(x,y);const next={id:11,x:b.x+x/length*b.w*.335,y:b.y+y/length*b.w*.335,radiusX:7,radiusY:7,force:1};await dispatch(point?'touchMove':'touchStart',[next]);contacts.set('stick',next);}
   }
   return step(0);
  }
  async function release(){
   if(mode==='keyboard'){for(const key of keys)await page.keyboard.up(key);keys.clear();}
   else{for(const point of contacts.values())await dispatch('touchEnd',[point]);contacts.clear();}
  }
  async function setup(hero,part){await release();await page.evaluate(({hero,part})=>__wcRPG.routeSetup(hero,part),{hero,part});return step(0);}
  try{
   await page.goto(url,{waitUntil:'load',timeout:60000});await page.waitForFunction(()=>window.__wcRPG&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
   await page.locator('#play').click();await page.evaluate(()=>__wcRPG.freezeClock(true));
   for(let hero=0;hero<6;hero++){
    const row={hero,mode};
    await setup(hero,'sprint');const sprintBefore=await move(0,-1),sprintAfter=await step(.85);
    row.name=sprintAfter.name;row.sprintDistance=+(sprintBefore.player.y-sprintAfter.player.y).toFixed(2);
    assert(row.sprintDistance>65,row.name+' accelerates on the same lane');
    await move(0,0);const stopBefore=await state(),stopAfter=await step(.18);row.stopDrift=+Math.abs(stopBefore.player.y-stopAfter.player.y).toFixed(2);
    await setup(hero,'reversal');await move(0,-1);await step(.45);await move(0,1);
    const reversal=await page.evaluate(()=>{let elapsed=0;let s=__wcRPG.snapshot();while(s.player.moveY<.2&&elapsed<.5){s=__wcRPG.advance(1/60);elapsed+=1/60;}return {elapsed,velocity:s.player.moveY};});
    assert(reversal.velocity>=.2,row.name+' reverses direction');row.reverseSeconds=+reversal.elapsed.toFixed(3);
    await setup(hero,'sprint');const dashBefore=await move(0,-1);await tap('dash');const dashAfter=await step(.45);row.burstDistance=+(dashBefore.player.y-dashAfter.player.y).toFixed(2);
    assert(row.burstDistance>35,row.name+' has a functioning evasive move');

    await setup(hero,'ledge');await move(0,-1);await tap('jump');
    const ledge=await page.evaluate(()=>{let max=0,s;for(let t=0;t<.9;t+=1/60){s=__wcRPG.advance(1/60);max=Math.max(max,s.player.jumpHeight);}return {max,game:s};});
    row.ledgePeak=+ledge.max.toFixed(2);row.ledgeY=+ledge.game.player.y.toFixed(2);
    assert(ledge.max>18,row.name+' can hop above the low ledge');assert(ledge.game.player.y< -35,row.name+' reaches or clears the low ledge');

    await setup(hero,'gap');
    if(hero===0){await down('jump');await step(.68);await move(0,-1);await up('jump');}
    else if(hero===1){await down('jump');await step(.34);await up('jump');await move(0,-1);}
    else{await move(0,-1);await tap('jump');if(hero===2)await tap('dash');}
    const gap=await page.evaluate(()=>{let max=0,minY=Infinity,s;for(let t=0;t<1.25;t+=1/60){s=__wcRPG.advance(1/60);max=Math.max(max,s.player.jumpHeight);minY=Math.min(minY,s.player.y);}return {max,minY,game:s};});
    row.gapPeak=+gap.max.toFixed(2);row.gapCrossed=gap.minY< -355;row.flight=gap.game.movement.flight;
    if([0,1,2].includes(hero))assert(row.gapCrossed,row.name+' crosses the wide gap with its traversal');
    if(hero===3)assert.equal(row.gapCrossed,false,'A short hop cannot walk under the far bank and snap to the floor');
    if(hero===1){assert(row.flight,'Only Daybreak holds flight after releasing Jump');assert(gap.game.player.energy<100,'Sustained flight consumes energy');await tap('jump');await step(.5);assert.equal((await state()).player.flight,0,'Flight can dive to ground on the same button');}
    else assert.equal(gap.game.player.flight,0,row.name+' does not inherit sustained flight');
    await setup(hero,'bypass');await move(0,-1);const bypass=await step(1.9);assert(bypass.player.y< -355&&bypass.player.jumpHeight===0,row.name+' can take the flat gap bypass');

    await setup(hero,'vertical');await move(1,0);await tap('jump');const vertical=await step(.48);await move(0,0);
    row.verticalHeight=+vertical.player.jumpHeight.toFixed(2);row.verticalSignature=vertical.movement.lastSignature;
    if(hero===4){assert(vertical.movement.lastSignature==='filament-zip','Silkshift uses a real ledge zip');assert(vertical.player.jumpHeight>=65,'Silkshift reaches the marked upper ledge');}
    if(hero===3)assert(vertical.player.jumpHeight<60,'Nightglass cannot match the marked ledge shortcut with a flat sprint');

    await setup(hero,'encounter');const before=await state();await down('attack');const after=await step(.95);await up('attack');
    row.encounterDamage=+before.enemies.reduce((n,e,index)=>n+e.hp-after.enemies[index].hp,0).toFixed(2);
    assert(row.encounterDamage>0,row.name+' damages the same encounter with the existing Attack control');
    await tap('skill2');await step(.45);await tap('attack');await step(.2);
    const file=prefix+'-identity-'+mode+'-'+hero+'.png';await page.evaluate(()=>__wcRPG.render());await page.screenshot({path:file});report.screens.push(file);row.screenshot=file;

    await setup(hero,'sprint');await down('guard');const guardingStart=await move(0,-1),guardingEnd=await step(.65);row.guardAdvance=+(guardingStart.player.y-guardingEnd.player.y).toFixed(2);await up('guard');
    if(hero===5){
     await setup(hero,'encounter');await down('guard');const beforeBlock=await state(),blocked=await page.evaluate(()=>__wcRPG.hit(10));
     assert.equal(blocked.player.hp,beforeBlock.player.hp,'A real '+mode+' timed shield input prevents health damage');
     assert.equal(blocked.player.energy,beforeBlock.player.energy-8,'Timed shield input pays its energy cost');
     assert(blocked.combat.riposteRemaining>0,'Timed shield input readies a counter');await up('guard');
     const beforeCounter=await state();await tap('attack');const counter=await step(.05);assert(counter.enemies.some((e,i)=>e.hp<beforeCounter.enemies[i].hp),'The same Attack button executes the shield counter');
    }
    await setup(hero,'heavy');const offered=await page.evaluate(()=>__wcRPG.interaction());
    if(hero===0){
     assert(offered.available&&offered.kind==='vehicle','Faultline is offered the heavy lift');
     await tap('interact');const lifted=await state();
     assert(lifted.carrying,'One real '+mode+' Use activation lifts the cargo without a duplicate throw');
     assert.equal(lifted.player.throwFx,null,'The pickup gesture does not also create a throw projectile');
     await tap('interact');assert.equal((await state()).carrying,false,'An immediate separate Use activation throws the cargo');
     if(mode==='touch'){
      await setup(hero,'heavy');await down('interact');await run();
      await dispatch('touchCancel',[]);contacts.delete('interact');
      assert.equal((await state()).carrying,false,'A canceled touch cannot pick up cargo');
      assert.equal(await page.evaluate(()=>__wcRPG.input().interactPointer),null,'Canceled Use releases its pointer owner');
      await run();await page.locator('#interact').focus();await page.keyboard.press('Enter');
      assert((await state()).carrying,'Native keyboard activation of the focused Use button still picks up cargo');
      await page.keyboard.press('Enter');assert.equal((await state()).carrying,false,'A second native keyboard activation throws cargo');
      pass('Each touch Use gesture activates once; cancellation and focused-button keyboard activation remain correct');
     }
    }
    else assert.equal(offered.available,false,row.name+' cannot lift the heavy cargo');
    rows.push(row);console.log('HERO ROUTE',JSON.stringify(row));
   }
   const group=rows.filter(r=>r.mode===mode),by=i=>group.find(r=>r.hero===i);
   assert(by(3).sprintDistance>Math.max(...group.filter(r=>r.hero!==3).map(r=>r.sprintDistance)),'Nightglass wins the flat sprint');
   assert(by(3).reverseSeconds<by(0).reverseSeconds,'Nightglass reverses faster than Faultline');
   assert(by(2).burstDistance>Math.max(...group.filter(r=>r.hero!==2).map(r=>r.burstDistance))+35,'Stormwright has the longest straight burst');
   assert(by(0).gapPeak>by(4).gapPeak+45,'Faultline has the biggest ground leap');
   assert(by(5).guardAdvance>Math.max(...group.filter(r=>r.hero!==5).map(r=>r.guardAdvance)),'Aegis has the strongest shield advance');
   assert(by(4).verticalHeight>by(3).verticalHeight+20,'Silkshift wins the vertical shortcut over Nightglass');
   pass('All six heroes complete the shared '+mode+' route with distinct movement, traversal and attacks',group);
   if(mode==='keyboard'){
    for(let chapter=0;chapter<8;chapter++)for(let hero=0;hero<6;hero++){
     const result=await page.evaluate(({chapter,hero})=>__wcRPG.campaignReachability(chapter,hero),{chapter,hero});assert.deepEqual(result.reachable.sort(),result.targets.sort(),result.hero+' chapter '+(chapter+1)+' remains reachable on the ground');campaign.push({hero:result.hero,chapter:chapter+1,reachable:result.reachable});
    }
    pass('Every mandatory objective, relay and boss approach remains reachable for all six heroes in all eight chapters',{combinations:campaign.length,targets:campaign.length*3});
   }
   assert.deepEqual(errors,[],'No runtime errors on the '+mode+' route');
  }catch(error){report.heroRouteFailure={mode,error:String(error),state:await state().catch(()=>null)};const file=prefix+'-identity-failure-'+mode+'.png';await page.screenshot({path:file}).then(()=>report.screens.push(file)).catch(()=>{});throw error;}
  finally{await release().catch(()=>{});await context.close();fs.writeFileSync(prefix+'-identity-report.json',JSON.stringify({rows,campaign,failure:report.heroRouteFailure},null,2));}
 }
 report.heroIdentity={rows,campaign};
};
