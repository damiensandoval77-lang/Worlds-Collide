/* Called only by counted hooks in the existing campaign loop; no loop/input wrappers. */
(()=>{
 'use strict';
 const director=WC.createAttackDirector({gap:.25});
 let contacts=new WeakMap(),previewEnabled=true,lastDt=0;
 const phaseActive=()=>stage===0&&(phase==='fight'||phase==='fight2')&&!cleared&&!WC.movement.isTraining();
 const managed=e=>phaseActive()&&!e.boss&&!e.training;
 const role=e=>e.kind==='ranged'?'beam':e.kind==='brute'?'blast':'melee';
 const range=e=>role(e)==='beam'?230:role(e)==='blast'?100:48;
 function eligible(e,dt=0){return e.hp>0&&!e.boss&&!e.training&&Math.max(0,e.stun-dt)<=0&&e.cool-dt<=0&&e.wind<=0&&e.charge<=0&&distance(e,p)<=range(e)&&lineClear(e,p);}
 function stop(actor){if(actor){actor.wind=0;actor.mode=null;contacts.delete(actor);}}
 function reset(reason='reset',clearTrace=false){stop(director.reset(reason,time,clearTrace));contacts=new WeakMap();}
 function prepare(dt){
  lastDt=Number.isFinite(dt)?Math.max(0,dt):0;
  const result=director.prepare({enabled:previewEnabled&&phaseActive()&&p.hp>0,world:buildings,phase,time,paused,
   actors:enemies.filter(e=>!e.boss&&!e.training),eligible:e=>eligible(e,lastDt),
   interruption:e=>e.hp<=0?'enemy-dead':e.stun>0?'stunned':e.wind<=0||!e.mode?'attack-cleared':null});
  stop(result.cancelled);
  return result;
 }
 function allow(e){if(!previewEnabled||!managed(e))return true;return p.hp>0&&director.allowed(e,eligible(e));}
 function committed(e){
  if(!previewEnabled||!managed(e))return;
  const id=director.commit(e,{eligible:e.hp>0&&e.stun<=0&&e.cool>0&&e.wind>0&&lineClear(e,p)&&distance(e,p)<=range(e),mode:e.mode,target:{x:e.tx,y:e.ty},windup:e.wind});
  if(!id)throw Error('Campaign enemy committed without its selected turn.');
 }
 function beforeContact(e,kind,hit){
  const id=director.token(e);if(id===null)return;
  contacts.set(e,{id,kind,attempted:!!hit&&lineClear(e,p),hpBefore:p.hp,energyBefore:p.energy,invulnerable:p.inv>0,guarding:!!guarding,barrierBefore:WC.runtime[save.hero].barrier});
 }
 function afterContact(e){
  const contact=contacts.get(e);if(!contact)return false;
  contacts.delete(e);
  return director.resolve(e,contact.id,time,{attempted:contact.attempted,hpBefore:contact.hpBefore,hpAfter:p.hp,hpLoss:Math.max(0,contact.hpBefore-p.hp),energyBefore:contact.energyBefore,energyAfter:p.energy,invulnerable:contact.invulnerable,guarding:contact.guarding,barrierBefore:contact.barrierBefore,barrierAfter:WC.runtime[save.hero].barrier});
 }
 const api={prepare,allow,committed,beforeContact,afterContact,reset,
  snapshot:()=>({...director.snapshot(),previewEnabled,scope:{stage,phase,training:WC.movement.isTraining()},actors:enemies.map((e,index)=>({index,id:director.idFor(e),kind:e.kind,boss:!!e.boss,training:!!e.training,hp:e.hp,wind:e.wind,mode:e.mode||null,cool:e.cool,stun:e.stun,charge:e.charge,attackCount:e.attackCount,x:e.x,y:e.y,tx:e.tx,ty:e.ty,rootUntil:e.wcRootUntil||0}))})};
 if(typeof location!=='undefined'&&new URLSearchParams(location.search).has('verify'))api.preview=function(enabled){if(typeof enabled!=='boolean')throw Error('Enemy turn preview expects boolean.');reset('verification-preview',true);previewEnabled=enabled;return api.snapshot();};
 WC.enemyTurns=Object.freeze(api);
})();
