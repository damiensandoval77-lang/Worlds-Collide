/* Query-only active Chapter 0 campaign fixtures. Never used by normal play. */
if(new URLSearchParams(location.search).has('verify')){
 (()=>{
  'use strict';
  let fixtureWorld=null,originalRoster=[],blocker=null,latchedActor=null,frames=[];
  const positions={melee:[[40,0],[28,28],[-36,10]],ranged:[[100,-60],[-120,-50],[100,80]],brute:[[70,-30],[-65,30],[-55,60]]};
  const storage=()=>Object.fromEntries(Object.keys(localStorage).sort().map(key=>[key,localStorage.getItem(key)]));
  const snapshot=()=>({game:window.__wcRPG.snapshot(),turns:WC.enemyTurns.snapshot(),storage:storage(),frames:frames.map(f=>({...f,windActors:[...f.windActors],attackCounts:[...f.attackCounts]})),
   fixture:{worldUnchanged:fixtureWorld===buildings,practice:WC.movement.isTraining(),geometryCount:buildings.length,
    originalCount:originalRoster.length,actorOrder:enemies.map(e=>originalRoster.indexOf(e)),
    expectedCount:phase==='fight2'?Math.max(2,Math.floor(missions[0].count/2)):Math.ceil(missions[0].count/2),
    playerWalkable:!collide(p.x,p.y,17),actorWalkable:enemies.map(e=>!collide(e.x,e.y,20)),blocker:!!blocker}});
  function run(fn){paused=false;try{return fn();}finally{paused=true;pausedRender=false;}}
  function render(){WC.updateHUD(true);pausedRender=false;draw();return snapshot();}
  function setup(options={}){
   const selected=Number.isInteger(options.hero)?options.hero:0;
   if(selected<0||selected>=6)throw Error('Unknown campaign fixture hero.');
   if(options.phase&&!['fight','fight2'].includes(options.phase))throw Error('Fixture requires an ordinary campaign wave.');
   WC.input.freezeSimulation(true);hub();WC.switchHero(selected);start(0);WC.input.clear();
   if(options.phase==='fight2'){phase='fight2';saveCheckpoint();if(!restoreCheckpoint())throw Error('Actual fight2 checkpoint restore failed.');}
   WC.enemyTurns.preview(options.coordinated!==false);
   p.x=0;p.y=60;p.dx=1;p.dy=0;p.moveX=p.moveY=0;keys={};joy.x=joy.y=0;attacking=guarding=false;
   enemies.forEach((e,index)=>{
    const kind=options.roles?.[index]||e.kind;if(!positions[kind])throw Error('Unknown ordinary fixture role.');
    const offset=positions[kind][index%3];e.kind=kind;e.x=p.x+offset[0];e.y=p.y+offset[1];e.tx=e.x;e.ty=e.y;e.cool=0;
    if(collide(e.x,e.y,20)||!lineClear(e,p))throw Error('Active campaign fixture position is blocked by the real map.');
   });
   fixtureWorld=buildings;originalRoster=enemies.slice();blocker=null;latchedActor=null;frames=[];
   cam.x=p.x;cam.y=p.y;shake=0;paused=true;pausedRender=false;
   const s=render();if(s.fixture.practice||s.game.stage!==0||!['fight','fight2'].includes(s.game.phase))throw Error('Enemy fixture entered the wrong loop.');
   return s;
  }
  function step(seconds){
   if(!Number.isFinite(seconds)||seconds<0||seconds>30)throw Error('Campaign fixture step must be 0–30 seconds.');
   run(()=>{let remaining=seconds;while(remaining>1e-9){const dt=Math.min(1/60,remaining);update(dt);remaining-=dt;
    frames.push({time,stage,phase,windActors:enemies.map((e,index)=>e.hp>0&&!e.boss&&!e.training&&e.wind>0?index:-1).filter(index=>index>=0),attackCounts:enemies.map(e=>e.attackCount),hp:p.hp,beams:beams.length});if(frames.length>2048)frames.shift();
    if(p.hp<=0||cleared)break;}});
   return snapshot();
  }
  function actorAt(index){const e=enemies[index];if(!e)throw Error('Missing campaign actor '+index);return e;}
  const api={setup,step,snapshot,render,storage,
   placePlayer(x,y){if(!Number.isFinite(x)||!Number.isFinite(y)||collide(x,y,17))throw Error('Player placement must be walkable.');p.x=x;p.y=y;p.moveX=p.moveY=0;WC.input.clear();return snapshot();},
   stun(index,seconds=.6){if(!Number.isFinite(seconds)||seconds<=0)throw Error('Positive stun required.');actorAt(index).stun=seconds;return snapshot();},
   root(index,seconds=3){WC._.bind(actorAt(index),seconds);return snapshot();},
   defeat(index){run(()=>{const e=actorAt(index);hurt(e,e.hp+1,0);});return snapshot();},
   defeatPlayer(){run(()=>{p.inv=0;damagePlayer(1000000,.55);update(1/60);});return snapshot();},
   obstruct(index){
    const e=actorAt(index);if(blocker)throw Error('Only one fixture obstruction is supported.');
    blocker={x:(e.x+p.x)/2-13,y:(e.y+p.y)/2-13,w:26,d:26,h:70,c:.2,lit:0,enemyTurnFixture:true};buildings.push(blocker);
    if(lineClear(e,p))throw Error('Fixture obstruction must block the real sight test.');return snapshot();
   },
   clearObstruction(){if(blocker){const index=buildings.indexOf(blocker);if(index>=0)buildings.splice(index,1);blocker=null;}return snapshot();},
   checkpoint(){if(phase!=='fight2')throw Error('Checkpoint fixture requires fight2.');saveCheckpoint();const before=storage();if(!restoreCheckpoint())throw Error('Checkpoint restoration failed.');paused=true;return {before,after:snapshot()};},
   hub(){hub();close();paused=true;return snapshot();},
   restart(){start(0);paused=true;return snapshot();},
   latchContact(index){latchedActor=actorAt(index);WC.enemyTurns.beforeContact(latchedActor,latchedActor.mode,true);return snapshot();},
   tryLatchedContact(){return {accepted:!!latchedActor&&WC.enemyTurns.afterContact(latchedActor),snapshot:snapshot()};},
   preview(enabled){return WC.enemyTurns.preview(enabled);},
   // Explicit baseline scope checks, with actual spawn/map functions and no save edits.
   outside(kind){
    if(!['boss','chapter1','practice'].includes(kind))throw Error('Unknown outside-pilot fixture.');
    if(kind==='practice'){WC.training();WC.input.clear();paused=true;return snapshot();}
    start(0);stage=kind==='chapter1'?1:0;phase=kind==='boss'?'boss':'fight';resetPlayer();makeMap(false);
    if(kind==='boss'){bossMade=true;spawn(100,60,true);}else spawnGroup(0,0,Math.ceil(missions[stage].count/2),40);
    p.x=0;p.y=60;enemies.forEach(e=>{e.cool=0;});fixtureWorld=buildings;originalRoster=enemies.slice();paused=true;return snapshot();
   }
  };
  window.__wcEnemyTurns=Object.freeze(api);
 })();
}
