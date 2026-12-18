/* Interior camera containment plus the unchanged mission-building occlusion gate. */
const assert=require('node:assert/strict');
const fs=require('node:fs');

// Segment-to-AABB distance is piecewise quadratic. Split at each face crossing
// and minimize every piece, independently of the runtime's camera collision code.
function segmentBoxDistance(a,b,box){
  const min=[box.xmin,box.ymin,box.zmin],max=[box.xmax,box.ymax,box.zmax],d=b.map((v,i)=>v-a[i]),cuts=[0,1];
  for(let i=0;i<3;i++)if(Math.abs(d[i])>1e-9)for(const edge of [min[i],max[i]]){
    const t=(edge-a[i])/d[i];if(t>0&&t<1)cuts.push(t);
  }
  cuts.sort((x,y)=>x-y);
  const distanceSquared=t=>a.reduce((sum,v,i)=>{const p=v+d[i]*t,q=Math.max(min[i]-p,0,p-max[i]);return sum+q*q;},0);
  let best=Math.min(distanceSquared(0),distanceSquared(1));
  for(let n=1;n<cuts.length;n++){
    const lo=cuts[n-1],hi=cuts[n],mid=(lo+hi)/2;let aa=0,ab=0;
    for(let i=0;i<3;i++){
      const p=a[i]+d[i]*mid,edge=p<min[i]?min[i]:p>max[i]?max[i]:null;
      if(edge!==null){const q=a[i]-edge;aa+=d[i]*d[i];ab+=q*d[i];}
    }
    const t=aa?Math.max(lo,Math.min(hi,-ab/aa)):mid;
    best=Math.min(best,distanceSquared(lo),distanceSquared(hi),distanceSquared(t));
  }
  return Math.sqrt(best);
}
function polygonContains(points,x,z,r){
  const poly=points.map(p=>Array.isArray(p)?p:[p.x,p.z??p.y]);let inside=false,edgeDistance=Infinity;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j],b=poly[i],dx=b[0]-a[0],dz=b[1]-a[1];
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
    edgeDistance=Math.min(edgeDistance,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));
  }
  return inside&&edgeDistance>=r-.2;
}
const regionOutlines=new Map();
function regionOutline(regions){
  const key=JSON.stringify(regions.map(r=>[r.x,r.y,r.w,r.d]));
  if(regionOutlines.has(key))return regionOutlines.get(key);
  const inside=(x,z)=>regions.some(r=>x>=r.x&&x<=r.x+r.w&&z>=r.y&&z<=r.y+r.d),edges=[];
  for(const r of regions)for(const vertical of [false,true])for(const side of [0,1]){
    const line=vertical?r.x+side*r.w:r.y+side*r.d,start=vertical?r.y:r.x,end=start+(vertical?r.d:r.w);
    const cuts=[start,end,...regions.flatMap(q=>vertical?[q.y,q.y+q.d]:[q.x,q.x+q.w]).filter(n=>n>start&&n<end)].sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const lo=cuts[i-1],hi=cuts[i];if(hi-lo<1e-8)continue;
      const mid=(lo+hi)/2,a=vertical?inside(line-.001,mid):inside(mid,line-.001),b=vertical?inside(line+.001,mid):inside(mid,line+.001);
      if(a!==b)edges.push(vertical?[[line,lo],[line,hi]]:[[lo,line],[hi,line]]);
    }
  }
  const result={inside,edges};regionOutlines.set(key,result);return result;
}
function regionsContain(outline,x,z,r){
  if(!outline.inside(x,z))return false;
  return outline.edges.every(([a,b])=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)>=r-.2;
  });
}
function assertInteriorCamera(observation,label='Interior camera'){
  const {camera,geometry}=observation;
  assert(camera?.active&&geometry,label+': actual station camera is active');
  assert.equal(camera.revision,geometry.revision,label+': camera uses the current deck geometry');
  for(const key of ['eye','target','anchor','requestedEye'])assert(Array.isArray(camera[key])&&camera[key].length===3&&camera[key].every(Number.isFinite),label+': finite '+key);
  for(const key of ['floorY','ceilingY','radius','fov','near','far','boomDistance','safeDistance','heroOpacity'])assert(Number.isFinite(camera[key]),label+': finite '+key);
  assert(camera.radius>=8&&geometry.ceilingY>geometry.floorY,label+': closed interior has nonzero camera clearance');
  assert.equal(camera.floorY,geometry.floorY);assert.equal(camera.ceilingY,geometry.ceilingY);
  assert(camera.eye[1]>=geometry.floorY+camera.radius-.2&&camera.eye[1]<=geometry.ceilingY-camera.radius+.2,label+': eye stays below roof and above floor');
  assert(camera.fov>=55&&camera.fov<=85&&camera.near>0&&camera.near<=2&&camera.far>1000,label+': valid interior projection');
  assert(camera.insideHull&&camera.solidClear&&camera.segmentClear,label+': runtime reports a clear enclosed camera');
  assert(observation.containsSamples!==false,label+': independent floorplan samples contain the whole boom');
  assert(Array.isArray(geometry.hull)&&geometry.hull.length>=3,label+': actual deck hull is exposed');
  assert(Array.isArray(geometry.regions)&&geometry.regions.length>0&&geometry.regions.every(r=>[r.x,r.y,r.w,r.d].every(Number.isFinite)&&r.w>0&&r.d>0),label+': actual room/corridor footprint is exposed');
  const outline=regionOutline(geometry.regions);
  assert(Array.isArray(geometry.solids)&&geometry.solids.length>0,label+': real collision solids are present');
  for(const box of geometry.solids){
    assert(['xmin','ymin','zmin','xmax','ymax','zmax'].every(key=>Number.isFinite(box[key])),label+': finite solid bounds '+box.id);
    const clearance=segmentBoxDistance(camera.anchor,camera.eye,box);
    assert(clearance>=camera.radius-.25,label+': boom intersects '+box.id+' (clearance '+clearance.toFixed(3)+')');
  }
  const length=Math.hypot(...camera.eye.map((v,i)=>v-camera.anchor[i]));
  assert(Math.abs(length-camera.boomDistance)<.5,label+': reported boom matches rendered eye');
  const samples=Math.max(1,Math.ceil(length/4));
  for(let n=0;n<=samples;n++){
    const t=n/samples,x=camera.anchor[0]+(camera.eye[0]-camera.anchor[0])*t,z=camera.anchor[2]+(camera.eye[2]-camera.anchor[2])*t;
    assert(polygonContains(geometry.hull,x,z,camera.radius),label+': boom leaves closed hull at sample '+n);
    assert(regionsContain(outline,x,z,camera.radius),label+': boom leaves the actual room/corridor union at sample '+n);
  }
  assert(camera.heroOpacity>=0&&camera.heroOpacity<=1,label+': bounded hero opacity');
  if(camera.boomDistance>=56)assert.equal(camera.heroOpacity,1,label+': a clear camera keeps the hero fully visible');
  else if(camera.heroOpacity<1){
    const wall=camera.blockedBy&&camera.opacityReason==='wall-proximity';
    const recovery=camera.recovering&&camera.recoveryFrom&&camera.opacityReason==='wall-release';
    assert(wall||recovery,label+': fading requires real wall proximity or a documented release from that wall');
    const expected=Math.max(0,Math.min(1,(camera.boomDistance-26)/30));
    assert(Math.abs(camera.heroOpacity-expected)<.025,label+': fade follows physical boom clearance');
  }
  return {revision:camera.revision,eye:camera.eye,target:camera.target,anchor:camera.anchor,
    boomDistance:camera.boomDistance,safeDistance:camera.safeDistance,blockedBy:camera.blockedBy,
    heroOpacity:camera.heroOpacity,opacityReason:camera.opacityReason,recovering:camera.recovering,
    fov:camera.fov,solidCount:geometry.solids.length};
}
// Executed in the page by the full gate and focused preview, with real hull queries.
function readInteriorCamera(){
  const result=__wcRPG.shipCamera(),{camera}=result;
  if(!camera?.active)return {...result,containsSamples:false};
  const length=Math.hypot(...camera.eye.map((v,i)=>v-camera.anchor[i])),steps=Math.max(1,Math.ceil(length/4));
  let containsSamples=true;
  for(let n=0;n<=steps;n++){
    const t=n/steps,x=camera.anchor[0]+(camera.eye[0]-camera.anchor[0])*t,z=camera.anchor[2]+(camera.eye[2]-camera.anchor[2])*t;
    containsSamples=containsSamples&&__wcRPG.shipContains(x,z,camera.radius);
  }
  return {...result,containsSamples};
}
module.exports=async function verifyCamera({page,prefix='local',report,pass}){
  await page.waitForFunction(()=>window.__wcVisibility&&window.__wcRPG?.shipCamera);
  const checks=[];
  try{
    // Interior work must preserve the separate pixel-verified mission cutaway.
    const mission=await page.evaluate(()=>__wcRPG.cameraScene('mission',{hero:0,lift:0}));
    assert(mission.walkable&&mission.building,'Mission fixture uses a walkable foreground building');
    const saved=await page.evaluate(()=>localStorage.getItem('worlds-collide-v1'));
    const off=await page.evaluate(()=>{__wcVisibility.enable(false);return __wcVerifyPixels();});
    const offFile=prefix+'-camera-mission-cutaway-off.png';await page.screenshot({path:offFile});report.screens.push(offFile);
    const on=await page.evaluate(()=>{__wcVisibility.enable(true);return __wcVerifyPixels();});
    const onFile=prefix+'-camera-mission-cutaway-on.png';await page.screenshot({path:onFile});report.screens.push(onFile);
    assert.equal(off.glError,0);assert.equal(on.glError,0);assert(on.pixels>1000,'Mission hero remains clearly rendered');
    assert(off.pixels<on.pixels*.35,'Disabled cutaway reproduces actual mission-building occlusion');
    assert.equal(on.triangles,off.triangles,'Cutaway retains the same hero mesh');
    const after=await page.evaluate(()=>({game:__wcRPG.snapshot(),save:localStorage.getItem('worlds-collide-v1')}));
    assert.equal(after.game.player.x,mission.game.player.x);assert.equal(after.game.player.y,mission.game.player.y);
    assert.equal(after.save,saved,'Visibility does not change campaign saves');
    checks.push({kind:'mission',offPixels:off.pixels,onPixels:on.pixels,triangles:on.triangles});

    await page.evaluate(()=>__wcRPG.shipSetup(0,'spawn'));
    const catalog=await page.evaluate(()=>__wcRPG.shipSnapshot());
    assert.equal(catalog.decks.length,3,'Camera fixtures cover all three enclosed decks');
    for(const deck of catalog.decks){
      const scene=catalog.visualCases.find(c=>c.deck===deck.id&&(c.kind==='room'||c.tags?.includes('room')));
      assert(scene,'Source-owned ordinary room case for '+deck.id);
      await page.evaluate(scene=>{__wcRPG.shipSetup(0,{deck:scene.deck,caseId:scene.id});__wcRPG.advance(.1);__wcRPG.render();},scene);
      const camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),deck.id+' room');
      assert.equal(camera.heroOpacity,1,'Ordinary '+deck.id+' room does not fade the hero');
      const disabled=await page.evaluate(()=>{__wcVisibility.enable(false);return __wcVerifyPixels();});
      const enabled=await page.evaluate(()=>{__wcVisibility.enable(true);return __wcVerifyPixels();});
      assert.equal(disabled.glError,0);assert.equal(enabled.glError,0);
      assert(disabled.pixels>1500&&enabled.pixels>1500,'Enclosed '+deck.id+' room keeps the actual hero visible');
      assert(enabled.pixels>=disabled.pixels*.98&&disabled.pixels>=enabled.pixels*.98,'Station visibility never depends on holes in its walls or roof');
      const file=prefix+'-camera-interior-'+deck.id+'.png';await page.screenshot({path:file});report.screens.push(file);
      checks.push({kind:'interior',deck:deck.id,caseId:scene.id,offPixels:disabled.pixels,onPixels:enabled.pixels,camera});
    }
    for(let hero=0;hero<6;hero++){
      await page.evaluate(hero=>{__wcRPG.cameraScene('briefing',{hero,dy:1});__wcRPG.advance(.1);__wcRPG.render();},hero);
      const camera=assertInteriorCamera(await page.evaluate(readInteriorCamera),'Briefing hero '+hero);
      assert.equal(camera.heroOpacity,1,'Normal briefing view keeps the hero opaque');
      const result=await page.evaluate(()=>{__wcVisibility.enable(false);return __wcVerifyPixels();});
      assert.equal(result.glError,0);assert(result.pixels>1500,'Briefing core does not hide '+result.hero+' in the enclosed camera');
      const labelCoverage=await page.evaluate(bounds=>{
        const canvas=document.querySelector('canvas'),r=canvas.getBoundingClientRect();
        const body={left:r.left+bounds[0]*r.width/canvas.width,right:r.left+bounds[2]*r.width/canvas.width,
          top:r.top+(canvas.height-bounds[3])*r.height/canvas.height,bottom:r.top+(canvas.height-bounds[1])*r.height/canvas.height};
        return [...document.querySelectorAll('.wc-world-label:not([hidden])')].map(el=>{const b=el.getBoundingClientRect();return {text:el.textContent,overlaps:b.left<body.right&&b.right>body.left&&b.top<body.bottom&&b.bottom>body.top};});
      },result.bounds);
      assert(labelCoverage.every(label=>!label.overlaps),'World labels leave '+result.hero+' unobstructed: '+JSON.stringify(labelCoverage));
      checks.push({kind:'briefing',hero:result.hero,pixels:result.pixels,labelCoverage,camera});
      const file=prefix+'-camera-briefing-'+hero+'.png';await page.screenshot({path:file});report.screens.push(file);
    }
    pass('The enclosed briefing room leaves all six heroes visible with no wall cutaway');
    report.camera=checks;fs.writeFileSync(prefix+'-camera-report.json',JSON.stringify(checks,null,2));
    pass('All three deck cameras stay inside solid geometry while mission-building visibility remains intact',checks);
  }finally{await page.evaluate(()=>{__wcVisibility.enable(true);__wcRPG.setup(0);__wcRPG.resume();});}
};
module.exports.assertInteriorCamera=assertInteriorCamera;
module.exports.readInteriorCamera=readInteriorCamera;
module.exports.segmentBoxDistance=segmentBoxDistance;
