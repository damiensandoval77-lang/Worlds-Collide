/* Encounter-local ordinary attack turns. No engine, DOM, damage, or storage writes. */
(function () {
 'use strict';
 function createAttackDirector(options={}) {
  const gap=Number.isFinite(options.gap)?Math.max(0,options.gap):.25;
  const eventLimit=Number.isInteger(options.eventLimit)?Math.max(16,options.eventLimit):512;
  let world=null,phase=null,enabled=false,encounter=0,now=0,lastTime=-Infinity;
  let records=new WeakMap(),nextEnemyId=0,turn=0,nextIntentId=0,active=null,selected=null,readyAt=-Infinity;
  const events=[],result={cancelled:null,reason:null,selectedId:null};
  function event(kind,detail={}) {
   events.push({kind,time:now,encounter,...detail});
   if(events.length>eventLimit)events.splice(0,events.length-eventLimit);
  }
  function record(actor) {
   let value=records.get(actor);
   if(!value){value={id:++nextEnemyId,served:0};records.set(actor,value);}
   return value;
  }
  function release(reason,detail={}) {
   if(!active)return null;
   const prior=active;active=null;selected=null;readyAt=now+gap;
   event(reason==='resolved'?'enemy:end':'enemy:cancel',{id:prior.id,enemyId:prior.enemyId,mode:prior.mode,reason,...detail});
   return prior.actor;
  }
  function reset(reason='reset',time=now,clearTrace=false) {
   if(Number.isFinite(time))now=time;
   const actor=release(reason);
   world=null;phase=null;enabled=false;selected=null;records=new WeakMap();nextEnemyId=0;turn=0;readyAt=-Infinity;lastTime=now;
   if(clearTrace)events.length=0;
   return actor;
  }
  function prepare(view) {
   result.cancelled=null;result.reason=null;result.selectedId=null;
   if(!view||!Number.isFinite(view.time))throw Error('Enemy turns require finite simulation time.');
   now=view.time;
   const live=!!view.enabled&&view.world!==null&&view.world!==undefined;
   if(live!==enabled||live&&(world!==view.world||phase!==view.phase)||now<lastTime-1e-8){
    result.reason=now<lastTime-1e-8?'clock-reset':live?'encounter-changed':'left-encounter';
    result.cancelled=reset(result.reason,now);
    if(live){world=view.world;phase=view.phase;enabled=true;encounter++;}
   }
   lastTime=now;
   if(!live||view.paused){selected=null;return result;}
   const actors=Array.isArray(view.actors)?view.actors:[];
   for(const actor of actors)record(actor);
   if(active){
    const reason=!actors.includes(active.actor)?'actor-removed':view.interruption?.(active.actor)||null;
    if(reason){result.reason=reason;result.cancelled=release(reason);}
   }
   selected=null;
   if(active||now+1e-8<readyAt)return result;
   if(typeof view.eligible!=='function')throw Error('Enemy turns require a complete-set eligibility callback.');
   // Visit every actor before choosing. Shared actor order is never changed.
   let best=null;
   for(const actor of actors){
    if(!view.eligible(actor))continue;
    const item=record(actor);
    if(!best||item.served<best.served||item.served===best.served&&item.id<best.id){selected=actor;best=item;}
   }
   result.selectedId=best?.id??null;
   return result;
  }
  function allowed(actor,eligible) {
   return enabled&&!active&&selected===actor&&!!eligible&&now+1e-8>=readyAt;
  }
  function commit(actor,detail) {
   if(!allowed(actor,detail?.eligible))return false;
   if(!Number.isFinite(detail.windup)||detail.windup<=0||!Number.isFinite(detail.target?.x)||!Number.isFinite(detail.target?.y))throw Error('Invalid committed enemy intent.');
   const info=record(actor);info.served=++turn;
   active={actor,id:++nextIntentId,enemyId:info.id,mode:detail.mode,target:{x:detail.target.x,y:detail.target.y},started:now,windup:detail.windup,resolvesAt:now+detail.windup};
   selected=null;
   event('enemy:windup',{id:active.id,enemyId:active.enemyId,mode:active.mode,target:{...active.target},windup:active.windup,resolvesAt:active.resolvesAt});
   return active.id;
  }
  function token(actor){return active?.actor===actor?active.id:null;}
  function resolve(actor,id,time,detail={}) {
   if(!active||active.actor!==actor||active.id!==id||!Number.isFinite(time)||time+1e-7<active.resolvesAt||time+1e-7<lastTime)return false;
   now=time;
   event('enemy:contact',{id:active.id,enemyId:active.enemyId,mode:active.mode,target:{...active.target},started:active.started,windup:active.windup,...detail});
   release('resolved');return true;
  }
  function snapshot() {
   const copy=active?{id:active.id,enemyId:active.enemyId,mode:active.mode,target:{...active.target},started:active.started,windup:active.windup,resolvesAt:active.resolvesAt}:null;
   return {enabled,encounter,phase,time:now,gap,readyAt:Number.isFinite(readyAt)?readyAt:null,selectedId:selected?record(selected).id:null,active:copy,events:events.map(e=>({...e,...(e.target?{target:{...e.target}}:{})}))};
  }
  return Object.freeze({prepare,allowed,commit,token,resolve,reset,snapshot,idFor:actor=>records.get(actor)?.id??null});
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={createAttackDirector};
 if(typeof WC!=='undefined')WC.createAttackDirector=createAttackDirector;
})();
