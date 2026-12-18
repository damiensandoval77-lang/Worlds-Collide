/* Focused acceptance for the control failures reproduced in the previous build. */
const assert = require('node:assert/strict');
module.exports = async function verifyCombatFeel({page, pass = name => console.log('COMBAT FEEL PASS:', name)}) {
  await page.evaluate(() => {
    if (!window.__wcRPG?.configure) throw Error('Combat feel verification requires the query-gated configure hook');
    // These browser contexts are isolated test profiles. Set an explicit ability order.
    __wcRPG.kits().forEach((kit, hero) => kit.skills.forEach((skill, slot) => __wcRPG.equip(hero, slot, skill.id)));
  });

  const combo = await page.evaluate(() => {
    const before = __wcRPG.setup(0);
    __wcRPG.action('attack'); __wcRPG.advance(.1);
    const queued = __wcRPG.action('attack').snapshot;
    const after = __wcRPG.advance(.7), settled = __wcRPG.advance(.7);
    return {before, queued, after, settled};
  });
  assert.equal(combo.queued.pending?.kind, 'attack', 'Early second tap is remembered');
  assert.equal(combo.after.player.combo, 2, 'Exactly one follow-up attack executes');
  assert.equal(combo.before.enemies[0].hp - combo.after.enemies[0].hp, 62, 'Original first two Faultline hits are unchanged');
  assert.equal(combo.settled.enemies[0].hp, combo.after.enemies[0].hp, 'A released tap does not become a repeating attack');
  assert.equal(combo.after.pending, null);
  pass('Early double-taps produce exactly one buffered follow-up');

  const ability = await page.evaluate(() => {
    __wcRPG.setup(0); __wcRPG.action('skill', 0); __wcRPG.advance(.12);
    const before = __wcRPG.snapshot(), queued = __wcRPG.action('skill', 1).snapshot;
    __wcRPG.configure({heldAttack:true});
    const after = __wcRPG.advance(.3); __wcRPG.configure({heldAttack:false});
    return {before, queued, after};
  });
  assert.equal(ability.queued.pending?.kind, 'skill');
  assert.equal(ability.queued.pending?.slot, 1);
  assert.equal(ability.queued.player.energy, ability.before.player.energy, 'Queued request does not spend energy');
  assert.equal(ability.queued.statuses[1].remaining, 0, 'Queued request does not start cooldown');
  assert(ability.after.statuses[1].remaining > 0, 'Skill executes after recovery');
  assert(ability.after.state.buff.includes('Barrier'), 'The queued defensive ability actually applies its effect');
  assert.equal(ability.after.player.combo, 0, 'Queued skill executes before held automatic basic attack');
  assert.equal(ability.after.pending, null);
  pass('Buffered skill takes priority over held attack and spends resources only on execution');

  const replacement = await page.evaluate(() => {
    __wcRPG.setup(0); __wcRPG.action('skill', 0);
    __wcRPG.action('skill', 1); __wcRPG.action('skill', 2);
    const queued = __wcRPG.snapshot(), after = __wcRPG.advance(.4);
    return {queued, after};
  });
  assert.equal(replacement.queued.pending?.slot, 2);
  assert.equal(replacement.after.statuses[1].remaining, 0);
  assert(replacement.after.statuses[2].remaining > 0);
  assert.equal(replacement.after.pending, null);
  const unavailable = await page.evaluate(() => {
    __wcRPG.setup(0); __wcRPG.action('skill', 0);
    const cooldown = __wcRPG.action('skill', 0).snapshot;
    __wcRPG.configure({energy:0});
    return {cooldown, energy:__wcRPG.action('skill', 1).snapshot};
  });
  assert.equal(unavailable.cooldown.pending, null, 'A cooling-down skill is not queued');
  assert.equal(unavailable.energy.pending, null, 'An unaffordable skill is not queued');
  pass('Only one valid action is buffered; cooldown and energy denials remain enforced');

  const ultimate = await page.evaluate(() => {
    __wcRPG.setup(0); __wcRPG.configure({charge:100});
    __wcRPG.action('skill', 0);
    const queued = __wcRPG.action('ultimate').snapshot, after = __wcRPG.advance(.4);
    return {queued, after};
  });
  assert.equal(ultimate.queued.pending?.kind, 'ultimate');
  assert.equal(ultimate.queued.state.charge, 100);
  assert.equal(ultimate.after.state.charge, 0);
  assert.equal(ultimate.after.pending, null);
  pass('Ultimate input survives recovery and consumes charge when it executes');

  for (const [hero, stickX] of [[3, 1], [4, 1], [3, .05], [4, .05]]) {
    const result = await page.evaluate(({hero, stickX}) => {
      __wcRPG.setup(hero);
      __wcRPG.configure({input:[stickX,0], enemyPositions:[{x:-80,y:60},{x:-130,y:60},{x:-170,y:60},{x:-210,y:60}]});
      const dodge = __wcRPG.action('dash').snapshot;
      const queued = __wcRPG.action('skill', 0).snapshot;
      const after = __wcRPG.advance(.42);
      return {dodge, queued, after};
    }, {hero, stickX});
    assert(result.after.player.x > 20, 'Rightward input must travel away from enemies on the left');
    assert(result.dodge.player.dx > 0);
    assert.equal(result.queued.pending?.kind, 'skill');
    assert(result.after.statuses[0].remaining > 0, 'Skill requested during a dodge executes afterward');
  }
  pass('Nightglass and Silkshift respect full/light analog dodge direction and retain post-dodge skill input');

  const aim = await page.evaluate(() => {
    __wcRPG.setup(3);
    __wcRPG.configure({input:[1,0], enemyPositions:[{x:-40,y:60},{x:150,y:60},{x:190,y:60},{x:230,y:60}]});
    const first = __wcRPG.action('attack').snapshot, next = __wcRPG.advance(.01);
    __wcRPG.setup(1);
    __wcRPG.configure({input:[1,0], enemyPositions:[{x:-40,y:60},{x:100,y:60},{x:160,y:60},{x:220,y:60}]});
    const before = __wcRPG.snapshot(), lance = __wcRPG.action('skill', 0).snapshot;
    return {first, next, before, lance};
  });
  assert(aim.first.player.dx > 0 && aim.next.player.dx > 0, 'Attacking does not overwrite movement intent');
  assert(aim.first.player.wcAimX < 0 && aim.next.player.wcAimX < 0, 'The attack keeps a stable short visual-facing latch');
  assert(aim.next.player.wcAimUntil > aim.next.time);
  assert.equal(aim.lance.enemies[0].hp, aim.before.enemies[0].hp, 'Directional beam should not choose closer enemy behind the input');
  assert(aim.lance.enemies[1].hp < aim.before.enemies[1].hp);
  pass('Attack facing remains stable while moving; offensive aiming favors the requested direction');

  const shield = await page.evaluate(() => {
    __wcRPG.setup(5); __wcRPG.action('skill', 1);
    const before = __wcRPG.snapshot(), after = __wcRPG.hit(10);
    __wcRPG.setup(5); __wcRPG.action('skill', 1); __wcRPG.configure({guard:true, charge:0});
    const blockedBefore = __wcRPG.snapshot(), blockedAfter = __wcRPG.hit(10);
    __wcRPG.setup(5); const damaged = __wcRPG.hit(10);
    return {before, after, blockedBefore, blockedAfter, damaged};
  });
  assert.equal(shield.after.player.hp, shield.before.player.hp);
  assert.equal(shield.after.feedback.redParticles, shield.before.feedback.redParticles);
  assert.equal(shield.after.feedback.shake, shield.before.feedback.shake);
  assert.equal(shield.after.feedback.hurtUntil, 0);
  assert(shield.after.player.inv > 0, 'Absorbed hits preserve invulnerability timing');
  assert.equal(shield.blockedAfter.player.energy, shield.blockedBefore.player.energy - 8);
  assert.equal(shield.blockedAfter.state.charge, 4, 'Aegis block still gains ultimate charge');
  assert.equal(shield.blockedAfter.player.hp, shield.blockedBefore.player.hp);
  assert(shield.damaged.feedback.hurtUntil > shield.damaged.time, 'Actual HP damage still produces hurt feedback');
  pass('Barrier absorbs use shield feedback while retaining block cost, charge and invulnerability');

  const beforePause = await page.evaluate(() => {
    __wcRPG.setup(0); __wcRPG.action('attack'); __wcRPG.advance(.1); __wcRPG.action('attack');
    // The deterministic action helper freezes simulation; return this prepared scene
    // to active play before using the real Pause control, without closing a menu.
    return __wcRPG.configure({running:true});
  });
  assert.equal(beforePause.paused,false);
  assert.equal(beforePause.pending?.kind,'attack','Pause scenario starts with a real queued follow-up');
  await page.locator('#pause').click();
  const afterPause = await page.evaluate(() => __wcRPG.snapshot());
  assert.equal(afterPause.paused,true,'Pause opens from active gameplay');
  assert.equal(afterPause.pending, null, 'Opening pause clears buffered input');
  await page.locator('#resume').click();
  const cancellation = await page.evaluate(() => {
    __wcRPG.setup(0); __wcRPG.action('skill', 0); __wcRPG.action('skill', 1);
    __wcRPG.switch(1); __wcRPG.switch(0); const switched = __wcRPG.advance(.4);
    __wcRPG.setup(0); __wcRPG.action('skill', 0); __wcRPG.action('skill', 1);
    const died = __wcRPG.hit(10000), reset = __wcRPG.setup(0);
    return {switched, died, reset};
  });
  assert.equal(cancellation.switched.pending, null);
  assert.equal(cancellation.switched.statuses[1].remaining, 0);
  assert.equal(cancellation.died.pending, null);
  assert.equal(cancellation.reset.pending, null);
  pass('Pause, death, scene reset and hero switching discard stale buffered commands');

  const training = await page.evaluate(() => {__wcRPG.training(); return __wcRPG.advance(0);});
  assert(Math.hypot(training.player.x + 420, training.player.y) > 50, 'Practice spawn is clear of the station console');
  assert.equal(training.enemies.length, 3);
  assert(training.enemies.every(e => e.training));
  assert(training.course.active&&training.course.drones===3,'Existing Train opens the shared movement course');
  assert(Math.hypot(training.player.x-training.course.spawn.x,training.player.y-training.course.spawn.y)<1,'Every hero starts at the same course marker');
  pass('Practice starts on the shared traversal course with three training drones');
};
