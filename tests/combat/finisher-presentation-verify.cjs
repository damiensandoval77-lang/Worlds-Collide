/* COM-001 acceptance on the actual assembled game, with matched WebGL renders.
 * Standalone: CHROMIUM_EXECUTABLE=/usr/bin/chromium node tests/combat/finisher-presentation-verify.cjs
 * Capture unchanged v0.29 reference: append --baseline.
 * A running release harness may call this with {browser,url,prefix,report,pass}.
 * Query hooks stage/freeze scenes; movement, attacks, dodge and menus use native
 * browser input. before/after differs only by the query-gated pose preview flag.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'../..');
const isZero=values=>values.every(x=>x===0);

module.exports=async function verifyFinisher({browser,url,prefix='local',report={checks:[],screens:[]},pass,baseline=false}={}) {
  assert(browser&&url,'Finisher verification requires the real assembled-game browser and URL');
  report.screens??=[]; report.checks??=[];
  const record=pass||((name,detail)=>{report.checks.push({name,detail});console.log('FINISHER PASS:',name);});
  const out=path.join(ROOT,'_qa','combat-finisher'),tag=path.basename(prefix).replace(/[^a-zA-Z0-9_-]/g,'-');
  fs.mkdirSync(out,{recursive:true});
  const evidence={scope:'Actual Chromium WebGL; desktop and emulated touch, not physical-device acceptance.',baseline,modes:[],screens:[],startedAt:new Date().toISOString()};
  report.finisher=evidence;
  const target=new URL(url);target.searchParams.set('verify','1');
  const finish=()=>{evidence.updatedAt=new Date().toISOString();fs.writeFileSync(path.join(out,tag+'-report.json'),JSON.stringify(evidence,null,2));};

  for(const layout of [{id:'desktop',width:1100,height:650,touch:false},{id:'touch-844',width:844,height:390,touch:true},{id:'touch-667',width:667,height:375,touch:true}]) {
    const context=await browser.newContext({viewport:{width:layout.width,height:layout.height},deviceScaleFactor:1,isMobile:layout.touch,hasTouch:layout.touch,serviceWorkers:'block'});
    const page=await context.newPage(),cdp=layout.touch?await context.newCDPSession(page):null,contacts=new Map();
    const mode={layout,cases:[],lifecycle:[],screens:[],errors:[]};evidence.modes.push(mode);
    page.setDefaultTimeout(7000);page.on('pageerror',e=>mode.errors.push(e.message));
    const read=()=>page.evaluate(()=>({game:__wcRPG.snapshot(),finisher:__wcRPG.finisher?.()||null,input:__wcRPG.input()}));
    const frame=seconds=>page.evaluate(seconds=>{__wcRPG.advance(seconds);__wcRPG.configure({running:true});__wcRPG.render();return {game:__wcRPG.snapshot(),finisher:__wcRPG.finisher?.()||null,input:__wcRPG.input()};},seconds);
    const saved=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(key=>[key,localStorage.getItem(key)])));
    // Chromium consumes changed contacts; ending one finger must not release the other.
    async function send(type,points) {await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});}
    async function down(id,x,y) {const point={id,x,y,radiusX:6,radiusY:6,force:1};contacts.set(id,point);await send('touchStart',[point]);}
    async function up(id) {const point=contacts.get(id);assert(point,'Tracked contact '+id);await send('touchEnd',[point]);contacts.delete(id);}
    async function center(selector) {const box=await page.locator(selector).boundingBox();assert(box,'Visible '+selector);return{x:box.x+box.width/2,y:box.y+box.height/2};}
    async function attack() {
      await page.evaluate(()=>__wcRPG.configure({running:true}));
      if(layout.touch) {
        const point=await center('#attack');await down(18,point.x,point.y);
        await page.waitForFunction(()=>__wcRPG.input().attackPointer!==null);
        await up(18);await page.waitForFunction(()=>__wcRPG.input().attackPointer===null&&!__wcRPG.input().attacking);
      } else await page.keyboard.press('Space');
      return read();
    }
    async function move(held) {
      if(layout.touch) {
        if(held){const point=await center('#stick');await down(17,point.x,point.y);contacts.set(17,{...contacts.get(17),x:point.x+44});await send('touchMove',[contacts.get(17)]);await page.waitForFunction(()=>__wcRPG.input().joyId!==null&&Math.hypot(__wcRPG.input().joy.x,__wcRPG.input().joy.y)>.2);}
        else if(contacts.has(17)){await up(17);await page.waitForFunction(()=>__wcRPG.input().joyId===null);}
      } else if(held)await page.keyboard.down('d');else await page.keyboard.up('d');
    }
    async function setup(kind='hit',hero=0) {
      await move(false);
      await page.evaluate(({kind,hero,baseline})=>{
        __wcRPG.setup(hero,{wall:kind==='wall'});__wcRPG.freezeClock(true);
        if(!baseline)__wcRPG.finisherPreview(true);
        if(kind==='miss')__wcRPG.configure({enemyPositions:[{x:500,y:60},{x:600,y:60},{x:700,y:60},{x:800,y:60}]});
        __wcRPG.configure({running:true});__wcRPG.render();
        document.querySelector('#world').focus();
      },{kind,hero,baseline});
    }
    async function third(kind='hit',moving=false) {
      await setup(kind);await attack();await frame(.44);await attack();await frame(.48);
      if(moving)await move(true);
      const before=await read(),pressed=await attack();
      assert.equal(pressed.game.player.combo,3,'Native input reaches third basic');
      assert(Math.abs(pressed.game.combat.swing.windup-.16)<1e-6,'Unchanged .16-second contact threshold');
      assert(Math.abs(pressed.game.player.attack-.64)<1e-6,'Unchanged .64-second action duration');
      return {before,pressed};
    }
    async function renderObservation(before) {
      return page.evaluate(before=>{
        __wcRPG.render();
        const canvas=document.querySelector('#world'),gl=canvas.getContext('webgl'),pixels=new Uint8Array(canvas.width*canvas.height*4);
        gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let changed=0,difference=0;
        if(before)window.__wcFinisherBeforePixels=pixels;
        else if(window.__wcFinisherBeforePixels){const old=window.__wcFinisherBeforePixels;for(let i=0;i<pixels.length;i+=4){const delta=Math.abs(pixels[i]-old[i])+Math.abs(pixels[i+1]-old[i+1])+Math.abs(pixels[i+2]-old[i+2]);if(delta>8)changed++;difference+=delta;}}
        const game=__wcRPG.snapshot();
        return {time:game.time,player:game.player,enemies:game.enemies.map(e=>({x:e.x,y:e.y,hp:e.hp})),progress:game.progress,campaign:game.campaign,
          finisher:__wcRPG.finisher?.()||null,glError:gl.getError(),lost:gl.isContextLost(),gameError:game.gameError,perf:__wcPerf.snapshot().frame,changed,difference};
      },before);
    }
    async function capture(label,expected) {
      const paths=[];
      if(!baseline)await page.evaluate(()=>__wcRPG.finisherPreview(false));
      const before=await renderObservation(true);
      const beforeFile=path.join(out,`${tag}-${layout.id}-${label}-before.png`);await page.screenshot({path:beforeFile});paths.push(beforeFile);
      let after=null;
      if(!baseline){
        await page.evaluate(()=>__wcRPG.finisherPreview(true));after=await renderObservation(false);
        const afterFile=path.join(out,`${tag}-${layout.id}-${label}-after.png`);await page.screenshot({path:afterFile});paths.push(afterFile);
        assert.equal(after.finisher.flags,expected,label+' expected authoritative presentation phase');
        if(expected)assert(after.changed>8,label+' visibly changes rendered pixels at the same simulation time');
        else{assert(isZero(after.finisher.angles),label+' has no stale contribution');assert.equal(after.changed,0,label+' keeps unchanged baseline pixels');}
        for(const key of ['time','player','enemies','progress','campaign'])assert.deepEqual(after[key],before[key],label+' preview cannot change '+key);
        assert.equal(after.perf.drawCalls,before.perf.drawCalls,'No additional draw calls');
        assert.equal(after.perf.poseStorageAllocations,0,'No repeated pose storage allocation after warm-up');
        assert.equal(after.perf.dynamicArrayAllocations,before.perf.dynamicArrayAllocations,'No extra dynamic render arrays');
      }
      for(const observation of [before,after].filter(Boolean)){assert.equal(observation.glError,0);assert.equal(observation.lost,false);assert.equal(observation.gameError,null);}
      for(const file of paths){report.screens.push(file);evidence.screens.push(file);mode.screens.push(file);}
      const result={label,expected,before,after,paths};finish();return result;
    }

    try {
      await page.addInitScript(()=>{
        window.__wcFinisherEvents=[];
        for(const kind of ['pointerdown','pointerup','keydown','keyup'])addEventListener(kind,event=>window.__wcFinisherEvents.push({type:event.type,trusted:event.isTrusted,pointerType:event.pointerType,target:event.target?.id||'',key:event.key}),true);
      });
      await page.goto(target.href,{waitUntil:'load',timeout:60000});
      await page.waitForFunction(()=>window.__wcRPG&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
      if(!baseline)assert(await page.evaluate(()=>typeof __wcRPG.finisher==='function'&&typeof __wcRPG.finisherPreview==='function'),'Query-gated integrated finisher hooks exist');
      await page.locator('#play').click();await page.evaluate(()=>__wcRPG.freezeClock(true));
      const basic=await page.evaluate(()=>__wcRPG.kits()[0].basic);
      assert.equal(basic.damage[2],46);assert.equal(basic.range[2],120);assert.equal(basic.windup[2],.16);assert.equal(basic.timing[2],.64);
      for(const scenario of ['stationary-hit','moving-hit','miss','cancel']) {
        const staged=await third(scenario==='miss'?'miss':'hit',scenario==='moving-hit'),storage=await saved(),start=staged.pressed.game.time;
        const row={scenario,third:staged,samples:[]};mode.cases.push(row);
        const windup=await frame(.1);assert.deepEqual(windup.game.enemies.map(e=>e.hp),staged.before.game.enemies.map(e=>e.hp),'No damage during windup');
        row.samples.push(await capture(scenario+'-windup',1));
        if(scenario==='cancel') {
          if(layout.touch)await page.locator('#dash').tap();else await page.keyboard.press('Shift');
        }
        const contact=await frame(.1);
        row.samples.push(await capture(scenario+'-contact',scenario.endsWith('hit')?2:0));
        row.contact=contact;
        const damage=staged.before.game.enemies[0].hp-contact.game.enemies[0].hp;
        assert.equal(damage,scenario.endsWith('hit')?46:0,scenario+' retains actual resolver damage');
        if(scenario==='moving-hit')assert(Math.hypot(contact.game.player.x-staged.before.game.player.x,contact.game.player.y-staged.before.game.player.y)>5,'Native held movement continues during third basic');
        await frame(.3);row.samples.push(await capture(scenario+'-recovery',0));
        const settled=await frame(.15);row.settled=settled;
        assert(settled.game.time-start>=.65-1e-6);
        if(!baseline){assert.equal(settled.finisher.flags,0);assert(isZero(settled.finisher.angles));}
        assert.deepEqual(await saved(),storage,'Training presentation preserves all stored progress/settings');
        await move(false);
      }
      if(!baseline) {
        for(const kind of ['wall','miss']){
          const staged=await third(kind),after=await frame(.2);
          assert.equal(after.finisher.flags,0);assert(isZero(after.finisher.angles));
          assert.deepEqual(after.game.enemies.map(e=>e.hp),staged.before.game.enemies.map(e=>e.hp));mode.lifecycle.push({kind,after});
        }
        for(const distance of [119,121]){
          await setup();await page.evaluate(distance=>__wcRPG.configure({enemyPositions:[{x:distance,y:60},{x:600,y:60},{x:700,y:60},{x:800,y:60}]}),distance);
          await attack();await frame(.44);await attack();await frame(.48);const before=await read();await attack();const after=await frame(.2);
          assert.equal(before.game.enemies[0].hp-after.game.enemies[0].hp,distance===119?46:0,'Original 120-unit targeting boundary');
          assert.equal(after.finisher.flags,distance===119?2:0);mode.lifecycle.push({kind:'range',distance,after});
        }
        for(const action of ['skill','ultimate']){
          await third();await frame(.2);
          const after=await page.evaluate(action=>{__wcRPG.configure({charge:100});__wcRPG.action(action,2);__wcRPG.configure({running:true});__wcRPG.render();return {game:__wcRPG.snapshot(),finisher:__wcRPG.finisher()};},action);
          assert.equal(after.finisher.flags,0);assert(isZero(after.finisher.angles));mode.lifecycle.push({kind:action,after});
        }
        await third();await frame(.2);await page.locator('#pause').click();
        const paused=await read();assert.equal(paused.game.paused,true);assert.equal(paused.finisher.flags,0);assert(isZero(paused.finisher.angles));
        await page.locator('#resume').click();const resumed=await read();assert.equal(resumed.game.paused,false);assert.equal(resumed.finisher.flags,0);assert(isZero(resumed.finisher.angles));mode.lifecycle.push({kind:'pause-resume',paused,resumed});
        for(const kind of ['reset','hero-switch','death']){
          await third();await frame(.1);
          const after=await page.evaluate(kind=>{if(kind==='reset')__wcRPG.setup(0);else if(kind==='hero-switch')__wcRPG.switch(1);else __wcRPG.hit(10000);return {game:__wcRPG.snapshot(),finisher:__wcRPG.finisher()};},kind);
          assert.equal(after.finisher.flags,0);assert(isZero(after.finisher.angles));mode.lifecycle.push({kind,after});
        }
        for(let hero=1;hero<6;hero++){
          await setup('hit',hero);await attack();const after=await frame(.02);
          assert.equal(after.finisher.flags,0);assert(isZero(after.finisher.angles));
        }
      }
      mode.trustedEvents=await page.evaluate(()=>window.__wcFinisherEvents);
      const attackEvents=mode.trustedEvents.filter(event=>layout.touch?event.target==='attack'&&event.type==='pointerdown':event.key===' '&&event.type==='keydown');
      assert(attackEvents.length>=12,'Recorded actual attack input');assert(attackEvents.every(event=>event.trusted),'Every asserted attack uses trusted browser input');
      assert.deepEqual(mode.errors,[]);mode.passed=true;finish();
      record((baseline?'Baseline captured: ':'')+'Faultline third-basic timing, matched windup/contact/recovery renders and native '+layout.id+' movement', {layout,cases:mode.cases.length,screens:mode.screens.length});
      if(!baseline)record('Finisher hit confirmation, range, cancellation, skill/ultimate isolation and lifecycle cleanup pass on '+layout.id,{cases:mode.lifecycle.length});
    } catch(error) {
      mode.failure=error.message;finish();await page.screenshot({path:path.join(out,tag+'-'+layout.id+'-failure.png')}).catch(()=>{});throw error;
    } finally {await context.close();}
  }
  evidence.passed=true;evidence.completedAt=new Date().toISOString();finish();return evidence;
};

if(require.main===module)(async()=>{
  let server,browser;
  try {
    let url=process.env.GAME_URL;
    if(!url){server=require('../../qa-server.cjs')();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port+'/';}
    browser=await require('playwright').chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const baseline=process.argv.includes('--baseline');
    await module.exports({browser,url,prefix:baseline?'baseline':process.env.GAME_URL?'live':'local',baseline});
  } catch(error){console.error(error);process.exitCode=1;}
  finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
})();
