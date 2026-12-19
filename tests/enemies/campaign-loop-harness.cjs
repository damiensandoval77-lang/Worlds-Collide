/* Real immutable campaign enemy-loop extraction; lightweight engine stubs only. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const patches=[
 ['if(stage>=0&&!cleared){for(let e of enemies)','WC.enemyTurns.prepare(dt);if(stage>=0&&!cleared){for(let e of enemies)'],
 ['}else if(e.cool<=0){e.attackCount++;','}else if(e.cool<=0&&WC.enemyTurns.allow(e)){e.attackCount++;'],
 ['e.cool=e.boss?2.0:1.45} }let alive=enemies.filter(e=>e.hp>0);','e.cool=e.boss?2.0:1.45;WC.enemyTurns.committed(e)} }let alive=enemies.filter(e=>e.hp>0);'],
 ['if(hit&&lineClear(e,p))damagePlayer(e.boss?19+stage*1.5:9+stage*.5,.55);e.mode=null','WC.enemyTurns.beforeContact(e,kind,hit);if(hit&&lineClear(e,p))damagePlayer(e.boss?19+stage*1.5:9+stage*.5,.55);WC.enemyTurns.afterContact(e);e.mode=null']
];
function patchedLoop(){
 const source=fs.readFileSync(path.join(root,'build-parts/part-013.txt'),'utf8');
 const begin=source.indexOf(patches[0][0]),end=source.indexOf('cam.x+=(p.x-cam.x)',begin);
 if(begin<0||end<begin)throw Error('Immutable campaign loop boundary changed.');
 let loop=source.slice(begin,end);
 for(const [old,next]of patches){
  if(loop.split(old).length!==2)throw Error('Enemy hook must match exactly once: '+old);
  loop=loop.replace(old,next);
 }
 return loop;
}
function actor(kind='melee',x=40,y=0){return {x,y,hp:55,max:55,boss:false,color:'#f00',face:-1,stun:0,hit:0,cool:0,step:0,wind:0,kind,attackCount:0,charge:0,tx:x,ty:y};}
function harness(options={}){
 const calls=[];
 const context={Math,URLSearchParams,location:{search:'?verify'},stage:options.stage??0,phase:options.phase??'fight',cleared:false,time:0,paused:false,bossMade:false,
  p:{x:0,y:0,hp:210,energy:100,inv:0},enemies:options.enemies||[actor('melee',40),actor('ranged',120),actor('brute',90)],buildings:[],beams:[],save:{hero:0},guarding:false,
  WC:{movement:{isTraining:()=>!!options.training},runtime:Array.from({length:6},()=>({barrier:0}))},calls,
  distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),lineClear:(e,p)=>!e.blocked,
  move(e,dx,dy){e.x+=dx;e.y+=dy;},enemyMove(e,dx,dy,dt,speed){if(e.wcRootUntil>context.time)return;const d=Math.hypot(dx,dy)||1;e.x+=dx/d*speed*dt;e.y+=dy/d*speed*dt;},
  ring(){},burst(){},say(){},saveCheckpoint(){calls.push({kind:'checkpoint'});},beginSite(){context.phase='task';},finish(){context.cleared=true;},lose(){context.WC.enemyTurns.reset('defeat');context.paused=true;},
  damagePlayer(amount,inv){calls.push({kind:'damage',time:context.time,amount,inv});if(options.damage)return options.damage(context,amount,inv);if(context.p.inv>0)return false;context.p.hp-=amount;context.p.inv=inv;return true;}
 };
 vm.createContext(context);
 for(const name of ['attack-director.js','attack-director-adapter.js'])vm.runInContext(fs.readFileSync(path.join(root,'features/enemies',name),'utf8'),context,{filename:name});
 vm.runInContext('function update(dt){time+=dt;p.inv=Math.max(0,p.inv-dt);'+patchedLoop()+'}',context,{filename:'actual-campaign-loop-with-counted-hooks.js'});
 return {context,calls,step(seconds){let left=seconds;while(left>1e-9){const dt=Math.min(1/60,left);context.update(dt);left-=dt;}return JSON.parse(JSON.stringify(context.WC.enemyTurns.snapshot()));},snapshot(){return JSON.parse(JSON.stringify(context.WC.enemyTurns.snapshot()));}};
}
module.exports={harness,actor,patchedLoop};
