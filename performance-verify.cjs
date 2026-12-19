/* Renderer acceptance: exact geometry reuse, pose parity, and moving battle workload. */
const assert=require('node:assert/strict');
const fs=require('node:fs');

module.exports=async function verifyPerformance({page,pass,prefix='local',report={}}){
  await page.waitForFunction(()=>window.__wcPerf&&window.__wcRPG);
  const sceneBefore=await page.evaluate(()=>{__wcRPG.setup(0,{mission:true,performance:true});__wcRPG.render();__wcRPG.render();__wcPerf.reset();__wcRPG.resume();return __wcRPG.performanceScene();});
  assert.equal(sceneBefore.stage,0,'Performance fixture retains the actual mission map');
  assert(sceneBefore.buildingCount>0,'Performance fixture includes real mission buildings');
  assert.equal(sceneBefore.props.length,24,'Performance scene retains 24 actual mission props');
  assert.equal(sceneBefore.visibleProps.length,24,'All benchmark props are initially visible');
  assert.equal(sceneBefore.pickups,0,'Movement benchmark cannot collect campaign shards');
  const beforeSave=await page.evaluate(()=>localStorage.getItem('worlds-collide-v1'));
  await page.keyboard.down('d');
  await page.evaluate(()=>__wcPerf.reset());
  await page.waitForFunction(()=>__wcPerf.snapshot().totals.frames>=6,{},{timeout:30000});
  await page.keyboard.up('d');await page.keyboard.down('a');
  await page.waitForFunction(()=>__wcPerf.snapshot().totals.frames>=12,{},{timeout:30000});
  await page.keyboard.up('a');await page.keyboard.down('d');
  await page.waitForFunction(()=>__wcPerf.snapshot().totals.frames>=18,{},{timeout:30000});
  await page.keyboard.up('d');
  const moving=await page.evaluate(()=>({performance:__wcPerf.snapshot(),game:__wcRPG.snapshot(),scene:__wcRPG.performanceScene()}));
  const sample={before:sceneBefore,after:moving.scene,performance:moving.performance,player:moving.game.player};
  report.performanceSample=sample;fs.writeFileSync(prefix+'-performance-report.json',JSON.stringify({sample},null,2));
  assert.equal(moving.game.enemies.filter(e=>e.hp>0).length,4,'Performance scene includes four live enemies');
  assert(Math.abs(moving.game.player.x)>4,'Performance sample includes actual player movement');
  assert.deepEqual(moving.scene.props,sceneBefore.props,'Performance prop positions, types and health remain unchanged');
  assert.deepEqual(moving.scene.visibleProps,sceneBefore.visibleProps,'Performance camera retains the same complete visible prop set');
  assert(moving.performance.totals.cacheHits>0,'Stationary objects reuse their geometry while actors move');
  assert.equal(moving.performance.totals.cacheBuilds,0,'Stable battle props are not rebuilt each frame');
  assert.equal(moving.performance.totals.staticUploads,0,'Stable battle props are not reuploaded each frame');
  assert.equal(moving.performance.totals.poseStorageAllocations,0,'Moving hero reuses pose storage');
  assert(Number.isFinite(moving.performance.frame.cpuMs),'CPU duration is reported as a finite measurement');
  // Freeze through the real verifier, then compare the same scene at identical game time.
  const workload=await page.evaluate(()=>{
    __wcRPG.advance(0);__wcPerf.cache(false);__wcRPG.render();const uncached=__wcPerf.snapshot().frame;
    __wcPerf.cache(true);__wcRPG.render();__wcRPG.render();const cached=__wcPerf.snapshot().frame;
    return {uncached,cached,player:__wcRPG.snapshot().player,triangles:__wcPerf.snapshot().playerTriangles};
  });
  assert(workload.cached.streamBytes<workload.uncached.streamBytes*.75,'Static cache removes at least a quarter of repeated world uploads in the four-enemy scene');
  assert.equal(workload.cached.staticUploads,0);assert.equal(workload.cached.cacheBuilds,0);
  assert.equal(workload.cached.heroBytes,workload.uncached.heroBytes,'Hero geometry density is preserved');
  assert(workload.triangles>=4000&&workload.triangles<=12000,'Rebuilt armor silhouette remains complete within its intended geometry budget');
  const pixels=await page.evaluate(()=>{
    const canvas=document.getElementById('world'),gl=canvas.getContext('webgl'),a=new Uint8Array(canvas.width*canvas.height*4),b=new Uint8Array(a.length);
    __wcPerf.cache(false);__wcRPG.render();gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,a);
    __wcPerf.cache(true);__wcRPG.render();gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,b);
    let changed=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)changed++;
    return {changed,total:a.length/4,error:gl.getError()};
  });
  assert.equal(pixels.error,0,'Cached render is valid WebGL');
  assert(pixels.changed<Math.max(16,pixels.total*.001),'Cached and uncached battle preserve the rendered scene');
  assert.equal(await page.evaluate(()=>localStorage.getItem('worlds-collide-v1')),beforeSave,'Rendering does not write campaign saves');
  const detail={frames:moving.performance.totals.frames,enemies:4,props:sceneBefore.props.length,visibleProps:moving.scene.visibleProps.length,propsUnchanged:true,camera:moving.scene.camera,playerDistance:Math.abs(moving.game.player.x),uncachedWorldBytes:workload.uncached.streamBytes,cachedWorldBytes:workload.cached.streamBytes,heroBytes:workload.cached.heroBytes,meanCpuMs:moving.performance.totals.cpuMs/moving.performance.totals.frames,pixelDifference:pixels.changed};
  report.performance=detail;fs.writeFileSync(prefix+'-performance-report.json',JSON.stringify(detail,null,2));
  pass('Moving four-enemy scene reuses static geometry and pose memory',detail);
  await page.evaluate(()=>{__wcPerf.cache(true);__wcRPG.setup(0);__wcRPG.resume();});
};

