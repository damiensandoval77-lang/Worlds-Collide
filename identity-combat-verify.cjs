/* Acceptance on the assembled game: distinct contact timing and signature mechanics. */
const assert = require('node:assert/strict');

module.exports = async function verifyIdentityCombat({page, pass = name => console.log('IDENTITY COMBAT PASS:', name)}) {
  const rhythm = await page.evaluate(() => __wcRPG.kits().map((kit, hero) => {
    const before = __wcRPG.setup(hero);
    const pressed = __wcRPG.action('attack').snapshot;
    const contact = __wcRPG.advance(.2);
    return {hero, name:kit.name, duration:pressed.player.attack,
      initialDamage:before.enemies[0].hp-pressed.enemies[0].hp,
      contactDamage:before.enemies[0].hp-contact.enemies[0].hp,
      windup:pressed.combat.swing?.windup||0};
  }));
  assert(rhythm[3].duration < rhythm[4].duration, 'Nightglass basic cadence is quicker than Silkshift');
  assert(rhythm[4].duration < rhythm[2].duration, 'Silkshift basics are quicker than deliberate staff strikes');
  assert(rhythm[2].duration < rhythm[0].duration, 'Faultline has the heaviest first-strike cadence');
  assert.equal(rhythm[3].initialDamage,18,'Nightglass first light hit makes immediate contact');
  assert.equal(rhythm[4].initialDamage,16,'Silkshift first light hit makes immediate contact');
  assert.equal(rhythm[0].initialDamage,0,'Faultline windup visibly precedes contact');
  assert.equal(rhythm[2].initialDamage,0,'Stormwright staff windup precedes contact');
  assert.equal(rhythm[0].contactDamage,28,'Faultline heavy contact retains the original hit strength');
  assert.equal(rhythm[2].contactDamage,22,'Staff contact retains the original hit strength');
  assert(rhythm.every(row=>row.windup<=.2),'Every normal first swing begins contact within 200 ms');
  pass('Six basic rhythms have distinct recovery; light contact is immediate and heavy contact follows a short windup',rhythm);

  const cancel = await page.evaluate(() => {
    const before=__wcRPG.setup(0);
    __wcRPG.action('attack');
    const dash=__wcRPG.action('dash'),after=__wcRPG.advance(.25);
    return {before,dash,after};
  });
  assert.equal(cancel.dash.result,true,'Dodge can cancel the start of a heavy attack');
  assert.equal(cancel.after.combat.swing,null,'Cancelled heavy contact cannot fire later');
  assert.deepEqual(cancel.after.enemies.map(e=>e.hp),cancel.before.enemies.map(e=>e.hp),'Cancelling before impact causes no phantom strike');
  pass('Attack-to-dodge cancel responds during a heavy windup without a delayed phantom hit');

  const rupture=await page.evaluate(()=>{
    const before=__wcRPG.setup(0),slot=__wcRPG.progress(0).loadout.indexOf('faultstep');
    const cast=__wcRPG.action('skill',slot);__wcRPG.render();
    return {before,cast,labels:[...document.querySelectorAll('#actions .wc-action-label')].map(el=>el.textContent),kit:__wcRPG.kits()[0]};
  });
  assert.equal(rupture.cast.result,true,'The saved faultstep slot now activates Fault Rupture');
  assert.deepEqual([rupture.cast.snapshot.player.x,rupture.cast.snapshot.player.y,rupture.cast.snapshot.player.jumpHeight],[rupture.before.player.x,rupture.before.player.y,rupture.before.player.jumpHeight],'Fault Rupture does not move or launch the hero');
  assert(rupture.cast.snapshot.enemies.some((e,i)=>e.hp<rupture.before.enemies[i].hp),'Rupture strikes actual targets');
  assert.equal(rupture.labels.filter(x=>/^leap$/i.test(x)).length,1,'Only the traversal control is labeled Leap');
  assert(rupture.labels.includes('Rupture'),'The distinct ground attack has its own button label');
  assert.equal(rupture.kit.skills.find(s=>s.id==='faultstep').name,'Fault Rupture','Existing loadout skill ID remains compatible');
  pass('One Leap control remains; Fault Rupture is a separate grounded attack with the saved skill ID');

  const lightning = await page.evaluate(() => {
    let before=__wcRPG.setup(2);__wcRPG.action('skill',0);
    const grouped=__wcRPG.snapshot();
    __wcRPG.setup(2);__wcRPG.configure({enemyPositions:[{x:45,y:60},{x:500,y:60},{x:500,y:500},{x:-500,y:500}]});
    const isolatedBefore=__wcRPG.snapshot();__wcRPG.action('skill',0);const isolated=__wcRPG.snapshot();
    __wcRPG.setup(2);
    // The default fourth enemy at x=190 is outside the staff's 135-unit link
    // reach from the first contact. Put both extra targets inside that reach.
    __wcRPG.configure({enemyPositions:[{x:45,y:60},{x:85,y:72},{x:130,y:60},{x:170,y:72}]});
    __wcRPG.action('attack');__wcRPG.advance(.4);__wcRPG.action('attack');__wcRPG.advance(.45);
    const thirdBefore=__wcRPG.snapshot(),pressed=__wcRPG.action('attack');const third=__wcRPG.advance(.2);
    return {grouped:before.enemies.reduce((n,e,i)=>n+e.hp-grouped.enemies[i].hp,0),
      isolated:isolatedBefore.enemies.reduce((n,e,i)=>n+e.hp-isolated.enemies[i].hp,0),
      extra:thirdBefore.enemies.slice(2).map((e,i)=>e.hp-third.enemies[i+2].hp),
      third:{accepted:pressed.result,combo:third.player.combo,phase:third.combat.phase,
        enemies:third.enemies.map((e,i)=>({x:e.x,y:e.y,hp:e.hp,before:thirdBefore.enemies[i].hp,distanceFromFirst:Math.hypot(e.x-third.enemies[0].x,e.y-third.enemies[0].y)})),
        events:third.combat.events.filter(e=>e.time>=thirdBefore.time)}};
  });
  assert(lightning.grouped>lightning.isolated*2,'Grouped enemies receive multiple real lightning links: '+JSON.stringify(lightning));
  assert.equal(lightning.third.accepted,true,'Third basic press executes: '+JSON.stringify(lightning));
  assert.equal(lightning.third.combo,3,'Third staff press is the finisher: '+JSON.stringify(lightning));
  assert(lightning.third.enemies.slice(2).every(e=>e.distanceFromFirst<=135),'Both extra fixture targets are inside the real link reach: '+JSON.stringify(lightning));
  assert(lightning.extra.every(n=>n>0),'Third staff contact chains into both additional enemies: '+JSON.stringify(lightning));
  pass('Stormwright rewards grouped enemies through real linked hits and the staff finisher',lightning);

  const smoke = await page.evaluate(() => {
    const base=__wcRPG.setup(3),baseHit=__wcRPG.action('attack').snapshot;
    __wcRPG.setup(3);__wcRPG.action('skill',1);__wcRPG.advance(.4);
    const before=__wcRPG.snapshot(),strike=__wcRPG.action('attack').snapshot;
    return {baseDamage:base.enemies[0].hp-baseHit.enemies[0].hp,damage:before.enemies[0].hp-strike.enemies[0].hp,strike};
  });
  assert(smoke.damage>smoke.baseDamage,'Striking out of Smoke Veil creates an empowered opener');
  assert(!smoke.strike.state.buff.includes('Empowered strike'),'The opener is consumed by a connected attack');
  pass('Nightglass keeps her quick first hit and a single-use empowered Smoke Veil opener');

  const silk = await page.evaluate(() => {
    const before=__wcRPG.setup(4),after=__wcRPG.action('skill',0).snapshot;
    const bossBefore=__wcRPG.setup(4,{boss:true});__wcRPG.action('skill',0);
    // Render while this fixture is still active so invalid boss chapter state
    // fails here, instead of silently killing a later animation-frame check.
    const bossAfter=__wcRPG.render();
    return {before,after,bossBefore,bossAfter};
  });
  const d=(e,p)=>Math.hypot(e.x-p.x,e.y-p.y);
  assert(d(silk.after.enemies[2],silk.after.player)<d(silk.before.enemies[2],silk.before.player)-40,'Filament Bind draws a distant light enemy into the combo');
  assert(d(silk.after.enemies[2],silk.after.player)<90,'Pulled enemy ends in ordinary melee range');
  assert.deepEqual(silk.bossAfter.enemies.map(e=>[e.x,e.y]),silk.bossBefore.enemies.map(e=>[e.x,e.y]),'Bosses resist the filament pull');
  pass('Silkshift pulls light enemies into basic-combo range while bosses resist displacement');

  const guard = await page.evaluate(() => {
    __wcRPG.setup(5);__wcRPG.configure({guard:true});__wcRPG.advance(.1);
    const before=__wcRPG.snapshot(),perfect=__wcRPG.hit(20);
    const repeated=__wcRPG.hit(20);
    __wcRPG.configure({guard:false});const counter=__wcRPG.action('attack').snapshot;
    __wcRPG.setup(5);__wcRPG.configure({guard:true});__wcRPG.advance(.35);
    const heldBefore=__wcRPG.snapshot(),held=__wcRPG.hit(20);
    return {before,perfect,repeated,counter,heldBefore,held};
  });
  assert.equal(guard.perfect.player.hp,guard.before.player.hp,'A correctly timed Aegis block prevents HP damage');
  assert.equal(guard.perfect.player.energy,guard.before.player.energy-8,'Perfect block retains the normal block energy cost');
  assert(guard.perfect.combat.riposteRemaining>0,'Perfect block readies the existing Attack button for a counter');
  assert(guard.repeated.player.hp<guard.perfect.player.hp,'Holding Block cannot repeatedly trigger the same perfect-block window');
  assert.equal(guard.counter.combat.riposteRemaining,0,'Attack consumes the counter once');
  assert(guard.counter.enemies[0].hp<guard.repeated.enemies[0].hp,'Counter contacts immediately');
  assert.equal(guard.counter.player.combo,3,'Counter uses the shield finisher');
  assert(guard.held.player.hp<guard.heldBefore.player.hp,'Late held block remains a damage reduction, not a perfect block');
  assert.equal(guard.held.combat.riposteRemaining,0,'Holding Block does not manufacture a counter');
  pass('Aegis turns a well-timed real block into a one-use shield counter; sustained guard keeps its ordinary mitigation');
};
