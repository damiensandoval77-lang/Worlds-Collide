/* Actual full-game ART-001 comparisons. Visual approval belongs to an independent editor. */
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const profile=process.env.ART_PROFILE||'candidate',label=process.env.ART_LABEL||profile;
assert(['baseline','candidate'].includes(profile));assert(/^[a-zA-Z0-9_-]+$/.test(label));
const output=process.env.ART_OUTPUT||'_qa/art-001';fs.mkdirSync(output,{recursive:true});
const reference=process.env.ART_REFERENCE?JSON.parse(fs.readFileSync(process.env.ART_REFERENCE,'utf8')):null;
const report={profile,label,startedAt:new Date().toISOString(),screens:[],resources:[],errors:[]};
const closeNumbers=(a,b,label)=>{
 if(typeof a==='number'){assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-7,label);return;}
 if(Array.isArray(a)){assert.equal(a.length,b.length,label);a.forEach((v,i)=>closeNumbers(v,b[i],label+'/'+i));return;}
 if(a&&typeof a==='object'){for(const k of Object.keys(a))closeNumbers(a[k],b[k],label+'/'+k);return;}
 assert.equal(a,b,label);
};
(async()=>{
 let server,browser;
 try{
  let url=process.env.GAME_URL;
  if(!url){
   const root=path.resolve(process.env.ART_SITE_ROOT||'_site');
   server=http.createServer((req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if(!file.startsWith(root+path.sep)){res.statusCode=403;res.end();return;}
    fs.readFile(file,(e,body)=>{if(e){res.statusCode=404;res.end();return;}res.setHeader('Content-Type',({'.html':'text/html','.png':'image/png','.webp':'image/webp','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(body);});
   });
   await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port+'/';
  }
  const target=new URL(url);target.searchParams.set('verify','1');target.searchParams.set('artStudy',profile);report.url=target.href;
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for(const viewport of [{width:1100,height:650},{width:844,height:390},{width:667,height:375}]){
   const phone=viewport.width<1000,context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:phone,hasTouch:phone,serviceWorkers:'block'});
   const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
   try{
    await page.goto(target.href,{waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>window.__wcNightglassStudy&&document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
    for(const scene of ['engineering','mission'])for(const view of ['front','side','rear']){
     const state=await page.evaluate(options=>__wcNightglassStudy.setup(options),{scene,view,hero:3});
     await page.waitForFunction(()=>{const p=document.getElementById('heroPortrait');return p?.complete&&p.naturalWidth>0;},{},{timeout:10000});
     const pixels=await page.evaluate(()=>__wcVerifyPixels());
     assert.equal(state.profile,profile);assert.equal(state.gameError,null);assert.equal(pixels.glError,0);
     assert.equal(state.message,'','Controlled art view has no stale scene notification');
     assert(pixels.pixels>(scene==='engineering'?1500:500),'Actual full-game hero remains visible');
     assert.equal(state.camera.view.heroOpacity,1,'Study uses opaque, unmodified hero rendering');
     const file=path.join(output,`${label}-${viewport.width}-${scene}-${view}.png`);
     await page.screenshot({path:file});
     const entry={viewport,...state,pixels,file};
     if(reference){
      const before=reference.screens.find(r=>r.viewport.width===viewport.width&&r.scene===scene&&r.view===view);assert(before,'Matched baseline exists');
      for(const key of ['clock','player','pose','camera','model'])closeNumbers(entry[key],before[key],`${viewport.width}/${scene}/${view}/${key}`);
      for(const key of ['heroBytes','drawCalls','heroUploads','skinVertices','poseStorageAllocations','staticUploads','cacheBuilds'])assert.equal(entry.performance[key],before.performance[key],key+' unchanged in matched rendered view');
     }
     report.screens.push(entry);console.log('ART VIEW',profile,viewport.width,scene,view,pixels.pixels);
    }
    if(viewport.width===1100)for(let hero=0;hero<6;hero++){
     const state=await page.evaluate(hero=>__wcNightglassStudy.setup({scene:'engineering',view:'front',hero}),hero);
     const entry={hero,model:state.model,performance:state.performance};
     if(reference){const before=reference.resources.find(r=>r.hero===hero);assert(before);closeNumbers(entry.model,before.model,'Hero '+hero+' resource counts');for(const key of ['heroBytes','drawCalls','heroUploads','skinVertices','poseStorageAllocations','staticUploads','cacheBuilds'])assert.equal(entry.performance[key],before.performance[key],'Hero '+hero+' '+key);}
     report.resources.push(entry);
    }
   }finally{await context.close();}
  }
  assert.equal(report.screens.length,18);assert.equal(report.resources.length,6);assert.deepEqual(report.errors,[]);report.passed=true;
 }catch(e){report.passed=false;report.failure=String(e.stack||e);throw e;}
 finally{report.completedAt=new Date().toISOString();fs.writeFileSync(path.join(output,label+'-captures.json'),JSON.stringify(report,null,2)+'\n');if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
