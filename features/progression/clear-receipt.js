/* Chapter-clear presentation only. This module never awards or persists progress. */
(function () {
 'use strict';
 const integer=(value,label)=>{
  if(!Number.isInteger(value)||value<0)throw TypeError('Invalid clear receipt '+label);
  return value;
 };
 function progressSnapshot(value) {
  if(!value||typeof value!=='object')throw TypeError('Clear receipt requires a progress snapshot');
  const ranks=Object.freeze({...value.ranks}),loadout=Object.freeze([...(value.loadout||[])]);
  const spent=Object.values(ranks).reduce((sum,rank)=>sum+integer(rank,'rank'),0);
  const snapshot={xp:integer(value.xp,'XP'),level:integer(value.level,'level'),points:integer(value.points,'available points'),
   spent,ranks,loadout,xpIntoLevel:integer(value.xpIntoLevel,'level progress'),xpNext:integer(value.xpNext,'level target')};
  if(snapshot.level<1||snapshot.xpNext>0&&snapshot.xpIntoLevel>=snapshot.xpNext)throw RangeError('Invalid clear receipt mastery progress');
  return Object.freeze(snapshot);
 }
 function createClearReceipt({completionId,stage,hero,heroName,before,after,storageOK}) {
  integer(completionId,'completion identity');integer(stage,'chapter');integer(hero,'hero');
  if(typeof heroName!=='string'||!heroName.trim())throw TypeError('Clear receipt requires the credited hero name');
  const prior=progressSnapshot(before),next=progressSnapshot(after);
  if(next.xp<prior.xp||next.level<prior.level)throw RangeError('Clear receipt snapshots must surround the same grant');
  const earnedPoints=next.points+next.spent-prior.points-prior.spent;
  if(earnedPoints<0)throw RangeError('Clear receipt cannot lose earned points');
  const atCap=next.xpNext===0;
  return Object.freeze({completionId,stage,hero,heroName,before:prior,after:next,
   xpEarned:next.xp-prior.xp,pointsEarned:earnedPoints,masteryLevel:next.level,atCap,storageOK:storageOK!==false,
   progress:Object.freeze({current:next.xpIntoLevel,total:next.xpNext,
    fraction:atCap?1:next.xpIntoLevel/next.xpNext,label:atCap?'Max mastery':next.xpIntoLevel+' / '+next.xpNext+' XP'})});
 }
 const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 function renderClearReceipt(receipt) {
  const pointLabel=receipt.pointsEarned===1?'upgrade point earned':'upgrade points earned';
  return '<section id="wcClearReceipt" class="wc-clear-receipt" aria-labelledby="wcClearReceiptTitle" data-completion="'+receipt.completionId+'" data-hero="'+receipt.hero+'">'+
   '<div class="wc-clear-heading"><h2 id="wcClearReceiptTitle">'+escape(receipt.heroName)+' <span>· Mastery '+receipt.masteryLevel+'</span></h2><span class="wc-clear-caption">Chapter clear reward</span></div>'+
   '<div class="wc-clear-earned"><strong id="wcClearXP">+'+receipt.xpEarned+' XP</strong><span id="wcClearPoints">+'+receipt.pointsEarned+' '+pointLabel+'</span></div>'+
   '<div class="wc-clear-progress"><progress max="1" value="'+receipt.progress.fraction+'" aria-label="Mastery progress"></progress><span id="wcClearProgress">'+receipt.progress.label+'</span></div></section>';
 }
 // Tokens belong to one modal instance. Consume before calling user code so
 // reentrant, repeated and detached old handlers cannot navigate a later run.
 function createCompletionNavigation() {
  let current=null;
  function invalidate(){if(current)current.active=false;current=null;}
  function begin(receipt) {
   invalidate();const state={receipt,active:true,consumed:false,action:null};current=state;
   return Object.freeze({
    activate(action,callback){
     if(current!==state||!state.active||state.consumed)return false;
     if(typeof callback!=='function')throw TypeError('Completion navigation requires an action');
     state.consumed=true;state.action=action;callback();return true;
    },
    snapshot:()=>Object.freeze({completionId:receipt.completionId,active:current===state&&state.active,consumed:state.consumed,action:state.action})
   });
  }
  return Object.freeze({begin,invalidate,snapshot:()=>current?Object.freeze({completionId:current.receipt.completionId,active:current.active,consumed:current.consumed,action:current.action}):null});
 }
 const api={createClearReceipt,renderClearReceipt,createCompletionNavigation};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 globalThis.WCProgression=Object.assign(globalThis.WCProgression||{},api);
})();
