/* Render the real urban campaign scenes on desktop and emulated landscape touch. */
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 let server,browser;const out='_qa/downtown';fs.mkdirSync(out,{recursive:true});const report={cases:[],errors:[]};
 try{
  let url=process.env.GAME_URL;if(!url){server=require('../../qa-server.cjs')();await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port+'/';}
  const target=new URL(url);target.searchParams.set('verify','1');
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const viewport of [{width:1100,height:650},{width:844,height:390}]){
   const phone=viewport.width<1000,context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:phone,hasTouch:phone,serviceWorkers:'block'}),page=await context.newPage(),union=new Set();
   page.on('pageerror',e=>report.errors.push(e.message));
   try{
    await page.goto(target.href,{waitUntil:'load',timeout:120000});
    await page.waitForFunction(()=>window.__wcRPG&&window.__wcCity&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:90000});
    await page.locator('#play').click();await page.evaluate(()=>__wcRPG.freezeClock(true));
    for(const chapter of [0,1,3]){
     const reach=await page.evaluate(i=>{const x=__wcRPG.campaignReachability(i,0);__wcRPG.render();return x;},chapter);
     assert.equal(reach.reachable.length,reach.targets.length,'Mission routes are reachable');
     await page.waitForFunction(()=>__wcCity.snapshot().textureStatus==='ready',{},{timeout:60000});
     const result=await page.evaluate(()=>{
      const a=__wcCity.snapshot(),v=__wcCity.preview(),canvas=document.querySelector('#world'),gl=canvas.getContext('webgl');
      const read=()=>{const p=new Uint8Array(canvas.width*canvas.height*4);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;};
      __wcCity.materials(true);__wcRPG.render();const textured=read();
      __wcCity.materials(false);__wcRPG.render();const flat=read();
      __wcCity.materials(true);__wcRPG.render();let changed=0;
      for(let i=0;i<textured.length;i+=4)if(Math.abs(textured[i]-flat[i])+Math.abs(textured[i+1]-flat[i+1])+Math.abs(textured[i+2]-flat[i+2])>12)changed++;
      const b=__wcCity.snapshot();
      return {active:b.active,stage:b.stage,sourceCount:b.sourceCount,used:b.used,required:b.required,placements:b.placementCount,triangles:b.sourceTriangles,expected:b.expectedTriangles,staticTriangles:b.staticTriangles,textureStatus:b.textureStatus,roles:b.roles,area:b.area,blocks:b.blocks.length,roadAudit:b.roadAudit,roadNodes:b.roadGraph.nodes.length,roadEdges:b.roadGraph.edges.length,unchanged:a.collision===b.collision,walkable:v.walkable,changed,glError:gl.getError()};
     });
     assert(result.active&&result.unchanged&&result.walkable);assert.equal(result.area,1600);assert(result.blocks>=30&&result.roadNodes>=40&&result.roadEdges>=70);assert(result.roadAudit.samples>1000&&result.roadAudit.blocked===0,'All main street centerlines remain traversable');assert.equal(result.sourceCount,153);assert(result.required.every(x=>result.used.includes(x)));assert.equal(result.triangles,result.expected);assert.equal(result.textureStatus,'ready');assert.equal(result.glError,0);assert(result.changed>500,'Actual city texture pixels change');
     for(const id of result.used)union.add(id);
     const file=path.join(out,viewport.width+'-chapter-'+(chapter+1)+'.png');await page.screenshot({path:file,timeout:60000});
     report.cases.push({...result,viewport,file});console.log('DOWNTOWN RENDER PASS',JSON.stringify({...result,used:result.used.length,required:result.required.length}));
    }
    assert.equal(union.size,153,'All 153 meshes are emitted across real campaign scenes');
    await page.evaluate(()=>{__wcRPG.campaignReachability(2,0);__wcRPG.render();});assert.equal(await page.evaluate(()=>__wcCity.snapshot().active),false,'Non-city chapters preserve original renderer');
   }finally{await context.close();}
  }
  assert.equal(report.cases.length,6);assert.deepEqual(report.errors,[]);report.passed=true;
 }catch(e){report.passed=false;report.failure=String(e.stack||e);throw e;}
 finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
