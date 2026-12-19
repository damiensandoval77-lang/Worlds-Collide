/* Query-only probes use the real campaign map and canonical objective/encounter paths. */
if(new URLSearchParams(location.search).has('verify')){
 (function () {
  'use strict';
  if(!window.__wcRPG||!WC.missionRescue)throw Error('Mission verification requires the integrated campaign and mission adapter.');
  let metrics={opening:0,completeTransitions:0,checkpointWrites:[]},failWrites=false;
  const priorComplete=completeSite;
  completeSite=function(...args){
   const before={stage,phase},result=priorComplete(...args);
   if(before.stage===0&&before.phase==='task'&&phase==='fight2')metrics.completeTransitions++;
   return result;
  };
  const storagePrototype=Object.getPrototypeOf(localStorage),priorSet=storagePrototype.setItem;
  storagePrototype.setItem=function(key,value){
   if(this===localStorage&&key===checkpointKey){
    metrics.checkpointWrites.push(String(value));
    if(failWrites)throw Error('MIS-001 injected checkpoint storage failure');
   }
   return priorSet.call(this,key,value);
  };
  const clone=value=>value===undefined?null:JSON.parse(JSON.stringify(value));
  function storage(){return Object.fromEntries(['worlds-collide-v1',WC.storageKey,'worlds-collide-controls-v1',hubClaimsKey,checkpointKey].map(key=>[key,localStorage.getItem(key)]));}
  function snapshot(){
   return {game:window.__wcRPG.snapshot(),objective:WC.missionRescue.snapshot(),context:WC.contextInteraction(),
    checkpoint:clone(checkpoint),storageOK,storage:storage(),metrics:clone(metrics),
    objectiveText:$('objective').textContent,prompt:$('prompt').textContent,
    labels:labelNodes.filter(node=>!node.hidden).map(node=>node.textContent),
    camera:WC.cameraControl?.snapshot(),walkable:!collide(p.x,p.y,17)&&WC.movement.clearPathAt(p.x,p.y,0,17)};
  }
  function render(){wcStatusTime=-Infinity;wcStatusKey='';pausedRender=false;WC.updateHUD(true);draw();return snapshot();}
  function setup(heroIndex=0,options={}){
   failWrites=false;WC.input.clear();hub();WC.switchHero(heroIndex);start(0);WC.cameraControl.recenter();
   metrics={opening:enemies.filter(enemy=>enemy.hp>0).length,completeTransitions:0,checkpointWrites:[]};
   if(!options.opening){for(const enemy of enemies)if(enemy.hp>0)hurt(enemy,enemy.hp+1,0);update(0);}
   if(stage!==0||phase!==(options.opening?'fight':'task')||WC.movement.isTraining())throw Error('Mission fixture did not enter the canonical Chapter 1 phase.');
   WC.input.clear();paused=false;pausedRender=false;last=performance.now();render();return snapshot();
  }
  function target(id){
   if(id==='relay')return {id,x:0,y:-180,radius:60};
   if(id==='boss')return {id,x:0,y:-230,radius:45};
   const group=WC.missionRescue.snapshot().groups.find(group=>group.id===id);
   if(!group)throw Error('Unknown Meridian target '+id);
   return {...group,radius:60};
  }
  function place(point,keepContacts=false){
   if(typeof point==='string'){
    const id=point,group=target(id),preferred={x:group.x,y:group.y+55};
    // Keep the south-side crossing pose for the sight-obstruction test. The
    // transfer's equivalent offset is inside a real campaign building; use
    // the already verified ground planner's reachable endpoint in that case.
    point=!collide(preferred.x,preferred.y,21)&&WC.movement.clearPathAt(preferred.x,preferred.y,0,21)&&lineClear(preferred,group)
     ?preferred:pathTo(id).points.at(-1);
   }
   if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||collide(point.x,point.y,17))throw Error('Mission fixture position must be clear campaign ground.');
   if(!keepContacts)WC.input.clear();
   WC.movement.placeForVerification(point);paused=false;pausedRender=false;last=performance.now();render();return snapshot();
  }
  function pathTo(id){
   if(stage!==0||WC.movement.isTraining())throw Error('Mission routes require the actual Chapter 1 map.');
   const goal=target(id),grid=20,radius=21,clear=(x,y)=>!collide(x,y,radius)&&WC.movement.clearPathAt(x,y,0,radius);
   const start={x:p.x,y:p.y},nodes=[{...start,parent:-1}],seen=new Set(['0,0']);
   if(!clear(start.x,start.y))throw Error('Mission ground-route start lacks its planning clearance.');
   for(let n=0;n<nodes.length;n++){
    const at=nodes[n];
    if(Math.hypot(at.x-goal.x,at.y-goal.y)<goal.radius&&lineClear(at,goal)){
     const raw=[];for(let i=n;i>=0;i=nodes[i].parent)raw.push({x:nodes[i].x,y:nodes[i].y});raw.reverse();
     const points=raw.filter((point,i)=>i===0||i===raw.length-1||
      Math.abs((point.x-raw[i-1].x)-(raw[i+1].x-point.x))>.01||Math.abs((point.y-raw[i-1].y)-(raw[i+1].y-point.y))>.01);
     return {id,hero:save.hero,target:goal,points,planningRadius:radius,groundCells:seen.size,distance:(raw.length-1)*grid};
    }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const x=at.x+dx*grid,y=at.y+dy*grid,key=Math.round((x-start.x)/grid)+','+Math.round((y-start.y)/grid);
     if(seen.has(key))continue;
     if([1,2,3,4].every(part=>clear(at.x+dx*grid*part/4,at.y+dy*grid*part/4))){seen.add(key);nodes.push({x,y,parent:n});}
    }
    if(nodes.length>30000)throw Error('Mission path search exceeded the campaign bounds.');
   }
   throw Error('No ground route to '+id);
  }
  function defeatWave(){
   if(stage!==0||!['fight','fight2','boss'].includes(phase))throw Error('Only a live Chapter 1 wave may be defeated by this fixture.');
   paused=false;for(const enemy of enemies)if(enemy.hp>0)hurt(enemy,enemy.hp+1,0);update(0);return render();
  }
  window.__wcRPG.mission=Object.freeze({
   setup,snapshot,render,place,pathTo,defeatWave,
   screenInput:(x,y)=>WC.stationCamera.screenInput(x,y),
   walkable:()=>!collide(p.x,p.y,17)&&WC.movement.clearPathAt(p.x,p.y,0,17),
   failCheckpointWrites:value=>{failWrites=!!value;return snapshot();},
   writeCheckpoint:value=>{priorSet.call(localStorage,checkpointKey,JSON.stringify(value));return storage();},
   restore:()=>{WC.input.clear();restoreCheckpoint();return render();},
   directUse:intentKey=>{const accepted=WC.missionRescue.interact(intentKey);return {...render(),accepted};},
   completeAgain:()=>{WC.missionRescue.completeIfReady();return snapshot();},
   die:()=>{WC.input.clear();paused=false;p.hp=0;update(0);return snapshot();},
   wallBetween:id=>{const group=target(id);buildings=[...buildings,{x:group.x-24,y:group.y+20,w:48,d:10,h:68,c:0,lit:0}];return render();},
   addCar:()=>{props.push({x:p.x+15,y:p.y,hp:2,type:'car',color:.2});return snapshot();}
  });
 })();
}
