/* Query-gated ART-001 capture fixture; no normal-play API or geometry replacement. */
if(new URLSearchParams(location.search).has('verify')) {
 window.__wcNightglassStudy=(()=>{
  const views=Object.freeze({front:0,side:Math.PI/2,rear:Math.PI});
  const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
  const bounds=model=>{
   const out={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
   for(let n=0;n<model.v.length;n+=16)for(let axis=0;axis<3;axis++){
    out.min[axis]=Math.min(out.min[axis],model.v[n+axis]);out.max[axis]=Math.max(out.max[axis],model.v[n+axis]);
   }
   return out;
  };
  function setup({scene='engineering',view='front',hero=3}={}){
   if(!['engineering','mission'].includes(scene)||!Object.hasOwn(views,view)||!Number.isInteger(hero)||hero<0||hero>5)throw Error('Invalid material-study scene');
   WC.input.freezeSimulation(true);
   if(scene==='engineering')__wcRPG.shipSetup(hero,{deck:'engineering',caseId:'engineering-junction'});
   else __wcRPG.cameraScene('mission',{hero});
   WC.input.clear();WC.cameraControl.recenter();
   enemies=[];particles=[];rings=[];beams=[];
   time=2.25;shake=0;p.attack=p.dash=p.inv=0;p.flight=p.jumpHeight=p.vJump=0;
   // Scene setup can leave an Engineering toast in a frozen mission view.
   // Clear only this controlled fixture's transient message, for both profiles.
   msgUntil=0;$('message').textContent='';
   p.moveX=p.moveY=0;p.rigAction=null;p.rigUntil=p.wcHurtUntil=0;
   p.wcAimUntil=0;attacking=guarding=false;keys={};joy.x=joy.y=0;
   paused=true;pausedRender=true;WC.updateHUD(true);draw();
   const auto=WC.cameraControl.snapshot(),yaw=scene==='mission'?Math.PI:auto.yaw;
   WC.cameraControl.orbit(angle(yaw,auto.yaw),0);
   p.dx=Math.sin(yaw+views[view]);p.dy=Math.cos(yaw+views[view]);
   // Time reversal invalidates the renderer's retained motion sample without
   // replacing its rig, shader, pose calculation, camera or world geometry.
   time=2.0;draw();time=2.25;draw();draw();
   const model=rigAssets.models[hero],camera=WC.cameraControl.snapshot(),performance=window.__wcPerf.snapshot();
   return {scene,view,hero,heroName:hero===3?'Nightglass':model.name,
    profile:typeof wcNightglassMaterials==='undefined'?'baseline':wcNightglassMaterials.profile(),
    clock:time,player:{x:p.x,y:p.y,dx:p.dx,dy:p.dy,jumpHeight:p.jumpHeight},
    pose:rigAnimation(),camera,model:{vertices:model.v.length/16,triangles:model.i.length/3,
     vertexBytes:model.v.byteLength,indexBytes:model.i.byteLength,frameBytes:model.frame.byteLength,bounds:bounds(model)},
    performance:performance.frame,message:$('message').textContent,
    gameError:document.documentElement.dataset.rigGlError||null,
    version:document.documentElement.dataset.gameVersion};
  }
  return Object.freeze({setup});
 })();
}
