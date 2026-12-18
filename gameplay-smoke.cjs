const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs');
(async()=>{
let server,browser,page;
try{
let url=process.env.GAME_URL;
if(!url){server=http.createServer((req,res)=>{if(req.url.startsWith('/index.html')||req.url.startsWith('/?')||req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fs.readFileSync('_site/index.html'));}else{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port+'/';}
url+=(url.includes('?')?'&':'?')+'verify=1';
browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
page=await browser.newPage({viewport:{width:1100,height:650},serviceWorkers:'block'});
const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.stack)});page.on('console',m=>console.log('BROWSER',m.type(),m.text()));
await page.goto(url,{waitUntil:'load',timeout:60000});
await page.waitForFunction(()=>document.documentElement.dataset.heroRenderer==='portrait-v16',{},{timeout:45000});
await page.locator('#play').click();
const names=['Faultline','Daybreak','Stormwright','Nightglass','Silkshift','Aegis'];
for(let i=0;i<6;i++){
 await page.locator('#heroes').click();await page.locator('[data-hero="'+i+'"]').click();if(await page.locator('#deployHero').count())await page.locator('#deployHero').click();await page.waitForFunction(n=>document.documentElement.dataset.drawnHero===n,names[i]);
 await page.keyboard.press('Escape');await page.locator('#home').click();await page.waitForFunction(n=>document.documentElement.dataset.drawnHero===n,names[i]);const result=await page.evaluate(()=>window.__wcVerifyPixels());console.log('MODEL PIXEL TEST',JSON.stringify(result));assert.equal(result.hero,names[i]);assert(result.pixels>1000,'Character not visibly rendered');assert.equal(result.glError,0);
 const before=await page.evaluate(()=>+document.documentElement.dataset.rigDraws);
 await page.keyboard.down('w');await page.waitForTimeout(250);await page.keyboard.up('w');await page.keyboard.press('Space');await page.waitForTimeout(300);
 assert(await page.evaluate(()=>+document.documentElement.dataset.rigDraws)>before);assert.equal(await page.evaluate(()=>document.documentElement.dataset.rigGlError),undefined);
 await page.screenshot({path:(process.env.GAME_URL?'live':'local')+'-gameplay-'+i+'.png'});
 console.log('RENDERED AND PLAYED: '+names[i]);
}
assert.deepEqual(errors,[]);await page.locator('#missions').click();await page.locator('[data-mission="0"]').click();await page.keyboard.press('q');await page.keyboard.press('Shift');await page.waitForTimeout(500);assert.deepEqual(errors,[]);console.log('MISSION INPUT SMOKE PASS');
}catch(e){if(page){console.log('RENDER STATE',await page.evaluate(()=>({dataset:{...document.documentElement.dataset},text:document.body.innerText.slice(0,1500)})).catch(()=>null));await page.screenshot({path:'gameplay-failure.png'}).catch(()=>{});}throw e;}finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1)});
