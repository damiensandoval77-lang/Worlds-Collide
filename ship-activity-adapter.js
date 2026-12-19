/* Optional ship activities use canonical input and shared collision geometry. */
(()=>{
 'use strict';
 const activities=WC.shipActivities,art=WC.shipDistrictArt;
 if(!activities||!art)throw Error('Expanded ship activities require their authored controls and artwork.');
 activities.configure(art.controls());
 const priorContext=WC.contextInteraction,priorInteract=interact,priorUpdate=update;
 let pointerIntent=null,releaseIntent=null;
 function canSee(anchor){
  const geometry=WC.spaceship.cameraGeometry();
  if(!geometry)return false;
  const a=[p.x,(p.jumpHeight||0)+55,p.y],b=[anchor.x,anchor.height||60,anchor.y];
  for(const solid of geometry.solids){
   if(solid.id===anchor.colliderId)continue;
   let enter=0,exit=1;
   for(const [axis,low,high] of [[0,solid.xmin,solid.xmax],[1,solid.ymin,solid.ymax],[2,solid.zmin,solid.zmax]]){
    const delta=b[axis]-a[axis];
    if(Math.abs(delta)<1e-8){if(a[axis]<=low||a[axis]>=high){enter=2;break;}}
    else{let near=(low-a[axis])/delta,far=(high-a[axis])/delta;if(near>far){const swap=near;near=far;far=swap;}enter=Math.max(enter,near);exit=Math.min(exit,far);if(exit<enter)break;}
   }
   if(enter<=exit&&exit>0&&enter<1)return false;
  }
  return true;
 }
 function state(canonical=priorContext()){
  const active=WC.spaceship.active();
  return {active,deck:active?WC.spaceship.deck().id:null,
   worldId:active?WC.spaceship.cameraGeometry()?.revision:null,
   player:{x:p.x,y:p.y,jumpHeight:p.jumpHeight||0,flight:p.flight||0,carry:!!p.carry},
   canonical,paused,hidden:document.hidden,portrait:H>W,
   transit:canonical.kind==='transit',canSee};
 }
 WC.contextInteraction=function(){
  const canonical=priorContext();
  const current=canonical.kind==='none'&&WC.spaceship.active()?(activities.context(state(canonical))||canonical):canonical;
  if(releaseIntent&&(releaseIntent.kind==='ship-activity'||current.kind==='ship-activity')){
   const same=releaseIntent.kind==='ship-activity'&&current.kind==='ship-activity'&&releaseIntent.activityAnchorId===current.activityAnchorId&&releaseIntent.activityVisit===current.activityVisit;
   if(!same)return {...current,available:false};
  }
  return current;
 };
 interact=function(...args){
  const canonical=priorContext();
  if(canonical.kind!=='none'||!WC.spaceship.active())return priorInteract(...args);
  const result=activities.activate(state(canonical),releaseIntent?.kind==='ship-activity'?releaseIntent:null);
  if(!result?.handled)return priorInteract(...args);
  if(result.message)say(result.message,2.8);
  pausedRender=false;
  return !!result.accepted;
 };
 update=function(dt){
  const result=priorUpdate(dt);
  const event=activities.update(dt,state());
  if(event?.message)say(event.message,2.8);
  return result;
 };
 // Preserve the existing pointer owner and compatibility-click behavior.
 // A release may act only on the same optional activity selected at press.
 const button=$('interact'),priorDown=button.onpointerdown,priorUp=button.onpointerup;
 const priorCancel=button.onpointercancel,priorLost=button.onlostpointercapture;
 button.onpointerdown=function(event){
  const intent=WC.contextInteraction();
  const result=priorDown.call(this,event);
  if(WC.input.snapshot().interactPointer===event.pointerId)pointerIntent={pointerId:event.pointerId,context:intent};
  return result;
 };
 button.onpointerup=function(event){
  releaseIntent=pointerIntent?.pointerId===event.pointerId?pointerIntent.context:null;
  try{return priorUp.call(this,event);}
  finally{if(pointerIntent?.pointerId===event.pointerId)pointerIntent=null;releaseIntent=null;}
 };
 button.onpointercancel=function(event){
  if(pointerIntent?.pointerId===event.pointerId)pointerIntent=null;
  return priorCancel.call(this,event);
 };
 button.onlostpointercapture=function(event){
  if(pointerIntent?.pointerId===event.pointerId)pointerIntent=null;
  return priorLost.call(this,event);
 };
 const priorLabels=WC.spaceship.drawLabels;
 WC.spaceship.drawLabels=function(index=0){
  index=priorLabels(index);
  if(!WC.spaceship.active())return index;
  for(const label of activities.labels(state()))labelAt(index++,label.text,label.x,label.height||112,label.y,label.color||'#9acbc0');
  return index;
 };
 if(typeof location!=='undefined'&&new URLSearchParams(location.search).has('verify')){
  WC.shipActivityVerification=Object.freeze({
   snapshot:()=>activities.snapshot(),
   anchors:()=>art.controls(),
   visible:()=>art.controls().filter(a=>a.deck===WC.spaceship.deck().id).map(a=>({id:a.id,visible:canSee(a)})),
   canonical:()=>priorContext()
  });
 }
})();
