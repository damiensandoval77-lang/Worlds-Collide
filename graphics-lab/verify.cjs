const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve('_site'), out=path.resolve('_qa/graphics-lab');fs.mkdirSync(out,{recursive:true});
const report={layouts:[],passed:false};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.gltf':'model/gltf+json','.bin':'application/octet-stream','.png':'image/png','.webp':'image/webp'};
const server=http.createServer((req,res)=>{let p;try{p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return;}const f=path.resolve(root,'.'+(p.endsWith('/')?p+'index.html':p));if(!f.startsWith(root+path.sep)){res.writeHead(403).end();return;}fs.readFile(f,(err,b)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(b);});});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [width,height] of [[1100,650],[844,390],[667,375]]){
  const errors=[],layout={width,height,assets:[],game:[]};report.layouts.push(layout);
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<1000,hasTouch:width<1000,serviceWorkers:'block'});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url+'/graphics-lab/?verify=1');await page.waitForFunction(()=>document.body.dataset.state==='ready',{},{timeout:60000});
  for(const id of ['hero','drone','locker']){
   if(id!=='hero')await page.locator('[data-asset="'+id+'"]').click();
   await page.waitForFunction(id=>document.body.dataset.state==='ready'&&window.__wcLab?.().asset===id,id,{timeout:60000});
   await page.waitForFunction(()=>__wcLab().drawCalls>0&&__wcLab().triangles>0);
   const before=await page.evaluate(()=>__wcLab());assert(before.metrics.triangles>0);assert.equal(before.webgl,0);assert(before.size[0]>100&&before.size[1]>100);
   if(id!=='locker'){assert(before.metrics.skinned>0&&before.metrics.clips.length>0);const clip=id==='hero'?'Run':'Attack';assert(before.metrics.clips.includes(clip));await page.selectOption('#clips',clip);await page.waitForFunction(clip=>__wcLab().clip===clip&&__wcLab().clipTime>.15,clip); }
   else assert(before.metrics.textures>=3);
   await page.screenshot({path:path.join(out,width+'-'+id+'.png')});layout.assets.push(await page.evaluate(()=>__wcLab()));
  }
  // Same actual game/camera setup in both variants. Read the renderer's draw and stream evidence.
  for(const candidate of [false,true]){
   await page.goto(url+'/'+(candidate?'index.html?verify=1&graphics=imported':'baseline.html?verify=1'));
   await page.waitForFunction(()=>window.__wcRPG?.shipCamera&&document.documentElement.dataset.heroRenderer==='portrait-v16'&&document.documentElement.dataset.shipArtwork==='ready',{},{timeout:60000});
   if(candidate)await page.waitForFunction(()=>window.__wcGraphicsPilot?.().ready,{},{timeout:20000});
   const state=await page.evaluate(()=>{
    __wcRPG.shipSetup(0,{deck:'command',x:-735,y:100,dx:-1,dy:0});
    __wcRPG.advance(.1);__wcRPG.render();__wcRPG.render();
    const s=__wcRPG.shipSnapshot(),gl=document.getElementById('world').getContext('webgl');
    return {deck:s.deck.id,inside:s.insideHull,player:s.game.player,storage:s.storage,geometry:__wcRPG.shipCamera().geometry,perf:__wcPerf.snapshot().frame,pilot:window.__wcGraphicsPilot?.()??null,gl:gl.getError(),gameError:s.game.gameError};
   });
   assert(state.inside&&state.deck==='command');assert.equal(state.gl,0);assert.equal(state.gameError,null);
   if(candidate){
    assert.equal(state.pilot.drawn,3);assert.equal(state.pilot.triangles,1272);
    state.pixelComparison=await page.evaluate(()=>{
      const gl=document.getElementById('world').getContext('webgl'),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const a=new Uint8Array(w*h*4),b=new Uint8Array(a.length);
      try{__wcGraphicsToggle(true);__wcRPG.render();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);__wcGraphicsToggle(false);__wcRPG.render();gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);let changed=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)changed++;return {changed,error:gl.getError()};}
      finally{__wcGraphicsToggle(true);__wcRPG.render();}
    });
    assert(state.pixelComparison.changed>100,'Imported furniture changes actual framebuffer pixels');assert.equal(state.pixelComparison.error,0);
   }
   await page.screenshot({path:path.join(out,width+(candidate?'-imported':'-baseline')+'.png')});layout.game.push(state);
  }
  assert.deepEqual(layout.game[0].geometry,layout.game[1].geometry,'Unchanged collision and camera geometry');
  assert.deepEqual(layout.game[0].storage,layout.game[1].storage,'Same save values');
  assert.equal(layout.game[0].perf.drawCalls,layout.game[1].perf.drawCalls,'No extra game draw calls');
  assert.deepEqual(errors,[]);await ctx.close();
 }
 report.passed=true;console.log('GRAPHICS PILOT PASS',JSON.stringify(report.layouts.map(x=>({viewport:[x.width,x.height],assets:x.assets.map(a=>a.metrics),game:x.game.map(g=>({pilot:g.pilot,streamBytes:g.perf.streamBytes,drawCalls:g.perf.drawCalls}))}))));
}catch(e){report.error=e.stack;console.error(e);process.exitCode=1;}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));await browser?.close();server.close();}})();
