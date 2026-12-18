/* Real keyboard/touch press, hold and release on the existing traversal control. */
const assert=require('node:assert/strict'),fs=require('node:fs');
module.exports=async function verifyJumpCharge({browser,url,prefix,report,pass}){
  const evidence=[];
  for(const mode of ['keyboard','touch']){
    const context=await browser.newContext({viewport:mode==='touch'?{width:844,height:390}:{width:1100,height:650},deviceScaleFactor:1,isMobile:mode==='touch',hasTouch:mode==='touch',serviceWorkers:'block'});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const cdp=mode==='touch'?await context.newCDPSession(page):null;
    let jumpContact=null,keyHeld=false;
    const state=()=>page.evaluate(()=>__wcRPG.snapshot());
    const step=seconds=>page.evaluate(seconds=>__wcRPG.advance(seconds),seconds);
    const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
    async function press(){
      await run();
      if(mode==='keyboard'){await page.keyboard.down('j');keyHeld=true;}
      else{
        const box=await page.locator('#jump').boundingBox();assert(box,'Existing traversal button is visible');
        jumpContact={id:12,x:box.x+box.width/2,y:box.y+box.height/2,radiusX:7,radiusY:7,force:1};
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[jumpContact]});
      }
      return step(0);
    }
    async function release(cancelled=false){
      if(mode==='keyboard'){
        if(cancelled)await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
        if(keyHeld){await page.keyboard.up('j');keyHeld=false;}
      }else if(jumpContact){
        await cdp.send('Input.dispatchTouchEvent',{type:cancelled?'touchCancel':'touchEnd',touchPoints:cancelled?[]:[jumpContact]});jumpContact=null;
      }
      // The CDP acknowledgement can precede renderer delivery of pointercancel.
      // Wait for the real input owner to release before advancing a frozen clock;
      // otherwise a synchronous simulation loop can run ahead of that event.
      const released=()=>{
        const input=__wcRPG.input();return input.jumpPointer===null&&!input.movement?.held;
      };
      // An already-neutral setup needs no animation frame. A software-rendered
      // frame can exceed the old RAF wait even though no input is held.
      if(!await page.evaluate(released))await page.waitForFunction(released,{},{polling:50,timeout:5000});
      return step(0);
    }
    async function setup(hero,part='sprint'){
      await release();await page.evaluate(({hero,part})=>__wcRPG.routeSetup(hero,part),{hero,part});return step(0);
    }
    async function peak(){
      return page.evaluate(()=>{
        let max=__wcRPG.snapshot().player.jumpHeight,last;
        for(let n=0;n<130;n++){last=__wcRPG.advance(1/60);max=Math.max(max,last.player.jumpHeight);}
        return {peak:max,last};
      });
    }
    try{
      await page.goto(url,{waitUntil:'load',timeout:60000});
      await page.waitForFunction(()=>window.__wcRPG&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
      await page.locator('#play').click();await page.evaluate(()=>__wcRPG.freezeClock(true));
      const rows=[];
      for(const hero of [0,2,3,4,5]){
        const row={hero,mode,measurements:[]};
        for(const fraction of [0,.5,1]){
          const before=await setup(hero),duration=before.movement.profile.jumpChargeSeconds*fraction;
          row.name=before.name;
          await press();const held=await step(duration);
          assert.equal(held.player.jumpHeight,0,row.name+' stays grounded until release');
          assert.equal(held.player.vJump,0,row.name+' does not launch just because the charge completes');
          assert(held.movement.charging,row.name+' shows an active charge');
          assert.equal(held.movement.jumpLabel,'RELEASE',row.name+' tells the player to release the existing control');
          assert(Math.abs(held.movement.charge-fraction)<.02,row.name+' charge follows hold duration');
          const released=await release();
          assert(released.player.vJump>0,row.name+' launches immediately on release');
          assert.equal(released.movement.held,false,row.name+' releases the owned contact');
          const measured=await peak();
          row.measurements.push({holdSeconds:+duration.toFixed(3),fraction,peak:+measured.peak.toFixed(3),velocity:+released.player.vJump.toFixed(3)});
        }
        const heights=row.measurements.map(item=>item.peak);
        assert(heights[0]<heights[1]&&heights[1]<heights[2],row.name+' short, medium and full holds produce strictly increasing jump heights');

        await setup(hero);await press();await step(.3);await release(true);const cancelled=await step(.75);
        assert.equal(cancelled.player.jumpHeight,0,row.name+' cancelled contact never launches');
        assert.equal(cancelled.movement.charging,false,row.name+' cancelled charge clears');
        await setup(hero);await press();await step(.2);await page.evaluate(i=>__wcRPG.switch((i+1)%6),hero);await release();const switched=await step(.75);
        assert.equal(switched.player.jumpHeight,0,row.name+' release cannot launch the next hero');
        rows.push(row);evidence.push(row);
      }
      const top=i=>rows.find(row=>row.hero===i).measurements[2].peak;
      assert(top(0)>top(4)+50,'Faultline retains the highest full-charge leap');
      assert(top(4)>Math.max(top(2),top(3),top(5))+25,'Silkshift has the next-highest charged ground jump');
      assert(top(5)<top(3)&&top(5)<top(2),'Aegis retains the lowest full-charge hop');

      // A release just before landing is buffered once. Continuing to hold
      // through landing arms a charge and waits for release instead of bouncing.
      await setup(3);await press();await release();await step(.6);await press();await release();
      const buffered=await step(.2);assert(buffered.player.vJump>0,'Near-landing released hop is buffered');
      await setup(3);await press();await release();await step(.6);await press();
      const heldLanding=await step(.2);assert.equal(heldLanding.player.vJump,0,'Holding through landing does not auto-bounce');
      assert(heldLanding.movement.charging,'Holding through landing arms the next charge');
      const landingRelease=await release();assert(landingRelease.player.vJump>0,'The next jump starts when the held control is released');

      await setup(4,'vertical');await page.evaluate(()=>__wcRPG.configure({input:[1,0]}));await press();
      const zipped=await step(.5);assert.equal(zipped.movement.lastSignature,'filament-zip','Marked ledge zip takes priority over charge');
      await page.evaluate(()=>__wcRPG.configure({input:[0,0]}));await release();
      const zipRelease=await step(.1);assert.equal(zipRelease.player.jumpHeight,66,'Releasing after a zip stays on its ledge');
      assert.equal(zipRelease.player.vJump,0,'Zip release cannot become an unintended second jump');

      await setup(1);await press();const hop=await release();assert(hop.player.vJump>0,'Daybreak retains a responsive tap-hop');await peak();
      await setup(1);await press();await step(.34);await release();const flight=await step(.5);
      assert(flight.player.flight,'Daybreak retains sustained hold-to-fly');
      await press();await release();const landed=await step(.5);assert.equal(landed.player.flight,0,'The same button still dives from flight');

      assert.deepEqual(errors,[],'No charge-control runtime errors');
      pass('Variable jump height follows real '+mode+' hold duration; cancellation, buffering, hero switch, ledge zip and flight remain correct',rows);
    }catch(error){
      report.jumpChargeFailure={mode,error:String(error),state:await state().catch(()=>null),input:await page.evaluate(()=>__wcRPG.input()).catch(()=>null),errors};
      const file=prefix+'-jump-charge-failure-'+mode+'.png';await page.screenshot({path:file}).then(()=>report.screens.push(file)).catch(()=>{});throw error;
    }finally{
      await release(true).catch(()=>{});await context.close();
      fs.writeFileSync(prefix+'-jump-charge-report.json',JSON.stringify({rows:evidence,failure:report.jumpChargeFailure||null},null,2));
    }
  }
  report.jumpCharge=evidence;
};