/* Can run without Chromium: compare actual source geometry and animation matrices. */
function verifyRendererMath(){
  const vm=require('node:vm'),{performance}=require('node:perf_hooks');
  const html=fs.readFileSync('_site/index.html','utf8');
  const data=JSON.parse(html.match(/<script[^>]*id=["']rigdata["'][^>]*>([\s\S]*?)<\/script>/)[1]);
  const helpers=html.slice(html.indexOf('const add='),html.indexOf('let mapSeed='));
  const geometry=html.slice(html.indexOf('function shadow('),html.indexOf('function project3('));
  const poses=html.slice(html.indexOf('function rigTR('),html.indexOf('function rigAnimation('));
  assert(helpers&&geometry&&poses,'Readable renderer definitions are present in assembled build');
  const buffers=new Map(),bindings=new Map(),calls=[];let bufferId=0;
  const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,DYNAMIC_DRAW:3,STATIC_DRAW:4,FLOAT:5,TRIANGLES:6,UNSIGNED_SHORT:7,NO_ERROR:0,
    createBuffer:()=>({id:++bufferId}),bindBuffer:(target,buffer)=>bindings.set(target,buffer),
    bufferData:(target,values)=>buffers.set(bindings.get(target),new values.constructor(values)),
    enableVertexAttribArray:()=>{},vertexAttribPointer:()=>{},useProgram:()=>{},getError:()=>0,
    drawArrays:(mode,start,count)=>calls.push({buffer:bindings.get(1),start,count}),drawElements:()=>{}};
  const context={Math,Float32Array,Uint16Array,URLSearchParams,performance,console,G:gl,location:{search:'?verify=1'},window:{},document:{documentElement:{dataset:{}}},calls,buffers,data};
  vm.createContext(context);
  vm.runInContext(`
    const TAU=Math.PI*2,PI=Math.PI,RIG_N=19,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    let verts=[],time=1,stage=0,save={hero:0,unlocked:1},pausedRender=false;
    const names=['Faultline','Daybreak','Stormwright','Nightglass','Silkshift','Aegis'];
    const hero=()=>({name:names[save.hero],speed:180});
    let p={x:0,y:60,dx:0,dy:1,jumpHeight:0,rigAction:null,rigUntil:0},buildings=[],cam={x:0,y:60};
    const missions=[{color:'#aabbcc',boss:'Null Regent'},{color:'#bbccdd',boss:'Static Crown'}];
    const props=[{x:40,y:20,hp:2,type:'car',color:.8},{x:-40,y:0,hp:2,type:'crate',color:.2}];
    const portals=[{x:100,y:10,i:0},{x:-100,y:10,i:1}],hubSites=[{id:'test',x:220,y:0}];let hubClaims=[];
    const enemies=Array.from({length:4},(_,i)=>({x:i*40,y:100,hp:100,max:100,step:.5,walkBlend:.5,drawStep:.5,color:'#aabbcc',kind:'melee'}));
    const db=G.createBuffer(),pr={},loc={p:0,n:1,c:2,g:3};let rigDraws=0,wcHideHero=false,rigAssets=null;
    function rigAnimation(){return ['idle',time];}function rigDrawHero(){}
    ${helpers}\n${geometry}\n${poses}
    const originalPose=rigPose;
    function draw(){verts=[];for(const a of props)propMesh(a);for(const g of portals)gateMesh(g);wcDrawHubConsoles();for(const e of enemies)characterMesh(e,null,true);drawBuffer(db,verts.length/10,verts);rigDrawHero();}
  `,context);
  vm.runInContext(fs.readFileSync('features/world_art/nightglass-materials.js','utf8'),context);
  vm.runInContext(fs.readFileSync('portrait-mesh.js','utf8'),context);
  context.decode=s=>{const b=Buffer.from(s,'base64');return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
  vm.runInContext(`rigAssets={parents:data.parents,models:data.models.map((m,h)=>{const[v,i]=wcMesh(null,null,h,m.pos),frame=new Float32Array(v.length/16*10),clips={};for(const[k,c]of Object.entries(m.anim))clips[k]={duration:c[0],frames:c[1],q:decode(c[2]),tr:decode(c[3])};return{name:names[h],v,i,frame,count:i.length,local:m.local,pos:m.pos,clips,ib:G.createBuffer(),vb:G.createBuffer()};})};`,context);
  vm.runInContext(fs.readFileSync('game-performance.js','utf8'),context);
  let maxError=0,samples=0;
  for(let hero=0;hero<6;hero++){
    context.testHero=hero;
    const clips=Object.keys(data.models[hero].anim);
    for(const clip of clips){
      context.testClip=clip;
      const result=vm.runInContext(`save.hero=testHero;time+=.3;rigPose(rigAssets.models[save.hero],data.parents,testClip,.1);time+=.2;({expected:originalPose(rigAssets.models[save.hero],data.parents,testClip,.31),actual:rigPose(rigAssets.models[save.hero],data.parents,testClip,.31)})`,context);
      for(let n=0;n<result.actual.length;n++){assert(Number.isFinite(result.actual[n]));maxError=Math.max(maxError,Math.abs(result.actual[n]-result.expected[n]));}
      samples++;
    }
  }
  assert(maxError<.0002,'Optimized steady poses preserve original transforms; max difference '+maxError);
  let maxSkinError=0;
  for(let hero=0;hero<6;hero++)for(const angle of [0,.75,2.8]){
    context.testHero=hero;context.testAngle=angle;
    const result=vm.runInContext(`save.hero=testHero;p.x=31;p.y=-48;p.jumpHeight=7;p.rigAction='idle';p.rigStarted=time;p.rigUntil=time+20;p.wcAimX=Math.sin(testAngle);p.wcAimY=Math.cos(testAngle);p.wcAimUntil=time+2;time+=.3;rigDrawHero();time+=.2;rigDrawHero();({model:rigAssets.models[save.hero],bones:originalPose(rigAssets.models[save.hero],data.parents,...rigAnimation()),scale:hero().name==='Faultline'?1.28:1})`,context);
    const {model,bones,scale}=result,v=model.v,out=model.frame,cs=Math.cos(angle),sn=Math.sin(angle);
    for(let k=0,j=0;k<v.length;k+=16,j+=10){
      const b=v[k+8]*16,x=v[k],y=v[k+1],z=v[k+2],nx=v[k+3],ny=v[k+4],nz=v[k+5];
      const X=bones[b]*x+bones[b+4]*y+bones[b+8]*z+bones[b+12],Y=bones[b+1]*x+bones[b+5]*y+bones[b+9]*z+bones[b+13],Z=bones[b+2]*x+bones[b+6]*y+bones[b+10]*z+bones[b+14];
      const NX=bones[b]*nx+bones[b+4]*ny+bones[b+8]*nz,NY=bones[b+1]*nx+bones[b+5]*ny+bones[b+9]*nz,NZ=bones[b+2]*nx+bones[b+6]*ny+bones[b+10]*nz;
      const expected=[31+scale*(cs*X+sn*Z),7+scale*Y,-48+scale*(-sn*X+cs*Z),cs*NX+sn*NZ,NY,-sn*NX+cs*NZ];
      for(let n=0;n<6;n++){assert(Number.isFinite(out[j+n]));maxSkinError=Math.max(maxSkinError,Math.abs(out[j+n]-expected[n]));}
    }
  }
  assert(maxSkinError<.0002,'Factored world transforms preserve skinned positions/normals; max difference '+maxSkinError);
  vm.runInContext('save.hero=0;p.x=0;p.y=60;p.jumpHeight=0;p.rigAction=null;p.wcHurtUntil=0;p.wcAimUntil=0;draw();',context);
  const resetActors=()=>vm.runInContext(`save.hero=0;for(const e of enemies){e.drawStep=e.step;e.walkBlend=.5;}`,context);
  function triangles(){
    const rows=[];for(const call of calls){const values=buffers.get(call.buffer);for(let i=call.start*10;i<(call.start+call.count)*10;i+=30)rows.push(Buffer.from(values.buffer,values.byteOffset+i*4,120).toString('base64'));}
    return rows.sort();
  }
  resetActors();vm.runInContext('window.__wcPerf.cache(false);draw();',context);calls.length=0;
  resetActors();vm.runInContext('draw();',context);const oldTriangles=triangles(),uncached=vm.runInContext('window.__wcPerf.snapshot().frame',context);
  resetActors();vm.runInContext('window.__wcPerf.cache(true);draw();',context);calls.length=0;
  resetActors();vm.runInContext('draw();',context);const newTriangles=triangles(),cached=vm.runInContext('window.__wcPerf.snapshot().frame',context);
  assert.deepEqual(newTriangles,oldTriangles,'Cached and original geometry have exactly the same triangle bytes');
  assert.equal(cached.staticUploads,0);assert.equal(cached.cacheBuilds,0);assert.equal(cached.poseStorageAllocations,0);
  assert(cached.streamBytes<uncached.streamBytes,'Caching reduces repeated world uploads');
  const changes=[['prop destruction','props[0].hp=0'],['prop relocation','props[0].x+=10'],['gate unlock','save.unlocked=2'],['station discovery',"hubClaims.push('test')"]];
  for(const[name,change]of changes){vm.runInContext(change+';draw();',context);const state=vm.runInContext('window.__wcPerf.snapshot().frame',context);assert.equal(state.cacheBuilds,1,name+' rebuilds precisely one object');assert.equal(state.staticUploads,1,name+' uploads the changed batch');vm.runInContext('draw();',context);assert.equal(vm.runInContext('window.__wcPerf.snapshot().frame.staticUploads',context),0,name+' becomes reusable again');}
  vm.runInContext('buildings=[];draw();',context);assert(vm.runInContext('window.__wcPerf.snapshot().frame.cacheBuilds',context)>0,'New world invalidates stationary geometry');
  vm.runInContext('time+=.02;p.x+=3;draw();',context);assert.notEqual(vm.runInContext('rigAnimation()[0]',context),'idle','Real displacement drives gait');
  vm.runInContext('time+=.02;p.rigMove=1;draw();',context);assert.equal(vm.runInContext('rigAnimation()[0]',context),'idle','Held input without displacement does not run against a wall');
  vm.runInContext('p.inv=1;p.wcHurtUntil=0;',context);assert.equal(vm.runInContext('rigAnimation()[0]',context),'idle','Invulnerability alone does not play hurt');
  vm.runInContext('p.wcHurtUntil=time+.2;',context);assert.equal(vm.runInContext('rigAnimation()[0]',context),'hurt','Real damage latch plays hurt');
  console.log('PERFORMANCE MATH PASS',JSON.stringify({poseSamples:samples,maxPoseError:maxError,maxSkinError,identicalWorldTriangles:oldTriangles.length,uncachedWorldBytes:uncached.streamBytes,cachedWorldBytes:cached.streamBytes,heroBytes:cached.heroBytes,mutationCases:changes.length}));
}
if(require.main===module)verifyRendererMath();
