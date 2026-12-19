/* Living hero motion: continuous presentation layer over the original clips.
 * No writes to gameplay, collision, player position, input, or saved progress. */
const WC_LIVING_MOTION=(()=>{
 'use strict';
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 const mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
 // cycle (seconds at full speed), body lean, hip roll, shoulder twist, arm swing,
 // breath, charge compression. Preserve distinct hero silhouettes and weight.
 const profiles=Object.freeze([
  {cycle:.64,lean:.11,roll:.065,twist:.09,arm:.13,breath:.38,compression:3.4,settle:.22},
  {cycle:.57,lean:.075,roll:.045,twist:.07,arm:.09,breath:.28,compression:1.7,settle:.16},
  {cycle:.60,lean:.09,roll:.040,twist:.06,arm:.07,breath:.30,compression:2.2,settle:.18},
  {cycle:.46,lean:.19,roll:.050,twist:.11,arm:.16,breath:.23,compression:2.0,settle:.12},
  {cycle:.50,lean:.15,roll:.060,twist:.12,arm:.14,breath:.24,compression:2.4,settle:.15},
  {cycle:.61,lean:.085,roll:.040,twist:.05,arm:.06,breath:.29,compression:2.0,settle:.18}
 ].map(Object.freeze));
 function create(hero,heading=0){return {hero,heading,phase:0,gait:0,run:0,ratio:0,turn:0,grounded:true};}
 function update(s,dt,dx,dz,heading,speed,grounded,action=false){
  if(!(dt>0)||![dt,dx,dz,heading,speed].every(Number.isFinite)||speed<=0)return s;
  const q=profiles[s.hero],distance=Math.hypot(dx,dz),teleport=dt>.25||distance>speed*dt*1.9;
  const turn= Math.atan2(Math.sin(heading-s.heading),Math.cos(heading-s.heading));
  s.heading=heading;s.grounded=grounded;
  const moving=grounded&&!action&&!teleport&&distance>speed*dt*.018;
  const ratio=moving?clamp(distance/(speed*dt),0,1.15):0;
  const h=Math.min(dt,.12);
  s.ratio=ratio;
  s.gait=mix(s.gait,smooth(ratio/.38),1-Math.exp(-h*(ratio>0?20:25)));
  s.run=mix(s.run,smooth((ratio-.35)/.53),1-Math.exp(-h*12));
  s.turn=mix(s.turn,moving?clamp(turn/Math.max(dt,.016),-8,8)/8:0,1-Math.exp(-h*13));
  if(moving){
   const stride=speed*q.cycle*mix(.68,1,s.run);
   s.phase=(s.phase+distance/stride)%1;
  }
  if(teleport){s.gait=0;s.run=0;s.turn=0;}
  return s;
 }
 function nlerp(a,b,w,out){
  const sign=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1;
  let L=0;for(let k=0;k<4;k++){out[k]=a[k]*(1-w)+b[k]*w*sign;L+=out[k]*out[k];}
  L=Math.sqrt(L)||1;for(let k=0;k<4;k++)out[k]/=L;return out;
 }
 function quatAt(clip,phase,j,out){
  const u=clamp(phase)*(clip.frames-1),a=Math.floor(u),b=Math.min(a+1,clip.frames-1),w=u-a;
  const p=(a*19+j)*4,q=(b*19+j)*4;
  const sign=clip.q[p]*clip.q[q]+clip.q[p+1]*clip.q[q+1]+clip.q[p+2]*clip.q[q+2]+clip.q[p+3]*clip.q[q+3]<0?-1:1;
  let L=0;for(let k=0;k<4;k++){out[k]=clip.q[p+k]*(1-w)+clip.q[q+k]*w*sign;L+=out[k]*out[k];}
  L=Math.sqrt(L)||1;for(let k=0;k<4;k++)out[k]/=L;
 }
 function rootAt(clip,phase,k){
  const u=clamp(phase)*(clip.frames-1),a=Math.floor(u),b=Math.min(a+1,clip.frames-1);
  return mix(clip.tr[a*3+k],clip.tr[b*3+k],u-a);
 }
 function idlePhase(clip,time){return ((time%clip.duration)+clip.duration)%clip.duration/clip.duration;}
 function gaitJoint(clips,s,time,j,out,tmp,idle){
  quatAt(clips.walk,s.phase,j,out);quatAt(clips.run,s.phase,j,tmp);
  nlerp(out,tmp,s.run,out);
  quatAt(clips.idle,idlePhase(clips.idle,time),j,idle);nlerp(idle,out,s.gait,out);
 }
 function gaitRoot(clips,s,time,k){
  const walking=rootAt(clips.walk,s.phase,k),running=rootAt(clips.run,s.phase,k);
  return mix(rootAt(clips.idle,idlePhase(clips.idle,time),k),mix(walking,running,s.run),s.gait);
 }
 function airElapsed(clip,vertical,launchVelocity,zip){
  const u=Number.isFinite(zip)?clamp(zip):clamp(.5-.5*vertical/Math.max(120,launchVelocity||220));
  // Leave the clip's terminal recovery for the actual ground contact.
  return clip.duration*mix(.10,.87,u);
 }
 function compression(hero,visual,time){
  if(!visual?.grounded)return 0;
  const q=profiles[hero],charge=visual.charging?smooth(visual.charge):0;
  const age=visual.lastLandingAt===null?Infinity:time-visual.lastLandingAt;
  const settle=age>=0&&age<q.settle?smooth(Math.min(1,age/.035))*(1-smooth(age/q.settle)):0;
  return clamp(charge+settle*(.65+.35*(visual.landingCharge||0)));
 }
 function rootOffset(s,visual,time,kind,out){
  const q=profiles[s.hero],phase=s.phase*TAU,g=kind==='gait'?s.gait:0;
  const c=compression(s.hero,visual,time);
  out[0]=Math.sin(phase)*.45*g;
  out[1]=Math.sin(time*TAU/2.75)*q.breath*(1-g)+Math.cos(phase*2)*.26*g-c*q.compression;
  out[2]=0;
 }
 function jointDelta(s,visual,time,kind,j,guard,out){
  const q=profiles[s.hero],phase=s.phase*TAU,g=kind==='gait'?s.gait:0;
  const sw=Math.sin(phase),counter=Math.sin(phase+.35),breath=Math.sin(time*TAU/2.75)*(1-g);
  const c=compression(s.hero,visual,time);
  let x=0,y=0,z=0;
  if(j===0){x=.35*q.lean*s.run*g;y=q.twist*.35*sw*g;z=q.roll*sw*g;}
  else if(j===1){x=q.lean*s.run*g+.022*breath+.13*c;z=-q.roll*.65*sw*g+.06*s.turn*g;}
  else if(j===2){x=.016*breath;y=-q.twist*counter*g;z=-q.roll*.35*sw*g;}
  else if(j===3){x=-q.lean*.60*s.run*g-.025*breath-.10*c;y=q.twist*.25*counter*g;z=-.045*s.turn*g;}
  else if((j===4||j===7)&&!guard){
   const side=j===4?1:-1,weapon=(s.hero===2&&j===7)||(s.hero===5&&j===4);
   x=side*q.arm*counter*g*(weapon?.32:1)+.045*c;z=side*.022*breath;
  }else if((j===5||j===8)&&!guard){x=-.055*g*s.run-.10*c;}
  else if(j===10||j===13)x=-.27*c;
  else if(j===11||j===14)x=.49*c;
  else if(j===12||j===15)x=-.22*c;
  else if(j>=16){x=-.07*g*s.run+Math.sin(phase-j*.5)*.025*g;z=.055*s.turn*g;}
  out[0]=x;out[1]=y;out[2]=z;return out;
 }
 // Quaternion composition for a small local presentation rotation.
 function compose(x,y,z,w,delta,out){
  const [a,b,c]=delta,sa=Math.sin(a*.5),ca=Math.cos(a*.5),sb=Math.sin(b*.5),cb=Math.cos(b*.5),sc=Math.sin(c*.5),cc=Math.cos(c*.5);
  const dx=sa*cb*cc+ca*sb*sc,dy=ca*sb*cc-sa*cb*sc,dz=ca*cb*sc+sa*sb*cc,dw=ca*cb*cc-sa*sb*sc;
  out[0]=dw*x+dx*w+dy*z-dz*y;out[1]=dw*y-dx*z+dy*w+dz*x;out[2]=dw*z+dx*y-dy*x+dz*w;out[3]=dw*w-dx*x-dy*y-dz*z;
  const L=Math.hypot(out[0],out[1],out[2],out[3])||1;for(let k=0;k<4;k++)out[k]/=L;
 }
 return Object.freeze({profiles,create,update,gaitJoint,gaitRoot,airElapsed,compression,rootOffset,jointDelta,compose});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=WC_LIVING_MOTION;
