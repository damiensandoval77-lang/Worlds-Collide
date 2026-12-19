/* Optional drone-bay service: simulation state only, with no saves or input listeners. */
(function () {
 'use strict';
 const DURATION=3,TIMING_EPSILON=1e-9;
 const ANCHOR=Object.freeze({id:'drone-service-technician',activity:'service-diagnostic',deck:'engineering',room:'service-alcove',x:-286,y:-285,height:60,radius:72,colliderId:'working-crew-0',approach:Object.freeze({x:-230,y:-285})});
 const ARM_BOUNDS=Object.freeze({xmin:-303,xmax:-237,ymin:0,ymax:110,zmin:-182,zmax:-128});
 const LINES=Object.freeze({start:'TECHNICIAN · Running the arm diagnostic. Keep this bay clear.',complete:'TECHNICIAN · Travel locks checked. The arm is ready.',cancel:'Diagnostic cancelled · Tap Use to restart.'});
 function createServiceDiagnostic() {
  let phase='idle',elapsed=0,visitKey=null,visitId=0,revision=0,lastReset='initial',feedback='';
  let events={starts:0,completions:0,cancellations:0};
  const visual={override:false,phase:'idle',elapsed:0,progress:0,elbow:[-287,72,-163],end:[-257,52,-144],clawSpan:4,gesture:0,jointColor:'#405e6c',upperColor:'#a69b7d',lowerColor:'#b7bca9',clawColor:'#718d91'};
  function updateVisual() {
   const progress=elapsed/DURATION,arch=Math.sin(Math.PI*progress),sweep=Math.sin(Math.PI*2*progress);
   visual.override=phase!=='idle';visual.phase=phase;visual.elapsed=elapsed;visual.progress=progress;
   visual.elbow[0]=-287+6*sweep;visual.elbow[1]=72+12*arch;visual.elbow[2]=-163+4*Math.sin(Math.PI*4*progress);
   visual.end[0]=-257+8*sweep;visual.end[1]=52+10*arch;visual.end[2]=-144-9*arch;
   visual.clawSpan=4-1.4*arch;visual.gesture=phase==='running'?.6*arch:0;
   visual.jointColor=phase==='complete'?'#87cbb4':phase==='running'?'#d3b474':'#405e6c';
   visual.upperColor=phase==='complete'?'#b8c6ae':'#a69b7d';
   visual.lowerColor=phase==='running'?'#c4d3cd':'#b7bca9';
   visual.clawColor=phase==='complete'?'#9acbbb':'#718d91';
  }
  function clear(reason) {phase='idle';elapsed=0;feedback='';events={starts:0,completions:0,cancellations:0};lastReset=reason;revision++;updateVisual();}
  function observe(view) {
   const identified=view?.worldId!==null&&view?.worldId!==undefined;
   const live=!!view?.active&&view.deck==='engineering'&&!view.transit&&!view.training&&identified;
   const key=live?'engineering|'+String(view.worldId):null;
   if(key!==visitKey){visitKey=key;visitId++;clear(live?'entered-engineering':'left-engineering-visit');}
   return live;
  }
  function suspended(view){return !!(view?.paused||view?.hidden||view?.portrait||view?.suspended);}
  function validPlayer(view){return !!view?.player&&Number.isFinite(view.player.x)&&Number.isFinite(view.player.y);}
  function within(view,radius){return validPlayer(view)&&Math.hypot(view.player.x-ANCHOR.x,view.player.y-ANCHOR.y)<=radius;}
  function availableApproach(view,startOnly) {
   if(!observe(view)||suspended(view)||view.canonical?.kind!=='none'||!within(view,ANCHOR.radius)||view.player.carry)return false;
   if((startOnly||phase==='idle')&&(view.player.grounded!==true||Number(view.player.jumpHeight)>3||Number(view.player.flight)>0))return false;
   return typeof view.canSee==='function'&&view.canSee(ANCHOR)===true;
  }
  function context(view) {
   if(!availableApproach(view,false))return null;
   const prompt=phase==='running'?'ARM DIAGNOSTIC · '+Math.min(99,Math.floor(elapsed/DURATION*100))+'%':phase==='complete'?'DIAGNOSTIC COMPLETE · ARM READY':'TECHNICIAN · RUN ARM DIAGNOSTIC';
   return {available:phase==='idle',label:phase==='idle'?'DIAGNOSE':'CHECK',prompt,kind:'ship-activity',activityId:ANCHOR.activity,anchorId:ANCHOR.id,activityAnchorId:ANCHOR.id,activityVisit:visitId,targetName:'Drone service technician'};
  }
  function outcome(handled,accepted,message='',event=null){return {handled,accepted,message,event,anchorId:handled?ANCHOR.id:null,activityId:handled?ANCHOR.activity:null,visitId,revision};}
  function activate(view,expected) {
   if(!availableApproach(view,true))return outcome(false,false);
   if(expected&&(expected.kind!=='ship-activity'||expected.activityAnchorId!==ANCHOR.id||expected.activityVisit!==visitId))return outcome(true,false);
   if(phase!=='idle')return outcome(true,false);
   phase='running';elapsed=0;feedback='started';events.starts++;revision++;updateVisual();
   return outcome(true,true,LINES.start,'service-start');
  }
  function update(dt,view) {
   if(!observe(view)||suspended(view)||phase!=='running')return null;
   // Grounding is only a start condition: jumping and attacking do not stop service.
   if(!within(view,140)){
    phase='idle';elapsed=0;feedback='cancelled';events.cancellations++;revision++;updateVisual();
    return outcome(true,true,LINES.cancel,'service-cancelled');
   }
   // Ordinary engine ticks are bounded; a resume spike cannot skip the service cycle.
   const step=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
   elapsed=Math.min(DURATION,elapsed+step);
   if(elapsed>=DURATION-TIMING_EPSILON){phase='complete';elapsed=DURATION;feedback='complete';events.completions++;revision++;updateVisual();return outcome(true,true,LINES.complete,'service-complete');}
   updateVisual();return null;
  }
  function labels(view) {
   if(!observe(view)||suspended(view)||!within(view,165)||typeof view.canSee!=='function'||view.canSee(ANCHOR)!==true)return [];
   return [{id:ANCHOR.id,text:phase==='running'?'DIAGNOSTIC '+Math.min(99,Math.floor(elapsed/DURATION*100))+'%':phase==='complete'?'ARM READY':'DRONE SERVICE',x:ANCHOR.x,y:ANCHOR.y,height:110,color:phase==='complete'?'#8de1b0':phase==='running'?'#efcd8f':'#b8d1cf'}];
  }
  function reset(reason='reset'){visitKey=null;visitId++;clear(reason);}
  function snapshot(){return {phase,elapsed,duration:DURATION,timingEpsilon:TIMING_EPSILON,visitKey,visitId,revision,lastReset,feedback,events:{...events},anchor:{...ANCHOR,approach:{...ANCHOR.approach}},visual:{...visual,elbow:[...visual.elbow],end:[...visual.end]},armBounds:{...ARM_BOUNDS}};}
  updateVisual();
  return Object.freeze({anchor:()=>ANCHOR,observe,context,activate,update,labels,reset,visualState:()=>visual,snapshot});
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={createServiceDiagnostic,ANCHOR,ARM_BOUNDS,DURATION,TIMING_EPSILON};
 if(typeof WC!=='undefined')WC.shipServiceDiagnostic=createServiceDiagnostic();
})();
