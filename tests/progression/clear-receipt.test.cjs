'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createClearReceipt,renderClearReceipt,createCompletionNavigation}=require('../../features/progression/clear-receipt.js');
const source=fs.readFileSync(path.join(__dirname,'../../rpg-combat.js'),'utf8');
// Exercise the real loader, point budget, XP clamp and persistence functions.
// Rendering/combat need a browser, so stop only after their actual declarations.
function realMastery(initial={}) {
 const values=new Map([['worlds-collide-rpg-v1',JSON.stringify({version:1,heroes:initial})]]),writes=[];
 const context={save:{hero:0},storageOK:true,time:0,p:{energy:100},say(){},
  localStorage:{getItem:key=>values.get(key)||null,setItem:(key,value)=>{writes.push({key,value});values.set(key,value);}}};
 vm.createContext(context);
 const boundary=source.indexOf('  function charge(n)');assert(boundary>0,'Actual mastery implementation remains discoverable');
 vm.runInContext(source.slice(0,boundary)+'return {kits,getProgress,gainXP,unlock,equip};})(); globalThis.testWC=WC;',context);
 return {context,game:context.testWC,values,writes};
}
function receiptFrom(game,hero=0,id=1) {
 const before=game.getProgress(hero);game.gainXP(90,hero);const after=game.getProgress(hero);
 return createClearReceipt({completionId:id,stage:0,hero,heroName:game.kits[hero].name,before,after,storageOK:true});
}
for(const [xp,after,earned,points,level,progress] of [[0,90,90,0,1,'90 / 120 XP'],[100,190,90,1,2,'70 / 120 XP'],[1190,1200,10,1,11,'Max mastery'],[1200,1200,0,0,11,'Max mastery']]) {
 test('Actual clear grant at '+xp+' XP, with spent upgrade points',()=>{
  const {game,writes}=realMastery({faultline:{xp,ranks:{'faultline-force':1,'faultline-reach':1},loadout:['stoneguard','seismic','faultstep']}});
  const receipt=receiptFrom(game);assert.equal(receipt.after.xp,after);assert.equal(receipt.xpEarned,earned);
  assert.equal(receipt.pointsEarned,points);assert.equal(receipt.masteryLevel,level);assert.equal(receipt.progress.label,progress);
  assert.equal(receipt.before.spent,2);assert.deepEqual([...receipt.after.loadout],['stoneguard','seismic','faultstep']);
  assert.equal(receipt.after.points-receipt.before.points,points);assert.equal(writes.length,1,'Only existing grant persists');
  assert.equal(writes[0].key,'worlds-collide-rpg-v1');assert.equal(Object.isFrozen(receipt),true);assert.equal(Object.isFrozen(receipt.before.ranks),true);
 });
}
test('Credited hero and copied receipt survive later spending, equipment and active-hero changes',()=>{
 const {context,game,writes}=realMastery({nightglass:{xp:100,ranks:{},loadout:['smoke','ambush','darts']}});
 const others=game.kits.map((_,i)=>JSON.stringify(game.getProgress(i)));context.save.hero=3;
 const before=game.getProgress(3),afterGrant=(()=>{game.gainXP(90);return game.getProgress(3);})();
 const receipt=createClearReceipt({completionId:8,stage:0,hero:3,heroName:game.kits[3].name,before,after:afterGrant,storageOK:true});
 const frozen=JSON.stringify(receipt);context.save.hero=1;game.unlock(3,'nightglass-force');game.equip(3,0,'darts');
 afterGrant.xp=0;afterGrant.ranks['nightglass-force']=99;afterGrant.loadout[0]='wrong';
 assert.equal(JSON.stringify(receipt),frozen);assert.equal(receipt.hero,3);assert.equal(receipt.heroName,'Nightglass');assert.equal(receipt.pointsEarned,1);
 for(let i=0;i<6;i++)if(i!==3)assert.equal(JSON.stringify(game.getProgress(i)),others[i]);
 assert.equal(writes.length,3,'Presentation added no persistence');
});
test('Markup names the earned grant and escapes credited hero text',()=>{
 const {game}=realMastery();const original=receiptFrom(game);
 const receipt=createClearReceipt({...original,heroName:'<Faultline & crew> & "friends"'});
 const html=renderClearReceipt(receipt);assert.match(html,/&lt;Faultline &amp; crew&gt;/);assert.doesNotMatch(html,/<Faultline/);
 assert.match(html,/Chapter clear reward/);assert.match(html,/>\+90 XP</);assert.match(html,/\+0 upgrade points earned/);
 assert.doesNotMatch(html,/Progress saved|shard|localStorage|onclick/);
});
test('One shared token consumes before reentrant callbacks, repeated actions and errors',()=>{
 const nav=createCompletionNavigation(),receipt={completionId:1},token=nav.begin(receipt);let actions=0;
 assert.equal(token.activate('replay',()=>{actions++;assert.equal(token.activate('next',()=>actions++),false);}),true);
 assert.equal(token.activate('station',()=>actions++),false);assert.equal(actions,1);
 assert.equal(token.snapshot().action,'replay');assert.equal(token.snapshot().consumed,true);
 const failed=nav.begin({completionId:2});assert.throws(()=>failed.activate('next',()=>{throw Error('canonical navigation failed');}),/canonical navigation failed/);
 assert.equal(failed.activate('replay',()=>actions++),false,'Failure never reopens a consumed completion');
});
test('Close/replacement invalidates old actions before a new completion exists',()=>{
 const nav=createCompletionNavigation();let starts=0;
 const first=nav.begin({completionId:1});nav.invalidate();assert.equal(first.activate('replay',()=>starts++),false);
 const second=nav.begin({completionId:2}),third=nav.begin({completionId:3});
 assert.equal(first.activate('station',()=>starts++),false);assert.equal(second.activate('next',()=>starts++),false);
 assert.equal(third.activate('replay',()=>starts++),true);assert.equal(starts,1);
 nav.invalidate();assert.equal(nav.snapshot(),null);
});
test('Invalid or reversed capture is rejected rather than producing fabricated rewards',()=>{
 const {game}=realMastery(),good=receiptFrom(game);
 assert.throws(()=>createClearReceipt({...good,after:{...good.after,xp:NaN}}),/Invalid/);
 assert.throws(()=>createClearReceipt({...good,before:good.after,after:good.before}),/same grant/);
 assert.throws(()=>createClearReceipt({...good,heroName:''}),/hero name/);
});
