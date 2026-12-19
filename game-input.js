/* Responsive input, bounded frame pacing and a small, change-driven status HUD. */
const stick=$('stick'),knob=$('knob'),guardBtn=$('guard'),attackBtn=$('attack');
let joyId=null,stickBounds=null,stickSteering=null,attackPointer=null,guardPointer=null,jumpPointer=null,interactPointer=null,cameraPointer=null,cameraGesture=null;
let lastDraw=0,frameInterval=1000/60,frameDebt=0,wasPortrait=false;
const wcInputState={lastAction:'',accepted:false,frames:0,simulationSteps:0};
const wcNodeCache=new Map();
function wcNode(id){let node=wcNodeCache.get(id);if(!node||!node.isConnected){node=$(id);if(node)wcNodeCache.set(id,node);}return node;}
function wcText(id,value){const node=wcNode(id),text=String(value);if(node&&node.textContent!==text)node.textContent=text;}
function wcStyle(id,key,value){const node=wcNode(id);if(node&&node.style[key]!==value)node.style[key]=value;}
function wcHTML(id,value){const node=wcNode(id);if(node&&node.wcLastHTML!==value){node.innerHTML=value;node.wcLastHTML=value;}}

WC.contextInteraction=function(){
 const none={available:false,label:'USE',prompt:'',kind:'none',targetName:''};
 if(p.carry)return {available:true,label:'THROW',prompt:p.carry.shipCargo?'THROW · CARGO':'THROW · VEHICLE',kind:'throw',targetName:p.carry.shipCargo?'Carried cargo':'Carried vehicle'};
 if(WC.movement?.isTraining()){
  const heavy=props.find(a=>a.hp>0&&a.type==='car'&&distance(p,a)<90);
  return heavy&&save.hero===0?{available:true,label:'LIFT',prompt:'LIFT · HEAVY CARGO',kind:'vehicle',targetName:'Heavy cargo'}:none;
 }
 if(WC.missionRescue?.active())return WC.missionRescue.context();
 if(stage<0){
  const station=hubSites.find(a=>(!WC.spaceship?.active()||WC.spaceship.stationActive(a))&&distance(p,a)<85);
  if(station){const locked=station.requires&&!save.completed.includes(0);return {available:!locked,label:'USE',prompt:locked?'Complete the first chapter to unlock '+station.name:'USE · '+station.name,kind:'station',targetName:station.name};}
 }
 if(stage>=0&&phase==='task'){
  const site=routeSite();
  if(distance(p,site)<85){
   if(site.kind==='destroy')return {...none,prompt:'ATTACK · DESTROY CORE',kind:'destroy',targetName:site.task};
   if(siteHold>0)return {...none,prompt:'DECODING · STAY NEARBY',kind:'decoding',targetName:site.task};
   return {available:true,label:'USE',prompt:'USE · '+site.task,kind:site.kind,targetName:site.task};
  }
 }
 if(stage<0){
  const gate=portals.filter(g=>distance(p,g)<100).sort((a,b)=>distance(p,a)-distance(p,b))[0];
  if(gate){const unlocked=gate.i<save.unlocked;return {available:unlocked,label:'ENTER',prompt:unlocked?'ENTER · '+missions[gate.i].title:'LOCKED · Complete the previous chapter',kind:'gate',targetName:missions[gate.i].title};}
 }
 if(stage>=0&&phase==='relay'&&distance(p,{x:0,y:-180})<95)return {available:true,label:'USE',prompt:'USE · ACTIVATE RELAY',kind:'relay',targetName:'Rift relay'};
 if(hero().name==='Faultline'){
  const heavy=props.filter(a=>a.hp>0&&a.type==='car'&&distance(p,a)<90).sort((a,b)=>distance(p,a)-distance(p,b))[0];
  if(heavy)return {available:true,label:'GRAB',prompt:heavy.shipCargo?'GRAB · CARGO':'GRAB · VEHICLE',kind:'vehicle',targetName:heavy.shipCargo?'Nearby cargo':'Nearby vehicle'};
 }
 return none;
};

