/* Actual assembled-game geometry regression for the expanded three-deck ship. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');process.chdir(root);
const {chromium}=require('playwright');
const createServer=require(path.join(root,'qa-server.cjs'));
(async()=>{
 const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,context;
 try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 const page=await context.newPage(),errors=[],rows=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/?verify`,{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=>window.__wcRPG?.shipReachability,{},{timeout:45000});
  await page.locator('#play').tap();await page.evaluate(()=>__wcRPG.freezeClock(true));
  const expected={command:[1427800,2202700,8],operations:[1702800,2335000,9],engineering:[1828000,2576300,8]};
  for(let hero=0;hero<6;hero++)for(const deck of Object.keys(expected)){
   const result=await page.evaluate(({hero,deck})=>{
    const route=__wcRPG.shipReachability(hero,deck),ship=route.ship;
    const geometry=__wcRPG.shipCamera().geometry;
    return {hero:route.hero,deck:ship.deck.id,targets:route.targets,reachable:route.reachable,groundCells:route.groundCells,
      floorArea:ship.floorArea,baseline:ship.baselineFloorArea,cells:ship.floorCells,rawCells:ship.rawFloorCells,
      rooms:ship.rooms.map(r=>r.id),solidIDs:geometry.solids.map(s=>s.id),visualCases:ship.visualCases.filter(c=>c.deck===deck&&c.tags?.includes('expansion'))};
   },{hero,deck});
   assert.deepEqual([...result.reachable].sort(),[...result.targets].sort(),result.hero+' reaches every target on '+deck);
   assert.equal(result.baseline,expected[deck][0]);assert.equal(result.floorArea,expected[deck][1]);assert.equal(result.rooms.length,expected[deck][2]);
   assert(result.cells<result.rawCells*.4,'Coplanar geometry is coalesced rather than multiplied');
   assert.equal(new Set(result.solidIDs).size,result.solidIDs.length,'Camera solids have unique IDs');
   assert.equal(result.visualCases.length,5,'Each new wing has room, route, doorway and boundary coverage');
   rows.push({hero:result.hero,deck,targets:result.targets.length,groundCells:result.groundCells,floorArea:result.floorArea,baseline:result.baseline,cells:result.cells,rawCells:result.rawCells});
   console.log('EXPANSION GEOMETRY',JSON.stringify(rows.at(-1)));
  }
  assert.deepEqual(errors,[]);
  const out=path.join(root,'_qa/ship-expansion');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'geometry-report.json'),JSON.stringify({scope:'Actual assembled-game ground reachability, not physical-device or visual acceptance',rows,errors},null,2));
  console.log('PASS: 18 hero/deck reachability combinations, 25 rooms, six added rooms and coalesced geometry.');
 } finally{if(context)await context.close();if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
