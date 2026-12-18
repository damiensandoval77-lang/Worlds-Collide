/* Actual foreground occlusion, before/after pixels, with the same collision geometry. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
module.exports=async function verifyCamera({page,prefix='local',report,pass}){
  await page.waitForFunction(()=>window.__wcVisibility&&window.__wcRPG?.cameraScene);
  const checks=[];
  try{
    for(const kind of ['hubSouth','mission']){
      const scene=await page.evaluate(kind=>__wcRPG.cameraScene(kind,{hero:0,lift:0}),kind);
      assert(scene.walkable,'Camera fixture is a real walkable position');
      if(kind==='hubSouth'){
        assert(scene.insideHull,'The camera fixture remains inside the actual ship hull');
        assert.equal(scene.game.player.x,scene.reference.x);assert.equal(scene.game.player.y,scene.reference.y,'Use the real spaceship stern camera point');
      }
      else assert(scene.building,'Mission fixture uses an actual foreground building');
      const saved=await page.evaluate(()=>localStorage.getItem('worlds-collide-v1'));
      const off=await page.evaluate(()=>{__wcVisibility.enable(false);return __wcVerifyPixels();});
      const offFile=prefix+'-camera-'+kind+'-cutaway-off.png';await page.screenshot({path:offFile});report.screens.push(offFile);
      const on=await page.evaluate(()=>{__wcVisibility.enable(true);return __wcVerifyPixels();});
      const onFile=prefix+'-camera-'+kind+'-cutaway-on.png';await page.screenshot({path:onFile});report.screens.push(onFile);
      assert.equal(off.glError,0);assert.equal(on.glError,0);
      assert(on.pixels>1000,kind+' hero remains clearly rendered in the complete scene');
      if(kind==='mission')assert(off.pixels<on.pixels*.35,'Disabled cutaway reproduces actual mission-building occlusion');
      else assert(on.pixels>=off.pixels*.98,'The open spaceship framing keeps the hero clear with or without a cutaway');
      assert.equal(on.triangles,off.triangles,'Cutaway retains the same hero mesh');
      const after=await page.evaluate(()=>({game:__wcRPG.snapshot(),visibility:__wcVisibility.snapshot(),save:localStorage.getItem('worlds-collide-v1')}));
      assert.equal(after.game.player.x,scene.game.player.x);assert.equal(after.game.player.y,scene.game.player.y,'Visibility does not move the hero');
      assert.equal(after.save,saved,'Visibility does not change campaign saves');
      checks.push({kind,position:[after.game.player.x,after.game.player.y],offPixels:off.pixels,onPixels:on.pixels,triangles:on.triangles,focus:after.visibility.focus});
    }
    // Both jump and flight use the same lifted body center. Verify it with actual airborne poses.
    for(const [hero,lift]of [[0,32],[1,68]]){
      const scene=await page.evaluate(({hero,lift})=>__wcRPG.cameraScene('hubSouth',{hero,lift}),{hero,lift});
      const result=await page.evaluate(()=>({pixels:__wcVerifyPixels(),visibility:__wcVisibility.snapshot()}));
      assert.equal(result.pixels.glError,0);assert(result.pixels.pixels>1000,'Airborne hero remains visible beside the foreground wall');
      const scale=hero===0?1.28:1;
      assert(Math.abs(result.visibility.focus.y-(lift+32.5*scale))<.001,'Cutaway center follows the actual jump or flight lift');
      assert(scene.insideHull);assert.equal(scene.game.player.y,scene.reference.y);
      const file=prefix+'-camera-hubSouth-'+(hero===0?'jump':'flight')+'.png';await page.screenshot({path:file});report.screens.push(file);
      checks.push({kind:hero===0?'jump':'flight',lift,onPixels:result.pixels.pixels,focus:result.visibility.focus});
    }
    for(let hero=0;hero<6;hero++){
      await page.evaluate(hero=>__wcRPG.cameraScene('briefing',{hero,dy:1}),hero);
      const result=await page.evaluate(()=>{__wcVisibility.enable(false);return __wcVerifyPixels();});
      assert.equal(result.glError,0);assert(result.pixels>1500,'The low briefing core does not hide '+result.hero+' even without a cutaway');
      const labelCoverage=await page.evaluate(bounds=>{
        const canvas=document.querySelector('canvas'),r=canvas.getBoundingClientRect();
        const body={left:r.left+bounds[0]*r.width/canvas.width,right:r.left+bounds[2]*r.width/canvas.width,
          top:r.top+(canvas.height-bounds[3])*r.height/canvas.height,bottom:r.top+(canvas.height-bounds[1])*r.height/canvas.height};
        return [...document.querySelectorAll('.wc-world-label:not([hidden])')].map(el=>{const b=el.getBoundingClientRect();return {text:el.textContent,overlaps:b.left<body.right&&b.right>body.left&&b.top<body.bottom&&b.bottom>body.top};});
      },result.bounds);
      assert(labelCoverage.every(label=>!label.overlaps),'World labels leave '+result.hero+' unobstructed: '+JSON.stringify(labelCoverage));
      checks.push({kind:'briefing',hero:result.hero,pixels:result.pixels,labelCoverage});
      const file=prefix+'-camera-briefing-'+hero+'.png';await page.screenshot({path:file});report.screens.push(file);
    }
    pass('The briefing hologram leaves all six heroes visible in normal camera framing');
    report.camera=checks;fs.writeFileSync(prefix+'-camera-report.json',JSON.stringify(checks,null,2));
    pass('Full-scene hero visibility at the real hub boundary and behind a mission building',checks);
  }finally{await page.evaluate(()=>{__wcVisibility.enable(true);__wcRPG.setup(0);__wcRPG.resume();});}
};
