/* Original environment artwork and lighting. No gameplay state or save schema changes. */
const wcShipSkyURL='data:image/webp;base64,@@SHIP_VISTA@@';
function wcShipInterior(){return !!(WC.spaceship&&WC.spaceship.active());}
function wcDrawShipSky(){
  const outline=WC.spaceship?.cameraGeometry?.().hull;
  const north=outline?.length?Math.min(...outline.map(point=>point[1]))-900:-2000;
  const south=outline?.length?Math.max(...outline.map(point=>point[1]))+900:2000;
  const west=outline?.length?Math.min(...outline.map(point=>point[0]))-900:-2000;
  const east=outline?.length?Math.max(...outline.map(point=>point[0]))+900:2000;
  // Four inward-facing backdrops serve real port/starboard windows as well as
  // the bridge. Their eight triangles add no separate texture or draw call.
  quad([west,-1000,north],[east,-1000,north],[east,800,north],[west,800,north],'#ffffff',2);
  quad([east,-1000,south],[west,-1000,south],[west,800,south],[east,800,south],'#ffffff',2);
  quad([west,-1000,south],[west,-1000,north],[west,800,north],[west,800,south],'#ffffff',2);
  quad([east,-1000,north],[east,-1000,south],[east,800,south],[east,800,north],'#ffffff',2);
}
// A camera gesture selects a continuous orbit. Automatic room framing resumes
// only when the player asks to recenter; releasing a thumb does not undo a view.
const wcCameraControl=(()=>{
  const minPitch=-.12,maxPitch=1.02,axes=[[0,1],[1,0],[0,-1],[-1,0]];
  let manual=false,yaw=0,pitch=Math.atan2(24,148),inputBasis=null,lastView=null;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const copy=view=>view?{...view,eye:view.eye?.slice(),target:view.target?.slice(),anchor:view.anchor?.slice(),requestedEye:view.requestedEye?.slice()}:null;
  function basis(){
    if(manual)return [Math.sin(yaw),Math.cos(yaw)];
    return wcShipInterior()?axes[lastView?.kind==='interior'?(lastView.quarter??0):0]:axes[0];
  }
  function mapInput(x,y){
    if(Math.hypot(x,y)<.001){inputBasis=null;return {x,y};}
    if(inputBasis===null)inputBasis=basis();
    const [s,c]=inputBasis;return {x:c*x+s*y,y:-s*x+c*y};
  }
  function steerInput(x,y){
    if(Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x,y)>=.001)inputBasis=basis();
  }
  function screenInput(x,y){const [s,c]=inputBasis??basis();return {x:c*x-s*y,y:s*x+c*y};}
  function publish(view){lastView=copy(view);if(!manual){yaw=view.yaw??0;pitch=clamp(view.pitch??Math.atan2(24,148),minPitch,maxPitch);}}
  function orbit(deltaYaw,deltaPitch){
    if(!Number.isFinite(deltaYaw)||!Number.isFinite(deltaPitch))return;
    if(!manual){yaw=lastView?.yaw??0;pitch=clamp(lastView?.pitch??Math.atan2(24,148),minPitch,maxPitch);manual=true;}
    yaw=Math.atan2(Math.sin(yaw+deltaYaw),Math.cos(yaw+deltaYaw));pitch=clamp(pitch+deltaPitch,minPitch,maxPitch);
    pausedRender=false;
  }
  function recenter(){manual=false;pausedRender=false;}
  function snapshot(){return {manual,yaw,pitch,minPitch,maxPitch,view:copy(lastView)};}
  return {orbit,recenter,snapshot,publish,mapInput,steerInput,screenInput,clearInput:()=>{inputBasis=null;}};
})();
WC.cameraControl=Object.freeze({orbit:wcCameraControl.orbit,recenter:wcCameraControl.recenter,snapshot:wcCameraControl.snapshot});
// The station camera is an actual sphere inside the active deck. It uses the
// same rendered wall, doorway, furnishing and ceiling bounds as the layout.
// No roof slice or circular wall aperture is needed to see the player.
function wcMakeInteriorCamera(){
  const radius=8,clearance=.9,nominalBack=148;
  let state=null,lastSnapshot={active:false},lastWorldSnapshot={active:false};
  const axes=[[0,1],[1,0],[0,-1],[-1,0]];
  const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const point=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  function validSolid(s){return s&&['xmin','ymin','zmin','xmax','ymax','zmax'].every(k=>Number.isFinite(s[k]))&&s.xmax>s.xmin&&s.ymax>s.ymin&&s.zmax>s.zmin;}
  function insideSolid(q,s,pad=radius){return q[0]>s.xmin-pad&&q[0]<s.xmax+pad&&q[1]>s.ymin-pad&&q[1]<s.ymax+pad&&q[2]>s.zmin-pad&&q[2]<s.zmax+pad;}
  function solidEntry(a,b,s){
    let enter=0,exit=1;
    for(const [axis,low,high]of [[0,s.xmin-radius,s.xmax+radius],[1,s.ymin-radius,s.ymax+radius],[2,s.zmin-radius,s.zmax+radius]]){
      const delta=b[axis]-a[axis];
      if(Math.abs(delta)<1e-8){if(a[axis]<=low||a[axis]>=high)return null;}
      else{let near=(low-a[axis])/delta,far=(high-a[axis])/delta;if(near>far){const swap=near;near=far;far=swap;}enter=Math.max(enter,near);exit=Math.min(exit,far);if(exit<enter)return null;}
    }
    return exit>0&&enter<1?Math.max(0,enter):null;
  }
  function sweep(geometry,a,b){
    const length=distance(a,b);let limit=1,blockedBy=null;
    for(const solid of geometry.solids){if(!validSolid(solid))continue;const hit=solidEntry(a,b,solid);if(hit!==null&&hit<limit){limit=hit;blockedBy=solid.id||'deck-solid';}}
    if(!geometry.contains(a[0],a[2],radius)){limit=0;blockedBy='player-anchor-outside-deck';}
    else{
      // Sampling finds the first exit from a non-convex room/corridor union;
      // bisection resolves it to less than a twentieth of a world unit.
      const steps=Math.max(1,Math.ceil(length*limit/4));let prior=0;
      for(let i=1;i<=steps;i++){
        const t=limit*i/steps,q=point(a,b,t);
        if(!geometry.contains(q[0],q[2],radius)){
          let low=prior,high=t;for(let j=0;j<10;j++){const mid=(low+high)/2,test=point(a,b,mid);if(geometry.contains(test[0],test[2],radius))low=mid;else high=mid;}
          limit=low;blockedBy='deck-boundary';break;
        }
        prior=t;
      }
    }
    return {distance:blockedBy?Math.max(0,length*limit-clearance):length,blockedBy,length};
  }
  function viewBreadth(geometry,eye,anchor){
    // A clear ray to the hero can still put the lens in a narrow wall slot.
    // Check the nearby view on both sides as well as its centre, so the camera
    // favours an open doorway/cabin over a long but unusably thin sight line.
    const dx=anchor[0]-eye[0],dz=anchor[2]-eye[2],length=Math.hypot(dx,dz)||1;
    const forward=[dx/length,dz/length],right=[-forward[1],forward[0]],depth=210;
    return [-.65,-.32,0,.32,.65].reduce((total,side)=>{
      const q=[eye[0]+(forward[0]+right[0]*side)*depth,eye[1],eye[2]+(forward[1]+right[1]*side)*depth];
      let limit=1;
      for(const solid of geometry.solids){if(!validSolid(solid))continue;const hit=solidEntry(eye,q,solid);if(hit!==null)limit=Math.min(limit,hit);}
      return total+depth*limit;
    },0)/5;
  }
  function solve(options={}){
    if(!wcShipInterior()){state=null;lastSnapshot={active:false};return null;}
    const geometry=WC.spaceship.cameraGeometry();
    if(!geometry||!Array.isArray(geometry.solids)||typeof geometry.contains!=='function')throw Error('The station camera needs the active deck collision geometry.');
    const floorY=Number.isFinite(geometry.floorY)?geometry.floorY:0,ceilingY=Number.isFinite(geometry.ceilingY)?geometry.ceilingY:320;
    const control=wcCameraControl.snapshot(),manual=control.manual;
    const foot=Number.isFinite(p.jumpHeight)?p.jumpHeight:0,zoom=clamp(Number(options.zoom)||1,1,1.18),wob=clamp(Number(options.wob)||0,-2,2);
    const anchor=[p.x,clamp(foot+60,floorY+radius+1,ceilingY-radius-1),p.y];
    const elapsed=state?time-state.time:0,moved=state?Math.hypot(p.x-state.playerX,p.y-state.playerZ):Infinity;
    const reset=!state||state.manual!==manual||state.revision!==geometry.revision||elapsed<0||moved>70||(elapsed<=0&&moved>.5);
    const previous=reset?0:state.quarter,room=WC.spaceship.roomAt(),lateral=room.kind==='corridor'&&room.w>room.d;
    const longitudinal=room.kind==='corridor'&&!lateral;
    const choice=([s,c],quarter,yaw=quarter*Math.PI/2,pitch=Math.atan2(24,nominalBack))=>{
      const orbitDistance=Math.hypot(nominalBack,24)*zoom,back=manual?Math.cos(pitch)*orbitDistance:nominalBack*zoom;
      const height=manual?anchor[1]+Math.sin(pitch)*orbitDistance:foot+84;
      const requestedEye=[cam.x+s*back+c*(8+Math.sin(time*47)*wob),clamp(height,floorY+radius+1,ceilingY-radius-1),cam.y+c*back-s*(8+Math.sin(time*47)*wob)];
      const collision=sweep(geometry,anchor,requestedEye);
      const ahead=sweep(geometry,anchor,[p.x-s*180,anchor[1],p.y-c*180]).distance;
      const viewEye=point(anchor,requestedEye,collision.length?collision.distance/collision.length:0);
      const breadth=viewBreadth(geometry,viewEye,anchor);
      const axisBonus=(lateral&&quarter%2===1)||(longitudinal&&quarter%2===0)?40:0;
      const score=collision.distance+ahead*.55+breadth*clamp((collision.distance-26)/60,0,1)+axisBonus+(quarter===0?12:0)+(quarter===previous?24:0);
      return {quarter,yaw,pitch,s,c,requestedEye,collision,ahead,breadth,score};
    };
    let selected;
    if(manual){const quarter=(Math.round(control.yaw/(Math.PI/2))+4)%4;selected=choice([Math.sin(control.yaw),Math.cos(control.yaw)],quarter,control.yaw,control.pitch);}
    else{
      const choices=axes.map((axis,quarter)=>choice(axis,quarter)),opaqueChoices=choices.filter(item=>item.collision.distance>=56);
      selected=choices[previous];const best=(opaqueChoices.length?opaqueChoices:choices).reduce((a,b)=>b.score>a.score?b:a);
      const restoreBody=selected.collision.distance<56&&best.collision.distance>=56;
      if(best.quarter!==previous&&(restoreBody||((selected.collision.distance<115||selected.ahead<90||selected.breadth<110||lateral&&previous%2===0||longitudinal&&previous%2===1)&&best.score>selected.score+8)))selected=best;
    }
    const {quarter,yaw,pitch,s,c,requestedEye,collision}=selected,turned=!reset&&(manual?Math.abs(yaw-state.yaw)>.00001||Math.abs(pitch-state.pitch)>.00001:quarter!==state.quarter);
    let boom=collision.distance,recoveryFrom=collision.blockedBy;
    if(!reset&&!turned){
      if(collision.distance>state.boom){const amount=1-Math.exp(-clamp(elapsed,0,.1)*9);boom=state.boom+(collision.distance-state.boom)*amount;}
      recoveryFrom=collision.blockedBy||state.recoveryFrom;
    }
    const ratio=collision.length?clamp(boom/collision.length,0,1):0,eye=point(anchor,requestedEye,ratio);
    // A shortened boom must frame the body center, not keep looking over the
    // hero's head. Otherwise a normal lounge wall crops the feet before the
    // close-wall fade starts. Ease toward eye level only at first-person range.
    const bodyAim=40+14*clamp((boom-80)/40,0,1),aimWeight=clamp((boom-12)/44,0,1);
    const lookAhead=Math.max(2,48*ratio*ratio);
    const target=[p.x+(cam.x-p.x)*ratio-s*lookAhead,anchor[1]+(clamp(foot+bodyAim,floorY+radius+1,ceilingY-radius-1)-anchor[1])*aimWeight,p.y+(cam.y-p.y)*ratio-c*lookAhead];
    const recovering=!!recoveryFrom&&boom<collision.distance-.5;
    if(!recovering&&!collision.blockedBy)recoveryFrom=null;
    const heroOpacity=clamp((boom-26)/30,0,1),fov=68+14*(1-clamp((boom-56)/70,0,1));
    const insideHull=geometry.contains(eye[0],eye[2],radius),solidClear=geometry.solids.every(s=>!validSolid(s)||!insideSolid(eye,s));
    const segment=sweep(geometry,anchor,eye),segmentClear=segment.blockedBy===null;
    state={revision:geometry.revision,time,playerX:p.x,playerZ:p.y,boom,recoveryFrom,quarter,manual,yaw,pitch};
    lastSnapshot={active:true,revision:geometry.revision,quarter,manual,yaw,pitch,eye,target,anchor,requestedEye,viewBreadth:selected.breadth,boomDistance:boom,safeDistance:collision.distance,blockedBy:collision.blockedBy,
      recovering,recoveryFrom,heroOpacity,opacityReason:heroOpacity<1?(collision.blockedBy?'wall-proximity':recovering?'wall-release':'unforced-proximity'):null,
      insideHull,solidClear,segmentClear,floorY,ceilingY,radius,fov,near:1.2,far:6000};
    wcCameraControl.publish({kind:'interior',quarter,manual,yaw,pitch,eye,target,fov,near:1.2,far:6000,heroOpacity,boomDistance:boom});
    return {eye,target,fov,near:1.2,far:6000};
  }
  function world(options={}){
    const control=wcCameraControl.snapshot(),zoom=clamp(Number(options.zoom)||1,1,1.18),wob=clamp(Number(options.wob)||0,-2,2);
    if(!control.manual){
      lastWorldSnapshot={active:false};
      wcCameraControl.publish({kind:'world',manual:false,yaw:0,pitch:Math.atan2(90,194),eye:[cam.x+Math.sin(time*47)*wob,150*zoom,cam.y+194*zoom],target:[cam.x,30,cam.y-49],fov:59,near:2,far:1800});
      return null;
    }
    const foot=Number.isFinite(p.jumpHeight)?p.jumpHeight:0,anchor=[p.x,Math.max(radius+1,foot+60),p.y];
    const {yaw,pitch}=control,s=Math.sin(yaw),c=Math.cos(yaw),orbitDistance=Math.hypot(194,90)*zoom,back=Math.cos(pitch)*orbitDistance;
    const requestedEye=[cam.x+s*back+c*Math.sin(time*47)*wob,Math.max(radius+1,anchor[1]+Math.sin(pitch)*orbitDistance),cam.y+c*back-s*Math.sin(time*47)*wob];
    const geometry={contains:()=>true,solids:buildings.map((b,i)=>({id:'mission-building-'+i,xmin:b.x,xmax:b.x+b.w,ymin:0,ymax:b.h,zmin:b.y,zmax:b.y+b.d})).filter(validSolid)};
    const collision=sweep(geometry,anchor,requestedEye),ratio=collision.length?clamp(collision.distance/collision.length,0,1):0,eye=point(anchor,requestedEye,ratio);
    const lookAhead=Math.max(2,49*ratio*ratio),aimWeight=clamp((collision.distance-12)/44,0,1);
    const target=[p.x+(cam.x-p.x)*ratio-s*lookAhead,anchor[1]+(foot+30-anchor[1])*aimWeight,p.y+(cam.y-p.y)*ratio-c*lookAhead];
    const heroOpacity=clamp((collision.distance-26)/30,0,1),fov=59+18*(1-clamp((collision.distance-56)/70,0,1));
    lastWorldSnapshot={active:true,kind:'world',manual:true,yaw,pitch,eye,target,anchor,requestedEye,heroOpacity,boomDistance:collision.distance,blockedBy:collision.blockedBy,fov,near:1.2,far:1800};
    wcCameraControl.publish(lastWorldSnapshot);
    return {eye,target,fov,near:1.2,far:1800};
  }
  function snapshot(){if(!wcShipInterior())return {active:false};return {...lastSnapshot,eye:lastSnapshot.eye?.slice(),target:lastSnapshot.target?.slice(),anchor:lastSnapshot.anchor?.slice(),requestedEye:lastSnapshot.requestedEye?.slice()};}
  function reset(){if(state||lastSnapshot.active){state=null;lastSnapshot={active:false};}}
  return {solve,world,snapshot,reset,opacity:()=>wcShipInterior()&&lastSnapshot.active?lastSnapshot.heroOpacity:wcCameraControl.snapshot().manual&&lastWorldSnapshot.active?lastWorldSnapshot.heroOpacity:1};
}
const wcInteriorCamera=wcMakeInteriorCamera();
function wcStationCamera(options){return wcInteriorCamera.solve(options);}
function wcWorldCamera(options){return wcInteriorCamera.world(options);}
WC.stationCamera=Object.freeze({snapshot:()=>wcInteriorCamera.snapshot(),mapInput:wcCameraControl.mapInput,steerInput:wcCameraControl.steerInput,screenInput:wcCameraControl.screenInput,clearInput:wcCameraControl.clearInput});
// Eight source maps packed into two 2048-square sheets with edge gutters.
// This stays within WebGL1's minimum sampler and texture-size budgets.
const wcModularTextures=(()=>{
 const images=@@MODULAR_TEXTURE_IMAGES@@;
 const samplers=[G.getUniformLocation(pr,'uModAtlas0'),G.getUniformLocation(pr,'uModAtlas1')];
 const enabled=G.getUniformLocation(pr,'uModEnabled');
 if(images.length!==8||samplers.some(s=>s===null)||enabled===null||G.getParameter(G.MAX_TEXTURE_IMAGE_UNITS)<3||G.getParameter(G.MAX_TEXTURE_SIZE)<2048)throw Error('UV material shader unavailable');
 const textures=samplers.map(()=>G.createTexture());let readyCount=0,on=true;
 document.documentElement.dataset.modularTextures='loading';
 const ready=Promise.all(images.map((b64,i)=>new Promise((resolve,reject)=>{
  const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Could not decode source atlas '+i));image.src='data:image/png;base64,'+b64;
 }))).then(decoded=>{
  for(let a=0;a<2;a++){
   const sheet=document.createElement('canvas');sheet.width=sheet.height=2048;const ctx=sheet.getContext('2d');
   for(let k=0;k<4;k++){
    const tile=document.createElement('canvas');tile.width=tile.height=1008;
    tile.getContext('2d').drawImage(decoded[a*4+k],0,0,1008,1008);
    const x=(k%2)*1024+8,y=Math.floor(k/2)*1024+8;
    ctx.drawImage(tile,x,y);
    ctx.drawImage(tile,0,0,1008,1,x,y-8,1008,8);ctx.drawImage(tile,0,1007,1008,1,x,y+1008,1008,8);
    ctx.drawImage(tile,0,0,1,1008,x-8,y,8,1008);ctx.drawImage(tile,1007,0,1,1008,x+1008,y,8,1008);
    for(const dx of[-1,1])for(const dy of[-1,1])ctx.drawImage(tile,dx<0?0:1007,dy<0?0:1007,1,1,x+(dx<0?-8:1008),y+(dy<0?-8:1008),8,8);
    readyCount++;
   }
   G.activeTexture(G.TEXTURE0+a+1);G.bindTexture(G.TEXTURE_2D,textures[a]);G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,false);
   G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,sheet);
   G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);
   G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);
   if(G.getError()!==G.NO_ERROR)throw Error('WebGL rejected packed modular atlas '+a);
   sheet.width=sheet.height=1;
  }
  G.activeTexture(G.TEXTURE0);document.documentElement.dataset.modularTextures='ready';pausedRender=false;
 }).catch(e=>{document.documentElement.dataset.modularTextures='failed';throw e;});
 function bind(){for(let i=0;i<textures.length;i++){G.activeTexture(G.TEXTURE0+i+1);G.bindTexture(G.TEXTURE_2D,textures[i]);G.uniform1i(samplers[i],i+1);}G.activeTexture(G.TEXTURE0);G.uniform1f(enabled,on?1:0);}
 if(new URLSearchParams(location.search).get('verify')==='1')window.__wcModularVisual=Object.freeze({
  snapshot:()=>({readyCount,modelCount:WC.modularScifi.inventory().length,catalogCount:WC.modularScifi.catalogCount,used:WC.modularScifi.usage(),on}),
  enabled:value=>{on=!!value;pausedRender=false;}
 });
 return {ready,bind};
})();

