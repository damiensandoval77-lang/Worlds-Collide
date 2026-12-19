/* Actual assembled-game acceptance. Caller supplies Chromium and a ?verify page. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const starts=s=>s.turns.events.filter(e=>e.kind==='enemy:windup');
const contacts=s=>s.turns.events.filter(e=>e.kind==='enemy:contact');
function checkTrace(s){
 const windups=starts(s),ends=s.turns.events.filter(e=>e.kind==='enemy:end'||e.kind==='enemy:cancel');
 assert(s.frames.every(f=>f.windActors.length<=1),'Actual engine actors never hold simultaneous ordinary warnings.');
 for(let i=1;i<windups.length;i++){
  const previous=ends.find(e=>e.id===windups[i-1].id);assert(previous,'Previous turn ended before the next warning.');
  assert(windups[i].time-previous.time>=.25-1e-6,'The original simulation has a full 0.25-second inter-turn gap.');
 }
 const resolved=contacts(s);assert.equal(new Set(resolved.map(e=>e.id)).size,resolved.length,'Real contact occurs at most once per intent.');
 for(const e of resolved)assert(e.time-e.started>=e.windup-1e-6,'A complete original warning precedes contact.');
 assert(windups.every(e=>e.windup===(e.mode==='beam'?.72:.42)),'Ordinary tell lengths are unchanged.');
}
async function ready(page){
 await page.waitForFunction(()=>document.documentElement.dataset.heroRenderer==='portrait-v16'&&window.__wcRPG&&window.__wcEnemyTurns,{},{timeout:45000});
 await page.evaluate(()=>__wcRPG.freezeClock(true));
}
module.exports=async function verifyEnemyTurns({page,outputDir,pass=name=>console.log('ENEMY TURNS PASS:',name)}){
 const errors=[],captureError=error=>errors.push(error.message);page.on('pageerror',captureError);
 await ready(page);
 const evidence={scope:'Chapter 0 ordinary fight/fight2; actual campaign update and collision map',visualScope:'Chromium desktop and emulated landscape touch; not physical-device acceptance',checks:[],visuals:[]};
 const record=(name,details)=>{evidence.checks.push({name,details});pass(name);};
 if(outputDir)fs.mkdirSync(outputDir,{recursive:true});
 const twelve=await page.evaluate(()=>{const initial=__wcEnemyTurns.setup(),first=__wcEnemyTurns.step(1/60),last=__wcEnemyTurns.step(12-1/60);return {initial,first,last};});
 assert.equal(twelve.initial.game.stage,0);assert.equal(twelve.initial.game.phase,'fight');assert.equal(twelve.initial.fixture.practice,false);
 assert.equal(twelve.initial.game.player.inv,0,'No invulnerability is granted to hide overlap.');
 assert.equal(twelve.initial.game.enemies.length,3);assert.equal(twelve.initial.game.enemies.length,twelve.initial.fixture.expectedCount);
 assert(twelve.initial.fixture.geometryCount>0&&twelve.initial.fixture.playerWalkable&&twelve.initial.fixture.actorWalkable.every(Boolean),'Fixture uses walkable locations in the real map.');
 assert.deepEqual(twelve.last.fixture.actorOrder,[0,1,2],'Coordinator never reorders shared enemies.');assert(twelve.last.fixture.worldUnchanged);
 assert.deepEqual(starts(twelve.last).slice(0,3).map(e=>e.enemyId),[1,2,3]);assert.deepEqual(starts(twelve.last).slice(0,3).map(e=>e.mode),['melee','beam','blast']);
 assert(twelve.first.game.enemies.slice(1).every(e=>e.attackCount===0&&e.cool<0&&e.wind===0),'Waiting ready actors retain cooldown and have no hidden warning.');
 assert(starts(twelve.last).length>=10&&twelve.last.game.player.hp>0);checkTrace(twelve.last);
 record('Twelve-second real mixed-role campaign sequence is fair, single-slot and separated by the simulation gap',{windups:starts(twelve.last),contacts:contacts(twelve.last),frames:twelve.last.frames});

 const second=await page.evaluate(()=>{const before=__wcEnemyTurns.setup({phase:'fight2'});return {before,after:__wcEnemyTurns.step(5)};});
 assert.equal(second.before.game.enemies.length,2);assert.equal(second.before.game.enemies.length,second.before.fixture.expectedCount);assert.equal(second.after.game.phase,'fight2');
 assert.deepEqual(starts(second.after).slice(0,2).map(e=>e.enemyId),[1,2]);checkTrace(second.after);
 record('Canonical fight2 checkpoint wave retains two ordinary actors and uses the same turn contract',{count:second.before.game.enemies.length,events:second.after.turns.events});

 const beam=await page.evaluate(()=>{
  __wcEnemyTurns.setup({roles:['ranged','melee','brute']});const committed=__wcEnemyTurns.step(.1);__wcEnemyTurns.placePlayer(0,140);
  const missed=__wcEnemyTurns.step(.67);__wcEnemyTurns.placePlayer(0,60);const next=__wcEnemyTurns.step(.25);return {committed,missed,next};
 });
 const beamContact=contacts(beam.missed)[0];assert(beamContact&&!beamContact.attempted&&beamContact.hpLoss===0);
 assert.deepEqual(beamContact.target,starts(beam.committed)[0].target,'Committed beam target remains fixed after evasion.');
 assert(beam.missed.game.effects.beams>0&&beam.missed.turns.active===null,'Beam visual tail does not reserve an ended attack.');
 assert(starts(beam.next).length>=2&&beam.next.game.effects.beams>0,'Next warning may begin after the gap while the old cosmetic tail still exists.');checkTrace(beam.next);
 record('Moving away avoids a committed beam and releases it independently of the lingering art',{contact:beamContact,next:starts(beam.next)[1]});

 const wall=await page.evaluate(()=>{
  __wcEnemyTurns.setup({roles:['ranged','melee','brute']});__wcEnemyTurns.step(.1);__wcEnemyTurns.obstruct(0);const result=__wcEnemyTurns.step(.67);
  __wcEnemyTurns.clearObstruction();return {result,next:__wcEnemyTurns.step(.3)};
 });
 assert(contacts(wall.result)[0]&&!contacts(wall.result)[0].attempted);assert.equal(contacts(wall.result)[0].hpLoss,0);assert(starts(wall.next).length>=2);checkTrace(wall.next);
 record('An explicit fixture obstacle uses the actual line-of-sight gate and still releases contact',{contact:contacts(wall.result)[0]});

 const immunity=await page.evaluate(()=>{
  __wcEnemyTurns.setup();__wcEnemyTurns.step(.35);const prior=__wcRPG.hit(1);const result=__wcEnemyTurns.step(.12);return {prior,result,next:__wcEnemyTurns.step(.3)};
 });
 const immuneContact=contacts(immunity.result)[0];assert(immuneContact?.attempted&&immuneContact.invulnerable);assert.equal(immuneContact.hpLoss,0);assert.equal(immunity.result.game.player.hp,immunity.prior.player.hp);assert(starts(immunity.next).length>=2);checkTrace(immunity.next);
 record('Invulnerability earned through the existing damage gate prevents damage without holding the slot',{contact:immuneContact});

 const blocked=await page.evaluate(()=>{
  __wcEnemyTurns.setup({hero:5});__wcEnemyTurns.step(.35);__wcRPG.action('guard',1);const result=__wcEnemyTurns.step(.12);
  __wcRPG.action('guard',0);const before=result.game.enemies[0].hp,action=__wcRPG.action('attack');const counter=__wcEnemyTurns.step(.2);const next=__wcEnemyTurns.step(.35);return {result,before,action:action.result,counter,next};
 });
 const blockContact=contacts(blocked.result)[0];assert(blockContact?.attempted&&blockContact.guarding);assert.equal(blockContact.hpLoss,0);assert(blocked.result.game.combat.events.some(e=>e.type==='perfect-block'||e.kind==='perfect-block'));
 assert.equal(blocked.action,true);assert(blocked.counter.game.enemies[0].hp<blocked.before,'The actual shield counter can punish the recovering attacker.');assert(starts(blocked.next).length>=2);checkTrace(blocked.next);
 record('Aegis perfect-blocks actual enemy contact, counters it, and releases the slot',{contact:blockContact,enemyAfterCounter:blocked.counter.game.enemies[0].hp});

 const barrier=await page.evaluate(()=>{
  __wcEnemyTurns.setup({roles:['ranged','melee','brute']});__wcEnemyTurns.step(.05);
  const slot=__wcRPG.snapshot().progress.loadout.indexOf('stoneguard'),cast=__wcRPG.action('skill',slot);const result=__wcEnemyTurns.step(.72);return {cast:cast.result,result,next:__wcEnemyTurns.step(.3)};
 });
 const barrierContact=contacts(barrier.result)[0];assert.equal(barrier.cast,true);assert(barrierContact?.attempted&&barrierContact.barrierBefore>barrierContact.barrierAfter);assert.equal(barrierContact.hpLoss,0);assert(starts(barrier.next).length>=2);checkTrace(barrier.next);
 record('Stoneguard absorbs an actual ranged contact without postponing the following turn',{contact:barrierContact});

 const interruption=await page.evaluate(()=>{
  __wcEnemyTurns.setup();const pending=__wcEnemyTurns.step(.2);__wcEnemyTurns.stun(0,.6);const cancelled=__wcEnemyTurns.step(1/60);const later=__wcEnemyTurns.step(4);return {pending,cancelled,later};
 });
 const cancelledId=interruption.pending.turns.active.id;
 assert(interruption.cancelled.turns.events.some(e=>e.id===cancelledId&&e.kind==='enemy:cancel'&&e.reason==='stunned'));
 assert.equal(interruption.cancelled.game.enemies[0].wind,0);assert.equal(interruption.cancelled.game.enemies[0].mode,null);assert(Math.abs(interruption.cancelled.game.enemies[0].stun-(.6-1/60))<1e-6);
 assert.equal(interruption.cancelled.game.enemies[0].cool,interruption.pending.game.enemies[0].cool);assert(!contacts(interruption.later).some(e=>e.id===cancelledId));
 assert(starts(interruption.later).filter(e=>e.enemyId===1).length>=2,'Interrupted actor later starts a complete new tell.');checkTrace(interruption.later);
 record('Ordinary stun cancels the pending tell, retains cooldown/stun and cannot cause stale damage',{cancelledId,events:interruption.later.turns.events});

 const rootCase=await page.evaluate(()=>{
  const initial=__wcEnemyTurns.setup();__wcEnemyTurns.root(0,3);const attacking=__wcEnemyTurns.step(.5);
  const distant=__wcEnemyTurns.setup();__wcEnemyTurns.root(0,3);__wcEnemyTurns.placePlayer(200,60);const held=__wcEnemyTurns.step(.5);return {initial,attacking,distant,held};
 });
 assert(contacts(rootCase.attacking)[0]?.attempted&&contacts(rootCase.attacking)[0].hpLoss>0,'Root remains movement-only and permits an eligible attack.');
 assert.deepEqual([rootCase.held.game.enemies[0].x,rootCase.held.game.enemies[0].y],[rootCase.distant.game.enemies[0].x,rootCase.distant.game.enemies[0].y],'Root still stops pursuit outside range.');
 record('Root keeps its existing movement-only meaning',{rootedContact:contacts(rootCase.attacking)[0]});

 const dead=await page.evaluate(()=>{__wcEnemyTurns.setup();const before=__wcEnemyTurns.step(.2);__wcEnemyTurns.defeat(0);const after=__wcEnemyTurns.step(2);return {before,after};});
 assert(dead.after.turns.events.some(e=>e.kind==='enemy:cancel'&&e.id===dead.before.turns.active.id&&e.reason==='enemy-dead'));assert(!contacts(dead.after).some(e=>e.id===dead.before.turns.active.id));checkTrace(dead.after);
 const stale=await page.evaluate(()=>{__wcEnemyTurns.setup();const before=__wcEnemyTurns.step(.2);__wcEnemyTurns.latchContact(0);const hub=__wcEnemyTurns.hub(),callback=__wcEnemyTurns.tryLatchedContact();__wcEnemyTurns.step(.8);__wcEnemyTurns.restart();const after=__wcEnemyTurns.step(1);return {before,hub,callback,after};});
 assert.equal(stale.hub.turns.active,null);assert.equal(stale.hub.turns.enabled,false);assert.equal(stale.callback.accepted,false);assert(!contacts(stale.after).some(e=>e.id===stale.before.turns.active.id));
 const loss=await page.evaluate(()=>{__wcEnemyTurns.setup();__wcEnemyTurns.step(.2);return __wcEnemyTurns.defeatPlayer();});assert(loss.game.player.hp<=0);assert.equal(loss.turns.active,null);
 record('Death, defeat and canonical hub/restart clear reservations and a latched old callback is rejected',{enemyDeath:dead.after.turns.events,staleAccepted:stale.callback.accepted,defeatHP:loss.game.player.hp});

 const checkpoint=await page.evaluate(()=>{__wcEnemyTurns.setup({phase:'fight2'});const before=__wcEnemyTurns.step(.2),restored=__wcEnemyTurns.checkpoint();return {before,restored,after:__wcEnemyTurns.step(2)};});
 assert.equal(checkpoint.restored.after.game.phase,'fight2');assert.equal(checkpoint.restored.after.game.enemies.length,2);assert.equal(checkpoint.restored.after.turns.active,null);assert.equal(checkpoint.restored.after.turns.enabled,false);
 assert.deepEqual(checkpoint.restored.before,checkpoint.restored.after.storage,'Restoration retains exact canonical stored values.');assert(!contacts(checkpoint.after).some(e=>e.id===checkpoint.before.turns.active.id));
 record('Actual checkpoint restoration rebuilds the encounter without storing or replaying an old intent',{phase:checkpoint.restored.after.game.phase,count:checkpoint.restored.after.game.enemies.length});

 const pauseBefore=await page.evaluate(()=>{__wcEnemyTurns.setup();const state=__wcEnemyTurns.step(.2);__wcRPG.freezeClock(false);__wcRPG.configure({running:false});return state;});
 await page.waitForTimeout(180);
 const pauseAfter=await page.evaluate(()=>__wcEnemyTurns.snapshot());assert.equal(pauseAfter.game.time,pauseBefore.game.time);assert.deepEqual(pauseAfter.turns.active,pauseBefore.turns.active);
 await page.evaluate(()=>__wcRPG.configure({running:true}));await page.waitForFunction(at=>__wcRPG.snapshot().time>at+.04,pauseBefore.game.time,{timeout:5000});
 const resumed=await page.evaluate(()=>{__wcRPG.freezeClock(true);__wcRPG.configure({running:false});return __wcEnemyTurns.snapshot();});assert(resumed.game.time>pauseBefore.game.time);
 record('Real RAF pause freezes scheduling and resuming advances simulation',{pausedAt:pauseBefore.game.time,resumedAt:resumed.game.time});

 const heroes=await page.evaluate(()=>Array.from({length:6},(_,hero)=>{
  __wcEnemyTurns.setup({hero});const warning=__wcEnemyTurns.step(.05),attack=__wcRPG.action('attack'),interrupted=__wcEnemyTurns.step(.22);
  __wcEnemyTurns.setup({hero});const recovery=__wcEnemyTurns.step(.47),punish=__wcRPG.action('attack'),punished=__wcEnemyTurns.step(.22);
  return {hero,name:warning.game.name,warning:warning.game.enemies[0].wind,attack:attack.result,warningDamage:warning.game.enemies[0].hp-interrupted.game.enemies[0].hp,recoveryWind:recovery.game.enemies[0].wind,recoveryCool:recovery.game.enemies[0].cool,punish:punish.result,recoveryDamage:recovery.game.enemies[0].hp-punished.game.enemies[0].hp};
 }));
 for(const hero of heroes){assert(hero.warning>0&&hero.attack&&hero.warningDamage>0,hero.name+' can damage a warning attacker');assert(hero.recoveryWind<=0&&hero.recoveryCool>0&&hero.punish&&hero.recoveryDamage>0,hero.name+' can punish recovery');}
 record('All six heroes damage an attacking enemy and its real recovery',heroes);

 const scopes=await page.evaluate(()=>['boss','chapter1','practice'].map(kind=>{
  __wcEnemyTurns.setup();__wcEnemyTurns.outside(kind);const before=__wcEnemyTurns.snapshot(),after=__wcEnemyTurns.step(1/60);
  let practiceXP=null;if(kind==='practice'){__wcRPG.defeatOne();practiceXP=__wcRPG.snapshot().progress.xp-before.game.progress.xp;}
  return {kind,before,after,practiceXP};
 }));
 for(const scope of scopes){assert.equal(scope.after.turns.enabled,false,scope.kind+' is outside the pilot');assert.equal(scope.after.turns.events.length,0);}
 assert.equal(scopes[0].after.game.enemies[0].wind,.9);assert(scopes[1].after.game.enemies.filter(e=>e.wind>0).length>=2,'Other chapters retain independent commitments.');assert.equal(scopes[2].practiceXP,0);
 record('Boss, another chapter and practice retain their original scope and practice grants no XP',scopes.map(s=>({kind:s.kind,windups:s.after.game.enemies.filter(e=>e.wind>0).length,practiceXP:s.practiceXP})));

 const browser=page.context().browser();assert(browser,'Browser is required for isolated save comparisons and touch previews.');
 const saveRuns=[];
 for(const coordinated of [false,true]){
  const context=await browser.newContext({viewport:{width:1280,height:800}});
  try{
   const candidate=await context.newPage();candidate.on('pageerror',captureError);await candidate.goto(page.url(),{waitUntil:'domcontentloaded'});await ready(candidate);
   saveRuns.push(await candidate.evaluate(coordinated=>{
    const before=__wcEnemyTurns.setup({coordinated});__wcEnemyTurns.step(.2);for(let i=0;i<before.game.enemies.length;i++)__wcEnemyTurns.defeat(i);const after=__wcEnemyTurns.step(1/60);return {before:before.storage,after:after.storage,phase:after.game.phase};
   },coordinated));
  }finally{await context.close();}
 }
 assert.deepEqual(saveRuns[0].before,saveRuns[1].before);assert.deepEqual(saveRuns[0].after,saveRuns[1].after,'Equivalent actual actions have byte-identical stored campaign/checkpoint/mastery values.');assert.equal(saveRuns[0].phase,'task');assert.equal(saveRuns[1].phase,'task');
 assert(Object.keys(saveRuns[1].after).every(key=>!/enemy.?turn|director|attack.?slot/i.test(key)),'Coordinator adds no persistence key.');
 record('Equal actions with and without coordination produce exact equal saved values',saveRuns);

 if(outputDir){
  for(const viewport of [{name:'desktop',width:1280,height:800,touch:false},{name:'touch-844',width:844,height:390,touch:true},{name:'touch-667',width:667,height:375,touch:true}]){
   const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:1,isMobile:viewport.touch,hasTouch:viewport.touch});
   try{
    const visual=await context.newPage();visual.on('pageerror',captureError);await visual.goto(page.url(),{waitUntil:'domcontentloaded'});await ready(visual);
    for(const coordinated of [false,true]){
     await visual.evaluate(coordinated=>__wcEnemyTurns.setup({coordinated}),coordinated);
     let elapsed=0;
     for(const at of coordinated?[.1,.46,.85,1.46,1.78,2.18]:[.1,.46,.78]){
      if(coordinated&&at===1.46)await visual.evaluate(()=>__wcEnemyTurns.placePlayer(0,140));
      const state=await visual.evaluate(seconds=>{__wcEnemyTurns.step(seconds);return __wcEnemyTurns.render();},at-elapsed);elapsed=at;
      assert.equal(state.game.gameError,null,'Actual warning/contact frame has no renderer error.');
      const file=`ai-001-${viewport.name}-${coordinated?'after':'before'}-${String(Math.round(at*100)).padStart(3,'0')}.png`;
      await visual.screenshot({path:path.join(outputDir,file)});
      evidence.visuals.push({file,viewport,coordinated,elapsed,simulationTime:state.game.time,windActors:state.game.enemies.map((e,i)=>e.wind>0?i:-1).filter(i=>i>=0),beams:state.game.effects.beams,events:state.turns.events,player:{x:state.game.player.x,y:state.game.player.y,hp:state.game.player.hp}});
     }
    }
   }finally{await context.close();}
  }
  assert(evidence.visuals.filter(v=>!v.coordinated&&v.elapsed===.1).every(v=>v.windActors.length===3),'Before frames show actual simultaneous baseline warnings.');
  assert(evidence.visuals.filter(v=>v.coordinated).every(v=>v.windActors.length<=1),'After frames show the actual coordinated actor warnings.');
  assert(evidence.visuals.filter(v=>v.coordinated&&v.elapsed===1.46).every(v=>v.events.some(e=>e.kind==='enemy:contact'&&e.mode==='beam'&&!e.attempted)),'Timed sequence includes a real evaded beam contact.');
  record('Recorded actual before/after warning-contact sequences and beam evasion at all three requested viewports',{frames:evidence.visuals.length,viewports:['1280×800','844×390','667×375'],review:'Frames require an independent visual editor; capture alone is not visual approval.'});
 }
 assert.deepEqual(errors,[],'No runtime exceptions during the active campaign verifier.');
 if(outputDir)fs.writeFileSync(path.join(outputDir,'ai-001-evidence.json'),JSON.stringify(evidence,null,2)+'\n');
 await page.evaluate(()=>{__wcEnemyTurns.preview(true);__wcEnemyTurns.hub();__wcRPG.freezeClock(true);});
 page.off('pageerror',captureError);
 return evidence;
};