let wcStatusTime=-1,wcStatusKey='';
function wcDrawStatus(){
 // Quantized bars stay responsive without writing an identical style on every frame.
 wcStyle('hp','width',(Math.round(clamp(p.hp/hero().hp*100,0,100)*2)/2)+'%');
 wcStyle('energy','width',(Math.round(p.energy*2)/2)+'%');
 const key=save.hero+'|'+stage+'|'+phase+'|'+guarding+'|'+(WC.spaceship?.active()?WC.spaceship.deck().id:'');
 if(key===wcStatusKey&&time-wcStatusTime<.08)return;
 wcStatusKey=key;wcStatusTime=time;
 guardBtn.classList.toggle('active',guarding);
 wcText('hero',hero().name.toUpperCase());updatePortrait();
 wcHTML('zone',WC.movement?.isTraining()?'<b>TRAINING DECK</b>HERO COURSE':stage<0?'<b>ZENITH</b>'+String(WC.spaceship?.deck()?.label||'COMMAND STATION').toUpperCase():`<b>${missions[stage].place}</b>CHAPTER ${stage+1}`);
 let objective;
 if(WC.movement?.isTraining())objective=WC.movement.profile().signature;
 else if(stage<0)objective=districtAt(p.x,p.y)+' · '+hubClaims.length+'/'+hubSites.length+' stations discovered';
 else if(phase==='task'){const site=routeSite();objective=WC.missionRescue?.objectiveText()??(site.task+(site.kind==='destroy'?' · '+siteHp+'/3':siteHold>0?' · decoding…':''));}
 else if(phase==='fight2')objective='Defeat '+routeSite().second+' · '+enemies.filter(e=>e.hp>0).length+' left';
 else if(phase==='boss')objective='Defeat '+missions[stage].boss;
 else if(phase==='relay')objective='Reach the relay and press USE';
 else if(phase==='complete')objective='Chapter complete';
 else objective='Secure the opening area · '+enemies.filter(e=>e.hp>0).length+' enemies left';
 wcText('objective',objective);
 const boss=enemies.find(e=>e.boss&&e.hp>0);
 wcStyle('bossHUD','display',boss?'block':'none');
 if(boss){wcText('bossName',missions[stage].boss.toUpperCase());wcStyle('bossHealth','width',(Math.round(clamp(boss.hp/boss.max*100,0,100)*2)/2)+'%');}
 const context=WC.contextInteraction();
 wcStyle('prompt','display',context.prompt?'block':'none');wcText('prompt',context.prompt);
}