const wcArtDirection=(()=>{
  const ship=G.getUniformLocation(pr,'uShipArt'),heroLight=G.getUniformLocation(pr,'uHeroArt'),vista=G.getUniformLocation(pr,'uShipVista'),opacity=G.getUniformLocation(pr,'uHeroOpacity');
  if(ship===null||heroLight===null||vista===null||opacity===null)throw Error('Art-direction shader integration is incomplete');
  const texture=G.createTexture();
  G.activeTexture(G.TEXTURE0);G.bindTexture(G.TEXTURE_2D,texture);
  G.texImage2D(G.TEXTURE_2D,0,G.RGBA,1,1,0,G.RGBA,G.UNSIGNED_BYTE,new Uint8Array([8,14,31,255]));
  G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);
  G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);
  document.documentElement.dataset.shipArtwork='loading';
  const ready=new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{
      try{
        G.activeTexture(G.TEXTURE0);G.bindTexture(G.TEXTURE_2D,texture);
        G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,true);
        G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,img);
        G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,false);
        document.documentElement.dataset.shipArtwork='ready';pausedRender=false;resolve(true);
      }catch(error){document.documentElement.dataset.shipArtwork='failed';console.error('Zenith artwork failed',error);resolve(false);}
    };
    img.onerror=()=>{document.documentElement.dataset.shipArtwork='failed';console.error('Zenith artwork could not decode');resolve(false);};
    img.src=wcShipSkyURL;
  });
  const priorInit=initRigs;
  initRigs=async function(){await Promise.all([ready,wcModularTextures.ready]);return priorInit();};
  const priorTheme=theme;
  theme=function(){const t=priorTheme();return wcShipInterior()?{...t,fog:'#080f1b',sun:[1.05,1.02,.98]}:t;};
  const priorDraw=draw;
  let lastInterior=null;
  draw=function(){
    const interior=wcShipInterior();
    if(!interior)wcInteriorCamera.reset();
    G.useProgram(pr);G.uniform1f(ship,interior?1:0);G.uniform1f(heroLight,0);G.uniform1f(opacity,1);
    G.activeTexture(G.TEXTURE0);G.bindTexture(G.TEXTURE_2D,texture);G.uniform1i(vista,0);wcModularTextures.bind();
    if(interior!==lastInterior){document.documentElement.dataset.shipInterior=interior?'true':'false';lastInterior=interior;}
    return priorDraw();
  };
  const priorShadow=shadowPass;
  shadowPass=function(){
    if(!wcShipInterior())return priorShadow();
    // Enclosed rooms use compact overhead-light contact shadows. The old
    // outdoor sun projection made 320-high walls black out whole corridors.
    verts=[];
    for(const a of props)if(a.hp>0&&Math.hypot(a.x-cam.x,a.y-cam.y)<400)castShade(a.x,a.y,a.type==='car'?48:18,a.type==='car'?26:18,8,.15);
    for(const e of enemies)if(e.hp>0&&Math.hypot(e.x-cam.x,e.y-cam.y)<420)castShade(e.x,e.y,e.boss?32:20,e.boss?21:14,8,.17);
    const size=hero().name==='Faultline'?1.28:1,lift=p.jumpHeight||0;
    castShade(p.x,p.y,27*size+lift*.035,17*size+lift*.025,6,.2/(1+lift/240));
    G.enable(G.BLEND);G.blendFunc(G.SRC_ALPHA,G.ONE_MINUS_SRC_ALPHA);G.depthMask(false);
    try{return drawBuffer(shadowbuf,verts.length/10,verts);}finally{G.depthMask(true);G.disable(G.BLEND);verts=[];}
  };
  const priorHero=rigDrawHero;
  rigDrawHero=function(...args){
    const alpha=wcInteriorCamera.opacity(),fade=alpha<.999;
    G.useProgram(pr);G.uniform1f(heroLight,1);G.uniform1f(opacity,alpha);
    if(fade){G.enable(G.BLEND);G.blendFunc(G.SRC_ALPHA,G.ONE_MINUS_SRC_ALPHA);G.depthMask(false);}
    try{return priorHero(...args);}finally{if(fade){G.depthMask(true);G.disable(G.BLEND);}G.uniform1f(heroLight,0);G.uniform1f(opacity,1);}
  };
  return {ready};
})();
