/* Query-gated evidence fixture. Runs real chapter phases and storage operations.
 * It stages combat/positions; native completion-button input is sent by Playwright.
 */
if(new URLSearchParams(location.search).has('verify')&&new URLSearchParams(location.search).has('progression')) {
 const wcProgressionEvents={starts:[],grants:[],phases:[]};
 const wcProgressionOriginalStart=start;
 start=function(i){
  const allowed=Number.isInteger(i)&&i>=0&&i<Math.min(8,save.unlocked);
  const result=wcProgressionOriginalStart(i);
  if(allowed)wcProgressionEvents.starts.push({stage:i,phase,hero:save.hero});return result;
 };
 const wcProgressionOriginalGrant=WC.gainXP;
 WC.gainXP=function(amount,index=save.hero){
  const before=WC.getProgress(index),result=wcProgressionOriginalGrant(amount,index),after=WC.getProgress(index);
  wcProgressionEvents.grants.push({amount,hero:index,before,after});return result;
 };
 let wcProgressionFault=null;
 const wcProgressionWrites=[],wcProgressionSet=Storage.prototype.setItem,wcProgressionRemove=Storage.prototype.removeItem;
 Storage.prototype.setItem=function(key,value){
  if(this===localStorage){
   const failed=wcProgressionFault===key;wcProgressionWrites.push({operation:'set',key,failed});
   if(failed)throw new DOMException('Progression verification saving failure','QuotaExceededError');
  }
  return wcProgressionSet.call(this,key,value);
 };
 Storage.prototype.removeItem=function(key){
  if(this===localStorage){
   const failed=wcProgressionFault===key;wcProgressionWrites.push({operation:'remove',key,failed});
   if(failed)throw new DOMException('Progression verification removal failure','SecurityError');
  }
  return wcProgressionRemove.call(this,key);
 };
 function wcProgressionSnapshot(){
  return {stage,phase,cleared,hero:save.hero,storageOK,paused,checkpoint:checkpoint?JSON.parse(JSON.stringify(checkpoint)):null,
   campaign:JSON.parse(JSON.stringify(save)),progress:WC.kits.map((_,i)=>WC.getProgress(i)),
   completion:WC.progression?.snapshot()||null,objective:WC.missionRescue?.snapshot()||null,
   events:JSON.parse(JSON.stringify(wcProgressionEvents)),writes:wcProgressionWrites.map(value=>({...value})),
   stored:{campaign:localStorage.getItem('worlds-collide-v1'),mastery:localStorage.getItem(WC.storageKey),checkpoint:localStorage.getItem(checkpointKey)},
   panel:$('panel').textContent,overlay:$('overlay').classList.contains('open')};
 }
 function wcProgressionRun(fn){paused=false;try{return fn();}finally{paused=true;pausedRender=false;}}
 function wcProgressionApproach(target,radius=55){
  for(const r of [radius,35,70])for(let a=0;a<Math.PI*2;a+=Math.PI/8){
   const point={x:target.x+Math.cos(a)*r,y:target.y+Math.sin(a)*r};
   if(!collide(point.x,point.y,18)&&lineClear(point,target)){
    p.x=point.x;p.y=point.y;p.jumpHeight=0;p.vJump=0;p.flight=0;p.carry=null;p.moveX=p.moveY=0;
    cam.x=p.x;cam.y=p.y;WC.input.clear();return point;
   }
  }
  throw Error('No clear progression-fixture approach to '+(target.name||'objective'));
 }
 function wcProgressionDefeatWave(){
  const living=enemies.filter(enemy=>enemy.hp>0);if(!living.length)throw Error('Progression fixture expected a real live encounter');
  living.forEach(enemy=>hurt(enemy,enemy.hp+1000,0));return living.length;
 }
 function wcProgressionPrepareClear(options={}){
  const creditedHero=Number.isInteger(options.hero)?options.hero:0,combatHero=Number.isInteger(options.combatHero)?options.combatHero:(creditedHero+1)%6;
  WC.input.freezeSimulation(true);WC.switchHero(combatHero);
  if(options.continueRun){if(stage!==0||phase!=='fight'||cleared)throw Error('Replay fixture requires the active canonical opening encounter');}
  else start(0);
  WC.input.clear();p.hp=hero().hp;p.inv=100;
  return wcProgressionRun(()=>{
   wcProgressionEvents.phases.push({phase:'fight',count:wcProgressionDefeatWave()});update(1/60);
   if(phase!=='task')throw Error('Opening encounter did not enter the canonical objective');
   let interactions=0;
   while(phase==='task'&&interactions<4){
    const objective=WC.missionRescue?.snapshot();
    const target=objective?.active?objective.groups.find(group=>!group.rescued):routeSite();
    if(!target)throw Error('No remaining survivor objective');
    wcProgressionApproach(target);interact();interactions++;
   }
   if(phase!=='fight2')throw Error('Survivor interactions did not complete the canonical objective');
   wcProgressionEvents.phases.push({phase:'task',interactions,objective:WC.missionRescue?.snapshot()||null});
   wcProgressionEvents.phases.push({phase:'fight2',count:wcProgressionDefeatWave()});update(1/60);
   if(phase!=='relay')throw Error('Reinforcements did not enter the canonical relay phase');
   wcProgressionApproach({x:0,y:-180},40);interact();
   if(phase!=='boss'||!bossMade)throw Error('Relay did not start the real boss');
   wcProgressionEvents.phases.push({phase:'boss',count:wcProgressionDefeatWave()});
   // Keep the real dead boss and phase; the next normal update calls finish.
   // Switching here separates preceding kill XP from this captured clear grant.
   WC.switchHero(creditedHero);p.hp=hero().hp;p.inv=100;WC.input.clear();WC.updateHUD(true);draw();
   return wcProgressionSnapshot();
  });
 }
 window.__wcProgression=Object.freeze({
  snapshot:wcProgressionSnapshot,prepareClear:wcProgressionPrepareClear,
  complete(){wcProgressionRun(()=>update(1/60));WC.updateHUD(true);draw();return wcProgressionSnapshot();},
  repeatFinish(){finish();return wcProgressionSnapshot();},
  refresh(){WC.progression.refresh();return wcProgressionSnapshot();},
  fault(kind){wcProgressionFault=kind==='mastery'?WC.storageKey:kind==='campaign'?'worlds-collide-v1':kind==='checkpoint'?checkpointKey:null;return wcProgressionFault;},
  dismiss(){close();return wcProgressionSnapshot();},
  replace(){pauseMenu();return wcProgressionSnapshot();},
  fail(){wcProgressionRun(()=>{p.hp=0;update(1/60);});return wcProgressionSnapshot();},
  abandon(){hub();close();return wcProgressionSnapshot();},
  resumeCheckpoint(){const restored=restoreCheckpoint();paused=true;pausedRender=false;return {restored,state:wcProgressionSnapshot()};},
  startChapter(index=0){start(index);paused=true;pausedRender=false;return wcProgressionSnapshot();},
  prepareTask(heroIndex=0){
   WC.input.freezeSimulation(true);WC.switchHero(heroIndex);start(0);p.inv=100;
   wcProgressionRun(()=>{wcProgressionDefeatWave();update(1/60);});return wcProgressionSnapshot();
  }
 });
}