// Show nearby destinations without painting a wall of labels over the play field.
let wcLabelBoxes=[];
labelAt=function(i,text,x,y,z,color){
 if(i===0)wcLabelBoxes=[];
 const projected=project3(x,y,z),near=Math.hypot(x-p.x,z-p.y);let node=labelNodes[i];
 if(!node){node=document.createElement('div');node.className='wc-world-label';labels.append(node);labelNodes[i]=node;}
 const hub=stage<0,range=hub?165:440;
 const width=Math.min(250,Math.max(65,text.length*5.4+18)),height=25;
 const screen=projected?{x:projected[0]-width/2,y:projected[1]-height/2,w:width,h:height}:null;
 // Lift destination labels above the hero instead of covering the face or armor.
 // Use a generous projected body envelope, including Faultline's larger scale.
 const size=save.hero===0?1.28:1,lift=p.jumpHeight||0;
 const head=project3(p.x,lift+74*size,p.y),feet=project3(p.x,lift,p.y);
 const sides=[[32,0],[-32,0],[0,32],[0,-32]].map(([x,z])=>project3(p.x+x*size,lift+35*size,p.y+z*size)).filter(Boolean);
 if(screen&&head&&feet&&sides.length&&screen.x<Math.max(...sides.map(v=>v[0]))+8&&screen.x+screen.w>Math.min(...sides.map(v=>v[0]))-8&&screen.y<Math.max(feet[1],head[1])+8&&screen.y+screen.h>Math.min(feet[1],head[1])-8)screen.y=Math.min(head[1],feet[1])-height-10;
 const overlaps=screen&&wcLabelBoxes.some(b=>screen.x<b.x+b.w+12&&screen.x+screen.w>b.x-12&&screen.y<b.y+b.h+8&&screen.y+screen.h>b.y-8);
 const clipped=!screen||screen.x<14||screen.x+screen.w>W-14||screen.y<Math.min(105,H*.25)||screen.y+screen.h>H-100;
 if(!projected||near>range||projected[2]>550||clipped||overlaps||wcLabelBoxes.length>=2){if(!node.hidden)node.hidden=true;return;}
 wcLabelBoxes.push(screen);if(node.hidden)node.hidden=false;
 if(node.textContent!==text)node.textContent=text;
 if(node.wcLabelColor!==color){node.style.color=color;node.wcLabelColor=color;}
 const transform=`translate3d(${Math.round((screen.x+screen.w/2)*10)/10}px,${Math.round((screen.y+screen.h/2)*10)/10}px,0) translate(-50%,-50%)`;
 if(node.style.transform!==transform)node.style.transform=transform;
};

