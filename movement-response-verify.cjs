/* Numerical acceptance samples the shipped engine and checks the movement
 * module independently at bounded frame rates, without a rendering workload. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const oldSpeeds=[158,192,188,258,226,163],buffs=[1.25,1.15,1.18,1.10,1.12,1.22];
const round=n=>Math.round(n*1000)/1000;

// Self-contained so the same sampling procedure runs against the real browser.
function measure(driver,dt=1/60){
 const rows=[];
 const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
 for(let hero=0;hero<6;hero++){
  let state=driver.reset(hero),row={hero,name:state.name,speed:state.movement.profile.speed};
  driver.input(0,-1);let elapsed=0;
  while(state.player.moveY>-.9&&elapsed<1){state=driver.step(dt);elapsed+=dt;}
  row.pickupSeconds=elapsed;row.pickupVelocity=-state.player.moveY;
  driver.reset(hero);driver.input(0,-1);const before=driver.step(.6);state=driver.step(.2);
  row.measuredSpeed=distance(before.player,state.player)/.2;
  const stopStart=state;driver.input(0,0);elapsed=0;
  while(Math.hypot(state.player.moveX,state.player.moveY)>.001&&elapsed<.4){state=driver.step(dt);elapsed+=dt;}
  row.stopDistance=distance(stopStart.player,state.player);row.stopSeconds=elapsed;row.stopped=Math.hypot(state.player.moveX,state.player.moveY)<.001;
  driver.reset(hero);driver.input(0,-1);driver.step(.45);driver.input(0,1);elapsed=0;state=driver.read();
  while(state.player.moveY<.2&&elapsed<.3){state=driver.step(dt);elapsed+=dt;}
  row.reverseSeconds=elapsed;row.reverseVelocity=state.player.moveY;
  driver.reset(hero);driver.input(0,-1);driver.step(.35);driver.input(1,0);state=driver.step(.2);
  row.turnErrorDegrees=Math.abs(Math.atan2(state.player.dy,state.player.dx))*180/Math.PI;
  driver.reset(hero);driver.input(.35,0);const analogBefore=driver.step(.6);state=driver.step(.2);
  row.analogRatio=distance(analogBefore.player,state.player)/(.2*row.speed);
  rows.push(row);
 }
 return rows;
}

function assertRows(rows,label){
 assert.equal(rows.length,6,label+' measures all six heroes');
 for(const row of rows){
  const expected=oldSpeeds[row.hero]*buffs[row.hero];
  assert(Math.abs(row.speed-expected)<.00001,row.name+' gets the agreed speed buff');
  assert(Math.abs(row.measuredSpeed-expected)<.08,row.name+' reaches the actual promised travel speed');
  assert(row.pickupVelocity>=.9&&row.pickupSeconds<=.151,row.name+' reaches 90% of travel speed within 150 ms');
  assert(row.stopped&&row.stopSeconds<=.181,row.name+' settles promptly after release');
  assert(row.stopDistance<5.8,row.name+' does not coast excessively after release');
  assert(row.reverseVelocity>=.2&&row.reverseSeconds<=.051,row.name+' responds to reversal within 50 ms');
  assert(row.turnErrorDegrees<15,row.name+' faces a 90-degree turn within 200 ms');
  assert(Math.abs(row.analogRatio-.35)<.001,row.name+' preserves accurate proportional walking speed');
 }
 assert(rows[3].measuredSpeed>Math.max(...rows.filter(r=>r.hero!==3).map(r=>r.measuredSpeed)),'Nightglass remains fastest on the ground');
 assert(rows[0].pickupSeconds>rows[3].pickupSeconds,'Faultline retains heavier pickup than Nightglass');
 assert(rows[0].reverseSeconds>rows[3].reverseSeconds,'The heavy and agile turn identities remain distinct');
}

function vmDriver(source,dt=1/60){
 const names=['Faultline','Daybreak','Stormwright','Nightglass','Silkshift','Aegis'],noop=()=>{};
 const ctx=vm.createContext({console,Math,Set,URLSearchParams,location:{search:'?verify=1'},
  heroes:names.map((name,i)=>({name,speed:oldSpeeds[i],hp:100})),save:{hero:0},buildings:[],area:10000,stage:0,
  p:{},keys:{},joy:{x:0,y:0},cam:{x:0,y:0},time:0,paused:false,cleared:false,guarding:false,shake:0,pausedRender:false,
  props:[],enemies:[],collected:[],portals:[],
  WC:{kits:names.map(()=>({color:'#ffffff'})),runtime:names.map(()=>({charge:0})),training:noop,
   switchHero(i){ctx.save.hero=i;return {ok:true};},clearInput:noop,guardChanged:noop,
   _:{line:noop,rt:()=>({dashHits:new Set()})}},
  move(o,x,y){o.x+=x;o.y+=y;},hero:()=>ctx.heroes[ctx.save.hero],distance:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),
  hub:noop,resetPlayer:noop,interact:noop,wcDrawHubConsoles:noop,rigAction:noop,ring:noop,burst:noop,say:noop,
  hurt:noop,smashProps:noop,lineClear:()=>true,damagePlayer:noop,enemyMove:noop,throwCar:noop,
  hoop:noop,limb:noop,box:noop,labelAt:noop});
 vm.runInContext(source,ctx,{timeout:1000});
 const read=()=>({name:ctx.heroes[ctx.save.hero].name,player:{...ctx.p},movement:ctx.WC.movement.snapshot()});
 const reset=hero=>{
  ctx.save.hero=hero;ctx.buildings=[];ctx.keys={};ctx.joy.x=ctx.joy.y=0;ctx.guarding=false;ctx.paused=false;ctx.cleared=false;
  ctx.p={x:0,y:0,dx:0,dy:-1,moveX:0,moveY:0,jumpHeight:0,vJump:0,flight:0,dash:0,attack:0,hp:100,energy:100,step:0,inv:0};
  ctx.WC.movement.update(0);return read();
 };
 const input=(x,y)=>{ctx.joy.x=x;ctx.joy.y=y;return read();};
 const step=seconds=>{for(let t=0;t<seconds-.00000001;t+=dt){const part=Math.min(dt,seconds-t);ctx.time+=part;ctx.p.dash=Math.max(0,ctx.p.dash-part);ctx.WC.movement.vertical(part);ctx.WC.movement.update(part);ctx.WC.movement.camera(part);}return read();};
 return {reset,input,step,read,ctx};
}

function verifyModule(source){
 const driver=vmDriver(source),rows=measure(driver);assertRows(rows,'Movement module');
 const frameRates=[];
 for(const hz of [30,120]){
  const samples=measure(vmDriver(source,1/hz),1/hz);
  for(const row of samples){
   const reference=rows[row.hero];
   assert(Math.abs(row.measuredSpeed-reference.measuredSpeed)<.05,row.name+' steady speed is stable at '+hz+' Hz');
   assert(row.reverseSeconds<=.067,row.name+' reversal stays responsive at '+hz+' Hz');
   assert(row.stopDistance<7.2,row.name+' remains controlled at '+hz+' Hz');
  }
  frameRates.push({hz,speeds:samples.map(r=>round(r.measuredSpeed)),maxStop:round(Math.max(...samples.map(r=>r.stopDistance)))});
 }
 const {ctx}=driver;
 driver.reset(0);driver.input(0,-1);ctx.WC.movement.jumpPress();const held=driver.step(.5);
 assert(held.movement.charging&&held.player.jumpHeight===0&&held.player.vJump===0,'Faultline walks while charging without an early launch');
 assert(-held.player.y>45,'Faultline can substantially reposition during a held charge');
 const chargeDistance=-held.player.y;ctx.WC.movement.jumpRelease();const released=driver.read();
 assert(released.player.vJump>390&&released.player.vJump<405,'Release retains the existing charge-dependent launch');
 assert.equal(released.movement.lastSignature,'charged-leap','Faultline retains the charged-leap identity');
 driver.reset(0);driver.input(0,-1);ctx.WC.movement.jumpPress();driver.step(.5);ctx.WC.movement.jumpRelease(true);const cancelled=driver.step(.1);
 assert(!cancelled.movement.held&&!cancelled.movement.charging&&cancelled.player.vJump===0&&cancelled.player.jumpHeight===0,'Cancelling a moving charge cannot launch a jump');
 const flights=[];
 for(const indoor of [false,true]){
  driver.reset(1);if(indoor)ctx.buildings=[{x:50,y:-1000,w:40,d:2000,h:80}];
  ctx.WC.movement.update(0);ctx.p.flight=1;ctx.p.jumpHeight=68;driver.input(0,-1);const before=driver.step(.8),after=driver.step(.2);
  const speed=(before.player.y-after.player.y)/.2,expected=(indoor?185:284)*1.15;
  assert(Math.abs(speed-expected)<.02,'Daybreak flight receives the same 15% travel buff '+(indoor?'indoors':'outdoors'));
  assert.equal(after.movement.indoorFlight,indoor,'Flight uses the actual nearby-solid state');
  flights.push({indoor,speed:round(speed)});
 }
 const collision=[];
 for(let hero=0;hero<6;hero++){
  driver.reset(hero);ctx.buildings=[{x:100,y:-1000,w:4,d:2000,h:320}];ctx.WC.movement.update(0);driver.input(1,0);const wall=driver.step(1.2);
  assert(wall.player.x<=83&&wall.player.x>=75,'Faster '+wall.name+' cannot tunnel through a thin wall');
  const before=driver.read();driver.input(1,1);const slide=driver.step(.25);
  assert(slide.player.x<=83&&slide.player.y-before.player.y>20,wall.name+' slides along the wall without freezing tangential movement');
  collision.push({hero,x:round(slide.player.x),slide:round(slide.player.y-before.player.y)});
 }
 return {rows:rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='number'?round(v):v]))),frameRates,chargeDistance:round(chargeDistance),flights,collision};
}

module.exports=async function verifyMovementResponse({browser,url,prefix,report,pass}){
 const moduleResult=verifyModule(fs.readFileSync(path.join(__dirname,'hero-movement.js'),'utf8'));
 const context=await browser.newContext({viewport:{width:1100,height:650},serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(url,{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=>window.__wcRPG&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
  await page.locator('#play').click();await page.evaluate(()=>__wcRPG.freezeClock(true));
  await page.evaluate(()=>__wcRPG.routeSetup(0,'sprint'));
  await page.evaluate(()=>__wcRPG.configure({running:true}));await page.keyboard.press('c');
  const rows=await page.evaluate(source=>{
   const collect=new Function('driver','return ('+source+')(driver)');
   return collect({reset:hero=>__wcRPG.routeSetup(hero,'sprint'),input:(x,y)=>__wcRPG.configure({input:[x,y]}),step:seconds=>__wcRPG.advance(seconds),read:()=>__wcRPG.snapshot()});
  },measure.toString());
  report.movementResponse={module:moduleResult,browser:rows};
  fs.writeFileSync(prefix+'-movement-response-report.json',JSON.stringify(report.movementResponse,null,2));
  assertRows(rows,'Published movement');assert.deepEqual(errors,[],'No movement runtime errors');
  pass('All six heroes receive their measured speed buffs with responsive pickup, braking, reversals and proportional walking',rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,typeof v==='number'?round(v):v]))));
  pass('Moving charge, cancellation, flight and wall collision pass; travel response stays stable at 30, 60 and 120 Hz',{chargeDistance:moduleResult.chargeDistance,flights:moduleResult.flights,frameRates:moduleResult.frameRates,wallCases:moduleResult.collision.length});
 }catch(error){report.movementResponseFailure=String(error);throw error;}
 finally{await context.close();}
};
module.exports.verifyModule=verifyModule;
module.exports.measure=measure;
module.exports.vmDriver=vmDriver;
if(require.main===module){
 const result=verifyModule(fs.readFileSync(path.join(__dirname,'hero-movement.js'),'utf8'));
 if(process.argv[2]==='--baseline')result.baseline=measure(vmDriver(fs.readFileSync(process.argv[3],'utf8')));
 console.log(JSON.stringify(result,null,2));
}
