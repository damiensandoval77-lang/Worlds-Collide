/* Focused department gates supplement the unchanged full-game release suites. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const department=process.argv[2],allowed=['art','combat','spaceship','enemies','missions','progression'];
assert(allowed.includes(department),'Choose one department: '+allowed.join(', '));
const root=__dirname,out=path.join(root,'_qa','departments',department);
fs.mkdirSync(out,{recursive:true});
const report={department,scope:'Chromium desktop and emulated touch; not physical-device acceptance',checks:[],screens:[],startedAt:new Date().toISOString()};
const pass=(name,detail)=>{report.checks.push({name,detail});console.log('DEPARTMENT PASS:',department,name);};
let browser,server,page;
(async()=>{
 process.chdir(root);
 if(department==='art'){
  const {spawnSync}=require('node:child_process');
  for(const [script,env] of [
   ['tests/world_art/nightglass-materials.test.cjs',{}],
   ['tests/world_art/nightglass-capture.cjs',{ART_PROFILE:'baseline',ART_LABEL:'baseline'}],
   ['tests/world_art/nightglass-capture.cjs',{ART_PROFILE:'candidate',ART_LABEL:'candidate',ART_REFERENCE:'_qa/art-001/baseline-captures.json'}]
  ]){
   const result=spawnSync(process.execPath,[script],{cwd:root,env:{...process.env,...env},stdio:'inherit'});
   if(result.error)throw result.error;
   assert.equal(result.status,0,script+' failed');
  }
  pass('Exact permitted material arrays and matched original/candidate rendered views');
 }else{
  let url=process.env.GAME_URL;
  if(!url){server=require('./qa-server.cjs')();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port+'/';}
  const target=new URL(url);target.searchParams.set('verify','1');url=target.href;
  browser=await require('playwright').chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const prefix=path.join(out,process.env.GAME_URL?'live':'candidate');
  if(department==='enemies'){
   const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});page=await context.newPage();
   await page.goto(url,{waitUntil:'load',timeout:60000});
   report.enemies=await require('./tests/enemies/attack-turns-verify.cjs')({page,outputDir:out,pass});
  }else{
   const verifier={combat:'./tests/combat/finisher-presentation-verify.cjs',spaceship:'./tests/spaceship/service-diagnostic-acceptance.cjs',missions:'./tests/missions/meridian-rescue-acceptance.cjs',progression:'./tests/progression/clear-receipt-acceptance.cjs'}[department];
   await require(verifier)({browser,url,prefix,report,pass});
  }
 }
 report.passed=true;
})().catch(async error=>{
 report.passed=false;report.failure={message:error.message,stack:error.stack};console.error(error);
 if(page)await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});
 process.exitCode=1;
}).finally(async()=>{
 if(browser)await browser.close();
 if(server)await new Promise(resolve=>server.close(resolve));
 report.completedAt=new Date().toISOString();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
});