function setGuard(value){
 const before=guarding;guarding=!!value&&!paused&&H<=W&&guardBreak<=0&&p.energy>=8;
 if(before!==guarding)WC.guardChanged?.(guarding);
 guardBtn.classList.toggle('active',guarding);
 if(guarding){attacking=false;if(typeof WC.clearInput==='function')WC.clearInput();}
}
function wcReleaseCapture(button,pointer){if(pointer!==null&&button.hasPointerCapture?.(pointer)){try{button.releasePointerCapture(pointer);}catch(_){}}}
function wcClearCameraPointer(){
 const old=cameraPointer;cameraPointer=null;cameraGesture=null;C.classList.remove('wc-looking');wcReleaseCapture(C,old);
}
function wcCameraButtonState(){
 const button=$('cameraReset');if(button)button.dataset.manual=String(!!WC.cameraControl?.snapshot().manual);
}
function wcResetCamera(){
 if(paused||H>W)return;
 wcClearCameraPointer();WC.cameraControl?.recenter();wcCameraButtonState();pausedRender=false;C.focus({preventScroll:true});
}
function wcClearControls(){
 const oldJoy=joyId,oldAttack=attackPointer,oldGuard=guardPointer,oldJump=jumpPointer,oldInteract=interactPointer;
 joyId=attackPointer=guardPointer=jumpPointer=interactPointer=null;stickBounds=null;stickSteering=null;keys={};joy.x=joy.y=0;attacking=false;guarding=false;
 WC.guardChanged?.(false);WC.movement?.clearHeld();WC.stationCamera?.clearInput();
 p.moveX=p.moveY=0;knob.style.transform='';guardBtn.classList.remove('active');
 wcReleaseCapture(stick,oldJoy);wcReleaseCapture(attackBtn,oldAttack);wcReleaseCapture(guardBtn,oldGuard);wcReleaseCapture($('jump'),oldJump);
 wcReleaseCapture($('interact'),oldInteract);
 wcClearCameraPointer();
 if(typeof WC.clearInput==='function')WC.clearInput();
 frameDebt=0;last=performance.now();
}
// A release/repress can occur between simulation frames. End the retained
// camera basis on the actual neutral event, while preserving any other held
// directional key or thumb so chords and mixed input do not turn unexpectedly.
function wcMovementKeysHeld(){return ['w','a','s','d','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].some(key=>keys[key]);}
function wcReleaseMovementBasis(){
 if(Math.hypot(joy.x,joy.y)<.001&&!wcMovementKeysHeld())WC.stationCamera?.clearInput();
}
function wcControlSetting(name,fallback,min,max){
 const value=Number(WC.controls?.get?.()[name]);return Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
}
function wcSteerJoystick(event,x,y){
 const length=Math.hypot(x,y);
 if(length<.001){stickSteering=null;return;}
 const next={x:x/length,y:y/length,clientX:event.clientX,clientY:event.clientY};
 if(!stickSteering){stickSteering=next;return;}
 const angle=Math.abs(Math.atan2(stickSteering.x*next.y-stickSteering.y*next.x,stickSteering.x*next.x+stickSteering.y*next.y));
 const travel=Math.hypot(next.clientX-stickSteering.clientX,next.clientY-stickSteering.clientY);
 // A steady thumb keeps its course when the camera turns. A deliberate new
 // direction should follow the view the player sees now, without lifting the
 // thumb first. Small contact jitter and speed-only changes do not rebase it.
 if(angle>=Math.PI/18&&travel>=3){
  if(!wcMovementKeysHeld())WC.stationCamera?.steerInput(x,y);
  stickSteering=next;
 }
}
function joystick(event){
 const bounds=stickBounds;if(!bounds)return;
 let x=(event.clientX-bounds.left-bounds.width/2)/(bounds.width*.33),y=(event.clientY-bounds.top-bounds.height/2)/(bounds.height*.33);
 const raw=Math.hypot(x,y),deadzone=wcControlSetting('deadzone',.07,.03,.15);
 if(raw<=deadzone)x=y=0;
 else {
  const sensitivity=wcControlSetting('joystickSensitivity',1,.75,1.4);
  const amount=Math.pow(Math.min(1,(raw-deadzone)/(1-deadzone)),1/sensitivity);x=x/raw*amount;y=y/raw*amount;
 }
 joy.x=x;joy.y=y;
 wcSteerJoystick(event,x,y);
 wcReleaseMovementBasis();
 knob.style.transform=`translate(${x*bounds.width*.28}px,${y*bounds.height*.28}px)`;
}
stick.onpointerdown=event=>{
 if(paused||H>W||joyId!==null||event.button>0)return;
 event.preventDefault();C.focus({preventScroll:true});joyId=event.pointerId;
 stickBounds=stick.getBoundingClientRect();stickSteering=null;stick.setPointerCapture(event.pointerId);joystick(event);
};
stick.onpointermove=event=>{if(event.pointerId===joyId){event.preventDefault();joystick(event);}};
function unstick(event){if(event.pointerId!==joyId)return;joyId=null;stickBounds=null;stickSteering=null;joy.x=joy.y=0;knob.style.transform='';wcReleaseMovementBasis();}
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=unstick;

// Look owns only a contact that starts on the game world. Buttons and the
// movement stick keep their independent captures, even with three fingers.
C.addEventListener('pointerdown',event=>{
 if(event.target!==C||paused||H>W||cameraPointer!==null||!WC.cameraControl)return;
 if(event.pointerType==='mouse'&&event.button!==0&&event.button!==2)return;
 for(const id of ['status','radar','zone','bossHUD','prompt','message']){
  const node=$(id);if(!node||(!node.textContent.trim()&&id!=='radar')||!node.getClientRects().length)continue;
  const style=getComputedStyle(node);if(style.visibility==='hidden'||Number(style.opacity)<=.01)continue;
  const rect=node.getBoundingClientRect();
  if(event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom)return;
 }
 event.preventDefault();C.focus({preventScroll:true});cameraPointer=event.pointerId;
 cameraGesture={startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,dragging:false};
 C.setPointerCapture(event.pointerId);
});
C.addEventListener('pointermove',event=>{
 if(event.pointerId!==cameraPointer||!cameraGesture)return;
 if(paused||H>W||(event.pointerType==='mouse'&&!event.buttons)){wcClearCameraPointer();return;}
 event.preventDefault();
 if(!cameraGesture.dragging){
  if(Math.hypot(event.clientX-cameraGesture.startX,event.clientY-cameraGesture.startY)<6)return;
  cameraGesture.dragging=true;C.classList.add('wc-looking');
 }
 const dx=event.clientX-cameraGesture.x,dy=event.clientY-cameraGesture.y;
 cameraGesture.x=event.clientX;cameraGesture.y=event.clientY;
 const sensitivity=wcControlSetting('cameraSensitivity',1,.5,1.8);
 WC.cameraControl.orbit(-dx*.006*sensitivity,dy*.005*sensitivity);wcCameraButtonState();pausedRender=false;
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])C.addEventListener(type,event=>{
 if(event.pointerId!==cameraPointer)return;
 if(type==='pointerup')event.preventDefault();wcClearCameraPointer();
});
C.addEventListener('contextmenu',event=>event.preventDefault());

attackBtn.onpointerdown=event=>{
 if(paused||H>W||attackPointer!==null||event.button>0)return;
 event.preventDefault();C.focus({preventScroll:true});attackPointer=event.pointerId;attackBtn.setPointerCapture(event.pointerId);attacking=true;attack();WC.updateHUD(true);
};
attackBtn.onpointerup=event=>{if(event.pointerId===attackPointer){attackPointer=null;attacking=false;}};
attackBtn.onpointercancel=attackBtn.onlostpointercapture=event=>{if(event.pointerId===attackPointer){attackPointer=null;attacking=false;WC.clearInput?.();}};
guardBtn.onpointerdown=event=>{
 if(paused||H>W||guardPointer!==null||event.button>0)return;
 event.preventDefault();C.focus({preventScroll:true});guardPointer=event.pointerId;guardBtn.setPointerCapture(event.pointerId);setGuard(true);
};
guardBtn.onpointerup=guardBtn.onpointercancel=guardBtn.onlostpointercapture=event=>{if(event.pointerId===guardPointer){guardPointer=null;setGuard(false);}};

function wcPerformAction(id){
 if(paused||H>W)return false;
 let result=false;
 if(id==='special'||id==='skill2'||id==='skill3')result=WC.cast(['special','skill2','skill3'].indexOf(id));
 else if(id==='ultimate')result=WC.ultimate();
 else if(id==='dash'){dash();result=p.dash>0;}
 else if(id==='jump'){if(WC.movement){WC.movement.jumpPress();WC.movement.jumpRelease();}else jump();result=p.jumpHeight>0||p.vJump>0||!!p.flight;}
 else if(id==='interact'){
  const context=WC.contextInteraction(),priorWorld=buildings;
  if(context.available){interact();result=true;
   // Animate confirmed console/rescue use only; no motion on menu changes,
   // lift travel, heavy cargo or the technician's matched service fixture.
   if(!paused&&buildings===priorWorld&&!p.attack&&!p.dash&&!p.carry&&!p.flight&&WC.movement?.grounded()&&['relay','decode','mission-rescue'].includes(context.kind)&&rigAssets?.models[save.hero]?.motion?.interact)rigAction('interact',.65);
  }
 }
 wcInputState.lastAction=id;wcInputState.accepted=!!result;WC.updateHUD(true);return result;
}
// Some touch browsers emit a compatibility click with detail 0. That is
// still the pointer gesture already handled above, not a second activation.
// Native keyboard/accessibility clicks have no pointer or touch provenance.
function wcKeyboardClick(event){return event.detail===0&&!event.pointerType&&!event.sourceCapabilities?.firesTouchEvents;}
for(const id of ['special','skill2','skill3','ultimate','dash']){
 const button=$(id);
 button.onpointerdown=event=>{if(event.button>0)return;event.preventDefault();if(!paused)C.focus({preventScroll:true});wcPerformAction(id);};
 button.onclick=event=>{if(wcKeyboardClick(event))wcPerformAction(id);};
}

// Use may replace the field with a menu. Keep its contact captured until release
// so that the same tap cannot activate a newly revealed menu button underneath.
const interactBtn=$('interact');
interactBtn.onpointerdown=event=>{
 if(paused||H>W||interactPointer!==null||event.button>0||!WC.contextInteraction().available)return;
 event.preventDefault();C.focus({preventScroll:true});interactPointer=event.pointerId;interactBtn.setPointerCapture(event.pointerId);
};
interactBtn.onpointerup=event=>{
 if(event.pointerId!==interactPointer)return;
 event.preventDefault();interactPointer=null;
 const bounds=interactBtn.getBoundingClientRect();
 if(event.clientX>=bounds.left&&event.clientX<=bounds.right&&event.clientY>=bounds.top&&event.clientY<=bounds.bottom)wcPerformAction('interact');
};
interactBtn.onpointercancel=interactBtn.onlostpointercapture=event=>{if(event.pointerId===interactPointer)interactPointer=null;};
interactBtn.onclick=event=>{if(wcKeyboardClick(event))wcPerformAction('interact');};

// Traversal owns its contact until release: tap, hold and release share one control.
const jumpBtn=$('jump');
function wcJumpPress(){if(paused||H>W)return;WC.movement?.jumpPress();wcInputState.lastAction='jump';wcInputState.accepted=true;WC.updateHUD(true);}
function wcJumpRelease(cancelled=false){WC.movement?.jumpRelease(cancelled);WC.updateHUD(true);}
jumpBtn.onpointerdown=event=>{if(paused||H>W||jumpPointer!==null||event.button>0)return;event.preventDefault();C.focus({preventScroll:true});jumpPointer=event.pointerId;jumpBtn.setPointerCapture(event.pointerId);wcJumpPress();};
jumpBtn.onpointerup=event=>{if(event.pointerId!==jumpPointer)return;jumpPointer=null;wcJumpRelease(false);};
jumpBtn.onpointercancel=jumpBtn.onlostpointercapture=event=>{if(event.pointerId!==jumpPointer)return;jumpPointer=null;wcJumpRelease(true);};
jumpBtn.onclick=event=>{if(wcKeyboardClick(event))wcPerformAction('jump');};
jumpBtn.onkeydown=event=>{if((event.key===' '||event.key==='Enter')&&!event.repeat){event.preventDefault();wcJumpPress();}};
jumpBtn.onkeyup=event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();wcJumpRelease(false);}};
jumpBtn.onblur=()=>{if(jumpPointer===null)wcJumpRelease(true);};

