/* Real input across a natural camera turn, neutral ownership and minimap bearings. */
const assert=require('node:assert/strict');
const fs=require('node:fs');

module.exports=async function verifyShipInput({browser,url,prefix='local',report,pass}){
 const evidence={modes:[]};
 const axes=[[0,1],[1,0],[0,-1],[-1,0]];
 const eastOnScreen=quarter=>{const [s,c]=axes[quarter];return {x:c,y:s};};
 const worldDirection=(quarter,input)=>{const [s,c]=axes[quarter];return {x:c*input.x+s*input.y,y:-s*input.x+c*input.y};};
 for(const mode of ['keyboard','touch']){
  const context=await browser.newContext({viewport:mode==='touch'?{width:844,height:390}:{width:1100,height:650},deviceScaleFactor:1,isMobile:mode==='touch',hasTouch:mode==='touch',serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let cdp,point,primaryKey;
  const run=()=>page.evaluate(()=>__wcRPG.configure({running:true}));
  const read=()=>page.evaluate(()=>({game:__wcRPG.snapshot(),input:__wcRPG.input(),camera:__wcRPG.shipCamera().camera,east:__wcRPG.shipScreenInput(1,0)}));
  const advance=seconds=>page.evaluate(seconds=>{__wcRPG.advance(seconds);__wcRPG.render();const s=__wcRPG.snapshot();return {x:s.player.x,y:s.player.y,moveX:s.player.moveX,moveY:s.player.moveY,quarter:__wcRPG.shipCamera().camera.quarter};},seconds);
  async function press(){
   await run();
   if(mode==='keyboard')await page.keyboard.down(primaryKey);
   else await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  }
  async function release(){
   if(mode==='keyboard')await page.keyboard.up(primaryKey);
   else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[point]});
   await page.waitForFunction(mode=>mode==='keyboard'?!['w','a','s','d'].some(key=>__wcRPG.input().keys[key]):__wcRPG.input().joyId===null,mode);
  }
  try{
   await page.goto(url,{waitUntil:'load',timeout:60000});
   await page.waitForFunction(()=>window.__wcRPG&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
   await page.evaluate(()=>__wcRPG.freezeClock(true));
   if(mode==='touch')await page.locator('#play').tap();else await page.locator('#play').click();
   await page.evaluate(()=>{__wcRPG.shipSetup(3,{deck:'command',x:0,y:0});__wcRPG.render();});
   const initial=await read(),input=eastOnScreen(initial.camera.quarter);
   primaryKey=input.x>0?'d':input.x<0?'a':input.y>0?'s':'w';
   if(mode==='touch'){
    cdp=await context.newCDPSession(page);const box=await page.locator('#stick').boundingBox();assert(box);
    point={id:51,x:box.x+box.width*(.5+.335*input.x),y:box.y+box.height*(.5+.335*input.y),radiusX:7,radiusY:7,force:1};
   }
   await press();
   const samples=[];for(let i=0;i<10;i++)samples.push(await advance(.1));
   const turned=await read();
   assert(samples.some(sample=>sample.quarter!==initial.camera.quarter),'The playable hallway naturally turns the camera while the input is held');
   assert.notEqual(turned.camera.quarter,initial.camera.quarter,'The test ends in the new hallway orientation');
   for(const sample of samples){assert(sample.moveX>.95&&Math.abs(sample.moveY)<.001,'A held direction remains stable across the camera turn');assert(Math.abs(sample.y)<.001,'Held input does not introduce sideways drift');}
   assert(turned.game.player.x>200,'Real input travels from the atrium into its hallway');
   assert.deepEqual(turned.east,eastOnScreen(initial.camera.quarter),'An uninterrupted hold retains its original camera basis');

   // Releasing one key in a chord, or a stick while a movement key remains
   // down, must preserve the ongoing movement basis rather than reset it.
   const secondaryKey=primaryKey==='w'?'d':'w';
   await run();await page.keyboard.down(secondaryKey);
   if(mode==='keyboard')await page.keyboard.up(primaryKey);
   else await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[point]});
   await page.waitForFunction(({mode,key})=>mode==='keyboard'?!__wcRPG.input().keys[key]:__wcRPG.input().joyId===null,{mode,key:primaryKey});
   const partial=await read();
   assert.equal(partial.input.keys[secondaryKey],true);
   assert.deepEqual(partial.east,turned.east,'Releasing only part of the directional input preserves the held basis');
   await page.keyboard.up(secondaryKey);
   const neutral=await read();
   assert.equal(neutral.game.time,turned.game.time,'No neutral simulation frame runs between physical input events');
   assert.deepEqual(neutral.east,eastOnScreen(turned.camera.quarter),'The actual final release adopts the current camera immediately');
   if(mode==='touch')point={...point,id:52};
   await press();
   assert.equal((await read()).game.time,turned.game.time,'Release and repress are tested within the same simulation frame');
   const fresh=await advance(.2),expected=worldDirection(turned.camera.quarter,input);
   assert(fresh.moveX*expected.x+fresh.moveY*expected.y>.95,'The new press follows the current camera instead of the stale held basis');
   await release();

   const bearings=[];
   for(const [name,dx,dy,angle]of [['north',0,-1,0],['east',1,0,90],['south',0,1,180],['west',-1,0,-90]]){
    await page.evaluate(({dx,dy})=>{__wcRPG.shipPlace({deck:'command',x:0,y:60,dx,dy});__wcRPG.advance(.2);__wcRPG.render();},{dx,dy});
    const marker=await page.locator('#radar').evaluate(radar=>({north:[...radar.querySelectorAll('text')].find(node=>node.textContent==='N')?.getAttribute('y'),facing:radar.querySelector('path[d="M0 -18L-5 -8H5Z"]')?.getAttribute('transform')}));
    assert.equal(marker.north,'-79','North remains at the top of the world-aligned minimap');
    assert.equal(marker.facing,'rotate('+angle+')','Minimap arrow follows the actual '+name+' hero facing');bearings.push({name,...marker});
   }
   assert.deepEqual(errors,[]);
   evidence.modes.push({mode,initialQuarter:initial.camera.quarter,turnedQuarter:turned.camera.quarter,samples,releaseTime:neutral.game.time,newDirection:expected,fresh,bearings});
   pass('Ship '+mode+' input stays stable through a real camera turn, rebases on final release, and displays correct minimap bearings');
  }catch(error){
   evidence.failure={mode,error:String(error),state:await read().catch(()=>null),errors};
   const file=prefix+'-spaceship-input-failure-'+mode+'.png';await page.screenshot({path:file}).then(()=>report.screens.push(file)).catch(()=>{});throw error;
  }finally{await context.close();fs.writeFileSync(prefix+'-spaceship-input-report.json',JSON.stringify(evidence,null,2));}
 }
 report.shipInput=evidence;
};
