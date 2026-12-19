/* Narrow engine hooks for MIS-001. The coordinator installs the counted call sites. */
(function () {
 'use strict';
 if(!WC.meridianRescueRules)throw Error('Meridian rescue rules must load before the mission adapter.');
 const rules=WC.meridianRescueRules,rescue=rules.createMeridianRescue();
 const none=()=>({available:false,label:'USE',prompt:'',kind:'none',targetName:''});
 function view() {
  return {stage,phase,player:p,paused,hidden:typeof document!=='undefined'&&document.hidden,
   portrait:typeof H!=='undefined'&&typeof W!=='undefined'&&H>W,
   training:!!WC.movement?.isTraining(),canSee:group=>lineClear(p,group)};
 }
 function active() {return rules.isTask(view());}
 function vehicle() {
  if(hero().name!=='Faultline')return null;
  return props.filter(item=>item.hp>0&&item.type==='car'&&distance(p,item)<90)
   .sort((a,b)=>distance(p,a)-distance(p,b))[0]||null;
 }
 function context() {
  if(!active())return null;
  if(p.carry)return {available:true,label:'THROW',prompt:p.carry.shipCargo?'THROW · CARGO':'THROW · VEHICLE',kind:'throw',targetName:p.carry.shipCargo?'Carried cargo':'Carried vehicle'};
  const pending=rescue.context(view());
  if(pending)return pending;
  const car=vehicle();
  return car?{available:true,label:'GRAB',prompt:car.shipCargo?'GRAB · CARGO':'GRAB · VEHICLE',kind:'vehicle',targetName:car.shipCargo?'Nearby cargo':'Nearby vehicle'}:none();
 }
 function completeIfReady() {
  if(!rescue.claimCompletion(view()))return false;
  // The canonical transition owns phase, two reinforcements, checkpoint and copy.
  completeSite();return true;
 }
 function interact(intentKey) {
  if(!active())return false;
  const current=view();
  if(current.paused||current.hidden||current.portrait)return false;
  // Carry is also checked here so direct callers obey the same priority.
  if(p.carry){throwCar();return true;}
  const result=rescue.activate(current,intentKey);
  if(result.accepted){
   ring(p.x,p.y,'#a8e4b8',56);
   if(!completeIfReady()){
    saveCheckpoint();
    say('Group safe. Reach the other marked street.',4);
   }
   pausedRender=false;return true;
  }
  // A failed/stale rescue intent cannot become an unrelated vehicle action.
  if(intentKey!==undefined)return false;
  const car=vehicle();
  if(car){car.hp=0;p.carry=car;say('Vehicle grabbed · USE to throw',3);pausedRender=false;return true;}
  return false;
 }
 function markers() {
  if(!active())return [];
  return rescue.snapshot().groups.map(group=>({...group,color:group.rescued?'#91bda7':group.color,radius:group.rescued?4:7}));
 }
 function drawCivilian(group,dx,dz,index) {
  const x=group.x+dx,z=group.y+dz,skin=['#b88263','#d3a584','#8f6151'][index],coat=index===1?'#52677c':group.color;
  limb([x-3,3,z],[x-3,15,z],2.6,2.4,'#334657',0,5);
  limb([x+3,3,z],[x+3,15,z],2.6,2.4,'#334657',0,5);
  box(x,15,z,11,17,8,coat);
  box(x,20,z+4.2,2,8,1,'#e2ece7',.08);
  limb([x-6,29,z],[x-8,17,z+1],2,1.8,coat,0,5);
  limb([x+6,29,z],[x+8,17,z+1],2,1.8,coat,0,5);
  ellipsoid([x,38,z],[4.8,5.8,4.8],skin,0,0,4,6);
 }
 function draw() {
  if(!active())return false;
  for(const group of rescue.snapshot().groups){
   if(group.rescued){hoop(group.x,2.4,group.y,37,1.3,'#91bda7',.3);continue;}
   const transfer=group.formation==='transfer',color=group.color;
   // Painted landing marks and a portable beacon have no collision footprint.
   box(group.x,1.3,group.y,53,1.3,44,'#435765');
   for(const dx of [-23,23])box(group.x+dx,2.2,group.y,3,1,40,color,.18);
   for(const [index,offset] of (transfer?[[0,[-13,7]],[1,[10,-6]],[2,[17,12]]]:[[0,[-17,0]],[1,[0,-8]],[2,[17,0]]]))drawCivilian(group,offset[0],offset[1],index);
   const bx=group.x-33,bz=group.y-17;
   box(bx,3,bz,13,5,13,'#293c4d');box(bx,8,bz,3,29,3,'#829ba8');
   box(bx,37,bz,12,9,6,color,.8);
   if(transfer){
    box(group.x+31,3,group.y+15,12,10,14,'#d2ddda');
    box(group.x+31,13.1,group.y+15,3,1,9,color,.1);
    box(group.x+31,13.2,group.y+15,9,1,3,color,.1);
   }else{
    for(const dx of [-8,8])box(group.x+dx,2.5,group.y+30,10,1,5,color,.25,.45);
   }
   hoop(group.x,2.5,group.y,46,1.8,color,.5);
  }
  return true;
 }
 function labels(index=0) {
  for(const group of markers())labelAt(index++,group.name.toUpperCase()+(group.rescued?' · SAFE':' · CIVILIANS'),group.x,82,group.y,group.rescued?'#b0d4be':group.color);
  return index;
 }
 WC.missionRescue=Object.freeze({
  active,context,interact,completeIfReady,markers,draw,labels,
  begin:()=>rescue.begin(view()),
  reset:()=>rescue.reset(),
  checkpoint:base=>rescue.checkpoint(base,view()),
  restore:captured=>{rescue.restore(captured,view());return completeIfReady();},
  objectiveText:()=>rescue.objectiveText(view()),
  snapshot:()=>({...rescue.snapshot(),active:active()})
 });
})();