// A second thumb produces pointer events without a compatibility click.
// Field menus must respond while the movement thumb remains on the stick.
for(const [id,show] of [['heroes',()=>heroMenu()],['missions',()=>missionMenu()],['pause',()=>pauseMenu()]]){
 const button=$(id);
 button.onpointerdown=event=>{if(event.button>0||paused||H>W)return;event.preventDefault();show();};
 button.onclick=event=>{if(wcKeyboardClick(event)&&!paused&&H<=W)show();};
}
attackBtn.onclick=event=>{if(wcKeyboardClick(event)&&!paused&&H<=W){attack();WC.updateHUD(true);}};
attackBtn.onkeydown=event=>{if((event.key===' '||event.key==='Enter')&&!paused){event.preventDefault();if(!event.repeat){attacking=true;attack();}}};
attackBtn.onkeyup=event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();attacking=false;}};
attackBtn.onblur=()=>{if(attackPointer===null)attacking=false;};
// Space/Enter can hold Block when the control has keyboard focus.
guardBtn.onkeydown=event=>{if((event.key===' '||event.key==='Enter')&&!event.repeat){event.preventDefault();setGuard(true);}};
guardBtn.onkeyup=event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();setGuard(false);}};
guardBtn.onblur=()=>{if(guardPointer===null)setGuard(false);};

