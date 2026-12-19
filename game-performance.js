/* Reuse stationary geometry and pose storage; retain the shared skeletal animation contract. */
const wcPerformance = (() => {
  'use strict';
  const verify = new URLSearchParams(location.search).has('verify');
  const baseDraw = draw, baseProp = propMesh, baseGate = gateMesh;
  let propCache = new WeakMap(), gateCache = new WeakMap(), consoleCache = new WeakMap();
  const queue = [], uploadedEntries = [], uploadScratch = new Map(), poseStates = new WeakMap(), enemyPoses = new WeakMap();
  const staticBuffer = G.createBuffer();
  let cachedWorld = null, staticCount = 0, cacheEnabled = true, frameStats = null;
  let lastFrame = null, totals = {}, nextEntry = 0;
  const motion = {hero:-1, world:null, time:-1, x:0, y:0, ratio:0, phase:0, running:false, yaw:0, yawTime:-1,airborne:false,landAt:-Infinity};
  const count = (key, n = 1) => { if (frameStats) frameStats[key] = (frameStats[key] || 0) + n; };

  function attributes() {
    G.enableVertexAttribArray(loc.p);G.vertexAttribPointer(loc.p,3,G.FLOAT,false,40,0);
    G.enableVertexAttribArray(loc.n);G.vertexAttribPointer(loc.n,3,G.FLOAT,false,40,12);
    G.enableVertexAttribArray(loc.c);G.vertexAttribPointer(loc.c,3,G.FLOAT,false,40,24);
    G.enableVertexAttribArray(loc.g);G.vertexAttribPointer(loc.g,1,G.FLOAT,false,40,36);
  }
  function uploadAndDraw(buf, countVertices, arr, usage = G.DYNAMIC_DRAW) {
    G.bindBuffer(G.ARRAY_BUFFER, buf);
    if (arr) {
      let data = arr;
      if (!(arr instanceof Float32Array)) {
        let scratch = uploadScratch.get(buf);
        if (!scratch || scratch.length < arr.length) {
          let capacity = 1024;while (capacity < arr.length) capacity *= 2;
          scratch = new Float32Array(capacity);uploadScratch.set(buf, scratch);
          count('dynamicArrayAllocations');
        }
        scratch.set(arr);data = scratch.subarray(0, arr.length);
      }
      G.bufferData(G.ARRAY_BUFFER, data, usage);
      count('streamUploads');count('streamBytes', data.byteLength);
    }
    attributes();G.drawArrays(G.TRIANGLES, 0, countVertices);count('drawCalls');
  }
  function capture(builder, object) {
    const dynamic = verts;verts = [];
    try {
      builder(object);
      const data = new Float32Array(verts);
      count('cacheBuilds');count('cacheBuildBytes', data.byteLength);
      return {id:++nextEntry, data};
    } finally { verts = dynamic; }
  }
  function queueProp(a) {
    if (!cacheEnabled) { baseProp(a);return; }
    const alive = a.hp > 0;
    let entry = propCache.get(a);
    if (!entry || entry.x !== a.x || entry.y !== a.y || entry.alive !== alive || entry.type !== a.type || entry.color !== a.color) {
      entry = Object.assign(capture(baseProp, a), {x:a.x, y:a.y, alive, type:a.type, color:a.color});
      propCache.set(a, entry);
    } else count('cacheHits');
    queue.push(entry);count('staticObjects');
  }
  function gateFrame(g) {
    const x=g.x,z=g.y,m=missions[g.i],open=g.i<save.unlocked,c=open?m.color:'#66727c';
    disc(x,2,z,34,24,'#303b48');hoop(x,2.1,z,31,2,c,open?.8:0);
    box(x-25,2,z,5,45,8,'#697d88');box(x+25,2,z,5,45,8,'#697d88');
    for(let j=0;j<24;j++){const a=j*TAU/24,b=(j+1)*TAU/24;limb([x+25*Math.cos(a),31+31*Math.sin(a),z],[x+25*Math.cos(b),31+31*Math.sin(b),z],2.5,2.5,c,open?.8:0,5);}
    if(open)disc(x,2.5,z,19,12,tint(c,.75),.5);
  }
  function queueGate(g) {
    if (!cacheEnabled) { baseGate(g);return; }
    const open=g.i<save.unlocked,color=missions[g.i].color;
    let entry=gateCache.get(g);
    if(!entry||entry.x!==g.x||entry.y!==g.y||entry.index!==g.i||entry.open!==open||entry.color!==color){
      entry=Object.assign(capture(gateFrame,g),{x:g.x,y:g.y,index:g.i,open,color});gateCache.set(g,entry);
    }else count('cacheHits');
    queue.push(entry);count('staticObjects');
    // Only these six lights change every frame; their geometry is unchanged.
    if(open)for(let j=0;j<6;j++){const a=j*TAU/6+time*.5;ellipsoid([g.x+17*Math.cos(a),31+20*Math.sin(a),g.y],[1.6,1.6,1.6],color,1,0,3,5);}
  }
  function consoleMesh(a) {
    const c=hubClaims.includes(a.id)?'#91adac':'#69c8ed';
    box(a.x,2,a.y,36,5,36,'#657986');box(a.x,7,a.y,24,29,19,'#253a4e');
    box(a.x,25,a.y+10,18,9,1,c,.8);hoop(a.x,2,a.y,29,1.8,c,.55);
  }
  function drawConsoles() {
    for(const a of hubSites){
      if(!cacheEnabled){consoleMesh(a);continue;}
      const done=hubClaims.includes(a.id);let entry=consoleCache.get(a);
      if(!entry||entry.x!==a.x||entry.y!==a.y||entry.done!==done){entry=Object.assign(capture(consoleMesh,a),{x:a.x,y:a.y,done});consoleCache.set(a,entry);}else count('cacheHits');
      queue.push(entry);count('staticObjects');
    }
  }
  function enemyWalkBlend(enemy,moving) {
    let state=enemyPoses.get(enemy);
    if(!state){state={time:time-1/60,blend:enemy.walkBlend||0};enemyPoses.set(enemy,state);}
    const dt=Math.max(0,Math.min(.1,time-state.time));
    if(dt>0){state.blend+=((moving?1:0)-state.blend)*(1-Math.exp(-dt*18));state.time=time;}
    return state.blend;
  }
  function flushStatic() {
    if(!queue.length)return;
    let changed=queue.length!==uploadedEntries.length;
    for(let n=0;!changed&&n<queue.length;n++)if(queue[n]!==uploadedEntries[n])changed=true;
    if(changed){
      let floats=0;for(const entry of queue)floats+=entry.data.length;
      const data=new Float32Array(floats);let offset=0;
      for(const entry of queue){data.set(entry.data,offset);offset+=entry.data.length;}
      G.bindBuffer(G.ARRAY_BUFFER,staticBuffer);G.bufferData(G.ARRAY_BUFFER,data,G.STATIC_DRAW);
      staticCount=floats/10;uploadedEntries.length=0;for(const entry of queue)uploadedEntries.push(entry);
      count('staticUploads');count('staticBytes',data.byteLength);
    }
    uploadAndDraw(staticBuffer,staticCount);count('staticTriangles',staticCount/3);
  }
  propMesh=queueProp;gateMesh=queueGate;
  drawBuffer=function(buf,n,arr){if(buf===db)flushStatic();uploadAndDraw(buf,n,arr);};

  function poseState(model) {
    let state=poseStates.get(model);
    if(!state){
      const rest=new Float32Array(RIG_N*3);for(let j=0;j<RIG_N;j++)rest.set(model.pos[j],j*3);
      state={rest,global:new Float32Array(RIG_N*16),skin:new Float32Array(RIG_N*16),local:new Float32Array(16),q:new Float32Array(RIG_N*4),from:new Float32Array(RIG_N*4),root:new Float32Array(3),fromRoot:new Float32Array(3),world:new Float32Array(RIG_N*16),normals:new Float32Array(RIG_N*9),finisherAngles:new Float32Array(RIG_N*3),finisherQuaternion:new Float32Array(4),valid:false,key:'',started:-Infinity,duration:.1,time:-1};
      poseStates.set(model,state);count('poseStorageAllocations',12);
    }
    return state;
  }
  function inAir(){
    return typeof WC!=='undefined'&&WC.movement?.grounded?(!WC.movement.grounded()&&!p.flight):(p.jumpHeight>1&&!p.flight);
  }
  function resetMotion() {
    motion.hero=save.hero;motion.world=buildings;motion.time=time;motion.x=p.x;motion.y=p.y;
    motion.ratio=0;motion.phase=0;motion.running=false;motion.yaw=Math.atan2(p.dx,p.dy);motion.yawTime=time;
    motion.airborne=inAir();motion.landAt=-Infinity;
    if(rigAssets){const state=poseStates.get(rigAssets.models[save.hero]);if(state)state.valid=false;}
  }
  function sampleMotion() {
    if(motion.hero!==save.hero||motion.world!==buildings||time<motion.time){resetMotion();return;}
    const dt=time-motion.time;if(dt<=0)return;
    const airborne=inAir();if(motion.airborne&&!airborne&&!p.flight)motion.landAt=time;motion.airborne=airborne;
    const distance=Math.hypot(p.x-motion.x,p.y-motion.y),speed=Math.max(1,hero().speed);
    // Teleports and dashes have their own clips, so they must not spin the walking cycle.
    const imported=rigAssets?.models[save.hero]?.motion;
    const locomotion=dt<=.25&&!p.dash&&!p.flight&&!(imported?airborne:p.jumpHeight>0)&&distance<=speed*dt*1.9;
    const ratio=locomotion?Math.min(1.4,distance/(speed*dt)):0;
    motion.ratio+=(ratio-motion.ratio)*(1-Math.exp(-dt*18));
    if(ratio<.025)motion.ratio=0;
    if(motion.running){if(motion.ratio<.58)motion.running=false;}else if(motion.ratio>.72)motion.running=true;
    if(locomotion&&distance>0){const strideSpeed=typeof WC!=='undefined'&&WC.movement?.profile?WC.movement.profile().strideSpeed||speed:speed,stride=strideSpeed*(motion.running?(imported?.52:.62):.8*.55);motion.phase=(motion.phase+distance/stride)%1;}
    motion.x=p.x;motion.y=p.y;motion.time=time;
  }
  rigAnimation=function(){
    const model=rigAssets.models[save.hero];
    if(p.rigAction&&time<p.rigUntil){
      const name=p.rigAction,clip=model.clips[name]||model.clips.idle,age=Math.max(0,time-p.rigStarted),duration=p.rigUntil-p.rigStarted||1;
      // Align the authored fist extension with actual confirmed gameplay contact.
      const strike=model.motion?.[name]==='Punch_Jab'?.230769:model.motion?.[name]==='Punch_Cross'?.30:null;
      const contact=p.wcAttackImpactAt-p.rigStarted;
      if(strike!==null&&contact>.005&&contact<duration-.005){
        const phase=age<=contact?strike*age/contact:strike+(1-strike)*(age-contact)/(duration-contact);
        return[name,Math.min(1,phase)*clip.duration];
      }
      return[name,age*clip.duration/duration];
    }
    if(p.flight)return['flight',time];
    if(model.motion?inAir():p.jumpHeight>0){
      const age=Math.max(0,time-(p.rigJumpStart??time));
      if(model.motion&&model.clips.jump_start&&age<.18)return['jump_start',age/.18*model.clips.jump_start.duration];
      return['jump',model.motion?Math.max(0,age-.18):age];
    }
    if((p.wcHurtUntil||0)>time&&!p.dash)return['hurt',Math.max(0,.2-(p.wcHurtUntil-time))*(model.clips.hurt.duration/.2)];
    if(model.motion&&!p.carry&&time-motion.landAt<.24&&time>=motion.landAt&&model.clips.jump_land)
      return['jump_land',(time-motion.landAt)/.24*model.clips.jump_land.duration];
    if(model.motion&&typeof guarding!=='undefined'&&guarding&&model.clips.guard_idle&&!p.carry){
      const clip=motion.ratio>.025?'guard_walk':'guard_idle';return[clip,clip==='guard_walk'?motion.phase*model.clips[clip].duration:time];
    }
    if(motion.ratio>.025){const clip=(model.motion&&p.carry?'carry_':'')+(motion.running?'run':'walk');return[clip,motion.phase*model.clips[clip].duration];}
    return[model.motion&&p.carry?'carry_idle':'idle',time];
  };
  rigPose=function(model,parents,clipName,elapsed){
    const state=poseState(model),clip=model.clips[clipName]||model.clips.idle;
    const looping=clipName==='idle'||clipName==='walk'||clipName==='run'||clipName==='flight'||clipName==='guard_idle'||clipName==='guard_walk'||clipName.startsWith('carry_');
    const duration=clip.duration||1,u=(looping?((elapsed%duration)+duration)%duration:Math.min(Math.max(elapsed,0),duration))/duration*(clip.frames-1);
    const a=Math.floor(u),b=Math.min(clip.frames-1,a+1),t=u-a;
    const action=p.rigAction===clipName&&time<p.rigUntil,key=action?clipName+':'+p.rigStarted:clipName;
    if(!state.valid)state.started=-Infinity;
    if(state.valid&&key!==state.key){
      state.from.set(state.q);state.fromRoot.set(state.root);state.started=time;
      state.duration=action?[.105,.075,.105,.045,.055,.085][save.hero]:[.12,.10,.10,.055,.065,.09][save.hero];
      if(model.motion){
        if(!action)state.duration=clipName==='jump_start'||clipName==='jump_land'?.075:[.15,.13,.13,.085,.095,.13][save.hero];
        else if(model.motion[clipName]==='Punch_Jab'||model.motion[clipName]==='Punch_Cross'){
          const impact=p.wcAttackImpactAt-p.rigStarted;state.duration=Math.min(state.duration,Math.max(.025,Number.isFinite(impact)&&impact>0?impact*.65:.05));
        }
      }
      count('poseTransitions');
    }
    const blending=state.valid&&time-state.started<state.duration&&state.key!=='';
    const blend=blending?Math.max(0,Math.min(1,(time-state.started)/state.duration)):1;
    const eased=blend*blend*(3-2*blend),local=state.local,global=state.global,skin=state.skin;
    const finisher=typeof WC!=='undefined'?WC.finisherPresentation:null;
    const finisherFlags=finisher?finisher.sampleInto(WC.finisherPreviewEnabled===false?null:WC.combat.presentationState(),time,state.finisherAngles):0;
    // The shield moves with the left arm, so guarding and rushing read in the actual silhouette.
    const braceTarget=save.hero===5&&((typeof guarding!=='undefined'&&guarding)||p.dash>0)?1:0;
    const poseDt=Math.max(0,Math.min(.1,time-state.time));
    state.brace=(state.brace||0)+(braceTarget-(state.brace||0))*(1-Math.exp(-poseDt*25));
    for(let k=0;k<3;k++){const target=clip.tr[a*3+k]*(1-t)+clip.tr[b*3+k]*t;state.root[k]=blending?state.fromRoot[k]*(1-eased)+target*eased:target;}
    for(let j=0;j<RIG_N;j++){
      const q0=(a*RIG_N+j)*4,q1=(b*RIG_N+j)*4,q=j*4;
      const sign=clip.q[q0]*clip.q[q1]+clip.q[q0+1]*clip.q[q1+1]+clip.q[q0+2]*clip.q[q1+2]+clip.q[q0+3]*clip.q[q1+3]<0?-1:1;
      let x=clip.q[q0]*(1-t)+clip.q[q1]*t*sign,y=clip.q[q0+1]*(1-t)+clip.q[q1+1]*t*sign,z=clip.q[q0+2]*(1-t)+clip.q[q1+2]*t*sign,w=clip.q[q0+3]*(1-t)+clip.q[q1+3]*t*sign;
      let inv=1/(Math.hypot(x,y,z,w)||1);x*=inv;y*=inv;z*=inv;w*=inv;
      if(blending){const s=state.from[q]*x+state.from[q+1]*y+state.from[q+2]*z+state.from[q+3]*w<0?-1:1;x=state.from[q]*(1-eased)+x*eased*s;y=state.from[q+1]*(1-eased)+y*eased*s;z=state.from[q+2]*(1-eased)+z*eased*s;w=state.from[q+3]*(1-eased)+w*eased*s;inv=1/(Math.hypot(x,y,z,w)||1);x*=inv;y*=inv;z*=inv;w*=inv;}
      state.q[q]=x;state.q[q+1]=y;state.q[q+2]=z;state.q[q+3]=w;
      // Keep the presentation delta out of retained transition quaternions.
      if(finisherFlags){const fq=state.finisherQuaternion;finisher.composeInto(state.finisherAngles,j,x,y,z,w,fq);x=fq[0];y=fq[1];z=fq[2];w=fq[3];}
      if(state.brace>.001){
        const angle=(j===4?-.82:j===5?-.12:j===1?.10:j===3?-.10:0)*state.brace;
        if(angle){const sa=Math.sin(angle/2),ca=Math.cos(angle/2),ox=x,oy=y,oz=z,ow=w;x=ca*ox+sa*ow;y=ca*oy-sa*oz;z=ca*oz+sa*oy;w=ca*ow-sa*ox;}
      }
      const xx=x+x,yy=y+y,zz=z+z;
      local[0]=1-y*yy-z*zz;local[1]=x*yy+w*zz;local[2]=x*zz-w*yy;local[3]=0;
      local[4]=x*yy-w*zz;local[5]=1-x*xx-z*zz;local[6]=y*zz+w*xx;local[7]=0;
      local[8]=x*zz+w*yy;local[9]=y*zz-w*xx;local[10]=1-x*xx-y*yy;local[11]=0;
      local[12]=j===0?state.root[0]:model.local[j][0];local[13]=j===0?state.root[1]:model.local[j][1];local[14]=j===0?state.root[2]:model.local[j][2];local[15]=1;
      const o=j*16,parent=parents[j]*16;
      if(parent<0){for(let k=0;k<16;k++)global[o+k]=local[k];}
      else{
        for(let c=0;c<4;c++)for(let r=0;r<3;r++)global[o+c*4+r]=global[parent+r]*local[c*4]+global[parent+4+r]*local[c*4+1]+global[parent+8+r]*local[c*4+2]+(c===3?global[parent+12+r]:0);
        global[o+3]=global[o+7]=global[o+11]=0;global[o+15]=1;
      }
      for(let k=0;k<12;k++)skin[o+k]=global[o+k];
      const rest=j*3,rx=state.rest[rest],ry=state.rest[rest+1],rz=state.rest[rest+2];
      skin[o+12]=global[o+12]-global[o]*rx-global[o+4]*ry-global[o+8]*rz;
      skin[o+13]=global[o+13]-global[o+1]*rx-global[o+5]*ry-global[o+9]*rz;
      skin[o+14]=global[o+14]-global[o+2]*rx-global[o+6]*ry-global[o+10]*rz;skin[o+15]=1;
    }
    state.valid=true;state.key=key;state.time=time;return skin;
  };
  rigDrawHero=function(){
    if(!rigAssets||wcHideHero)return;
    const model=rigAssets.models[save.hero],animation=rigAnimation(),bones=rigPose(model,rigAssets.parents,animation[0],animation[1]),state=poseState(model);
    const aiming=(p.wcAimUntil||0)>time&&Number.isFinite(p.wcAimX)&&Number.isFinite(p.wcAimY);
    const target=aiming?Math.atan2(p.wcAimX,p.wcAimY):Math.atan2(p.dx,p.dy),dt=Math.max(0,Math.min(.1,time-motion.yawTime));
    const visualTurn=typeof WC!=='undefined'&&WC.movement?.profile?WC.movement.profile().visualTurn:[14,18,18,42,34,20][save.hero];
    if(aiming)motion.yaw=target;else motion.yaw+=Math.atan2(Math.sin(target-motion.yaw),Math.cos(target-motion.yaw))*(1-Math.exp(-dt*(visualTurn||18)));
    motion.yawTime=time;
    const cs=Math.cos(motion.yaw),sn=Math.sin(motion.yaw),size=hero().name==='Faultline'?1.28:1,lift=p.jumpHeight||0,world=state.world,normals=state.normals;
    for(let j=0;j<RIG_N;j++){
      const o=j*16,n=j*9;
      for(let c=0;c<3;c++){const b=o+c*4,k=n+c*3;normals[k]=cs*bones[b]+sn*bones[b+2];normals[k+1]=bones[b+1];normals[k+2]=-sn*bones[b]+cs*bones[b+2];world[b]=size*normals[k];world[b+1]=size*normals[k+1];world[b+2]=size*normals[k+2];}
      world[o+12]=p.x+size*(cs*bones[o+12]+sn*bones[o+14]);world[o+13]=lift+size*bones[o+13];world[o+14]=p.y+size*(-sn*bones[o+12]+cs*bones[o+14]);
    }
    const v=model.v,out=model.frame;
    for(let k=0,j=0;k<v.length;k+=16,j+=10){
      const bone=v[k+8],b=bone*16,n=bone*9,x=v[k],y=v[k+1],z=v[k+2],nx=v[k+3],ny=v[k+4],nz=v[k+5];
      // Preserve the exact rigid path for armor and original mesh tests.
      // Real imported body vertices retain up to four normalized influences.
      if(v[k+13]>0||v[k+14]>0||v[k+15]>0){
       let X=0,Y=0,Z=0,NX=0,NY=0,NZ=0;
       for(let q=0;q<4;q++){
        const w=v[k+12+q];if(!w)continue;const b=v[k+8+q]*16,n=v[k+8+q]*9;
        X+=w*(world[b]*x+world[b+4]*y+world[b+8]*z+world[b+12]);
        Y+=w*(world[b+1]*x+world[b+5]*y+world[b+9]*z+world[b+13]);
        Z+=w*(world[b+2]*x+world[b+6]*y+world[b+10]*z+world[b+14]);
        NX+=w*(normals[n]*nx+normals[n+3]*ny+normals[n+6]*nz);
        NY+=w*(normals[n+1]*nx+normals[n+4]*ny+normals[n+7]*nz);
        NZ+=w*(normals[n+2]*nx+normals[n+5]*ny+normals[n+8]*nz);
       }
       const L=Math.hypot(NX,NY,NZ)||1;out[j]=X;out[j+1]=Y;out[j+2]=Z;out[j+3]=NX/L;out[j+4]=NY/L;out[j+5]=NZ/L;continue;
      }
      out[j]=world[b]*x+world[b+4]*y+world[b+8]*z+world[b+12];out[j+1]=world[b+1]*x+world[b+5]*y+world[b+9]*z+world[b+13];out[j+2]=world[b+2]*x+world[b+6]*y+world[b+10]*z+world[b+14];
      out[j+3]=normals[n]*nx+normals[n+3]*ny+normals[n+6]*nz;out[j+4]=normals[n+1]*nx+normals[n+4]*ny+normals[n+7]*nz;out[j+5]=normals[n+2]*nx+normals[n+5]*ny+normals[n+8]*nz;
    }
    G.useProgram(pr);G.bindBuffer(G.ARRAY_BUFFER,model.vb);G.bufferData(G.ARRAY_BUFFER,out,G.DYNAMIC_DRAW);attributes();
    G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,model.ib);G.drawElements(G.TRIANGLES,model.count,G.UNSIGNED_SHORT,0);G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,null);
    count('heroUploads');count('heroBytes',out.byteLength);count('skinVertices',v.length/16);count('drawCalls');rigDraws++;
    if(verify){const error=G.getError();if(error!==G.NO_ERROR){document.documentElement.dataset.rigGlError=String(error);return;}document.documentElement.dataset.drawnHero=model.name;document.documentElement.dataset.rigDraws=String(rigDraws);}
  };
  draw=function(){
    const started=verify?performance.now():0;frameStats=verify?{time,cacheEnabled,cacheBuilds:0,cacheHits:0,staticUploads:0,staticBytes:0,streamUploads:0,streamBytes:0,heroUploads:0,heroBytes:0,drawCalls:0,dynamicArrayAllocations:0,poseStorageAllocations:0,poseTransitions:0}:null;
    queue.length=0;
    if(cachedWorld!==buildings){cachedWorld=buildings;propCache=new WeakMap();gateCache=new WeakMap();consoleCache=new WeakMap();uploadedEntries.length=0;staticCount=0;}
    sampleMotion();
    try{return baseDraw();}finally{
      if(frameStats){frameStats.cpuMs=performance.now()-started;frameStats.gait=motion.ratio;frameStats.running=motion.running;frameStats.yaw=motion.yaw;lastFrame=frameStats;for(const [key,value] of Object.entries(frameStats))if(typeof value==='number'&&key!=='time'&&key!=='yaw'&&key!=='gait')totals[key]=(totals[key]||0)+value;totals.frames=(totals.frames||0)+1;}
      frameStats=null;
    }
  };
  // Verification reads the actual deformed body, not a parallel mock animation.
  if(verify)window.__wcMotion=Object.freeze({
    snapshot:()=>{
      if(!rigAssets)return null;
      const m=rigAssets.models[save.hero],state=poseState(m),a=rigAnimation(),samples=[],v=m.v,f=m.frame;
      const c=Math.cos(motion.yaw),s=Math.sin(motion.yaw);
      for(let k=0,j=0;k<v.length;k+=16,j+=10)if(v[k+13]>.02&&((k/16)%13===0)&&samples.length<240){
        const x=f[j]-p.x,z=f[j+2]-p.y;
        samples.push(c*x-s*z,f[j+1]-(p.jumpHeight||0),s*x+c*z);
      }
      return {hero:m.name,clip:a[0],source:m.motion?.[a[0]]||'original',elapsed:a[1],phase:motion.phase,ratio:motion.ratio,pose:Array.from(state.q),samples,root:Array.from(state.root),grounded:!inAir(),pack:document.documentElement.dataset.animationPack||null};
    }
  });
  if(verify)window.__wcPerf={
    snapshot:()=>({frame:lastFrame?{...lastFrame}:null,totals:{...totals},cachedObjects:uploadedEntries.length,cachedTriangles:staticCount/3,playerTriangles:rigAssets?rigAssets.models[save.hero].count/3:0}),
    reset:()=>{totals={};},
    cache:value=>{cacheEnabled=value!==false;uploadedEntries.length=0;pausedRender=false;},
    invalidate:()=>{cachedWorld=null;pausedRender=false;}
  };
  return {drawConsoles,enemyWalkBlend};
})();
function wcDrawHubConsoles(){wcPerformance.drawConsoles();}
function wcEnemyWalkBlend(enemy,moving){return wcPerformance.enemyWalkBlend(enemy,moving);}
