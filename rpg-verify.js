// Available only in explicitly requested verification sessions. Normal play has no test API.
if (new URLSearchParams(location.search).has('verify')) {
  const wcTestSnapshot = () => ({
    version: document.documentElement.dataset.gameVersion,
    hero: save.hero, name: hero().name, paused, stage, phase, time, carrying:!!p.carry,
    player: JSON.parse(JSON.stringify(p, (k, v) => k === 'carry' ? null : v)),
    enemies: enemies.map(e => ({...e})),
    state: WC.getState(), progress: WC.getProgress(save.hero),
    statuses: [0, 1, 2].map(slot => WC.skillStatus(slot)),
    pending: WC.getPending?.() || null,
    movement: WC.movement?.snapshot(), combat: WC.combat?.snapshot(), course: WC.movement?.routeSnapshot(),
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
    freezeClock: value => WC.input.freezeSimulation(value),
    interaction: () => WC.contextInteraction(),
    configure(options={}) {
      if(options.input){keys={};joy.x=Number(options.input[0])||0;joy.y=Number(options.input[1])||0;}
      if(options.enemyPositions)options.enemyPositions.forEach((point,index)=>{if(enemies[index]){enemies[index].x=point.x;enemies[index].y=point.y;}});
      if(Number.isFinite(options.energy))p.energy=options.energy;
      if(Number.isFinite(options.charge))WC.runtime[save.hero].charge=options.charge;
      if(typeof options.guard==='boolean')wcTestRun(()=>setGuard(options.guard));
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
      }else if(kind==='briefing'){
        p.x=0;p.y=-45;building={name:'Low command hologram',height:30};
      }else if(kind==='hubSouth'){
        p.x=0;p.y=600;building=buildings.find(item=>item.stationWall&&item.y===632&&item.w>1000);
      }else throw Error('Unknown camera scene');
      enemies=[];p.jumpHeight=Number(options.lift)||0;p.flight=save.hero===1&&p.jumpHeight>0?1:0;p.vJump=0;p.rigJumpStart=time;
      p.rigAction=null;p.rigUntil=0;p.dx=Number(options.dx)||0;p.dy=Number.isFinite(options.dy)?options.dy:-1;cam.x=p.x;cam.y=p.y;shake=0;
      paused=true;pausedRender=false;WC.updateHUD(true);draw();
      return {game:wcTestSnapshot(),building:{...building},walkable:!collide(p.x,p.y,18)};
    },
    routeSetup(i,part='sprint') {
      WC.switchHero(i);WC.training();WC.input.clear();
      const course=WC.movement.routeSnapshot();
      const points={sprint:course.spawn,reversal:course.reversal,ledge:{x:course.ledge.x+course.ledge.w/2,y:course.ledge.y+course.ledge.d+30},gap:course.gapTakeoff,vertical:{x:course.zipLedges[0].x-58,y:course.zipLedges[0].y+course.zipLedges[0].d/2},encounter:{x:course.encounter.x-60,y:course.encounter.y},heavy:{x:course.heavy.x-45,y:course.heavy.y},bypass:{x:course.bypass.x,y:course.gapTakeoff.y}};
      const point=points[part];if(!point)throw Error('Unknown route section '+part);
      WC.movement.placeForVerification(point);
      p.energy=100;p.hp=hero().hp;WC.runtime[save.hero].charge=100;
      p.dx=0;p.dy=-1;cam.x=p.x;cam.y=p.y;shake=0;
      paused=false;pausedRender=false;last=performance.now();WC.updateHUD(true);draw();
      return wcTestSnapshot();
    },
    campaignReachability(i,heroIndex){
      hub();WC.switchHero(heroIndex);stage=i;phase='verification';resetPlayer();makeMap(false);enemies=[];collected=[];WC.input.clear();
      p.jumpHeight=0;p.flight=0;const startPoint={x:p.x,y:p.y},site=routeSite();
      const targets=[{name:'objective',x:site.x,y:site.y,radius:68},{name:'relay',x:0,y:-180,radius:75},{name:'boss',x:0,y:-230,radius:80}];
      const step=20,limit=Math.floor((area-20)/step),queue=[{x:Math.round(p.x/step),y:Math.round(p.y/step)}],visited=new Set(),reachable=[];
      const key=(x,y)=>x+','+y;visited.add(key(queue[0].x,queue[0].y));
      for(let n=0;n<queue.length;n++){
        const at=queue[n];
        for(const target of targets)if(!reachable.includes(target.name)&&Math.hypot(at.x*step-target.x,at.y*step-target.y)<target.radius)reachable.push(target.name);
        if(reachable.length===targets.length)break;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=at.x+dx,y=at.y+dy,id=key(x,y);if(Math.abs(x)>limit||Math.abs(y)>limit||visited.has(id))continue;
          let clear=true;for(let part=1;part<=4;part++){const px=(at.x+dx*part/4)*step,py=(at.y+dy*part/4)*step;if(collide(px,py,17)){clear=false;break;}}
          if(clear){visited.add(id);queue.push({x,y});}
        }
      }
      paused=true;pausedRender=false;
      return {hero:hero().name,chapter:i+1,start:startPoint,site:{...site},targets:targets.map(t=>t.name),reachable,groundCells:visited.size,save:{...save}};
    },
    progress: i => WC.getProgress(i),
    setup(i, options = {}) {
      hub(); WC.switchHero(i); close();
      p.x = 0; p.y = 60; p.dx = 1; p.dy = 0; p.hp = hero().hp; p.energy = 100;
      p.attack = p.dash = p.inv = 0; p.flight = 0; p.jumpHeight = 0;
      p.moveX = p.moveY = 0; keys = {}; joy.x = joy.y = 0; attacking = guarding = false;
      // Boss appearance and HUD read their chapter metadata. A boss fixture must
      // use a real chapter even when its targets are disposable training actors.
      if (options.mission || options.boss) { stage = 0; phase = 'verification'; }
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
        else if(kind === 'guard') result=setGuard(!!slot);
        else if(kind === 'jumpPress') result=WC.movement.jumpPress();
        else if(kind === 'jumpRelease') result=WC.movement.jumpRelease();
        else if(kind === 'interact') result=interact();
        else throw Error('Unknown verification action');
        return {result, snapshot:wcTestSnapshot()};
      });
    },
    advance(seconds) {
      return wcTestRun(() => {for(let t=0;t<seconds;t+=1/60) update(Math.min(1/60,seconds-t));return wcTestSnapshot();});
    },
    hit(amount=20) {return wcTestRun(()=>{p.inv=0;damagePlayer(amount,.2);return wcTestSnapshot();});},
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
