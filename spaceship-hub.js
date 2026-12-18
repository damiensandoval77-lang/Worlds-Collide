/* Zenith: a connected ship interior. Existing station IDs, claims, actions and chapter gates remain canonical. */
WC.spaceship=(()=>{
 'use strict';
 const hull=[[0,-960],[-220,-900],[-350,-760],[-480,-520],[-550,-160],[-550,300],[-480,600],[-350,810],[350,810],[480,600],[550,300],[550,-160],[480,-520],[350,-760],[220,-900]];
 const polygonArea=points=>points.reduce((s,a,i)=>{const b=points[(i+1)%points.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
 const orientation=Math.sign(polygonArea(hull));
 const rooms=[
  {id:'bridge',name:'PANORAMIC BRIDGE',cx:0,cy:-700,w:580,d:320,color:'#353d48',accent:'#f0c181',waypoints:[[0,-530],[0,-660]]},
  {id:'concourse',name:'CENTRAL CONCOURSE',cx:0,cy:20,w:290,d:850,color:'#252e39',accent:'#e2b35e',waypoints:[[0,60],[0,-180],[0,280]]},
  {id:'armory',name:'PORT ARMORY',cx:-340,cy:-130,w:360,d:360,color:'#393d43',accent:'#e6b05c',waypoints:[[-230,-170],[-280,-130]]},
  {id:'quarters',name:'HERO QUARTERS',cx:-305,cy:-560,w:260,d:300,color:'#41404a',accent:'#c898a1',waypoints:[[-310,-350],[-310,-560]]},
  {id:'holodeck',name:'STARBOARD HOLODECK',cx:340,cy:-130,w:360,d:360,color:'#293d46',accent:'#68c3d3',waypoints:[[230,-170],[350,-130]]},
  {id:'observation',name:'OBSERVATION LOUNGE',cx:310,cy:-550,w:260,d:300,color:'#3b4047',accent:'#a8c8ce',waypoints:[[310,-350],[330,-595]]},
  {id:'medical',name:'MEDICAL BAY',cx:-340,cy:300,w:360,d:270,color:'#354447',accent:'#92c6b2',waypoints:[[-230,270],[-280,300]]},
  {id:'engineering',name:'ENGINEERING',cx:340,cy:300,w:360,d:270,color:'#393c41',accent:'#e8a052',waypoints:[[230,270],[280,340]]},
  {id:'hangar',name:'AFT DEPLOYMENT HANGAR',cx:0,cy:635,w:870,d:320,color:'#252e38',accent:'#e6b45e',waypoints:[[0,475],[0,630],[0,755]]}
 ];
 const doors=[
  {id:'bridge',x:0,y:-490,width:180,axis:'x',from:'concourse',to:'bridge',color:'#8ddded'},
  {id:'armory',x:-150,y:-170,width:150,axis:'y',from:'concourse',to:'armory',color:'#d6aa72'},
  {id:'holodeck',x:150,y:-170,width:150,axis:'y',from:'concourse',to:'holodeck',color:'#74c7e5'},
  {id:'quarters',x:-310,y:-350,width:120,axis:'x',from:'armory',to:'quarters',color:'#bb99be'},
  {id:'observation',x:310,y:-350,width:120,axis:'x',from:'holodeck',to:'observation',color:'#88bece'},
  {id:'medical',x:-150,y:270,width:160,axis:'y',from:'concourse',to:'medical',color:'#9bcfbd'},
  {id:'engineering',x:150,y:270,width:160,axis:'y',from:'concourse',to:'engineering',color:'#e0a362'},
  {id:'port-corridor',x:-310,y:130,width:120,axis:'x',from:'armory',to:'medical',color:'#9bcfbd'},
  {id:'starboard-corridor',x:310,y:130,width:120,axis:'x',from:'holodeck',to:'engineering',color:'#e0a362'},
  {id:'hangar',x:0,y:460,width:300,axis:'x',from:'concourse',to:'hangar',color:'#d3ae79'}
 ];
 const corridorFrames=[-430,20,390].map(y=>({id:'corridor-'+y,x:0,y,width:284,axis:'x',color:'#d5b573'}));
 const spineSoffits=[-1,1].map(side=>({side,x:side*126,y:121,z:-8,w:50,h:16,d:880}));
 const sites={east:{name:'Armory · Heroes',x:-350,y:-130},west:{name:'Holodeck · Training',x:350,y:-130},south:{name:'Medical Bay',x:-350,y:300},north:{name:'Bridge · Command',x:0,y:-710},observatory:{name:'Observation Lounge',x:330,y:-540}};
 const gates=[[-285,590],[-95,590],[95,590],[285,590],[-220,735],[-75,735],[75,735],[220,735]];
 const cameraViews={briefing:{x:0,y:-760,dx:0,dy:1},boundary:{x:0,y:755,dx:0,dy:1},spawn:{x:0,y:60,dx:0,dy:-1},armory:{x:-290,y:-100,dx:0,dy:-1},holodeck:{x:290,y:-80,dx:0,dy:-1},engineering:{x:270,y:350,dx:1,dy:0},hangar:{x:0,y:540,dx:0,dy:1}};
 let shipWorld=null;
 const active=()=>stage<0&&shipWorld===buildings&&!WC.movement.isTraining();
 function contains(x,y,r=17){
  if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length],dx=b[0]-a[0],dy=b[1]-a[1];if(orientation*(dx*(y-a[1])-dy*(x-a[0]))<r*Math.hypot(dx,dy)-.0001)return false;}
  return true;
 }
 function roomAt(x=p.x,y=p.y){
  if(y<-490&&Math.abs(x)<170)return rooms[0];
  if(y>460)return rooms[8];
  if(x<-160)return y<-350?rooms[3]:y>130?rooms[6]:rooms[2];
  if(x>160)return y<-350?rooms[5]:y>130?rooms[7]:rooms[4];
  return rooms[1];
 }
 const bulkheadHeight=(w,d)=>w>d?78:111;
 const priorLayout=stationLayout,priorStationMesh=stationMesh,priorCollide=collide,priorMove=move,priorDistrict=districtAt;
 stationLayout=function(){
  area=980;buildings=[];shipWorld=buildings;props=[];collected=[];
  for(const a of hubSites)Object.assign(a,sites[a.id]);
  stationPlan.bounds=980;stationPlan.spawn={x:0,y:60};stationPlan.gates=gates.map(a=>a.slice());
  portals=gates.map(([x,y],i)=>({x,y,i}));
  function wall(x,y,w,d,h=60,tag='bulkhead'){buildings.push({x,y,w,d,h:tag==='bulkhead'?bulkheadHeight(w,d):h,c:.2,lit:0,stationWall:true,shipPart:tag});}
  // The center spine stays open from bridge to hangar; every doorway is wider than two heroes.
  for(const s of[-1,1]){
   const x=s<0?-160:146;
   wall(x,-440,14,190);wall(x,-80,14,270);wall(x,350,14,110);
   wall(s<0?-300:90,-498,210,14);
   wall(s<0?-490:370,-357,120,14);wall(s<0?-250:150,-357,100,14);
   wall(s<0?-530:370,123,160,14);wall(s<0?-250:150,123,100,14);
   wall(s<0?-470:150,453,320,14);
  }
  // Small, purposeful furniture. It never occupies an entrance or the center route.
  wall(-400,-660,48,90,17,'berth');wall(-255,-660,48,90,17,'berth');
  wall(-482,-220,42,118,66,'weapon-rack');wall(-470,250,48,94,20,'medical-bed');
  wall(345,295,60,60,92,'reactor');wall(370,438,80,110,34,'shuttle');wall(-450,438,80,110,34,'shuttle');
  // Consoles occupy real space; each action remains usable from a clear approach within 85 units.
  wall(-382,-148,64,36,42,'console');wall(-379,268,58,80,18,'console');wall(-37,-732,74,44,10,'console');wall(300,-559,60,38,29,'console');
  wall(276,-175,18,20,58,'console');wall(406,-175,18,20,58,'console');
  for(const x of[-178,178]){wall(x-51,-819,102,34,35,'bridge-bank');wall(x-15,-755,30,32,46,'crew-chair');}
  wall(-495,-38,92,42,31,'equipment-bench');wall(-434,-500,27,68,68,'locker-bank');
  wall(464,200,31,96,78,'engine-bank');wall(230,-675,52,38,24,'lounge-table');
  props.push({x:445,y:190,hp:2,type:'car',color:.6,shipCargo:true,heavy:true});
 };
 collide=function(x,y,r=15){if(active()&&!contains(x,y,r))return true;return priorCollide(x,y,r);};
 move=function(o,dx,dy){
  if(!active())return priorMove(o,dx,dy);
  const count=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/7)),sx=dx/count,sy=dy/count;
  for(let n=0;n<count;n++){
   if(contains(o.x+sx,o.y,17))priorMove(o,sx,0);
   if(contains(o.x,o.y+sy,17))priorMove(o,0,sy);
  }
 };
 districtAt=function(x,y){return active()?roomAt(x,y).name:priorDistrict(x,y);};
 const priorClearPath=WC.movement.clearPathAt;
 if(priorClearPath)WC.movement.clearPathAt=function(x,y,foot,r=17){return (!active()||contains(x,y,r))&&priorClearPath(x,y,foot,r);};
 // Cross-walls and overhead frames are one structural language. A section
 // behind the hero can fill the lower view even when the little hero aperture
 // is clear. Select real structure slabs; the world mesh remains cached.
 function foregroundCutaway(viewEye){
  if(!active()||!viewEye||![viewEye[0],viewEye[1],viewEye[2]].every(Number.isFinite))return null;
  const dz=viewEye[2]-p.y;if(dz<=1)return null;
  const foot=p.jumpHeight||0,candidates=[];
  const sections=buildings.filter(b=>b.shipPart==='bulkhead').map(b=>({xmin:b.x-4,zmin:b.y-4,xmax:b.x+b.w+4,zmax:b.y+b.d+4,height:b.h}));
  for(const frame of [...doors,...corridorFrames]){const half=frame.width/2+13;sections.push(frame.axis==='x'?{xmin:frame.x-half,zmin:frame.y-17,xmax:frame.x+half,zmax:frame.y+17,height:123.5}:{xmin:frame.x-17,zmin:frame.y-half,xmax:frame.x+17,zmax:frame.y+half,height:123.5});}
  // The camera sits only one unit above the spine soffits. Their nearby side
  // face can occupy half the screen while missing the exact center ray. Use
  // a two-hero-radius camera corridor to select the entire overhead section;
  // the returned clipping bounds remain the actual structure, not this margin.
  for(const s of spineSoffits)sections.push({xmin:s.x-s.w/2-4,zmin:s.z-s.d/2-4,xmax:s.x+s.w/2+4,zmax:s.z+s.d/2+4,height:s.y+s.h,cameraMargin:34});
  for(const section of sections){
   // Intersect the actual horizontal camera segment with both slab axes.
   // Lateral follow-camera lag can cross a long side wall off its midpoint.
   // This also handles the camera being partly inside a thick door header.
   let near=2/dz,far=1-2/dz;
   const margin=section.cameraMargin||0;
   for(const [origin,delta,low,high] of [[p.x,viewEye[0]-p.x,section.xmin-margin,section.xmax+margin],[p.y,dz,section.zmin,section.zmax]]){
    if(Math.abs(delta)<.00001){if(origin<low||origin>high){far=-1;break;}}
    else{let a=(low-origin)/delta,b=(high-origin)/delta;if(a>b){const swap=a;a=b;b=swap;}near=Math.max(near,a);far=Math.min(far,b);}
   }
   if(far<=near)continue;const t=(near+far)/2;
   const groundRay=foot+(viewEye[1]-foot)*t;if(section.height<groundRay-24)continue;
   candidates.push(section);
  }
  if(!candidates.length)return null;
  // The bridge has two consecutive frames within the follow-camera distance.
  // Both can intersect the view at once; their bounded rear assembly must clear
  // together. Only tagged structure within this rectangle is affected, so
  // furnishings stay fully drawn. Clamp the rear cut to the hero plane so a
  // long side wall or combined bounds cannot erase structure ahead of the hero.
  return [Math.min(...candidates.map(s=>s.xmin)),Math.max(p.y+2,Math.min(...candidates.map(s=>s.zmin))),Math.max(...candidates.map(s=>s.xmax)),Math.max(...candidates.map(s=>s.zmax))];
 }
 // Convex clipping keeps decorative floor panels inside the actual ship footprint.
 function clipped(poly){
  let output=poly;
  for(let i=0;i<hull.length&&output.length;i++){
   const a=hull[i],b=hull[(i+1)%hull.length],d=[b[0]-a[0],b[1]-a[1]],cross=q=>orientation*(d[0]*(q[1]-a[1])-d[1]*(q[0]-a[0]));
   const input=output;output=[];
   for(let j=0;j<input.length;j++){
    const p0=input[j],p1=input[(j+1)%input.length],s0=cross(p0),s1=cross(p1);
    if(s0>=0)output.push(p0);
    if((s0<0)!==(s1<0)){const t=s0/(s0-s1);output.push([p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t]);}
   }
  }
  return output;
 }
 function outline(x,z,w,d,c=14){const X=w/2,Z=d/2,cx=Math.min(c,X*.4),cz=Math.min(c,Z*.4);return[[x-X+cx,z-Z],[x+X-cx,z-Z],[x+X,z-Z+cz],[x+X,z+Z-cz],[x+X-cx,z+Z],[x-X+cx,z+Z],[x-X,z+Z-cz],[x-X,z-Z+cz]];}
 function surface(points,y,color,glow=0){if(points.length<3)return;const c=points.reduce((s,p)=>[s[0]+p[0]/points.length,s[1]+p[1]/points.length],[0,0]);for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];tri([c[0],y,c[1]],[a[0],y,a[1]],[b[0],y,b[1]],color,glow,[0,1,0]);}}
 function border(points,y,width,color,glow=0){for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];limb([a[0],y,a[1]],[b[0],y,b[1]],width,width,color,glow,4);}}
 function bevelBox(x,y,z,w,h,d,col,c=9){
  const edge=Math.min(4.5,w*.24,d*.24),lower=outline(x,z,w,d,c),upper=outline(x,z,w-edge*.65,d-edge*.65,c),top=outline(x,z,w-edge*2,d-edge*2,c*.8);
  for(let i=0;i<8;i++){const j=(i+1)%8;quad([lower[i][0],y,lower[i][1]],[lower[j][0],y,lower[j][1]],[upper[j][0],y+h-3,upper[j][1]],[upper[i][0],y+h-3,upper[i][1]],col);quad([upper[i][0],y+h-3,upper[i][1]],[upper[j][0],y+h-3,upper[j][1]],[top[j][0],y+h,top[j][1]],[top[i][0],y+h,top[i][1]],tint(col,1.24));}
  surface(top,y+h,tint(col,1.1));
 }
 function strip(a,b,width,color,y=1.7,g=.25){const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1,n=[-d[1]/l*width/2,d[0]/l*width/2];surface(clipped([[a[0]-n[0],a[1]-n[1]],[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]]]),y,color,g);}
 // Thick chamfered frames borrow the readable modular language of LEGO ship corridors.
 // The center opening is preserved; this replaces the previous thin playground-like pipes.
 function arch(door){
  const firstVertex=verts.length;
  const P=(t,h,d=0)=>door.axis==='x'?[door.x+t,h,door.y+d]:[door.x+d,h,door.y+t];
  function beam(a,b,width,depth,col,glow=0){
   const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/len*width/2,(b[0]-a[0])/len*width/2];
   const q=[P(a[0]+n[0],a[1]+n[1],-depth/2),P(b[0]+n[0],b[1]+n[1],-depth/2),P(b[0]-n[0],b[1]-n[1],-depth/2),P(a[0]-n[0],a[1]-n[1],-depth/2)];
   const r=[P(a[0]+n[0],a[1]+n[1],depth/2),P(b[0]+n[0],b[1]+n[1],depth/2),P(b[0]-n[0],b[1]-n[1],depth/2),P(a[0]-n[0],a[1]-n[1],depth/2)];
   quad(...q,col,glow);quad(r[3],r[2],r[1],r[0],col,glow);for(let i=0;i<4;i++)quad(q[i],r[i],r[(i+1)%4],q[(i+1)%4],tint(col,.83),glow);
  }
  const W=door.width/2,paths=[[[-W,2],[-W,88]],[[-W,88],[-W+22,112]],[[-W+22,112],[W-22,112]],[[W-22,112],[W,88]],[[W,88],[W,2]]];
  for(const [a,b]of paths){beam(a,b,23,24,'#26333f');beam(a,b,17,29,'#b9bcb5');beam(a,b,6,30,'#d8d9ce');}
  for(const sign of[-1,1]){
   beam([sign*(W-7),14],[sign*(W-7),62],2.6,31,door.color,.45);
   beam([sign*W,9],[sign*W,22],20,32,'#5a6469');
  }
  beam([-W+32,112],[W-32,112],4,31,'#f2d49d',.38);
  const a=door.axis==='x'?[door.x-W+12,door.y]:[door.x,door.y-W+12],b=door.axis==='x'?[door.x+W-12,door.y]:[door.x,door.y+W-12];
  strip(a,b,8,'#111c26',1.5,0);strip(a,b,2,door.color,1.8,.25);
  for(const side of[-1,1]){const q=P(side*W,10.5);box(q[0],q[1],q[2],door.axis==='x'?24:34,1,door.axis==='x'?34:24,'#697b7d');}
  // Same marker as solid bulkheads: the existing static-only section shader
  // can remove the complete rear frame instead of punching an ellipse into it.
  for(let at=firstVertex+9;at<verts.length;at+=10)verts[at]=-2-verts[at];
 }
 function screen(x,y,z,w,h,c='#64bed0',ang=0){
  // Recessed screens have dark glass, short status bars and unmistakable warm/cool controls.
  box(x,y,z,w+5,h+5,4,'#101f2b',0,ang);box(x,y+2,z+Math.cos(ang)*2.3,w,h,1,c,.34,ang);
  const cs=Math.cos(ang),sn=Math.sin(ang);for(let k=0;k<3;k++){const q=-w*.32+k*w*.29;box(x+q*cs+2.9*sn,y+5,z-q*sn+2.9*cs,w*.18,1.3,1,k===2?'#edbe73':'#b5e1db',.6,ang);}
 }
 function bridgeBank(x,z,side){
  bevelBox(x,1,z,102,20,34,'#545e63',9);bevelBox(x,21,z-6,96,14,24,'#b5b8ad',7);
  for(const dx of[-29,0,29])screen(x+dx,27,z+7,23,12,dx===0?'#dca557':'#548d9d');
  box(x,20,z+17.5,80,2.2,1.4,'#e4bb75',.25);
  for(const dx of[-32,-16,0,16,32])box(x+dx,36,z-2,5,1.2,3,'#172a37');
 }
 function chair(x,z,c='#a76b40',ang=0){
  box(x,1,z,23,4,26,'#1b2832',0,ang);limb([x,5,z],[x,20,z],3.2,3.2,'#8a9394',0,6);
  box(x,19,z,29,7,30,c,0,ang);const cs=Math.cos(ang),sn=Math.sin(ang);
  box(x-12*sn,25,z-12*cs,27,25,7,'#3d4850',0,ang);box(x-8*sn,28,z-8*cs,20,18,4,c,0,ang);
  for(const side of[-1,1])box(x+side*17*cs,24,z-side*17*sn,4,8,25,'#909892',0,ang);
 }
 function crew(x,z,coat='#c3b7a3',skin='#b48161',ang=0,seated=false){
  // Small background crew are static ship scenery, with clear silhouettes rather than floating markers.
  const lift=seated?7:0,cs=Math.cos(ang),sn=Math.sin(ang),P=(a,y,c)=>[x+a*cs+c*sn,y+lift,z-a*sn+c*cs];
  const joint=(a,b,r1,r2,col)=>limb(P(...a),P(...b),r1,r2,col,0,5);
  for(const q of[-1,1]){joint([q*4,2,0],[q*4,20,seated?7:0],3,3.3,'#273746');joint([q*4,20,seated?7:0],[q*4,30,0],3.3,4,'#273746');}
  limb(P(0,29,0),P(0,49,0),8,10,coat,0,7);ellipsoid(P(0,59,0),[6,8,6],skin,0,ang,4,7);ellipsoid(P(0,64,-1),[6.3,3.7,6.3],'#303235',0,ang,3,6);
  for(const q of[-1,1]){joint([q*9,46,0],[q*12,35,6],3.5,2.8,coat);joint([q*12,35,6],[q*9,32,13],2.8,2,skin);}
  box(x,39+lift,z+7,3,5,1,'#dca95a',.12,ang);
 }
 function bulkhead(b){
  const firstVertex=verts.length;
  const across=b.w>b.d,x=b.x+b.w/2,z=b.y+b.d/2,length=across?b.w:b.d;
  const tall=b.h;
  bevelBox(x,0,z,b.w,tall,b.d,'#263540',5);
  // Long modular panel banks; repeated tiny mesh detail is deliberately avoided.
  const count=Math.max(1,Math.round(length/72)),span=length/count;
  for(let i=0;i<count;i++){
   const q=-length/2+span*(i+.5),px=x+(across?q:0),pz=z+(across?0:q);
   bevelBox(px,15,pz,across?span-5:b.w+3,tall-28,across?b.d+3:span-5,'#aeb5b2',5);
   for(const side of[-1,1]){
    const X=px+(across?0:side*(b.w/2+2.4)),Z=pz+(across?side*(b.d/2+2.4):0);
    box(X,23,Z,across?span*.55:1.2,5,across?1.2:span*.55,'#35434c');
    box(X,tall-27,Z,across?span*.67:1.3,2.5,across?1.3:span*.67,'#d6b779',.18);
    if(i%2===0)box(X,37,Z,across?14:1.4,17,across?1.4:14,'#526875');
   }
  }
  box(x,7,z,b.w+1.5,7,b.d+1.5,'#111e29');box(x,tall-8,z,b.w+2,5,b.d+2,'#d4d6cb');
  // This shallow cap is hidden inside the complete wall; once the upper section
  // is cut away it leaves a clean, designed cross-section instead of a hole.
  box(x,10.5,z,b.w+3,1,b.d+3,'#697b7d');
  // A negative glow tag identifies wall fragments without adding vertex data.
  // The shader decodes the original emissive value and never clips nearby props.
  for(let at=firstVertex+9;at<verts.length;at+=10)verts[at]=-2-verts[at];
 }
 function floorGrate(x,z,w,d){
  surface(outline(x,z,w,d,4),1.46,'#14202a');border(outline(x,z,w,d,4),1.5,.65,'#6c7475');
  const n=Math.max(2,Math.floor(w/8));for(let i=0;i<n;i++){const px=x-w/2+5+i*(w-10)/(n-1);strip([px,z-d/2+3],[px,z+d/2-3],2.2,'#424e55',1.54,0);}
 }
 function stationConsole(a){
  const c=roomAt(a.x,a.y).accent;
  if(a.action==='training'){
   disc(a.x,1.9,a.y,76,66,'#172c40',0,40);hoop(a.x,2.0,a.y,65,1.2,c,.35);
   for(const s of[-1,1]){bevelBox(a.x+s*65,1,a.y-35,18,58,20,'#39586d',6);box(a.x+s*65,45,a.y-24,10,9,1,c,.7);}
  }else if(a.action==='medical'){
   bevelBox(a.x,1,a.y+8,58,12,80,'#6a858b',12);bevelBox(a.x,13,a.y+8,48,5,65,'#9fbec1',10);box(a.x,18.5,a.y+30,36,1.2,2,c,.3);
  }else if(a.action==='roster'){
   bevelBox(a.x,1,a.y,65,10,36,'#707a7b',10);bevelBox(a.x,11,a.y-8,54,32,14,'#aab3a8',8);screen(a.x,24,a.y+.2,41,13,'#bc914f');
  }else if(a.action==='briefing'){
   // Keep every display surface below the camera cutaway's y=12 threshold.
   // A surface exactly on that threshold flickers as fragment interpolation crosses it.
   bevelBox(a.x,1,a.y,74,9,44,'#9ca89f',14);surface(outline(a.x,a.y,58,30,8),10.8,'#2d6c79',.35);
   for(let n=0;n<4;n++)strip([a.x-21+n*14,a.y-10],[a.x-21+n*14,a.y+10],1.1,'#a0dbe3',11.1,.55);
   // A flat illuminated route map replaces the view-blocking command orb.
   strip([a.x-18,a.y+5],[a.x,a.y-4],1.1,c,11.35,.5);strip([a.x,a.y-4],[a.x+18,a.y+3],1.1,c,11.35,.5);
   for(const [x,z] of[[-18,5],[0,-4],[18,3]])disc(a.x+x,11.6,a.y+z,2.2,2.2,c,.6,12);
  }else{
   bevelBox(a.x,1,a.y,60,8,38,'#465f70',12);bevelBox(a.x,9,a.y-12,50,20,14,'#65818f',7);box(a.x,21,a.y-3.8,36,7,1,c,.35);
  }
 }
 function shipShuttle(x,z){
  const body=[[x,z-62],[x-24,z-30],[x-28,z+40],[x-16,z+57],[x+16,z+57],[x+28,z+40],[x+24,z-30]];
  surface(body,17,'#78929f');for(let i=0;i<body.length;i++){const a=body[i],b=body[(i+1)%body.length];quad([a[0],7,a[1]],[b[0],7,b[1]],[b[0],17,b[1]],[a[0],17,a[1]],'#465e70');}
  for(const s of[-1,1]){surface([[x+s*20,z-15],[x+s*59,z+30],[x+s*54,z+46],[x+s*23,z+34]],12,'#506f80');limb([x+s*17,17,z+28],[x+s*17,17,z+62],8,6,'#273b4d',0,10);disc(x+s*17,17,z+63,5,5,'#77cfeb',.65,12);}
  quad([x-14,19,z-23],[x+14,19,z-23],[x+9,31,z+4],[x-9,31,z+4],'#1d4962',.1);
  quad([x-9,31,z+4],[x+9,31,z+4],[x+14,19,z+28],[x-14,19,z+28],'#7294a6');
  for(const s of[-1,1])limb([x+s*19,4,z-20],[x+s*19,13,z-20],2,2,'#8fa2ad');
 }
 function engineering(){
  const x=375,z=325;disc(x,1.8,z,59,52,'#202c3b',0,36);hoop(x,2,z,53,1.6,'#c79768',.2);
  // Separate collars leave the luminous reaction chamber visible between the braces.
  limb([x,6,z],[x,17,z],22,21,'#223c52',0,16);limb([x,72,z],[x,82,z],18,17,'#223c52',0,16);
  limb([x,15,z],[x,75,z],13,13,'#78cae0',.6,16);
  for(const y of[10,32,56,80]){hoop(x,y,z,25,2.1,'#839ba9',.1);}
  for(let i=0;i<4;i++){const a=i*Math.PI/2;limb([x+26*Math.cos(a),8,z+26*Math.sin(a)],[x+22*Math.cos(a),83,z+22*Math.sin(a)],3,2.4,'#b3926b',0,6);}
  for(const dz of[-77,77]){bevelBox(x-15,1,z+dz,85,19,25,'#3b5062',8);box(x-15,20,z+dz,59,1,13,'#4e8194',.3);}
 }
 function floorDetails(){
  surface(hull,-6,'#101a24');border(hull,-7,5,'#273844');surface(hull,.2,'#1f2a35');
  for(const room of rooms){const poly=clipped(outline(room.cx,room.cy,room.w-13,room.d-12,38));surface(poly,.6,room.color);border(poly,.85,1.3,'#121e28');}
  // A narrow dark deck and edge grates give the concourse human scale and clear material contrast.
  surface(outline(0,25,194,1050,23),.95,'#1b2834');border(outline(0,25,194,1050,23),1.1,1.2,'#657171');
  for(let z=-430;z<450;z+=75){
   strip([-91,z],[91,z],1.2,'#687173',1.25,0);
   for(const side of[-1,1]){floorGrate(side*121,z+22,24,47);strip([side*91,z+8],[side*91,z+51],3.4,'#d1c6a2',1.35,.1);}
  }
  for(const room of rooms.filter(a=>!['concourse','bridge','hangar'].includes(a.id))){
   const inset=clipped(outline(room.cx,room.cy,room.w-64,room.d-54,28));surface(inset,1.05,room.id==='quarters'?'#373744':room.id==='medical'?'#50605f':'#2c3943');border(inset,1.15,.7,'#69787b');
   for(let j=-1;j<=1;j++)strip([room.cx-room.w*.34,room.cy+j*60],[room.cx+room.w*.34,room.cy+j*60],1,'#1e2a34',1.2,0);
   const z=room.cy+room.d*.32;strip([room.cx-60,z],[room.cx+60,z],6,room.accent,1.4,0);
  }
  surface(clipped(outline(0,-690,430,250,55)),1.2,'#414b51');border(outline(0,-690,430,250,55),1.4,2.1,'#c0b99e',.05);
  for(const side of[-1,1]){floorGrate(side*105,-680,34,122);strip([side*83,-795],[side*83,-592],2.2,'#8c9d9d',1.5,0);}
  for(const g of portals){surface(outline(g.x,g.y,112,90,21),1.2,'#172733');border(outline(g.x,g.y,107,85,21),1.3,1.3,'#b38f53');for(const side of[-1,1])for(let i=0;i<3;i++)strip([g.x+side*54,g.y-24+i*18],[g.x+side*47,g.y-18+i*18],4,'#dab05b',1.5,0);}
  for(const [x,z,w,d]of[[-350,-130,78,53],[-460,-162,51,129],[-446,297,62,106],[375,325,126,118],[-376,-615,58,102],[-231,-615,58,102],[-178,-802,113,45],[178,-802,113,45],[-410,493,100,143],[410,493,100,143]])surface(clipped(outline(x,z,w,d,14)),1.7,'#17232e');
 }
 function spaceView(){
  if(typeof wcDrawShipSky==='function'){wcDrawShipSky();return;}
  // Exterior geometry exists beyond the hull, never as walkable ground.
  for(let i=0;i<160;i++){const x=Math.sin(i*127.1)*1700,z=-1100-Math.abs(Math.cos(i*73.7))*800,y=50+(i*97%580);box(x,y,z,1.5,1.5,1.5,i%7?'#c1d8ec':'#82c9e8',.9);}
  ellipsoid([300,175,-1470],[230,230,230],'#365a89',.13,0,16,28);ellipsoid([300,210,-1485],[221,170,211],'#6192ac',.07,0,12,24);
  for(const s of[-1,1])for(let i=0;i<3;i++){const x=s*(900+i*125);box(x,90+i*40,-260+i*170,2,2,2,'#bfd9ee',.8);}
 }
 function shipMesh(){
  floorDetails();spaceView();
  // Hull cladding and shallow overhead housings create an interior silhouette.
  // The central follow-camera opening stays clear; each outer segment has real layered depth.
  for(let i=0;i<hull.length;i++){
   const a=hull[i],b=hull[(i+1)%hull.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz*orientation,nz=ux*orientation;
   const front=(a[1]+b[1])/2<-500,back=(a[1]+b[1])/2>550,h=front?32:back?42:112,P=(t,y,off=0)=>[a[0]+ux*t+nx*off,y,a[1]+uz*t+nz*off];
   quad(P(0,-8),P(L,-8),P(L,h),P(0,h),'#26323b');quad(P(L,0,12),P(0,0,12),P(0,h,12),P(L,h,12),'#4d5b60');
   quad(P(0,h),P(L,h),P(L,h,12),P(0,h,12),'#c4c6b9');
   const count=Math.max(1,Math.ceil(L/100));
   for(let k=0;k<count;k++){
    const lo=k*L/count+5,hi=(k+1)*L/count-5;
    quad(P(hi,14,12.5),P(lo,14,12.5),P(lo,h-10,12.5),P(hi,h-10,12.5),front?'#b5bcb6':'#b6bdb5');
    quad(P(hi,9,13.2),P(lo,9,13.2),P(lo,13,13.2),P(hi,13,13.2),'#d6ab61',.15);
    if(!front&&!back){
     const mid=(lo+hi)/2;quad(P(mid+16,35,13.3),P(mid-16,35,13.3),P(mid-16,63,13.3),P(mid+16,63,13.3),'#30454f');
     quad(P(hi-11,86,13.3),P(lo+11,86,13.3),P(lo+11,91,13.3),P(hi-11,91,13.3),'#e6dbb9',.27);
    }
   }
   if(!back){
    const roofIn=front?32:64,roofY=front?139:142,shellY=front?139:h;
    quad(P(0,shellY),P(L,shellY),P(L,roofY,roofIn),P(0,roofY,roofIn),'#7d898b');
    quad(P(0,roofY,roofIn),P(L,roofY,roofIn),P(L,roofY,roofIn+28),P(0,roofY,roofIn+28),'#394750');
    limb(P(0,roofY-2,roofIn+23),P(L,roofY-2,roofIn+23),2,2,'#e9d6ae',.35,4);
   }
   if(front){
    // Tall framed glass remains open to the original space vista; no flat blue wall behind the bridge.
    limb(P(0,h,10),P(0,139,32),4.8,4.4,'#c4c7bb',0,6);limb(P(0,139,32),P(L,139,32),5.1,5.1,'#bac2ba',0,6);
    limb(P(0,h+5,13),P(L,h+5,13),2.2,2.2,'#72b9cc',.2,4);
   }
  }
  for(const b of buildings)if(b.shipPart==='bulkhead')bulkhead(b);
  for(const d of doors)arch(d);
  // Keep the ceiling ahead intact, but let the cached structural cut remove
  // the full rear soffit when the follow camera passes underneath at a door.
  for(const s of spineSoffits){
   const firstVertex=verts.length,side=s.side;
   bevelBox(s.x,s.y,s.z,s.w,s.h,s.d,'#485760',8);box(side*112,120,-8,8,2,862,'#e3d6af',.28);
   for(const z of[-355,-130,95,320]){box(side*132,104,z,29,17,18,'#8f9d99');box(side*111,110,z,4,6,10,'#75bdcc',.3);}
   for(let at=firstVertex+9;at<verts.length;at+=10)verts[at]=-2-verts[at];
  }
  for(const frame of corridorFrames)arch(frame);
  for(const a of hubSites)stationConsole(a);
  // Bridge: staffed console banks give the panoramic room a command-deck focal point.
  for(const x of[-178,178]){bridgeBank(x,-802);chair(x,-739,'#9a673e',Math.PI);crew(x,-739,'#b5b7a8',x<0?'#bc8c66':'#855c48',Math.PI,true);}
  for(const side of[-1,1]){bevelBox(side*255,1,-702,25,41,85,'#606c6d',7);screen(side*255,40,-677,17,14,'#6bb5c3');}
  // Quarters: layered sleeping pods, personal lockers and a warm fabric stripe.
  for(const x of[-376,-231]){
   bevelBox(x,1,-615,48,12,90,'#58626a',10);bevelBox(x,13,-615,39,6,76,'#b9b8a5',10);bevelBox(x,19,-641,35,5,17,'#e0d7bd',7);
   box(x,19.2,-604,39,1.5,42,x<-300?'#9b6952':'#567585');bevelBox(x,0,-666,55,66,13,'#8f9c99',7);screen(x,34,-657,25,12,'#bc9368');
   box(x,70,-623,56,10,103,'#5e6c71');box(x,69,-619,35,1.5,61,'#e1c99b',.25);
  }
  bevelBox(-421,1,-466,27,66,68,'#a7afa7',5);for(const z of[-488,-466,-444]){box(-405.8,9,z,1.5,49,19,'#344650');box(-404.5,36,z+4,2,8,2,'#c7ba8f');}
  // Armory: dense equipment silhouettes, a real workbench and amber tool cabinets.
  bevelBox(-460,0,-162,42,66,118,'#7b8586',9);box(-436.9,10,-162,1.8,50,103,'#1d2c38');
  for(let n=0;n<4;n++){const z=-203+n*26;limb([-435.7,19,z],[-435.7,52,z+8],2.2,1.5,'#bac1b8',0,6);box(-434.4,36,z+2,2.5,6,15,'#c58c45');}
  bevelBox(-449,1,-17,92,25,42,'#a17843',7);box(-449,26,-17,96,5,46,'#9ca6a1');for(const x of[-478,-449,-420]){bevelBox(x,31,-22,20,10,18,'#253d4a',4);box(x,42,-22,14,1,10,'#b6c8c0');}
  crew(-430,-190,'#a68753','#9d6c4f',-Math.PI/2);
  // Medical: an articulated scanner, wall vitals and a service trolley.
  bevelBox(-446,0,297,48,12,94,'#96ada8',12);bevelBox(-446,12,297,39,6,81,'#c8d4c5',10);box(-446,19,304,38,1.3,44,'#557d78');
  bevelBox(-446,0,246,53,65,13,'#b9c2b7',7);screen(-446,36,254,33,16,'#73b9a4');
  for(const side of[-1,1])limb([-446+side*30,5,282],[-446+side*30,53,282],3,3,'#6e8b8d',0,5);limb([-476,53,282],[-416,53,282],4,4,'#b7c8bc',0,6);
  bevelBox(-468,0,380,43,28,26,'#899f9a',6);box(-468,29,380,47,3,30,'#c8d3c4');screen(-468,32,377,20,11,'#78bea4');
  // Lounge: warm upholstery, a low table and personal clutter instead of bare platforms.
  for(const x of[278,390]){bevelBox(x,0,-620,75,12,40,'#574e48',12);bevelBox(x,12,-620,67,9,33,'#b88b4e',10);bevelBox(x,21,-634,69,19,9,'#c9a361',7);for(const side of[-1,1])bevelBox(x+side*33,12,-619,8,16,36,'#8d6c43',3);}
  bevelBox(256,0,-656,52,24,38,'#46555e',8);box(256,25,-656,56,3,42,'#adada0');bevelBox(244,28,-656,13,4,17,'#5c7d91',2);limb([268,28,-653],[268,35,-653],3,3,'#d1b177',0,6);
  for(const x of[275,385])screen(x,49,-694,39,18,'#4c8798');
  // Holodeck: recessed emitters, target plinths and surrounding calibration consoles.
  for(const x of[246,450]){bevelBox(x,0,-232,28,58,31,'#7b9090',6);screen(x,32,-214,19,14,'#60c7cf');}
  for(const z of[-270,-40]){floorGrate(350,z,130,25);strip([285,z-20],[415,z-20],2.5,'#5aafbd',1.7,.18);}
  engineering();
  bevelBox(479,1,248,31,77,96,'#778082',6);for(const z of[217,248,279]){limb([459,17,z],[459,64,z],4.5,4.5,'#a6b0ab',0,8);box(455,42,z,2,15,8,'#c88c47');}screen(458,55,300,21,14,'#df9a4e');
  crew(455,271,'#bb8751','#93664a',Math.PI/2);
  // Hangar: two parked shuttles, landing markings and substantial deployment gantries.
  shipShuttle(-410,493);shipShuttle(410,493);
  for(const side of[-1,1]){floorGrate(side*400,670,67,108);bevelBox(side*424,1,720,48,35,37,'#a67e41',5);box(side*424,10,740,33,4,1,'#223743');}
  for(const g of portals){for(const side of[-1,1]){bevelBox(g.x+side*39,0,g.y,15,52,24,'#a7b1a9',5);box(g.x+side*39,8,g.y+13,11,9,2,'#536872');}bevelBox(g.x,52,g.y,96,12,25,'#4d626b',6);}
 }
 stationMesh=function(){if(active())shipMesh();else priorStationMesh();};
 const priorConsoles=wcDrawHubConsoles;
 wcDrawHubConsoles=function(){if(!active())return priorConsoles();for(const a of hubSites){if(distance(p,a)<150){const done=hubClaims.includes(a.id);hoop(a.x,1.9,a.y,43,.7,done?'#6c9295':roomAt(a.x,a.y).accent,.18);}}};
 const priorGate=gateMesh;
 gateMesh=function(g){if(!active())return priorGate(g);const open=g.i<save.unlocked,c=open?missions[g.i].color:'#4d5968';box(g.x,48.4,g.y+10.4,61,4,1,c,open?.65:.08);for(const s of[-1,1])box(g.x+s*39,10,g.y+11.2,2,26,1,c,open?.45:.04);if(open){strip([g.x-25,g.y+25],[g.x+25,g.y+25],1.2,c,2,.45);}};
 const priorProp=propMesh;
 propMesh=function(a){if(!active()||!a.shipCargo)return priorProp(a);if(a.hp<=0)return;bevelBox(a.x,0,a.y,46,24,30,'#596475',6);for(const s of[-1,1])box(a.x+s*15,1,a.y,3,25,31,'#c89862');};
 const api={active,contains,roomAt,foregroundCutaway,cameraPoints:()=>JSON.parse(JSON.stringify(cameraViews)),snapshot:()=>({active:active(),hull:hull.map(a=>a.slice()),bounds:980,spawn:{...stationPlan.spawn},rooms:rooms.map(a=>({...a,bounds:{x:a.cx-a.w/2,y:a.cy-a.d/2,w:a.w,d:a.d},waypoints:a.waypoints.map(p=>p.slice())})),doors:doors.map(a=>({...a})),stations:hubSites.map(a=>({...a})),portals:portals.map(a=>({...a})),routeWaypoints:[[0,60],[0,-180],[0,-490],[0,-660],[-230,-170],[-280,-130],[-310,-350],[-310,-560],[230,-170],[350,-130],[310,-350],[330,-595],[0,270],[-230,270],[-280,300],[230,270],[280,340],[0,475],[0,630],[0,755]]})};
 return api;
})();
