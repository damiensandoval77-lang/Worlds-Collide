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
  function wcShipSnapshot() {
    if(!WC.spaceship)throw Error('Spaceship module is unavailable');
    return {...WC.spaceship.snapshot(),cameraPoints:WC.spaceship.cameraPoints(),
      visualCases:WC.spaceship.visualCases?.()||[],camera:WC.stationCamera?.snapshot()||null,
      game:wcTestSnapshot(),claims:[...hubClaims],insideHull:WC.spaceship.contains(p.x,p.y,17),
      deckStorage:localStorage.getItem('wcZenithDeckV1'),
      storage:{campaign:localStorage.getItem('worlds-collide-v1'),mastery:localStorage.getItem(WC.storageKey),
        claims:localStorage.getItem(hubClaimsKey),checkpoint:localStorage.getItem(checkpointKey)}};
  }
  function wcShipSelectDeck(deckID) {
    if(!deckID||WC.spaceship.deck().id===deckID)return;
    WC.spaceship.setDeckForVerification(deckID);
    if(WC.spaceship.deck().id!==deckID)throw Error('Unknown spaceship verification deck '+deckID);
    say(WC.spaceship.deck().label+' · '+WC.spaceship.roomAt().name,2.2);
  }
  function wcShipPlace(point) {
    if(!WC.spaceship?.active())throw Error('Ship placement requires the active spaceship hub');
    if(point?.deck)wcShipSelectDeck(point.deck);
    if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||!WC.spaceship.contains(point.x,point.y,17))throw Error('Invalid ship verification position');
    WC.input.clear();WC.movement.placeForVerification(point);
    p.hp=hero().hp;p.energy=100;p.inv=0;p.rigAction=null;p.rigUntil=0;
    p.dx=Number.isFinite(point.dx)?point.dx:0;p.dy=Number.isFinite(point.dy)?point.dy:-1;
    cam.x=p.x;cam.y=p.y;shake=0;paused=false;pausedRender=false;last=performance.now();
    WC.updateHUD(true);draw();return wcShipSnapshot();
  }
  function wcShipSetup(heroIndex,scene='spawn') {
    hub();WC.switchHero(heroIndex);close();WC.input.clear();
    const points=WC.spaceship.cameraPoints();
    if(typeof scene==='string'&&scene!=='spawn'&&!points[scene])throw Error('Unknown spaceship verification scene '+scene);
    let point=typeof scene==='object'?scene:scene==='spawn'?null:points[scene];
    if(point?.caseId){point=WC.spaceship.visualCases().find(item=>item.id===point.caseId&&(!point.deck||item.deck===point.deck));if(!point)throw Error('Unknown spaceship visual case '+scene.caseId);}
    wcShipSelectDeck(point?.deck||'operations');
    if(!point||point.scene==='spawn'||(!Number.isFinite(point.x)&&point.deck&&!point.caseId))point=WC.spaceship.snapshot().spawn;
    if(!point)throw Error('Unknown spaceship verification scene '+scene);
    return wcShipPlace(point);
  }
  function wcShipReachability(heroIndex,deckID='operations') {
    const ship=wcShipSetup(heroIndex,{deck:deckID,scene:'spawn'}),start=ship.spawn,grid=20,planningRadius=20;
    const targets=[...ship.stations.map(a=>({id:'station:'+a.id,name:a.name,x:a.x,y:a.y,radius:64})),
      ...ship.portals.map(a=>({id:'portal:'+a.i,name:missions[a.i].title,x:a.x,y:a.y,radius:60})),
      ...(ship.lifts||[]).map(a=>({id:'lift:'+a.id,name:a.name||a.label||a.id,x:a.approach?.x??a.x,y:a.approach?.y??a.y,radius:24})),
      ...ship.rooms.map(a=>{const point=a.waypoints[a.waypoints.length-1];return {id:'room:'+a.id,name:a.name,x:point[0],y:point[1],radius:38};})];
    const nodes=[{x:start.x,y:start.y,parent:-1}],seen=new Set([start.x+','+start.y]),found=new Map();
    // The real character radius is 17. Reserve the hardware driver's two-unit
    // stopping tolerance plus one unit so a route cannot merely graze a post.
    const clear=(x,y)=>WC.spaceship.contains(x,y,planningRadius)&&!collide(x,y,planningRadius)&&WC.movement.clearPathAt(x,y,0,planningRadius);
    if(!clear(start.x,start.y))throw Error('Ship spawn is not walkable');
    for(let n=0;n<nodes.length;n++){
      const at=nodes[n];
      for(const target of targets)if(!found.has(target.id)&&Math.hypot(at.x-target.x,at.y-target.y)<target.radius)found.set(target.id,n);
      if(found.size===targets.length)break;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const x=at.x+dx*grid,y=at.y+dy*grid,key=x+','+y;if(seen.has(key))continue;
        let allowed=true;for(let step=1;step<=4;step++)if(!clear(at.x+dx*grid*step/4,at.y+dy*grid*step/4)){allowed=false;break;}
        if(allowed){seen.add(key);nodes.push({x,y,parent:n});}
      }
      if(nodes.length>30000)throw Error('Ship reachability exceeded the bounded hull');
    }
    const paths=targets.filter(target=>found.has(target.id)).map(target=>{
      const raw=[];for(let n=found.get(target.id);n>=0;n=nodes[n].parent)raw.push({x:nodes[n].x,y:nodes[n].y});raw.reverse();
      const points=[];
      for(let n=0;n<raw.length;n++)if(n===0||n===raw.length-1||
        (raw[n].x-raw[n-1].x)!==(raw[n+1].x-raw[n].x)||(raw[n].y-raw[n-1].y)!==(raw[n+1].y-raw[n].y))points.push(raw[n]);
      return {...target,points,distance:(raw.length-1)*grid,approach:raw[raw.length-1]};
    });
    paused=true;pausedRender=false;
    return {hero:hero().name,deck:ship.deck,planningRadius,targets:targets.map(t=>t.id),reachable:[...found.keys()],paths,groundCells:seen.size,ship:wcShipSnapshot()};
  }
  window.__wcRPG = {
    snapshot: wcTestSnapshot,
    kits: () => JSON.parse(JSON.stringify(WC.kits)),
    art: () => ({catalog: WC.art.catalog(), status: WC.art.status()}),
    loadArt: hero => WC.art.load(hero),
    input: () => WC.input.snapshot(),
    controls: () => WC.controls?.snapshot()||null,
    freezeClock: value => WC.input.freezeSimulation(value),
    interaction: () => WC.contextInteraction(),
    shipSnapshot:wcShipSnapshot,shipSetup:wcShipSetup,shipPlace:wcShipPlace,shipReachability:wcShipReachability,
    shipActivities:()=>WC.shipActivityVerification.snapshot(),
    shipActivityAnchors:()=>WC.shipActivityVerification.anchors(),
    shipActivityVisibility:()=>WC.shipActivityVerification.visible(),
    shipCanonicalInteraction:()=>WC.shipActivityVerification.canonical(),
    shipServiceDiagnostic:()=>WC.shipActivityVerification.serviceSnapshot(),
    shipServiceAnchor:()=>WC.shipActivityVerification.serviceAnchor(),
    shipServiceVisible:()=>WC.shipActivityVerification.serviceVisible(),
    shipContains:(x,y,r=17)=>WC.spaceship.contains(x,y,r),
    shipScreenInput:(x,y)=>WC.stationCamera.screenInput(x,y),
    shipCamera:()=>({camera:WC.stationCamera?.snapshot()||null,geometry:JSON.parse(JSON.stringify(WC.spaceship.cameraGeometry()))}),
    cameraControl:()=>WC.cameraControl?.snapshot()||null,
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
      const station=hubSites.find(item=>item.action==='roster');
      wcShipSelectDeck(station.deck);
      const spawn=WC.spaceship.snapshot().spawn;
      p.x=near?station.x+45:spawn.x;p.y=near?station.y+40:spawn.y;
      cam.x=p.x;cam.y=p.y;paused=true;pausedRender=false;WC.updateHUD(true);draw();
      return WC.contextInteraction();
    },
    context(kind) {
      hub();close();WC.input.clear();p.carry=null;
      const station=hubSites.find(item=>item.action==='roster');
      wcShipSelectDeck(station.deck);
      const spawn=WC.spaceship.snapshot().spawn;
      p.x=kind==='station'?station.x+45:spawn.x;p.y=kind==='station'?station.y+40:spawn.y;
      cam.x=p.x;cam.y=p.y;paused=false;pausedRender=false;WC.updateHUD(true);draw();
      return WC.contextInteraction();
    },
    cameraScene(kind,options={}) {
      hub();WC.switchHero(options.hero||0);close();WC.input.clear();
      let building=null,reference=null;
      if(kind==='mission'){
        stage=0;phase='verification';makeMap(false);
        building=buildings.find(item=>!item.landmark&&item.h>=120&&item.y-26>-area+30&&!collide(item.x+item.w/2,item.y-26,18));
        if(!building)throw Error('No real mission building has a walkable camera-occlusion fixture');
        p.x=building.x+building.w/2;p.y=building.y-26;
      }else if(kind==='briefing'){
        reference=WC.spaceship.cameraPoints().briefing;wcShipSelectDeck(reference.deck);p.x=reference.x;p.y=reference.y;
      }else if(kind==='hubSouth'){
        reference=WC.spaceship.cameraPoints().boundary;wcShipSelectDeck(reference.deck);p.x=reference.x;p.y=reference.y;
        building=buildings.filter(item=>item.stationWall&&p.x>=item.x-18&&p.x<=item.x+item.w+18&&item.y>p.y).sort((a,b)=>a.y-b.y)[0]||null;
      }else throw Error('Unknown camera scene');
      enemies=[];p.jumpHeight=Number(options.lift)||0;p.flight=save.hero===1&&p.jumpHeight>0?1:0;p.vJump=0;p.rigJumpStart=time;
      p.rigAction=null;p.rigUntil=0;p.dx=Number(options.dx)||0;p.dy=Number.isFinite(options.dy)?options.dy:-1;cam.x=p.x;cam.y=p.y;shake=0;
      paused=true;pausedRender=false;WC.updateHUD(true);draw();
      return {game:wcTestSnapshot(),building:building?{...building}:null,reference,
        insideHull:stage<0?WC.spaceship.contains(p.x,p.y,18):null,walkable:!collide(p.x,p.y,18)};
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
    performanceScene:()=>({stage,buildingCount:buildings.length,camera:{x:cam.x,y:cam.y},
      props:props.map((a,index)=>({index,x:a.x,y:a.y,hp:a.hp,type:a.type,color:a.color})),
      visibleProps:props.map((a,index)=>({a,index})).filter(({a})=>Math.hypot(a.x-cam.x,a.y-cam.y)<670).map(({index})=>index),
      pickups:collected.length}),
    setup(i, options = {}) {
      hub(); WC.switchHero(i); close();
      // Combat fixtures use the real open practice lane, not the ship's new
      // bulkheads. Performance/boss fixtures keep an actual chapter map.
      if(options.mission||options.boss){stage=0;phase='verification';makeMap(false);}
      else WC.movement.trainingRoute();
      if(options.performance){
        if(!options.mission)throw Error('Performance verification requires the actual mission map');
        // Keep representative mission objects inside a stable camera envelope.
        // A newly visible distant prop legitimately builds once; that is not a
        // cache-reuse failure. The moving benchmark must hold visibility fixed.
        const positions=[];
        for(const y of [-180,240])for(let x=-250;x<=250;x+=50)positions.push({x,y});
        positions.push({x:-250,y:60},{x:250,y:60});
        if(props.length<positions.length)throw Error('Mission lacks the required 24 performance props');
        props=props.slice(0,positions.length).map((a,index)=>({...a,...positions[index]}));
        collected=[];
      }
      WC.reset();
      p.x = 0; p.y = 60; p.dx = 1; p.dy = 0; p.hp = hero().hp; p.energy = 100;
      p.attack = p.dash = p.inv = 0; p.flight = 0; p.jumpHeight = 0;
      p.moveX = p.moveY = 0; keys = {}; joy.x = joy.y = 0; attacking = guarding = false;
      // Boss appearance and HUD now have valid chapter metadata; boss targets
      // remain disposable unless the caller explicitly requests mission XP.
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
    refreshHUD() {WC.updateHUD(true);return wcTestSnapshot();},
    finisher() {
      const swing=WC.combat.presentationState(),angles=new Float32Array(57),enabled=WC.finisherPreviewEnabled!==false;
      const flags=WC.finisherPresentation?.sampleInto(enabled?swing:null,time,angles)||0;
      return {swing:swing?{...swing,aim:{...swing.aim}}:null,flags,angles:Array.from(angles),time,enabled};
    },
    finisherPreview(enabled) {
      if(typeof enabled!=='boolean')throw Error('Finisher preview expects a boolean.');
      WC.finisherPreviewEnabled=enabled;pausedRender=false;return this.finisher();
    },
    render() {draw();return wcTestSnapshot();}
  };
}
