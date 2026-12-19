/* Chapter 1 rescue state. No storage, rewards, enemy spawning or input listeners. */
(function () {
 'use strict';
 const OBJECTIVE_ID='meridian-rescue',VERSION=1,RADIUS=85;
 const GROUPS=Object.freeze([
  Object.freeze({id:'east-crossing',name:'East crossing',x:440,y:0,color:'#f2cc79',formation:'crossing'}),
  Object.freeze({id:'east-transfer',name:'Transfer stop',x:440,y:285,color:'#8edbea',formation:'transfer'})
 ]);
 const known=new Set(GROUPS.map(group=>group.id));
 function normalize(payload) {
  if(!payload||typeof payload!=='object'||Array.isArray(payload)||payload.id!==OBJECTIVE_ID||
     payload.version!==VERSION||!Array.isArray(payload.rescued)||payload.rescued.some(id=>typeof id!=='string'))return [];
  const accepted=new Set(payload.rescued.filter(id=>known.has(id)));
  return GROUPS.filter(group=>accepted.has(group.id)).map(group=>group.id);
 }
 const isTask=view=>view?.stage===0&&view.phase==='task'&&!view.training;
 function createMeridianRescue() {
  let rescued=new Set(),generation=0,initialized=false,completionIssued=false;
  function reset() {rescued=new Set();generation++;initialized=false;completionIssued=false;return snapshot();}
  function begin(view) {
   if(!isTask(view))return false;
   if(!initialized){rescued=new Set();generation++;initialized=true;completionIssued=false;}
   return true;
  }
  function restore(checkpoint,view) {
   reset();
   if(!isTask(view)||checkpoint?.stage!==0||checkpoint.phase!=='task')return snapshot();
   initialized=true;rescued=new Set(normalize(checkpoint.missionObjective));
   return snapshot();
  }
  function eligible(view) {
   return initialized&&isTask(view)&&!completionIssued&&view.player&&!view.player.carry&&
    Number.isFinite(view.player.x)&&Number.isFinite(view.player.y);
  }
  function nearest(view) {
   if(!eligible(view)||typeof view.canSee!=='function')return null;
   let found=null,best=Infinity;
   for(const group of GROUPS){
    if(rescued.has(group.id))continue;
    const distance=Math.hypot(view.player.x-group.x,view.player.y-group.y);
    if(distance>=RADIUS||view.canSee(group)!==true)continue;
    if(distance<best||(distance===best&&group.id<found.id)){found=group;best=distance;}
   }
   return found?{...found,distance:best,intentKey:OBJECTIVE_ID+':'+generation+':'+found.id}:null;
  }
  function context(view) {
   const group=nearest(view);
   return group?{available:true,label:'USE',prompt:'USE · FREE CIVILIANS',kind:'mission-rescue',
    targetName:group.name+' civilians',groupId:group.id,intentKey:group.intentKey}:null;
  }
  function activate(view,intentKey) {
   if(view?.paused||view?.hidden||view?.portrait)return {accepted:false,reason:'suspended'};
   const group=nearest(view);
   if(!group)return {accepted:false,reason:'no-eligible-group'};
   if(intentKey!==undefined&&intentKey!==group.intentKey)return {accepted:false,reason:'changed-intent'};
   rescued.add(group.id);
   return {accepted:true,groupId:group.id,count:rescued.size,complete:rescued.size===GROUPS.length};
  }
  function claimCompletion(view) {
   if(!initialized||!isTask(view)||completionIssued||rescued.size!==GROUPS.length)return false;
   completionIssued=true;return true;
  }
  function payload() {return {id:OBJECTIVE_ID,version:VERSION,rescued:GROUPS.filter(group=>rescued.has(group.id)).map(group=>group.id)};}
  function checkpoint(base,view) {
   const result={...base};delete result.missionObjective;
   if(isTask(view)&&base?.stage===0&&base.phase==='task')result.missionObjective=payload();
   return result;
  }
  function snapshot() {
   return {id:OBJECTIVE_ID,version:VERSION,initialized,generation,completionIssued,count:rescued.size,total:GROUPS.length,
    rescued:payload().rescued,groups:GROUPS.map(group=>({...group,rescued:rescued.has(group.id)}))};
  }
  function objectiveText(view) {return isTask(view)?'Rescue the civilian groups · '+rescued.size+'/'+GROUPS.length:null;}
  return Object.freeze({reset,begin,restore,nearest,context,activate,claimCompletion,checkpoint,payload,snapshot,objectiveText});
 }
 const api=Object.freeze({OBJECTIVE_ID,VERSION,RADIUS,GROUPS,normalize,isTask,createMeridianRescue});
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(typeof WC!=='undefined')WC.meridianRescueRules=api;
})();