function wcEditable(target){return target instanceof Element&&!!target.closest('input,select,textarea,[contenteditable="true"]');}
addEventListener('keydown',event=>{
 if(paused||H>W||wcEditable(event.target))return;
 const key=event.key.length===1?event.key.toLowerCase():event.key;
 if(key==='Escape'){event.preventDefault();pauseMenu();return;}
 if(event.target instanceof Element&&event.target.closest('button')&&(key===' '||key==='Enter'))return;
 if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key))event.preventDefault();
 keys[key]=true;
 if(key==='f')setGuard(true);
 if(event.repeat)return;
 if(key===' ')attack();
 else if(key==='q'||key==='1')wcPerformAction('special');
 else if(key==='2')wcPerformAction('skill2');
 else if(key==='3')wcPerformAction('skill3');
 else if(key==='r')wcPerformAction('ultimate');
 else if(key==='Shift')wcPerformAction('dash');
 else if(key==='j')wcJumpPress();
 else if(key==='e')wcPerformAction('interact');
 else if(key==='c'&&!event.ctrlKey&&!event.metaKey){event.preventDefault();wcResetCamera();}
});
addEventListener('keyup',event=>{const key=event.key.length===1?event.key.toLowerCase():event.key;keys[key]=false;wcReleaseMovementBasis();if(key==='f')setGuard(false);if(key==='j')wcJumpRelease(false);});
addEventListener('blur',wcClearControls);
addEventListener('resize',()=>{wcClearControls();pausedRender=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden){wcClearControls();if(!paused)pauseMenu();}});
C.tabIndex=0;C.setAttribute('aria-label','Game world. Move with WASD or arrow keys. Drag empty space to look around. Press C to reset the camera.');
WC.input={clear:wcClearControls,snapshot:()=>({joy:{...joy},keys:{...keys},attacking,guarding,joyId,attackPointer,guardPointer,jumpPointer,interactPointer,cameraPointer,cameraDragging:!!cameraGesture?.dragging,movement:WC.movement?.snapshot(),pending:WC.getPending?.()||null,frameTarget:60,...wcInputState})};

