/* Exercise the actual integrated rpg-combat.js resolver in a small VM.
 * The adapter is not copied into this test. Engine effects are recorded stubs;
 * full collision, input and rendered acceptance live in the browser verifier.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const presentation=require('../../features/combat/finisher-presentation.js');
const sourcePath=process.argv[2]||path.resolve(__dirname,'../../rpg-combat.js');
const source=fs.readFileSync(sourcePath,'utf8').split('/* Engine adapters keep original campaign, checkpoints, collision and renderer. */')[0];
let passed=0;
function check(name,run){run();passed++;console.log('PASS:',name);}
function world({enemy=true,wall=false}={}){
  const storage=new Map(),effects={props:0,site:0,damage:[]};
  const context={console,Math,JSON,Number,Object,Array,Set,Map,Infinity,Float32Array,
    save:{hero:0},time:0,paused:false,cleared:false,guarding:false,keys:{},joy:{x:0,y:0},
    p:{hp:400,energy:100,attack:0,dash:0,combo:0,dx:1,dy:0,x:0,y:0,jumpHeight:0},
    enemies:enemy?[{x:45,y:0,hp:1000,max:1000,stun:0,hit:0,kind:'melee',training:true}]:[],
    stage:0,combo:0,comboTime:0,shake:0,beams:[],storageOK:true,
    localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
    hero:()=>({hp:400,speed:197.5}),say:()=>{},persist:()=>{},distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),lineClear:()=>!wall,
    hurt:(enemy,amount)=>{effects.damage.push(amount);enemy.hp-=amount;},move:(entity,x,y)=>{entity.x+=x;entity.y+=y;},
    ring:()=>{},burst:()=>{},smashProps:()=>{effects.props++;},hitSite:()=>{effects.site++;},collide:()=>false,
    rigAction:(name,duration)=>{context.p.rigAction=name;context.p.rigStarted=context.time;context.p.rigUntil=context.time+duration;}
  };
  vm.createContext(context);vm.runInContext(source+'\nglobalThis.wc=WC;',context,{filename:sourcePath});
  assert.equal(typeof context.wc.combat.presentationState,'function','Integrated nonallocating presentationState adapter is required');
  const advance=seconds=>{context.time+=seconds;context.p.attack=Math.max(0,context.p.attack-seconds);context.wc.tick(seconds);};
  const third=()=>{assert(context.wc.basicAttack());advance(.44);assert(context.wc.basicAttack());advance(.48);assert(context.wc.basicAttack());return context.wc.combat.presentationState();};
  const sample=()=>{const angles=new Float32Array(57),swing=context.wc.combat.presentationState();return{flags:presentation.sampleInto(swing,context.time,angles),angles,swing};};
  return{context,storage,effects,advance,third,sample};
}
check('Real basicAttack owns an exact, monotonic swing identity and unchanged mechanics',()=>{
  const {context:c,effects,advance,third}=world(),swing=third();
  assert.equal(swing.hero,0);assert.equal(swing.step,2);assert.equal(swing.action,'basic');
  assert(Number.isSafeInteger(swing.id)&&swing.id>=3);assert.equal(swing.confirmedHits,0);assert.equal(swing.hit,false);
  assert(Math.abs(swing.at-swing.started-.16)<1e-9);assert(Math.abs(swing.until-swing.started-.64)<1e-9);assert.equal(swing.range,120);
  const firstID=swing.id;advance(.65);assert(c.wc.basicAttack());assert(c.wc.combat.presentationState().id>firstID);
  assert.deepEqual(effects.damage.slice(0,3),[28,34,46]);
});
check('The resolver confirms actual enemy contact only at the existing impact time',()=>{
  const {effects,advance,third,sample}=world(),swing=third();
  const before=effects.damage.length;advance(.159);
  assert.equal(effects.damage.length,before);assert.equal(sample().swing.confirmedHits,0);
  advance(.001);assert.equal(effects.damage.length,before+1);assert.equal(effects.damage.at(-1),46);
  assert.equal(sample().swing.confirmedHits,1);assert.equal(sample().swing.hit,true);
  advance(.035);assert.equal(sample().flags,2);assert.equal(sample().swing,swing,'Same authoritative record; no event-history copy');
});
check('Prop/site-only resolution has a processed phase but no enemy-contact accent',()=>{
  const {effects,advance,third,sample}=world({enemy:false});third();
  const before={props:effects.props,site:effects.site};advance(.2);
  assert.equal(effects.props,before.props+1);assert.equal(effects.site,before.site+1);
  assert.equal(sample().swing.hit,true);assert.equal(sample().swing.confirmedHits,0);assert.equal(sample().flags,0);
  assert.deepEqual(effects.damage,[]);
});
check('Blocked sight rejects the target and produces no impact accent',()=>{
  const {effects,advance,third,sample}=world({wall:true});third();advance(.2);
  assert.equal(sample().swing.confirmedHits,0);assert.equal(sample().flags,0);assert.deepEqual(effects.damage,[]);
});
check('Presentation reads return the same live record without changing gameplay or storage',()=>{
  const {context:c,storage,advance,third,sample}=world();third();advance(.1);
  const before=JSON.stringify({p:c.p,enemies:c.enemies,storage:[...storage]}),record=c.wc.combat.presentationState();
  for(let n=0;n<1000;n++){assert.equal(c.wc.combat.presentationState(),record);sample();}
  assert.equal(JSON.stringify({p:c.p,enemies:c.enemies,storage:[...storage]}),before);
});
check('Pause, clear, death, guard and hero mismatch make the live getter ineligible',()=>{
  for(const mutate of [c=>c.paused=true,c=>c.cleared=true,c=>c.p.hp=0,c=>c.guarding=true,c=>c.save.hero=1]){
    const {context:c,advance,third,sample}=world();third();advance(.1);mutate(c);
    assert.equal(c.wc.combat.presentationState(),null);assert.equal(sample().flags,0);
  }
});
check('Dodge and clearInput cancel before contact; no delayed hit or accent survives',()=>{
  for(const cancel of [c=>c.wc.combat.cancelForDodge(),c=>c.wc.clearInput(),c=>c.wc.reset()]){
    const {context:c,effects,advance,third,sample}=world();third();advance(.1);const before=effects.damage.length;
    cancel(c);advance(.2);assert.equal(effects.damage.length,before);assert.equal(sample().swing,null);assert.equal(sample().flags,0);
  }
});
check('A following skill or ultimate cannot inherit a confirmed finisher identity',()=>{
  for(const action of [c=>c.wc.cast(2),c=>{c.wc.runtime[0].charge=100;return c.wc.ultimate();}]){
    const {context:c,advance,third,sample}=world();third();advance(.2);assert.equal(sample().flags,2);
    assert(action(c));assert.equal(c.p.rigAction,'power');assert.equal(sample().swing,null);assert.equal(sample().flags,0);
  }
});
check('Clearing at pause invalidates the swing permanently after resume',()=>{
  const {context:c,advance,third,sample}=world();third();advance(.2);c.paused=true;c.wc.clearInput();
  assert.equal(sample().flags,0);c.paused=false;assert.equal(sample().swing,null);assert.equal(sample().flags,0);
});
check('Expiry leaves no contribution and no gameplay reward',()=>{
  const {context:c,storage,advance,third,sample}=world();third();advance(.65);
  assert.equal(sample().swing,null);assert.equal(sample().flags,0);assert.equal(c.p.energy,100);assert.equal(storage.size,0);
});
console.log(`Finisher actual-resolver contract: ${passed} groups passed. Engine effect stubs are not rendered or live acceptance.`);
