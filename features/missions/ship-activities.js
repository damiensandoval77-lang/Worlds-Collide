/* Optional Zenith room activities. Pure local state; no saves, rewards or input capture. */
(function () {
 'use strict';
 const GREENHOUSE_ORDER=['flow','light','nutrients'];
 const STELLAR_TARGETS=['Binary stars','Ringed world','Ion nebula'];
 const CREW_LINES=[
  'CREW · The garden needs water, then light, then nutrients.',
  'CREW · At the cargo console, tap when the marker reaches green.',
  'CREW · Three stellar views are ready in the lounge.'
 ];
 const ACTIVITIES=new Set(['greenhouse','cargo','stellar','crew']);
 const DECKS=new Set(['command','operations','engineering']);
 function createShipActivities(initialAnchors=[]) {
  let anchors=[],fingerprint='',visitKey=null,visitId=0,clock=0,lastActionAt=-Infinity,revision=0,lastReset='initial';
  let greenhouse,cargo,stellar,crew,events;
  function clear(reason) {
   greenhouse={phase:'idle',progress:0,total:3,activeControl:'flow',completed:false,feedback:'',pulse:0};
   cargo={phase:'idle',elapsed:0,cursor:0,targetMin:.34,targetMax:.66,attempts:0,completed:false,feedback:'',pulse:0};
   stellar={phase:'idle',variant:0,target:STELLAR_TARGETS[0],selections:0};
   crew={responseIndex:0,talks:0};
   events={greenhouseComplete:0,cargoStarts:0,cargoMisses:0,cargoComplete:0,stellarSelections:0,crewTalks:0};
   clock=0;lastActionAt=-Infinity;lastReset=reason;revision++;
  }
  clear('initial');
  function configure(values) {
   if(!Array.isArray(values))throw Error('Ship activity anchors must be an array.');
   const ids=new Set();
   const next=values.map(a=>{
    if(!a||typeof a.id!=='string'||!a.id||ids.has(a.id)||!ACTIVITIES.has(a.activity)||!DECKS.has(a.deck)||
       !Number.isFinite(a.x)||!Number.isFinite(a.y))throw Error('Invalid or duplicate ship activity anchor.');
    ids.add(a.id);
    if(a.activity==='greenhouse'&&!GREENHOUSE_ORDER.includes(a.control))throw Error('Unknown greenhouse control.');
    return {id:a.id,activity:a.activity,deck:a.deck,room:String(a.room||''),x:a.x,y:a.y,
     control:a.control||null,colliderId:a.colliderId||a.solidId||null,
     height:Number.isFinite(a.height)?Math.max(20,Math.min(150,a.height)):60,
     radius:Number.isFinite(a.radius)?Math.max(28,Math.min(80,a.radius)):72};
   });
   const encoded=JSON.stringify(next);
   if(encoded!==fingerprint){anchors=next;fingerprint=encoded;visitKey=null;visitId++;clear('configured');}
   return listAnchors();
  }
  function listAnchors(){return anchors.map(a=>({...a}));}
  function observe(view) {
   const live=!!view?.active&&!view.transit&&!view.training&&DECKS.has(view.deck);
   const key=live?view.deck+'|'+String(view.worldId??'world'):null;
   if(key!==visitKey){visitKey=key;visitId++;clear(live?'entered-'+view.deck:'left-ship-visit');}
   return live;
  }
  function suspended(view){return !!(view.paused||view.hidden||view.portrait||view.suspended);}
  function grounded(view) {
   const player=view.player;
   return !!player&&Number.isFinite(player.x)&&Number.isFinite(player.y)&&!player.carry&&
    (player.grounded!==false)&&Math.abs(Number(player.jumpHeight)||0)<=3&&!(Number(player.flight)>0);
  }
  function visible(view,anchor) {
   return typeof view.canSee==='function'&&view.canSee(anchor)===true;
  }
  function nearest(view) {
   if(!observe(view)||suspended(view)||!grounded(view)||view.canonical?.kind!=='none')return null;
   let best=null,distance=Infinity;
   for(const a of anchors){
    if(a.deck!==view.deck)continue;
    const d=Math.hypot(view.player.x-a.x,view.player.y-a.y);
    if(d<=a.radius&&d<distance&&visible(view,a)){best=a;distance=d;}
   }
   return best;
  }
  function textFor(a) {
   if(a.activity==='greenhouse'){
    const label=a.control==='nutrients'?'FEED':a.control.toUpperCase();
    if(greenhouse.completed)return {label:'CHECK',prompt:'GARDEN BALANCED · '+label,targetName:'Balanced conservatory'};
    const index=GREENHOUSE_ORDER.indexOf(a.control),next=GREENHOUSE_ORDER[greenhouse.progress].toUpperCase();
    return {label:index<greenhouse.progress?'CHECK':label,prompt:'GARDEN '+greenhouse.progress+'/3 · '+(index===greenhouse.progress?'SET '+label:'NEXT: '+next),targetName:'Conservatory '+label.toLowerCase()};
   }
   if(a.activity==='cargo'){
    if(cargo.completed)return {label:'CHECK',prompt:'CARGO ALIGNMENT LOCKED',targetName:'Calibrated cargo crane'};
    if(cargo.phase==='running')return {label:'LOCK',prompt:'LOCK WHEN THE MARKER IS GREEN',targetName:'Cargo alignment console'};
    return {label:cargo.phase==='retry'?'RETRY':'ALIGN',prompt:cargo.phase==='retry'?'ALIGNMENT MISSED · TRY AGAIN':'START CARGO ALIGNMENT',targetName:'Cargo alignment console'};
   }
   if(a.activity==='stellar')return {label:'VIEW',prompt:'STELLAR VIEW · '+stellar.target.toUpperCase(),targetName:'Stellar display selector'};
   return {label:'TALK',prompt:'TALK TO THE READY-ROOM CREW',targetName:'Ready-room crew'};
  }
  function context(view) {
   const a=nearest(view);if(!a)return null;
   return {available:true,...textFor(a),kind:'ship-activity',activityId:a.activity,anchorId:a.id,activityAnchorId:a.id,activityVisit:visitId};
  }
  function result(a,accepted,message='',event=null) {
   return {handled:!!a,accepted,anchorId:a?.id||null,activityId:a?.activity||null,message,event,visitId,revision};
  }
  function activate(view,expected) {
   const a=nearest(view);
   if(!a)return result(null,false);
   if(expected&&(expected.activityAnchorId!==a.id||expected.activityVisit!==visitId))return result(a,false);
   // A second pointer/click from one release cannot start and stop a timing challenge.
   if(clock-lastActionAt<.18)return result(a,false);
   lastActionAt=clock;revision++;
   if(a.activity==='greenhouse'){
    const index=GREENHOUSE_ORDER.indexOf(a.control);
    if(greenhouse.completed)return result(a,true,'GARDENER · Balanced. The conservatory is thriving.');
    if(index<greenhouse.progress)return result(a,true,'GARDENER · That control is set. Next: '+GREENHOUSE_ORDER[greenhouse.progress]+'.');
    if(index!==greenhouse.progress){
     greenhouse.feedback='wrong-order';greenhouse.pulse=.8;
     return result(a,true,'GARDENER · Water first, then light, then nutrients.','greenhouse-hint');
    }
    greenhouse.progress++;greenhouse.phase=greenhouse.progress===3?'complete':'working';
    greenhouse.completed=greenhouse.progress===3;greenhouse.activeControl=GREENHOUSE_ORDER[greenhouse.progress]||null;
    greenhouse.feedback='correct';greenhouse.pulse=1;
    if(greenhouse.completed){events.greenhouseComplete++;return result(a,true,'GARDENER · Balanced! Watch the growing beds wake up.','greenhouse-complete');}
    return result(a,true,greenhouse.progress===1?'Water is flowing · Set the light control next.':'Light is balanced · Add nutrients to finish.','greenhouse-step');
   }
   if(a.activity==='cargo'){
    if(cargo.completed)return result(a,true,'DECK CREW · Alignment locked. The crane is ready.');
    if(cargo.phase!=='running'){
     cargo.phase='running';cargo.elapsed=0;cargo.cursor=0;cargo.feedback='';cargo.pulse=0;cargo.attempts++;
     events.cargoStarts++;
     return result(a,true,'DECK CREW · Tap LOCK when the marker reaches green.','cargo-start');
    }
    if(cargo.elapsed<.25)return result(a,false);
    if(cargo.cursor>=cargo.targetMin&&cargo.cursor<=cargo.targetMax){
     cargo.phase='complete';cargo.completed=true;cargo.feedback='locked';cargo.pulse=1.2;events.cargoComplete++;
     return result(a,true,'DECK CREW · Clean lock. Cargo transfer is aligned.','cargo-complete');
    }
    cargo.phase='retry';cargo.feedback='miss';cargo.pulse=1.1;events.cargoMisses++;
    return result(a,true,'Off target · Tap RETRY, then lock inside green.','cargo-miss');
   }
   if(a.activity==='stellar'){
    stellar.variant=(stellar.variant+1)%STELLAR_TARGETS.length;stellar.target=STELLAR_TARGETS[stellar.variant];
    stellar.phase='selected';stellar.selections++;events.stellarSelections++;
    return result(a,true,'STELLAR DISPLAY · '+stellar.target,'stellar-selected');
   }
   const message=CREW_LINES[crew.responseIndex];
   crew.responseIndex=(crew.responseIndex+1)%CREW_LINES.length;crew.talks++;events.crewTalks++;
   return result(a,true,message,'crew-response');
  }
  function update(dt,view) {
   if(!observe(view)||suspended(view))return null;
   const elapsed=Math.max(0,Math.min(.1,Number(dt)||0));
   clock+=elapsed;greenhouse.pulse=Math.max(0,greenhouse.pulse-elapsed);cargo.pulse=Math.max(0,cargo.pulse-elapsed);
   if(cargo.phase==='running'){
    const a=anchors.find(a=>a.activity==='cargo'&&a.deck===view.deck);
    if(!a||!view.player||Math.hypot(view.player.x-a.x,view.player.y-a.y)>150){
     cargo.phase='idle';cargo.elapsed=0;cargo.cursor=0;cargo.feedback='cancelled';revision++;
     return {event:'cargo-cancelled',message:'Alignment cancelled · Return to the cargo console and retry.'};
    }
    cargo.elapsed+=elapsed;
    const sweep=(cargo.elapsed*.55)%2;cargo.cursor=sweep<=1?sweep:2-sweep;
   }
   return null;
  }
  function reset(reason='reset'){visitKey=null;visitId++;clear(reason);}
  function visualState(){
   return {greenhouse:{...greenhouse},cargo:{...cargo},stellar:{...stellar},crew:{...crew}};
  }
  function snapshot(){
   return {configured:anchors.length>0,anchors:listAnchors(),visitId,visitKey,clock,revision,lastReset,
    ...visualState(),events:{...events}};
  }
  function labels(view) {
   if(!observe(view)||suspended(view)||!view.player)return [];
   return anchors.filter(a=>a.deck===view.deck&&Math.hypot(view.player.x-a.x,view.player.y-a.y)<190&&visible(view,a))
    .sort((a,b)=>Math.hypot(view.player.x-a.x,view.player.y-a.y)-Math.hypot(view.player.x-b.x,view.player.y-b.y))
    .slice(0,3).map(a=>{
     let text,color='#b2d6d5';
     if(a.activity==='greenhouse'){
      const index=GREENHOUSE_ORDER.indexOf(a.control);
      text=(index+1)+' · '+(a.control==='nutrients'?'NUTRIENTS':a.control.toUpperCase());
      color=index<greenhouse.progress?'#92d59e':index===greenhouse.progress?'#f1d58b':'#99a9aa';
     }else if(a.activity==='cargo'){
      text=cargo.completed?'ALIGNMENT LOCKED':cargo.phase==='running'?'LOCK '+Math.round(cargo.cursor*100)+'%':'CARGO ALIGNMENT';
      color=cargo.completed||cargo.phase==='running'&&cargo.cursor>=cargo.targetMin&&cargo.cursor<=cargo.targetMax?'#8de1b0':'#ebc38a';
     }else if(a.activity==='stellar'){text='VIEW · '+stellar.target.toUpperCase();color='#9ed7ee';}
     else{text='READY CREW';color='#e4c493';}
     return {id:a.id,text,x:a.x,y:a.y,height:110,color};
    });
  }
  configure(initialAnchors);
  return Object.freeze({configure,anchors:listAnchors,context,activate,update,reset,snapshot,visualState,labels});
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={createShipActivities};
 if(typeof WC!=='undefined')WC.shipActivities=createShipActivities();
})();
