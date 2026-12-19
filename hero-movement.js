/* Six movement identities. All persistent hero/campaign data stays in the existing save. */
WC.movement = (() => {
  'use strict';
  // Faster travel keeps each hero's scale of acceleration and stopping distinct.
  // strideSpeed retains the original stride length so faster travel increases cadence.
  const profiles = [
    {name:'Faultline',speed:197.5,strideSpeed:158,acceleration:16,braking:32,turn:20,visualTurn:30,airControl:10,chargeMove:.60,jumpVelocity:205,jumpMaxVelocity:455,jumpChargeSeconds:.65,dashSpeed:390,dashDuration:.20,guardSpeed:.43,jumpLabel:'LEAP',dashLabel:'SURGE',jumpDescription:'Keep moving while holding Leap to charge; release to launch. A longer hold makes a higher, longer leap and heavier landing.',signature:'Charged leap · heavy lifting'},
    {name:'Daybreak',speed:220.8,strideSpeed:192,acceleration:22,braking:36,turn:26,visualTurn:32,airControl:20,flightSpeed:326.6,indoorFlightSpeed:212.75,flightControl:20,indoorFlightControl:16,jumpVelocity:200,jumpMaxVelocity:200,jumpChargeSeconds:0,dashSpeed:440,dashDuration:.22,guardSpeed:.45,jumpLabel:'FLY',dashLabel:'DASH',jumpDescription:'Tap Jump to hop. Hold to lift off; press again to dive and land.',signature:'Sustained solar flight'},
    {name:'Stormwright',speed:221.84,strideSpeed:188,acceleration:21,braking:34,turn:24,visualTurn:30,airControl:14,jumpVelocity:210,jumpMaxVelocity:270,jumpChargeSeconds:.40,dashSpeed:850,dashDuration:.39,guardSpeed:.45,jumpLabel:'JUMP',dashLabel:'BURST',jumpDescription:'Tap for a hop; hold and release for a higher jump. Add Burst for the longest straight-line dash.',signature:'Lightning-line burst'},
    {name:'Nightglass',speed:283.8,strideSpeed:258,acceleration:44,braking:60,turn:48,visualTurn:52,airControl:22,jumpVelocity:215,jumpMaxVelocity:250,jumpChargeSeconds:.24,dashSpeed:640,dashDuration:.13,guardSpeed:.43,jumpLabel:'HOP',dashLabel:'DODGE',jumpDescription:'Tap for a quick hop; hold briefly and release for more height. Move freely while charging.',signature:'Fastest ground movement'},
    {name:'Silkshift',speed:253.12,strideSpeed:226,acceleration:34,braking:46,turn:38,visualTurn:44,airControl:42,jumpVelocity:295,jumpMaxVelocity:360,jumpChargeSeconds:.50,dashSpeed:540,dashDuration:.18,guardSpeed:.43,jumpLabel:'ZIP',dashLabel:'EVADE',jumpDescription:'Hold and release to jump higher. Toward a marked ledge, press to zip; airborne beside a wall, press to kick away.',signature:'Charged jump · ledge zip'},
    {name:'Aegis',speed:198.86,strideSpeed:163,acceleration:22,braking:40,turn:28,visualTurn:34,airControl:14,jumpVelocity:178,jumpMaxVelocity:210,jumpChargeSeconds:.35,dashSpeed:400,dashDuration:.16,guardSpeed:.83,jumpLabel:'HOP',dashLabel:'RUSH',jumpDescription:'Tap for a low hop; hold and release for modest extra height. Hold Block while moving to advance behind the shield.',signature:'Shield advance · short rush'}
  ];
  profiles.forEach((q,i)=>{heroes[i].speed=q.speed;q.dashDescription=['Short heavy surge.','Short directional dash, on the ground or in flight.','Long straight-line burst; choose direction before pressing.','Short dodge with immediate direction response.','Quick evade; use Jump near a marked ledge for a filament zip.','Short shield rush that hits nearby enemies.'][i];});
  const route = {
    spawn:{x:-440,y:360},sprint:{start:{x:-440,y:360},end:{x:-440,y:40}},reversal:{x:-440,y:180},
    ledge:{x:-510,y:-100,w:140,d:50,h:18},gap:{x:-510,y:-340,w:140,d:180},
    gapTakeoff:{x:-440,y:-130},gapLanding:{x:-440,y:-380},bypass:{x:-320,y:-260},
    zipLedges:[{x:-240,y:-310,w:80,d:80,h:66,marked:true},{x:-100,y:-400,w:80,d:80,h:105,marked:true}],
    encounter:{x:140,y:-270},heavy:{x:280,y:-120},drones:3
  };
  const state={hero:-1,world:null,held:false,pressedAt:0,charge:0,jumpMode:'none',bufferedJump:null,jumpBufferedUntil:0,lastGrounded:-100,
    dashX:0,dashY:-1,dashReady:0,leapUntil:0,leapX:0,leapY:0,leapSpeed:0,landingPower:0,
    zip:null,zipReady:0,wallKicked:false,diving:false,course:false,courseWorld:null,lastSafe:{x:0,y:60},
    distance:0,lastX:0,lastY:0,lastLanding:null,lastJump:null,lastSignature:null,flightHeld:false};
  const profile=(i=save.hero)=>profiles[i]||profiles[0];
  const inside=(x,y,b,margin=0)=>x>b.x-margin&&x<b.x+b.w+margin&&y>b.y-margin&&y<b.y+b.d+margin;
  const activeCourse=()=>state.course&&state.courseWorld===buildings&&stage<0;
  const rawInput=()=>{
    let x=joy.x+(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0),y=joy.y+(keys.s||keys.ArrowDown?1:0)-(keys.w||keys.ArrowUp?1:0);
    if(WC.stationCamera){({x,y}=WC.stationCamera.mapInput(x,y));}
    const length=Math.hypot(x,y);if(length>1){x/=length;y/=length;}return {x,y,length:Math.min(1,length)};
  };
  function clearHeld(){state.held=false;state.charge=0;state.jumpMode='none';state.bufferedJump=null;state.jumpBufferedUntil=0;state.flightHeld=false;}
  function chargeFor(seconds){return Math.min(1,Math.max(0,seconds/Math.max(.001,profile().jumpChargeSeconds)));}
  function chargedJump(seconds){const q=profile(),charge=chargeFor(seconds);return {velocity:q.jumpVelocity+(q.jumpMaxVelocity-q.jumpVelocity)*charge,charge};}
  function sync(){
    if(state.hero===save.hero&&state.world===buildings)return;
    state.hero=save.hero;state.world=buildings;clearHeld();state.zip=null;state.wallKicked=false;state.diving=false;
    state.leapUntil=0;state.landingPower=0;state.dashReady=0;state.zipReady=0;state.lastGrounded=-100;
    state.lastX=p.x;state.lastY=p.y;state.lastSafe={x:p.x,y:p.y};state.distance=0;state.lastLanding=null;state.lastJump=null;state.lastSignature=null;
  }
  function floorAt(x=p.x,y=p.y,foot=p.jumpHeight||0){
    let floor=0;
    if(activeCourse()&&inside(x,y,route.gap,-2))floor=-85;
    for(const b of buildings){if(inside(x,y,b,-2)&&foot>=b.h-4)floor=Math.max(floor,b.h);}
    return floor;
  }
  function grounded(){return !p.flight&&!state.zip&&p.vJump<=0&&(p.jumpHeight||0)<=floorAt()+1.1;}
  function clearPathAt(x,y,foot,r=17){
    if(Math.abs(x)>area-r||Math.abs(y)>area-r)return false;
    // The pit bank is a real vertical face. Falling below the floor must not let
    // a fast runner emerge on the far side and snap back up to ground height.
    if(activeCourse()&&foot<-.05&&!inside(x,y,route.gap,-2))return false;
    return !buildings.some(b=>inside(x,y,b,r)&&foot<b.h-2);
  }
  const originalMove=move;
  move=function(o,dx,dy){
    if(o!==p){originalMove(o,dx,dy);return;}
    // Substeps prevent fast bursts and forced ability movement tunnelling through a wall.
    const count=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/8)),sx=dx/count,sy=dy/count;
    for(let n=0;n<count;n++){
      if(clearPathAt(o.x+sx,o.y,p.jumpHeight||0))o.x+=sx;
      if(clearPathAt(o.x,o.y+sy,p.jumpHeight||0))o.y+=sy;
    }
  };
  function launch(velocity,charge=0){
    const input=rawInput(),length=Math.hypot(input.x,input.y);
    p.jumpHeight=Math.max(p.jumpHeight||0,floorAt())+.5;p.vJump=velocity;p.rigJumpStart=time;
    state.wallKicked=false;state.jumpBufferedUntil=0;state.bufferedJump=null;state.lastGrounded=-100;
    state.lastJump={hero:save.hero,time,velocity,charge};
    if(save.hero===0&&charge>.06){
      state.leapX=length>.01?input.x/length:p.dx;state.leapY=length>.01?input.y/length:p.dy;
      const d=Math.hypot(state.leapX,state.leapY)||1;state.leapX/=d;state.leapY/=d;
      state.leapSpeed=158+190*charge;state.leapUntil=time+2*velocity/620;
      state.landingPower=charge;state.lastSignature='charged-leap';
      p.dx=state.leapX;p.dy=state.leapY;ring(p.x,p.y,WC.kits[0].color,34+35*charge);
    }
    burst(p.x,p.y,WC.kits[save.hero].color,save.hero===0?9:4);
    return true;
  }
  function markedLedges(){
    return buildings.filter(b=>b.marked||(stage>=0&&!b.stationWall&&!b.landmark&&b.h<=112));
  }
  function zipTarget(){
    if(save.hero!==4||time<state.zipReady)return null;
    const input=rawInput(),direction=input.length>.01?input:{x:p.dx,y:p.dy};
    const list=markedLedges().map(b=>({b,x:b.x+b.w/2,y:b.y+b.d/2,z:b.h})).filter(q=>{
      const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
      if(d<32||d>235||q.z<floorAt()+12||q.z>floorAt()+120)return false;
      return (dx*direction.x+dy*direction.y)/d>-.15;
    }).sort((a,b)=>distance(p,a)-distance(p,b));
    for(const q of list){
      let blocked=false;const n=Math.ceil(distance(p,q)/14);
      for(let k=1;k<n;k++){const t=k/n,x=p.x+(q.x-p.x)*t,y=p.y+(q.y-p.y)*t;if(buildings.some(b=>b!==q.b&&inside(x,y,b,12)&&b.h>q.z+22)){blocked=true;break;}}
      if(!blocked)return q;
    }
    return null;
  }
  function startZip(){
    const target=zipTarget();if(!target)return false;
    state.zip={from:{x:p.x,y:p.y,z:p.jumpHeight||0},target,t:0,duration:.38};state.zipReady=time+.65;
    p.flight=0;p.vJump=0;p.rigJumpStart=time;state.lastSignature='filament-zip';
    WC._.line(p,target,'#e6cbff',.42);say('FILAMENT ZIP',.65);return true;
  }
  function wallKick(){
    if(save.hero!==4||grounded()||state.wallKicked)return false;
    const candidates=buildings.filter(b=>inside(p.x,p.y,b,34)&&!inside(p.x,p.y,b,-3));
    if(!candidates.length)return false;
    const b=candidates.sort((a,b)=>distance(p,{x:a.x+a.w/2,y:a.y+a.d/2})-distance(p,{x:b.x+b.w/2,y:b.y+b.d/2}))[0];
    const dx=p.x-(b.x+b.w/2),dy=p.y-(b.y+b.d/2),d=Math.hypot(dx,dy)||1;
    state.wallKicked=true;state.leapUntil=time+.22;state.leapX=dx/d;state.leapY=dy/d;state.leapSpeed=250;
    p.vJump=285;p.dx=dx/d;p.dy=dy/d;p.rigJumpStart=time;state.lastSignature='wall-kick';
    ring(p.x,p.y,WC.kits[4].color,40);return true;
  }
  function jumpPress(){
    sync();if(paused||cleared||p.hp<=0||state.held)return false;
    state.held=true;state.pressedAt=time;state.charge=0;state.bufferedJump=null;state.jumpMode='none';
    if(save.hero===1&&p.flight){state.jumpMode='flight';state.flightHeld=true;return dive();}
    if(save.hero===4&&(startZip()||wallKick())){state.jumpMode='traversal';return true;}
    if(grounded()||time-state.lastGrounded<.12){
      if(save.hero===1){state.jumpMode='hop';return launch(profile().jumpVelocity);}
      state.jumpMode='charge';if(save.hero===0)state.lastSignature='charging-leap';return true;
    }
    state.jumpMode='buffer';state.jumpBufferedUntil=time+.16;return true;
  }
  function jumpRelease(cancelled=false){
    if(!state.held)return false;
    const heldFor=time-state.pressedAt,mode=state.jumpMode;state.held=false;state.flightHeld=false;state.jumpMode='none';state.charge=0;
    // Pausing/blur already clears the owned contact through WC.input.clear().
    // A normal release must still work when verification has frozen the clock.
    if(cancelled||cleared||p.hp<=0){clearHeld();return false;}
    if(mode==='traversal'||mode==='flight'||mode==='hop'||mode==='expired')return true;
    if(mode==='charge'||mode==='buffer'){
      const jump=save.hero===1?{velocity:profile().jumpVelocity,charge:0}:chargedJump(heldFor);
      if(grounded()||time-state.lastGrounded<.12)return launch(jump.velocity,jump.charge);
      // Remember the release, not an indefinitely held button. A near-landing
      // release gets one jump; holding through landing only arms a new charge.
      state.bufferedJump=jump;state.jumpBufferedUntil=time+.16;return true;
    }
    return false;
  }
  function dive(){
    if(save.hero!==1||(!p.flight&&p.jumpHeight<=2))return false;
    p.flight=0;p.vJump=-420;state.diving=true;state.lastSignature='solar-dive';state.flightHeld=true;
    p.rigJumpStart=time;ring(p.x,p.y,WC.kits[1].color,35);return true;
  }
  jump=function(){const accepted=jumpPress();jumpRelease();return accepted;};
  dash=function(){
    sync();if(paused||cleared||p.hp<=0||p.dash>0||p.energy<10||time<state.dashReady)return false;
    if(WC.combat?.cancelForDodge&&!WC.combat.cancelForDodge())return false;
    WC.clearInput();const q=profile(),input=rawInput();
    const x=input.length>.001?input.x:p.dx,y=input.length>.001?input.y:p.dy,d=Math.hypot(x,y)||1;
    state.dashX=x/d;state.dashY=y/d;p.dx=state.dashX;p.dy=state.dashY;
    if(guarding)WC.guardChanged?.(false);guarding=false;
    p.energy-=10;p.dash=q.dashDuration;p.inv=Math.max(p.inv,Math.min(.35,q.dashDuration+.12));
    p.attack=0;p.attackBufferedUntil=0;p.moveX=state.dashX;p.moveY=state.dashY;state.dashReady=time+q.dashDuration+.13;
    WC._.rt().dashHits.clear();rigAction('dash',q.dashDuration);burst(p.x,p.y,WC.kits[save.hero].color,7);
    if(save.hero===3)WC._.rt().ambush=time+3;
    if(save.hero===2)state.lastSignature='straight-line-burst';
    if(save.hero===5)state.lastSignature='shield-rush';
    return true;
  };
  function landing(floor){
    const impact=state.landingPower;state.lastLanding={time,x:p.x,y:p.y,height:floor,charged:impact};
    p.jumpHeight=floor;p.vJump=0;state.wallKicked=false;state.leapUntil=0;
    if(save.hero===0&&impact>.06){
      const radius=55+60*impact;ring(p.x,p.y,WC.kits[0].color,radius);burst(p.x,p.y,WC.kits[0].color,12);
      for(const e of enemies)if(e.hp>0&&distance(p,e)<radius&&lineClear(p,e))hurt(e,Math.round(12+12*impact),.25+.2*impact);
      smashProps(radius);shake=Math.max(shake,3+impact);state.lastSignature='heavy-landing';
    }else if(state.diving){ring(p.x,p.y,WC.kits[1].color,76);burst(p.x,p.y,WC.kits[1].color,11);shake=Math.max(shake,2);}
    state.landingPower=0;state.diving=false;state.lastGrounded=time;
  }
  function vertical(dt){
    sync();
    if(state.held&&save.hero!==1&&state.jumpMode==='charge')state.charge=chargeFor(time-state.pressedAt);
    if(state.held&&save.hero===1&&!state.flightHeld&&time-state.pressedAt>=.28&&p.energy>=15){
      p.flight=1;p.vJump=0;p.jumpHeight=Math.max(1,p.jumpHeight);state.flightHeld=true;state.lastSignature='sustained-flight';
    }
    if(state.zip){
      const z=state.zip;z.t=Math.min(z.duration,z.t+dt);const u=z.t/z.duration,ease=u*u*(3-2*u);
      // Lift above the target edge before crossing it; never teleport through a taller wall.
      p.jumpHeight=z.from.z+(z.target.z-z.from.z)*ease+Math.sin(Math.PI*u)*74;
      const xx=z.from.x+(z.target.x-z.from.x)*ease,yy=z.from.y+(z.target.y-z.from.y)*ease;
      move(p,xx-p.x,yy-p.y);p.vJump=0;
      if(u>=1){
        // A blocked arc may stop beside a wall; never teleport the final distance.
        if(distance(p,z.target)<8&&clearPathAt(z.target.x,z.target.y,z.target.z)){p.x=z.target.x;p.y=z.target.y;p.jumpHeight=z.target.z;state.lastGrounded=time;}
        state.zip=null;p.vJump=0;
      }
      return;
    }
    const floor=floorAt();
    if(p.flight){const target=Math.max(68,floor+32);p.jumpHeight+=(target-p.jumpHeight)*(1-Math.exp(-dt*7));p.vJump=0;return;}
    if((p.jumpHeight||0)>floor+.05||p.vJump>0){
      p.jumpHeight+=p.vJump*dt;p.vJump-=620*dt;
      if(p.jumpHeight<=floor&&p.vJump<=0)landing(floor);
    }else{p.jumpHeight=floor;p.vJump=0;state.lastGrounded=time;}
    if(activeCourse()&&p.jumpHeight< -55){
      p.x=route.gapTakeoff.x;p.y=route.gapTakeoff.y;p.jumpHeight=p.vJump=0;p.moveX=p.moveY=0;state.leapUntil=0;
      state.landingPower=0;state.lastGrounded=time;say('GAP · Leap, fly, zip, or use the marked side path.',2);
    }
    if(grounded()&&state.jumpBufferedUntil>time){
      if(state.bufferedJump){const jump=state.bufferedJump;state.jumpMode='none';launch(jump.velocity,jump.charge);}
      else if(state.held&&state.jumpMode==='buffer'){
        state.jumpBufferedUntil=0;state.jumpMode='charge';state.pressedAt=time;state.charge=0;
        if(save.hero===1){state.jumpMode='hop';launch(profile().jumpVelocity);}
      }
    }
    if(state.jumpBufferedUntil&&state.jumpBufferedUntil<=time){state.jumpBufferedUntil=0;state.bufferedJump=null;if(state.jumpMode==='buffer')state.jumpMode='expired';}
  }
  function indoorFlight(){return p.flight&&buildings.some(b=>b.h>=50&&inside(p.x,p.y,b,78));}
  function update(dt){
    sync();const q=profile(),input=rawInput();p.rigMove=input.length;
    let x=input.x,y=input.y,speed=q.speed;
    const airborne=!grounded(),indoor=indoorFlight();
    if(state.zip){p.moveX=p.moveY=0;return;}
    if(p.dash>0){x=state.dashX;y=state.dashY;speed=q.dashSpeed;p.moveX=x;p.moveY=y;}
    else if(state.leapUntil>time&&airborne){
      x=state.leapX;y=state.leapY;speed=state.leapSpeed;
      if(save.hero===4&&input.length>.001){x+=input.x*.45;y+=input.y*.45;const length=Math.hypot(x,y);x/=length;y/=length;}
      p.moveX=x;p.moveY=y;
    }else{
      if(p.flight)speed=indoor?q.indoorFlightSpeed:q.flightSpeed;
      if(guarding)speed*=q.guardSpeed;
      // Faultline can position himself during a held charge; his planted launch
      // and charge-dependent leap still begin only on release.
      if(state.held&&state.jumpMode==='charge'&&save.hero===0&&grounded())speed*=q.chargeMove;
      const reverse=(p.moveX||0)*x+(p.moveY||0)*y<0;
      const rate=input.length<.001?q.braking:p.flight?(indoor?q.indoorFlightControl:q.flightControl):airborne?q.airControl:reverse?q.turn:q.acceleration;
      const ease=1-Math.exp(-dt*rate);p.moveX=(p.moveX||0)+(x-(p.moveX||0))*ease;p.moveY=(p.moveY||0)+(y-(p.moveY||0))*ease;
      if(input.length<.001&&Math.hypot(p.moveX,p.moveY)<.006)p.moveX=p.moveY=0;
    }
    const moving=Math.hypot(p.moveX,p.moveY);
    if(moving>.01){
      const nx=p.moveX/moving,ny=p.moveY/moving,rate=p.dash>0?80:p.flight?(indoor?q.indoorFlightControl:q.flightControl):q.turn;
      const current=Math.atan2(p.dx,p.dy),target=Math.atan2(nx,ny),angle=Math.atan2(Math.sin(target-current),Math.cos(target-current));
      const yaw=current+angle*(1-Math.exp(-dt*rate));p.dx=Math.sin(yaw);p.dy=Math.cos(yaw);p.face=p.dx<0?-1:1;p.step+=dt*12;
    }
    const before={x:p.x,y:p.y};move(p,p.moveX*speed*dt,p.moveY*speed*dt);
    state.distance+=distance(before,p);state.lastX=p.x;state.lastY=p.y;
    if(!airborne&&floorAt()===0)state.lastSafe={x:p.x,y:p.y};
    if(p.dash>0&&save.hero===2&&Math.floor(time*35)!==Math.floor((time-dt)*35))WC._.line(before,p,WC.kits[2].color,.18);
    if(activeCourse())trainingAI(dt);
  }
  function camera(dt){
    const input=rawInput(),follow=p.dash>0?20:p.flight?9:12;
    const look=p.flight?20:save.hero===0?5:8,amount=1-Math.exp(-dt*follow);
    cam.x+=(p.x+input.x*look-cam.x)*amount;cam.y+=(p.y+input.y*look-cam.y)*amount;
  }
  function trainingAI(dt){
    if(p.x< -40||p.y> -110)return;
    for(const e of enemies){
      if(e.hp<=0||e.stun>0)continue;e.cool-=dt;const d=distance(e,p);
      if(e.wind>0){e.wind-=dt;if(e.wind<=0&&d<65&&lineClear(e,p)){damagePlayer(e.kind==='brute'?13:8,.45);if(p.hp<=0){p.hp=hero().hp;p.energy=100;say('Training reset · health restored.',1.8);}}continue;}
      if(d>55&&d<360){enemyMove(e,p.x-e.x,p.y-e.y,dt,e.kind==='brute'?58:78);e.step+=dt*8;}
      else if(d<=65&&e.cool<=0){e.wind=.52;e.mode='melee';e.tx=p.x;e.ty=p.y;e.cool=1.8;}
    }
  }
  function trainingRoute(){
    state.course=true;buildings=[{...route.ledge,c:.2,lit:0,stationWall:true,trainingRoute:true},...route.zipLedges.map(b=>({...b,c:.3,lit:0,stationWall:true,trainingRoute:true}))];
    state.courseWorld=buildings;area=600;portals=[];props=[{x:route.heavy.x,y:route.heavy.y,hp:2,type:'car',color:.8,training:true,heavy:true}];collected=[];
    p.x=route.spawn.x;p.y=route.spawn.y;p.dx=0;p.dy=-1;p.jumpHeight=p.vJump=p.flight=p.attack=p.dash=0;p.moveX=p.moveY=0;
    p.hp=hero().hp;p.energy=100;cam.x=p.x;cam.y=p.y;enemies=[];
    [[80,-280,'melee'],[150,-310,'brute'],[210,-255,'melee']].forEach(([x,y,kind])=>enemies.push({x,y,hp:500,max:500,boss:false,color:'#79bed9',face:1,stun:0,hit:0,cool:1.2,step:0,wind:0,kind,attackCount:0,charge:0,tx:p.x,ty:p.y,training:true}));
    WC.runtime[save.hero].charge=100;sync();state.lastGrounded=time;
    say('TRAINING ROUTE · Sprint → reverse → low ledge → wide gap → combat. Side path stays open.',6);pausedRender=false;
    return routeSnapshot();
  }
  const oldTraining=WC.training;WC.training=function(){oldTraining();trainingRoute();WC.updateHUD?.(true);return true;};
  const oldHub=hub;hub=function(){state.course=false;state.courseWorld=null;clearHeld();oldHub();sync();};
  const oldReset=resetPlayer;resetPlayer=function(){clearHeld();state.zip=null;state.leapUntil=0;state.landingPower=0;state.diving=false;oldReset();state.hero=-1;};
  const oldSwitch=WC.switchHero;WC.switchHero=function(i){
    const previousHeight=p.jumpHeight||0;clearHeld();const result=oldSwitch(i);
    if(result.ok){p.jumpHeight=Math.max(0,previousHeight);p.vJump=0;}
    state.hero=-1;sync();return result;
  };
  const oldInteract=interact;interact=function(){
    if(!activeCourse())return oldInteract();
    if(paused)return false;
    if(p.carry){throwCar();return true;}
    if(save.hero!==0)return false;
    const cargo=props.filter(a=>a.hp>0&&a.type==='car'&&distance(p,a)<90).sort((a,b)=>distance(p,a)-distance(p,b))[0];
    if(!cargo)return false;
    cargo.hp=0;p.carry=cargo;state.lastSignature='heavy-lift';say('HEAVY LIFT · Use again to throw.',1.8);return true;
  };
  function drawLedges(){
    if(save.hero!==4&&!activeCourse())return;
    for(const b of markedLedges()){
      const x=b.x+b.w/2,y=b.y+b.d/2;
      if(Math.hypot(x-p.x,y-p.y)>280)continue;
      hoop(x,b.h+1.5,y,13,1.5,'#d7baff',.55);
      limb([x-6,b.h+2,y],[x,b.h+9,y],1,1,'#d7baff',.6,4);limb([x,b.h+9,y],[x+6,b.h+2,y],1,1,'#d7baff',.6,4);
    }
  }
  function drawRoute(){
    const c='#6ca9bf';
    // Thin inlaid strips keep the route legible without large screen-space signboards.
    box(-440,2.7,200,5,1,320,c,.35);for(const y of [360,180,40])box(-440,3,y,110,1,3,c,.3);
    const g=route.gap;box(g.x+g.w/2,2.8,g.y+g.d/2,g.w,1,g.d,'#07101a');
    for(const y of [g.y,g.y+g.d])box(g.x+g.w/2,3.4,y,g.w+8,1,4,'#efb56a',.45);
    box(-320,3,-240,4,1,320,'#87b5a4',.3);box(-270,3,-400,104,1,4,'#87b5a4',.3);
    drawLedges();
    hoop(route.encounter.x,3,route.encounter.y,115,1.2,'#c18469',.3);
    hoop(route.heavy.x,3,route.heavy.y,55,1.2,'#dca86b',.3);
  }
  const oldConsoles=wcDrawHubConsoles;
  wcDrawHubConsoles=function(){if(activeCourse())drawRoute();else oldConsoles();};
  function drawLabels(index=0){
    if(!activeCourse())return index;
    const labels=[['SPRINT / REVERSE',-440,15,210],['LOW LEDGE',-440,55,-75],['WIDE GAP',-440,18,-250],['SIDE PATH',-320,15,-280],['MARKED LEDGE',-200,92,-270],['COMBAT',140,18,-270],['HEAVY LIFT',280,18,-120]];
    for(const [text,x,h,y] of labels)if(Math.hypot(p.x-x,p.y-y)<260)labelAt(index++,text,x,h,y,'#abc4d1');
    return index;
  }
  function routeSnapshot(){return JSON.parse(JSON.stringify({active:activeCourse(),...route}));}
  function snapshot(){
    return {profile:{...profile()},held:state.held,charging:state.held&&state.jumpMode==='charge',charge:state.charge,grounded:grounded(),floor:floorAt(),jumpBuffered:state.jumpBufferedUntil>time,
      jumping:(p.jumpHeight||0)>floorAt()+1,flight:!!p.flight,indoorFlight:!!indoorFlight(),z:p.jumpHeight||0,verticalSpeed:p.vJump||0,
      dashDirection:[state.dashX,state.dashY],zip:!!state.zip,zipTarget:zipTarget(),distance:state.distance,
      lastLanding:state.lastLanding,lastJump:state.lastJump,lastSignature:state.lastSignature,course:activeCourse(),
      jumpLabel:save.hero===1&&p.flight?'LAND':state.held&&state.jumpMode==='charge'?'RELEASE':save.hero===4&&zipTarget()?'ZIP':save.hero===4?'JUMP':profile().jumpLabel};
  }
  function animationState(){
    return {grounded:grounded(),charging:state.held&&state.jumpMode==='charge',charge:state.charge,
      launchVelocity:state.lastJump?.velocity||profile().jumpVelocity,lastLandingAt:state.lastLanding?.time??null,
      landingCharge:state.lastLanding?.charged||0,zip:state.zip?state.zip.t/state.zip.duration:null};
  }
  const api={profiles,profile,animationState,jumpPress,jumpRelease,clearHeld,snapshot,update,vertical,camera,trainingRoute,routeSnapshot,isTraining:activeCourse,drawRoute,drawLedges,drawLabels,dive,grounded,floorAt,clearPathAt};
  if(new URLSearchParams(location.search).has('verify'))api.placeForVerification=function(point){
    clearHeld();state.zip=null;state.zipReady=state.dashReady=0;state.leapUntil=0;state.landingPower=0;state.diving=false;state.wallKicked=false;
    state.lastLanding=null;state.lastJump=null;state.lastSignature=null;
    p.x=point.x;p.y=point.y;p.jumpHeight=point.z||0;p.vJump=0;p.flight=0;p.dash=p.attack=0;p.moveX=p.moveY=0;
    p.dx=point.dx??0;p.dy=point.dy??-1;state.lastGrounded=time;state.lastSafe={x:p.x,y:p.y};state.distance=0;
    cam.x=p.x;cam.y=p.y;pausedRender=false;return snapshot();
  };
  return api;
})();
