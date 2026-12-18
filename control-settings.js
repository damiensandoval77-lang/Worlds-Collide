/* Personal control preferences stay separate from campaign progress and hero saves. */
WC.controls=(()=>{
  'use strict';
  const storageKey='worlds-collide-controls-v1';
  const ids=['attack','jump','dash','guard','special','skill2','skill3','ultimate','interact','stick'];
  const names={attack:'Attack',jump:'Jump / leap',dash:'Dash / dodge',guard:'Block',special:'Ability 1',skill2:'Ability 2',skill3:'Ability 3',ultimate:'Ultimate',interact:'Use',stick:'Movement'};
  const anchors={attack:[38,38,74],jump:[118,36,66],dash:[111,111,50],guard:[45,119,50],special:[173,108,48],skill2:[151,168,48],skill3:[88,174,48],ultimate:[28,172,44],interact:[186,38,46]};
  const defaults={buttonScale:1,joystickSensitivity:1,cameraSensitivity:1,deadzone:.07,positions:{}};
  const copy=value=>JSON.parse(JSON.stringify(value));
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const finite=(value,fallback,min,max)=>Number.isFinite(Number(value))?clamp(Number(value),min,max):fallback;
  function clean(value){
    const result={buttonScale:finite(value?.buttonScale,1,.85,1.25),joystickSensitivity:finite(value?.joystickSensitivity,1,.75,1.4),cameraSensitivity:finite(value?.cameraSensitivity,1,.5,1.8),deadzone:.07,positions:{}};
    for(const id of ids){const point=value?.positions?.[id];if(point&&Number.isFinite(point.x)&&Number.isFinite(point.y))result.positions[id]={x:clamp(point.x,0,1),y:clamp(point.y,0,1)};}
    return result;
  }
  let prefs=copy(defaults),resolved={},viewport={},adjusted=false,editing=false,draft=null,draftLayout=null,drag=null,resizeTicket=0,persisted=true;
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||'null');if(saved&&typeof saved==='object')prefs=clean(saved);}catch(_){}
  const safeProbe=document.createElement('div');safeProbe.className='wc-control-safe-area';safeProbe.setAttribute('aria-hidden','true');document.body.append(safeProbe);
  function measure(){
    const style=getComputedStyle(safeProbe),read=key=>Math.max(12,parseFloat(style[key])||0);
    return {width:innerWidth,height:innerHeight,left:read('paddingLeft'),right:read('paddingRight'),top:read('paddingTop'),bottom:read('paddingBottom')};
  }
  function obstacles(v){
    const blocked=[];
    for(const id of ['status','topright','radar','zone','bossHUD']){
      const node=$(id);if(!node||!node.getClientRects().length)continue;
      const rect=node.getBoundingClientRect();if(rect.width&&rect.height)blocked.push({x:rect.left-5,y:rect.top-5,w:rect.width+10,h:rect.height+10});
    }
    return blocked;
  }
  const box=point=>({x:point.x-point.size/2,y:point.y-point.size/2,w:point.size,h:point.size});
  const intersects=(a,b,gap=6)=>a.x<b.x+b.w+gap&&a.x+a.w+gap>b.x&&a.y<b.y+b.h+gap&&a.y+a.h+gap>b.y;
  function limits(id,size,v){
    const radius=size/2;
    return id==='stick'?{left:v.left+radius,right:Math.max(v.left+radius,v.width*.32-radius),top:Math.max(v.top+radius,v.height*.46+radius),bottom:v.height-v.bottom-radius}:
      {left:Math.max(v.left+radius,v.width*.58+radius),right:v.width-v.right-radius,top:Math.max(v.top+76+radius,88+radius),bottom:v.height-v.bottom-radius};
  }
  function bounded(id,point,v){const b=limits(id,point.size,v);return {...point,x:clamp(point.x,b.left,Math.max(b.left,b.right)),y:clamp(point.y,b.top,Math.max(b.top,b.bottom))};}
  function free(point,placed,blocked){const rect=box(point);return placed.every(other=>!intersects(rect,box(other)))&&blocked.every(other=>!intersects(rect,other,0));}
  function nearest(id,desired,v,placed,blocked){
    const point=bounded(id,desired,v);if(free(point,placed,blocked))return point;
    const b=limits(id,point.size,v);let best=null,score=Infinity;
    // Resolve crowded saved positions to the nearest usable spot after resizing.
    const xs=[b.left,b.right],ys=[b.top,b.bottom];
    for(let x=b.left;x<=b.right;x+=5)xs.push(x);
    for(let y=b.top;y<=b.bottom;y+=5)ys.push(y);
    for(const x of xs)for(const y of ys){const cost=(x-point.x)**2+(y-point.y)**2;if(cost>=score)continue;const candidate={x,y,size:point.size};if(free(candidate,placed,blocked)){best=candidate;score=cost;}}
    return best;
  }
  function fromSaved(point,v){return {x:v.left+point.x*(v.width-v.left-v.right),y:v.top+point.y*(v.height-v.top-v.bottom)};}
  function toSaved(point,v){return {x:clamp((point.x-v.left)/Math.max(1,v.width-v.left-v.right),0,1),y:clamp((point.y-v.top)/Math.max(1,v.height-v.top-v.bottom),0,1)};}
  function solve(value){
    const v=measure(),blocked=obstacles(v);let layout={},changed=false;
    const sizeFor=(id,scale)=>id==='stick'?clamp(100*scale,88,120):Math.max(44,anchors[id][2]*scale);
    for(const custom of [true,false]){
      for(let scale=value.buttonScale;scale>=.849;scale-=.05){
        layout={};let failed=false;changed=!custom;
        for(const id of ['stick',...ids.filter(id=>id!=='stick')]){
          const size=sizeFor(id,scale),anchor=anchors[id];
          const base=id==='stick'?{x:v.left+size/2+2,y:v.height-v.bottom-size/2-2}:{x:v.width-v.right-anchor[0]*scale,y:v.height-v.bottom-anchor[1]*scale};
          const desired={...(custom&&value.positions[id]?fromSaved(value.positions[id],v):base),size};
          const fitted=nearest(id,desired,v,Object.values(layout),blocked);
          if(!fitted){failed=true;break;}
          if(Math.hypot(fitted.x-desired.x,fitted.y-desired.y)>2)changed=true;
          layout[id]=fitted;
        }
        if(!failed)return {layout,viewport:v,adjusted:changed||Math.abs(scale-value.buttonScale)>.01,effectiveScale:scale};
      }
    }
    // Portrait is covered by the existing rotate prompt. Bounded fallback targets
    // are restored to the full layout when landscape becomes available again.
    layout={};
    for(const id of ids){const size=sizeFor(id,.85),anchor=anchors[id];layout[id]=bounded(id,{x:id==='stick'?v.left+size/2:v.width-v.right-anchor[0]*.85,y:v.height-v.bottom-(id==='stick'?size/2:anchor[1]*.85),size},v);}
    return {layout,viewport:v,adjusted:true,effectiveScale:.85};
  }
  function paint(node,point){if(!node||!point)return;Object.assign(node.style,{position:'fixed',left:(point.x-point.size/2)+'px',top:(point.y-point.size/2)+'px',right:'auto',bottom:'auto',width:point.size+'px',height:point.size+'px'});}
  function apply(){
    const fitted=solve(prefs);resolved=fitted.layout;viewport=fitted.viewport;adjusted=fitted.adjusted;
    for(const id of ids)paint($(id),resolved[id]);
    document.documentElement.dataset.controlLayout='right-thumb-v28';
    document.documentElement.style.setProperty('--wc-control-scale',String(fitted.effectiveScale));
    return snapshot();
  }
  function save(){try{localStorage.setItem(storageKey,JSON.stringify(prefs));persisted=true;}catch(_){persisted=false;}return persisted;}
  function set(patch){prefs=clean({...prefs,...patch});save();apply();}
  function reset(){prefs=copy(defaults);save();apply();if(wcUI.screen==='control-settings')open();return snapshot();}
  function snapshot(){return {prefs:copy(prefs),layout:copy(resolved),viewport:{...viewport},editing,adjusted,persisted};}
  function range(id,key,label,description,min,max){return '<label class="wc-control-range" for="'+id+'"><span><b>'+label+'</b><output id="'+id+'Value" for="'+id+'">'+Math.round(prefs[key]*100)+'%</output></span><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="0.05" value="'+prefs[key]+'" aria-describedby="'+id+'Hint"><small id="'+id+'Hint">'+description+'</small></label>';}
  function open(){
    editing=false;draft=null;drag=null;
    wcModal('<header class="wc-controls-header"><button id="back" class="wc-back" aria-label="Back to pause menu">'+wcIcon('back')+'<span>BACK</span></button><h1>Controls</h1></header><p class="wc-controls-intro">Walk with your left thumb. Hold Jump or Attack with your right.</p><div class="wc-control-ranges">'+
      range('wcButtonScale','buttonScale','Button size','Larger targets can be easier to reach.',.85,1.25)+
      range('wcJoystickSensitivity','joystickSensitivity','Joystick sensitivity','Higher makes small thumb movements more responsive.',.75,1.4)+
      range('wcCameraSensitivity','cameraSensitivity','Camera sensitivity','Higher turns the view faster when you drag.',.5,1.8)+
      '</div><div class="wc-controls-actions">'+wcButton('ARRANGE CONTROLS','wcEditLayout','hand',true)+wcButton('RESET DEFAULTS','wcResetControls','reset')+'</div><p class="wc-control-note" id="wcControlNote" role="status">'+(persisted?'Saved on this device. Your campaign progress stays separate.':'Changes work now, but this browser could not save them.')+'</p>','control-settings');
    $('back').onclick=pauseMenu;$('wcEditLayout').onclick=editLayout;$('wcResetControls').onclick=reset;
    for(const [id,key]of [['wcButtonScale','buttonScale'],['wcJoystickSensitivity','joystickSensitivity'],['wcCameraSensitivity','cameraSensitivity']]){
      $(id).oninput=event=>{set({[key]:Number(event.target.value)});$(id+'Value').textContent=Math.round(prefs[key]*100)+'%';$('wcControlNote').textContent=persisted?(adjusted&&key==='buttonScale'?'Controls were fitted to your screen. You can fine-tune their positions.':'Saved on this device. Your campaign progress stays separate.'):'Changes work now, but this browser could not save them.';};
    }
  }
  function draftSaved(){const positions={};for(const id of ids)positions[id]=toSaved(draftLayout[id],viewport);return positions;}
  function editorPaint(id){paint($('wcEdit-'+id),draftLayout[id]);}
  function moveEditor(id,x,y){
    const desired={x,y,size:draftLayout[id].size},others=ids.filter(key=>key!==id).map(key=>draftLayout[key]);
    const fitted=nearest(id,desired,viewport,others,obstacles(viewport));
    if(!fitted)return false;draftLayout[id]=fitted;draft.positions=draftSaved();editorPaint(id);
    $('wcLayoutHint').textContent=Math.hypot(fitted.x-x,fitted.y-y)>8?'Keep controls apart. Positions fit inside the shaded areas.':'Drag a control, or use arrow keys for small adjustments.';
    return true;
  }
  function bindEditorAction(id,action){
    const node=$(id);let owner=null,ignoreTouchClick=false;
    // A touch release is the action. Some browsers omit the compatibility
    // click after dragging; ownership also prevents a field release from
    // activating a newly opened menu or a replacement editor instance.
    const current=()=>editing&&wcUI.screen==='control-layout'&&node.isConnected&&$(id)===node;
    const inside=event=>{const rect=node.getBoundingClientRect();return event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;};
    function release(event){
      if(owner===null||owner!==event.pointerId)return false;
      owner=null;
      if(node.hasPointerCapture?.(event.pointerId))node.releasePointerCapture(event.pointerId);
      return true;
    }
    node.onpointerdown=event=>{
      if(event.pointerType!=='touch'&&event.pointerType!=='pen'){ignoreTouchClick=false;return;}
      ignoreTouchClick=true;
      if(owner!==null||event.button!==0||!current())return;
      owner=event.pointerId;node.setPointerCapture(event.pointerId);
    };
    node.onpointermove=event=>{if(owner===event.pointerId&&(!current()||!inside(event)))release(event);};
    node.onpointerup=event=>{
      if(owner!==event.pointerId)return;
      const activate=current()&&inside(event);release(event);event.preventDefault();
      if(activate)action();
    };
    node.onpointercancel=node.onlostpointercapture=release;
    node.onclick=event=>{
      const touchClick=event.pointerType==='touch'||event.pointerType==='pen'||event.sourceCapabilities?.firesTouchEvents;
      if(!wcKeyboardClick(event)&&(ignoreTouchClick||touchClick)){event.preventDefault();return;}
      if(current())action();
    };
  }
  function renderEditor(){
    const fitted=solve(draft);viewport=fitted.viewport;draftLayout=fitted.layout;draft.positions=draftSaved();
    const buttons=ids.map(id=>'<button id="wcEdit-'+id+'" type="button" class="wc-layout-control '+(id==='stick'?'wc-layout-stick':'wc-action')+'" data-control="'+id+'" aria-label="Move '+names[id]+' control. Use arrow keys to adjust.">'+(id==='stick'?'<span class="wc-editor-knob"></span><span class="wc-action-label">MOVE</span>':($(id)?.innerHTML||wcEsc(names[id])))+'</button>').join('');
    wcModal('<div class="wc-layout-region wc-layout-left" aria-hidden="true"></div><div class="wc-layout-region wc-layout-right" aria-hidden="true"></div><header class="wc-layout-toolbar"><div><h1>Arrange controls</h1><p id="wcLayoutHint" role="status">Drag a control, or use arrow keys for small adjustments.</p></div><div>'+wcButton('CANCEL','wcLayoutCancel','back')+wcButton('RESET LAYOUT','wcLayoutReset','reset')+wcButton('SAVE','wcLayoutSave','check',true)+'</div></header><div class="wc-layout-look" aria-hidden="true">Keep this area clear to look around</div>'+buttons,'control-layout');
    editing=true;drag=null;
    bindEditorAction('wcLayoutCancel',cancelLayout);
    bindEditorAction('wcLayoutSave',()=>{set({positions:draftSaved()});editing=false;draft=null;open();});
    bindEditorAction('wcLayoutReset',()=>{draft.positions={};renderEditor();});
    for(const id of ids){
      const node=$('wcEdit-'+id);editorPaint(id);
      node.onpointerdown=event=>{if(event.button>0||drag)return;event.preventDefault();node.focus({preventScroll:true});drag={id,pointer:event.pointerId,x:event.clientX,y:event.clientY,start:{...draftLayout[id]}};node.setPointerCapture(event.pointerId);node.classList.add('wc-layout-dragging');};
      node.onpointermove=event=>{if(drag?.id!==id||drag.pointer!==event.pointerId)return;event.preventDefault();moveEditor(id,drag.start.x+event.clientX-drag.x,drag.start.y+event.clientY-drag.y);};
      const end=event=>{if(drag?.id!==id||drag.pointer!==event.pointerId)return;drag=null;node.classList.remove('wc-layout-dragging');if(node.hasPointerCapture?.(event.pointerId))node.releasePointerCapture(event.pointerId);};
      node.onpointerup=node.onpointercancel=node.onlostpointercapture=end;
      node.onkeydown=event=>{const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},direction=directions[event.key];if(!direction)return;event.preventDefault();event.stopPropagation();const step=event.shiftKey?10:2;moveEditor(id,draftLayout[id].x+direction[0]*step,draftLayout[id].y+direction[1]*step);};
    }
  }
  function editLayout(){draft=copy(prefs);draft.positions={};for(const id of ids)draft.positions[id]=toSaved(resolved[id],viewport);editing=true;renderEditor();}
  function cancelLayout(){editing=false;draft=null;drag=null;open();}
  function handleEscape(){if(wcUI.screen==='control-layout'){cancelLayout();return true;}if(wcUI.screen==='control-settings'){pauseMenu();return true;}return false;}
  addEventListener('resize',()=>{cancelAnimationFrame(resizeTicket);resizeTicket=requestAnimationFrame(()=>{apply();if(editing&&wcUI.screen==='control-layout'&&draft)renderEditor();});});
  const api={get:()=>copy(prefs),open,apply,reset,snapshot,cancelLayout,handleEscape};
  apply();return Object.freeze(api);
})();
