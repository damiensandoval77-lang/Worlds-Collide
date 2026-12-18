// Available only in explicitly requested verification sessions. Normal play has no test API.
if (new URLSearchParams(location.search).has('verify')) {
  const wcTestSnapshot = () => ({
    version: document.documentElement.dataset.gameVersion,
    hero: save.hero, name: hero().name, paused, stage, phase, time,
    player: JSON.parse(JSON.stringify(p, (k, v) => k === 'carry' ? null : v)),
    enemies: enemies.map(e => ({...e})),
    state: WC.getState(), progress: WC.getProgress(save.hero),
    statuses: [0, 1, 2].map(slot => WC.skillStatus(slot)),
    pending: WC.getPending?.() || null,
    feedback: {shake,redParticles:particles.filter(effect=>effect.color==='#ff6969').length,hurtUntil:p.wcHurtUntil||0},
    campaign: {...save}, effects: {rings:rings.length, beams:beams.length, particles:particles.length},
    gameError: document.documentElement.dataset.rigGlError || null
  });
  function wcTestRun(fn) {
    paused = false;
    try { return fn(); } finally { paused = true; pausedRender = false; }
  }
  window.__wcRPG = {
    snapshot: wcTestSnapshot,
    kits: () => JSON.parse(JSON.stringify(WC.kits)),
    art: () => ({catalog: WC.art.catalog(), status: WC.art.status()}),
    loadArt: hero => WC.art.load(hero),
    input: () => WC.input.snapshot(),
    interaction: () => WC.contextInteraction(),
    configure(options={}) {
      if(options.input){keys={};joy.x=Number(options.input[0])||0;joy.y=Number(options.input[1])||0;}
      if(options.enemyPositions)options.enemyPositions.forEach((point,index)=>{if(enemies[index]){enemies[index].x=point.x;enemies[index].y=point.y;}});
      if(Number.isFinite(options.energy))p.energy=options.energy;
      if(Number.isFinite(options.charge))WC.runtime[save.hero].charge=options.charge;
      if(typeof options.guard==='boolean')guarding=options.guard;
      if(typeof options.heldAttack==='boolean')attacking=options.heldAttack;
      if(typeof options.running==='boolean'){paused=!options.running;pausedRender=false;last=performance.now();}
      return wcTestSnapshot();
    },
    placeInteraction(near=true) {
      hub();close();WC.input.clear();
      const station=hubSites.find(item=>!item.requires)||hubSites[0];
      p.x=near?station.x+45:0;p.y=near?station.y+40:600;
      cam.x=p.x;cam.y=p.y;paused=true;pausedRender=false;WC.updateHUD(true);draw();
      return WC.contextInteraction();
    },
    context(kind) {
      hub();close();WC.input.clear();p.carry=null;
      const station=hubSites.find(item=>item.action==='roster');
      p.x=kind==='station'?station.x+45:0;p.y=kind==='station'?station.y+40:600;
      cam.x=p.x;cam.y=p.y;paused=false;pausedRender=false;WC.updateHUD(true);draw();
      return WC.contextInteraction();
    },
    cameraScene(kind,options={}) {
      hub();WC.switchHero(options.hero||0);close();WC.input.clear();
      let building=null;
      if(kind==='mission'){
        stage=0;phase='verification';makeMap(false);
        building=buildings.find(item=>!item.landmark&&item.h>=120&&item.y-26>-area+30&&!collide(item.x+item.w/2,item.y-26,18));
        if(!building)throw Error('No real mission building has a walkable camera-occlusion fixture');
        p.x=building.x+building.w/2;p.y=building.y-26;
      }else if(kind==='hubSouth'){
        p.x=0;p.y=600;building=buildings.find(item=>item.stationWall&&item.y===632&&item.w>1000);
      }else throw Error('Unknown camera scene');
      enemies=[];p.jumpHeight=Number(options.lift)||0;p.flight=save.hero===1&&p.jumpHeight>0?1:0;p.vJump=0;p.rigJumpStart=time;
      p.rigAction=null;p.rigUntil=0;p.dx=0;p.dy=-1;cam.x=p.x;cam.y=p.y;shake=0;
      paused=true;pausedRender=false;WC.updateHUD(true);draw();
      return {game:wcTestSnapshot(),building:{...building},walkable:!collide(p.x,p.y,18)};
    },
    progress: i => WC.getProgress(i),
    setup(i, options = {}) {
      hub(); WC.switchHero(i); close();
      p.x = 0; p.y = 60; p.dx = 1; p.dy = 0; p.hp = hero().hp; p.energy = 100;
      p.attack = p.dash = p.inv = 0; p.flight = 0; p.jumpHeight = 0;
      p.moveX = p.moveY = 0; keys = {}; joy.x = joy.y = 0; attacking = guarding = false;
      if (options.mission) { stage = 0; phase = 'verification'; }
      enemies = [45, 85, 130, 190].map((d, n) => ({
        x:d, y:60+(n%2)*12, hp:options.hp || 10000, max:options.hp || 10000,
        boss:!!options.boss, color:'#a0b6c7', face:-1, stun:0, hit:0, cool:100,
        step:0, wind:0, kind:'melee', attackCount:0, charge:0, tx:d, ty:60,
        training:!options.mission
      }));
      if (options.wall) buildings.push({x:15,y:0,w:14,d:160,h:65,c:0,lit:0});
      cam.x=p.x;cam.y=p.y; paused=true; pausedRender=false;
      return wcTestSnapshot();
    },
    action(kind, slot=0) {
      return wcTestRun(() => {
        let result;
        if(kind === 'skill') result=WC.cast(slot);
        else if(kind === 'ultimate') result=WC.ultimate();
        else if(kind === 'attack') result=attack();
        else if(kind === 'dash') result=dash();
        else if(kind === 'jump') result=jump();
        else throw Error('Unknown verification action');
        return {result, snapshot:wcTestSnapshot()};
      });
    },
    advance(seconds) {
      return wcTestRun(() => {for(let t=0;t<seconds;t+=.05) update(Math.min(.05,seconds-t));return wcTestSnapshot();});
    },
    hit(amount=20) {return wcTestRun(()=>{p.inv=0;p.jumpHeight=0;damagePlayer(amount,.2);return wcTestSnapshot();});},
    defeatOne() {return wcTestRun(()=>{const e=enemies.find(e=>e.hp>0);if(e)hurt(e,e.hp+1,0);return wcTestSnapshot();});},
    switch(i) {WC.switchHero(i);return wcTestSnapshot();},
    unlock(i,id) {return WC.unlock(i,id);},
    respec(i) {return WC.respec(i);},
    equip(i,slot,id) {return WC.equip(i,slot,id);},
    resume() {close();},
    training() {WC.training();},
    render() {draw();return wcTestSnapshot();}
  };
}
