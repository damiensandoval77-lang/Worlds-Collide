/* Source-derived VM integration, not a rendered/browser acceptance substitute. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const hooks=JSON.parse(fs.readFileSync(path.join(root,'company/requests/missions/MIS-001-hooks.json'),'utf8')).hooks;
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
function applyHooks(source,kind) {
 for(const hook of hooks.filter(item=>item.source===kind)){
  const applied=source.split(hook.new).length-1;
  if(applied){
   // Shared input is already integrated in the release checkout; prove its
   // exact single replacement instead of applying the same hook twice.
   assert.equal(applied,hook.count,'One integrated hook '+hook.id);
   assert.equal(source.split(hook.old).length-1,hook.new.split(hook.old).length-1,'No unpatched duplicate '+hook.id);
  }else{
   assert.equal(source.split(hook.old).length-1,hook.count,'Exact hook '+hook.id);
   source=source.replace(hook.old,hook.new);
  }
 }
 return source;
}
function line(source,start){const found=source.split('\n').find(item=>item.startsWith(start));assert(found,'Source line '+start);return found;}
function block(source,start,end){const from=source.indexOf(start);assert(from>=0,start);const to=source.indexOf(end,from);assert(to>from,end);return source.slice(from,to);}
function createHarness(durable=new Map()) {
 const storage={durable,writes:[],fail:false};
 const nodes=new Map(),geometry=[];
 const node=id=>{
  if(!nodes.has(id))nodes.set(id,{id,textContent:'',innerHTML:'',style:{},classList:{add(){},remove(){},toggle(){}},append(child){this.textContent+=child.textContent;}});
  return nodes.get(id);
 };
 const sandbox={console,Math,JSON,Number,Set,Map,innerWidth:844,innerHeight:390,performance:{now:()=>0},
  document:{hidden:false,createElement:()=>({textContent:''})},
  localStorage:{getItem:key=>durable.get(key)||null,setItem(key,value){storage.writes.push({key,value});if(storage.fail&&key==='worlds-collide-v9-checkpoint')throw Error('Injected checkpoint write failure');durable.set(key,value);},removeItem:key=>durable.delete(key)},
  $:node,knob:node('knob'),guardBtn:node('guard'),C:{},geometry,
  box:(...args)=>geometry.push({kind:'box',args}),limb:(...args)=>geometry.push({kind:'limb',args}),ellipsoid:(...args)=>geometry.push({kind:'ellipsoid',args}),hoop:(...args)=>geometry.push({kind:'hoop',args}),
  labelAt:(...args)=>geometry.push({kind:'label',args}),wcText:(id,value)=>{node(id).textContent=String(value);},wcStyle:(id,key,value)=>{node(id).style[key]=value;},wcHTML:(id,value)=>{node(id).innerHTML=value;},updatePortrait(){},rigAction(){}};
 const context=vm.createContext(sandbox);
 const engine=applyHooks(read('build-parts/part-013.txt'),'engine'),input=applyHooks(read('game-input.js'),'input');
 const headers=[
  "const PI=Math.PI,TAU=PI*2;const WC={movement:{isTraining:()=>false},spaceship:null};const metrics={transitions:0};function missionMenu(){};function heroMenu(){};",
  line(read('build-parts/part-012.txt'),'const heroes='),
  block(engine,'const missions=[','let save='),
  line(engine,'let save='),line(engine,'let collected='),
  line(engine,'const hero=').split('function resize')[0],
  line(engine,'function say('),
  block(engine,'const chapterRoutes=[','const hubSites='),line(engine,'const hubSites='),line(engine,'const stationPlan='),
  block(engine,'function stationLayout()','function useStation('),line(engine,'function useStation('),
  line(engine,'let routeProgress='),line(engine,'const checkpointKey='),line(engine,'try{const v=JSON.parse(localStorage.getItem(hubClaimsKey)')
 ];
 const functions=['saveCheckpoint','clearCheckpoint','routeSite','freePoint','spawnGroup','beginSite','completeSite','hitSite','restoreCheckpoint',
  'districtAt','lineClear','enemyMove','damagePlayer','resetPlayer','makeMap','hub','spawn','collide','burst','smashProps','attack','special','dash','throwCar','interact','finish','lose','update'];
 const source=headers.concat(functions.map(name=>line(engine,'function '+name+'('))).join('\n');
 vm.runInContext(source,context,{filename:'actual-campaign-functions.js'});
 vm.runInContext(read('features/missions/meridian-rescue.js')+'\n'+read('features/missions/meridian-rescue-adapter.js'),context);
 vm.runInContext(block(input,'WC.contextInteraction=function()','// Show nearby destinations'),context);
 vm.runInContext(`
 const canonicalComplete=completeSite;
 completeSite=function(){const before=phase;canonicalComplete();if(before==='task'&&phase==='fight2')metrics.transitions++;};
 const copy=value=>JSON.parse(JSON.stringify(value));
 function snapshot(){return copy({stage,phase,hero:save.hero,paused,storageOK,checkpoint,save,player:p,enemies,
  objective:WC.missionRescue.snapshot(),context:WC.contextInteraction(),transitions:metrics.transitions,message:$('message').textContent});}
 function place(x,y){p.x=x;p.y=y;cam.x=x;cam.y=y;return snapshot();}
 function task(heroIndex=0){save.hero=heroIndex;start(0);const opening=enemies.filter(e=>e.hp>0).length;for(const enemy of enemies)hurt(enemy,9999);update(0);return {...snapshot(),opening};}
 function use(){paused=false;interact();return snapshot();}
 function setCheckpoint(value){checkpoint=copy(value);restoreCheckpoint();return snapshot();}
 function reach(target,radius=60){
  const step=20,limit=Math.floor((area-22)/step),queue=[{x:p.x,y:p.y,parent:-1}],seen=new Set([p.x+','+p.y]);
  const clear=(x,y)=>!collide(x,y,20);
  if(!clear(p.x,p.y))return null;
  for(let n=0;n<queue.length;n++){
   const at=queue[n];
   if(Math.hypot(at.x-target.x,at.y-target.y)<radius&&lineClear(at,target)){
    const points=[];for(let i=n;i>=0;i=queue[i].parent)points.push({x:queue[i].x,y:queue[i].y});return points.reverse();
   }
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const x=at.x+dx*step,y=at.y+dy*step,key=x+','+y;
    if(Math.abs(x)>limit*step||Math.abs(y)>limit*step||seen.has(key))continue;
    if([1,2,3,4].every(part=>clear(at.x+dx*step*part/4,at.y+dy*step*part/4))){seen.add(key);queue.push({x,y,parent:n});}
   }
  }
  return null;
 }
 globalThis.api={snapshot,place,task,use,setCheckpoint,reach,
  restore:()=>{restoreCheckpoint();return snapshot();},
  retry:()=>{p.hp=0;paused=false;update(0);$('retry').onclick();return snapshot();},
  hub:()=>{hub();return snapshot();},start:()=>{start(0);return snapshot();},
  advance:dt=>{paused=false;update(dt);return snapshot();},
  defeat:()=>{for(const e of enemies)if(e.hp>0)hurt(e,9999);update(0);return snapshot();},
  switchHero:i=>{save.hero=i;return snapshot();},
  set:values=>{if('paused'in values)paused=values.paused;if('carry'in values)p.carry=values.carry;if(values.car)props.push(values.car);if(values.wall)buildings.push(values.wall);if('stage'in values)stage=values.stage;if('phase'in values)phase=values.phase;return snapshot();},
  directUse:key=>{const accepted=WC.missionRescue.interact(key);return {...snapshot(),accepted};},
  completeAgain:()=>{WC.missionRescue.completeIfReady();return snapshot();},
  draw:()=>{geometry.length=0;WC.missionRescue.draw();WC.missionRescue.labels(0);wcDrawStatus();return {geometry:copy(geometry),hud:$('objective').textContent,prompt:$('prompt').textContent,markers:WC.missionRescue.markers()};}
 };
 `,context);
 const api=Object.fromEntries(Object.entries(sandbox.api).map(([name,fn])=>[name,(...args)=>JSON.parse(JSON.stringify(fn(...args)))]));
 return {api,storage,nodes};
}
module.exports={createHarness,applyHooks};