// Only test profiles can freeze the animation clock while delivering real hardware events.
// The acceptance route then advances the normal engine in identical 1/60-second steps.
if(new URLSearchParams(location.search).has('verify'))WC.input.freezeSimulation=value=>{wcInputState.verificationFrozen=!!value;frameDebt=0;last=performance.now();pausedRender=false;};

// Preserve pacing remainder on high-refresh displays; simulate stalls in small collision-safe steps.
function loop(timestamp){
 if(H>W){if(!wasPortrait){wcClearControls();wasPortrait=true;}last=timestamp;frameDebt=0;requestAnimationFrame(loop);return;}
 if(wasPortrait){wasPortrait=false;pausedRender=false;last=timestamp;lastDraw=timestamp;frameDebt=0;}
 if(wcInputState.verificationFrozen){last=timestamp;frameDebt=0;lastDraw=timestamp;if(!pausedRender){draw();pausedRender=true;}requestAnimationFrame(loop);return;}
 const elapsed=Math.max(0,Math.min(.067,(timestamp-last)/1000||0));last=timestamp;
 if(paused){frameDebt=0;if(!pausedRender){draw();pausedRender=true;}lastDraw=timestamp;requestAnimationFrame(loop);return;}
 frameDebt=Math.min(.067,frameDebt+elapsed);
 const sinceDraw=timestamp-lastDraw;
 if(sinceDraw<frameInterval-1){requestAnimationFrame(loop);return;}
 lastDraw=timestamp-(sinceDraw%frameInterval);
 let remaining=frameDebt;frameDebt=0;
 while(remaining>.00001&&!paused){const dt=Math.min(1/60,remaining);update(dt);remaining-=dt;wcInputState.simulationSteps++;}
 draw();wcInputState.frames++;
 requestAnimationFrame(loop);
}
