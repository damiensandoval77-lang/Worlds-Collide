/* Zenith: a connected ship interior. Existing station IDs, claims, actions and chapter gates remain canonical. */
WC.spaceship=(()=>{
 'use strict';
 const hull=[[0,-960],[-220,-900],[-350,-760],[-480,-520],[-550,-160],[-550,300],[-480,600],[-350,810],[350,810],[480,600],[550,300],[550,-160],[480,-520],[350,-760],[220,-900]];
 const polygonArea=points=>points.reduce((s,a,i)=>{const b=points[(i+1)%points.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
 const orientation=Math.sign(polygonArea(hull));
 const rooms=[
  {id:'bridge',name:'PANORAMIC BRIDGE',cx:0,cy:-700,w:580,d:320,color:'#405165',accent:'#8ddded',waypoints:[[0,-530],[0,-660]]},
  {id:'concourse',name:'CENTRAL CONCOURSE',cx:0,cy:20,w:290,d:850,color:'#334454',accent:'#73b4d1',waypoints:[[0,60],[0,-180],[0,280]]},
  {id:'armory',name:'PORT ARMORY',cx:-340,cy:-130,w:360,d:360,color:'#3d444e',accent:'#d6aa72',waypoints:[[-230,-170],[-280,-130]]},
  {id:'quarters',name:'HERO QUARTERS',cx:-305,cy:-560,w:260,d:300,color:'#494652',accent:'#bb99be',waypoints:[[-310,-350],[-310,-560]]},
  {id:'holodeck',name:'STARBOARD HOLODECK',cx:340,cy:-130,w:360,d:360,color:'#293d51',accent:'#74c7e5',waypoints:[[230,-170],[350,-130]]},
  {id:'observation',name:'OBSERVATION LOUNGE',cx:310,cy:-550,w:260,d:300,color:'#354451',accent:'#88bece',waypoints:[[310,-350],[330,-595]]},
  {id:'medical',name:'MEDICAL BAY',cx:-340,cy:300,w:360,d:270,color:'#40505a',accent:'#9bcfbd',waypoints:[[-230,270],[-280,300]]},
  {id:'engineering',name:'ENGINEERING',cx:340,cy:300,w:360,d:270,color:'#3e424b',accent:'#e0a362',waypoints:[[230,270],[280,340]]},
  {id:'hangar',name:'AFT DEPLOYMENT HANGAR',cx:0,cy:635,w:870,d:320,color:'#2b3544',accent:'#d3ae79',waypoints:[[0,475],[0,630],[0,755]]}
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
 const priorLayout=stationLayout,priorStationMesh=stationMesh,priorCollide=collide,priorMove=move,priorDistrict=districtAt;
 stationLayout=function(){
  area=980;buildings=[];shipWorld=buildings;props=[];collected=[];
  for(const a of hubSites)Object.assign(a,sites[a.id]);
  stationPlan.bounds=980;stationPlan.spawn={x:0,y:60};stationPlan.gates=gates.map(a=>a.slice());
  portals=gates.map(([x,y],i)=>({x,y,i}));
  function wall(x,y,w,d,h=60,tag='bulkhead'){buildings.push({x,y,w,d,h,c:.2,lit:0,stationWall:true,shipPart:tag});}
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
  wall(-482,-220,42,118,52,'weapon-rack');wall(-470,250,48,94,20,'medical-bed');
  wall(345,295,60,60,92,'reactor');wall(370,438,80,110,34,'shuttle');wall(-450,438,80,110,34,'shuttle');
  // Consoles occupy real space; each action remains usable from a clear approach within 85 units.
  wall(-382,-148,64,36,42,'console');wall(-379,268,58,80,18,'console');wall(-37,-732,74,44,10,'console');wall(300,-559,60,38,29,'console');
  wall(276,-175,18,20,58,'console');wall(406,-175,18,20,58,'console');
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
  const lower=outline(x,z,w,d,c),upper=outline(x,z,w-3,d-3,c),top=outline(x,z,w-9,d-9,c*.8);
  for(let i=0;i<8;i++){const j=(i+1)%8;quad([lower[i][0],y,lower[i][1]],[lower[j][0],y,lower[j][1]],[upper[j][0],y+h-3,upper[j][1]],[upper[i][0],y+h-3,upper[i][1]],col);quad([upper[i][0],y+h-3,upper[i][1]],[upper[j][0],y+h-3,upper[j][1]],[top[j][0],y+h,top[j][1]],[top[i][0],y+h,top[i][1]],tint(col,1.24));}
  surface(top,y+h,tint(col,1.1));
 }
 function strip(a,b,width,color,y=1.7,g=.25){const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d)||1,n=[-d[1]/l*width/2,d[0]/l*width/2];surface(clipped([[a[0]-n[0],a[1]-n[1]],[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]]]),y,color,g);}
 function arch(door){
  const P=(t,h)=>door.axis==='x'?[door.x+t,h,door.y]:[door.x,h,door.y+t];
  for(const s of[-1,1]){limb(P(s*door.width/2,1),P(s*door.width/2,62),5.5,4.5,'#63798b',0,6);limb(P(s*(door.width/2-4),9),P(s*(door.width/2-4),54),1.2,1.2,door.color,.5,4);}
  for(let i=0;i<10;i++){const a=i*Math.PI/10,b=(i+1)*Math.PI/10;limb(P(Math.cos(a)*door.width/2,62+Math.sin(a)*30),P(Math.cos(b)*door.width/2,62+Math.sin(b)*30),4.5,4.5,'#465f73',0,6);}
  const a=door.axis==='x'?[door.x-door.width/2,door.y]:[door.x,door.y-door.width/2],b=door.axis==='x'?[door.x+door.width/2,door.y]:[door.x,door.y+door.width/2];strip(a,b,5,door.color,1.8,.4);
 }
 function stationConsole(a){
  const c=roomAt(a.x,a.y).accent;
  if(a.action==='training'){
   disc(a.x,1.9,a.y,76,66,'#172c40',0,40);hoop(a.x,2.0,a.y,65,1.2,c,.35);
   for(const s of[-1,1]){bevelBox(a.x+s*65,1,a.y-35,18,58,20,'#39586d',6);box(a.x+s*65,45,a.y-24,10,9,1,c,.7);}
  }else if(a.action==='medical'){
   bevelBox(a.x,1,a.y+8,58,12,80,'#6a858b',12);bevelBox(a.x,13,a.y+8,48,5,65,'#9fbec1',10);box(a.x,18.5,a.y+30,36,1.2,2,c,.3);
  }else if(a.action==='roster'){
   bevelBox(a.x,1,a.y,65,10,36,'#4b5967',10);bevelBox(a.x,11,a.y-8,54,32,14,'#283c50',8);box(a.x,26,a.y+.2,41,13,1,c,.48);
  }else if(a.action==='briefing'){
   // Keep every display surface below the camera cutaway's y=12 threshold.
   // A surface exactly on that threshold flickers as fragment interpolation crosses it.
   bevelBox(a.x,1,a.y,74,9,44,'#536a7a',14);surface(outline(a.x,a.y,58,30,8),10.8,'#296b84',.35);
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
  surface(hull,-6,'#152431');border(hull,-7,5,'#263e52');surface(hull,.2,'#263444');
  for(const room of rooms){const poly=clipped(outline(room.cx,room.cy,room.w-16,room.d-15,44));surface(poly,.6,room.color);border(poly,.85,.7,'#172737');}
  // A continuous spine, with fine metallic seams instead of a giant tiled square.
  surface(outline(0,65,180,1160,38),.95,'#344657');
  for(const s of[-1,1]){strip([s*82,-500],[s*82,460],1.8,'#6d97ab',1.2,.2);for(let z=-430;z<440;z+=110)strip([s*8,z],[s*73,z],1.2,'#1e303f',1.25,0);}
  for(const r of rooms.filter(a=>!['concourse','bridge','hangar'].includes(a.id))){for(let j=-1;j<=1;j++)strip([r.cx-r.w*.35,r.cy+j*55],[r.cx+r.w*.35,r.cy+j*55],1,'#243643',1.0,0);}
  for(const room of rooms){if(room.id==='concourse')continue;const points=room.waypoints;for(let i=0;i<points.length-1;i++)strip(points[i],points[i+1],2,room.accent,1.5,.2);}
  surface(clipped(outline(0,-690,420,240,65)),1.2,'#495b6b');border(outline(0,-690,420,240,65),1.4,.8,'#91b7c4',.15);
  for(const g of portals){surface(outline(g.x,g.y,112,90,21),1.2,'#354654');border(outline(g.x,g.y,107,85,21),1.3,.6,'#6f7f8a');}
 }
 function spaceView(){
  // Exterior geometry exists beyond the hull, never as walkable ground.
  for(let i=0;i<160;i++){const x=Math.sin(i*127.1)*1700,z=-1100-Math.abs(Math.cos(i*73.7))*800,y=50+(i*97%580);box(x,y,z,1.5,1.5,1.5,i%7?'#c1d8ec':'#82c9e8',.9);}
  ellipsoid([300,175,-1470],[230,230,230],'#365a89',.13,0,16,28);ellipsoid([300,210,-1485],[221,170,211],'#6192ac',.07,0,12,24);
  for(const s of[-1,1])for(let i=0;i<3;i++){const x=s*(900+i*125);box(x,90+i*40,-260+i*170,2,2,2,'#bfd9ee',.8);}
 }
 function shipMesh(){
  floorDetails();spaceView();
  // The hull is a continuous chamfered form, with a tall panoramic window frame forward.
  for(let i=0;i<hull.length;i++){
   const a=hull[i],b=hull[(i+1)%hull.length],front=(a[1]+b[1])/2<-500,back=(a[1]+b[1])/2>550,h=front?20:back?24:44;
   const innerA=[a[0]*.974,a[1]*.986],innerB=[b[0]*.974,b[1]*.986];
   quad([a[0],-8,a[1]],[b[0],-8,b[1]],[b[0],h,b[1]],[a[0],h,a[1]],'#253a4b');
   quad([innerB[0],0,innerB[1]],[innerA[0],0,innerA[1]],[innerA[0],h,innerA[1]],[innerB[0],h,innerB[1]],'#314d62');
   quad([a[0],h,a[1]],[b[0],h,b[1]],[innerB[0],h,innerB[1]],[innerA[0],h,innerA[1]],'#7c95a4');
   limb([innerA[0],h-3,innerA[1]],[innerB[0],h-3,innerB[1]],.85,.85,'#76a9bf',.3,4);
   if(!front&&!back){
    // A cutaway canopy along the outer rooms reads as a ship shell while the central camera lane stays open.
    const roofA=[a[0]*.88,110,a[1]*.985],roofB=[b[0]*.88,110,b[1]*.985];
    quad([a[0],h,a[1]],[b[0],h,b[1]],roofB,roofA,'#1c2f43');
    limb(roofA,roofB,3.2,3.2,'#718d9f',0,6);
    limb([a[0],h,a[1]],roofA,3.4,2.8,'#59748b',0,6);
   }
   if(front){limb([a[0],h,a[1]],[a[0]*.955,130,a[1]*.977],3.2,2.2,'#607f95',0,7);limb([a[0]*.955,130,a[1]*.977],[b[0]*.955,130,b[1]*.977],3.0,3.0,'#6c8ba2',0,7);}
  }
  for(const b of buildings)if(b.shipPart==='bulkhead'){bevelBox(b.x+b.w/2,0,b.y+b.d/2,b.w,b.h,b.d,'#30485d',6);const x=b.x+b.w/2,z=b.y+b.d/2;if(b.w>b.d)box(x,b.h-12,z+.7,b.w-6,1.5,b.d+1,'#7f9faf',.22);else box(x+.7,b.h-12,z,b.w+1,1.5,b.d-6,'#7f9faf',.22);}
  for(const d of doors)arch(d);
  // Open ceiling ribs communicate the interior while leaving the follow camera unobstructed.
  for(const z of[-430,20,390])arch({x:0,y:z,width:284,axis:'x',color:'#7193a9'});
  for(const a of hubSites)stationConsole(a);
  for(const x of[-376,-231]){bevelBox(x,1,-615,48,12,90,'#536274',10);bevelBox(x,13,-615,39,5,76,'#82919d',10);bevelBox(x,18,-641,35,5,17,'#a1b0ba',7);box(x,32,-660,38,9,1,'#8f79a3',.2);}
  bevelBox(-460,0,-162,42,52,118,'#344459',9);for(let n=0;n<4;n++){const z=-203+n*26;limb([-459,16,z],[-459,44,z+8],1.8,1.2,'#a2b4be',0,6);box(-436,29,z,1,3,12,'#d1ab72',.3);}
  bevelBox(-446,0,297,48,12,94,'#6c858e',12);bevelBox(-446,12,297,39,5,81,'#adc4c9',10);box(-446,28,249,33,10,1,'#7cb8aa',.4);
  for(const x of[278,390]){bevelBox(x,0,-620,75,12,40,'#496474',12);bevelBox(x,12,-630,69,16,17,'#819ca8',8);}
  engineering();shipShuttle(-410,493);shipShuttle(410,493);
  for(const g of portals){for(const s of[-1,1])bevelBox(g.x+s*39,0,g.y,12,47,21,'#637a8c',4);bevelBox(g.x,47,g.y,89,9,20,'#405b71',5);}
 }
 stationMesh=function(){if(active())shipMesh();else priorStationMesh();};
 const priorConsoles=wcDrawHubConsoles;
 wcDrawHubConsoles=function(){if(!active())return priorConsoles();for(const a of hubSites){if(distance(p,a)<150){const done=hubClaims.includes(a.id);hoop(a.x,1.9,a.y,43,.7,done?'#6c9295':roomAt(a.x,a.y).accent,.18);}}};
 const priorGate=gateMesh;
 gateMesh=function(g){if(!active())return priorGate(g);const open=g.i<save.unlocked,c=open?missions[g.i].color:'#4d5968';box(g.x,48.4,g.y+10.4,61,4,1,c,open?.65:.08);for(const s of[-1,1])box(g.x+s*39,10,g.y+11.2,2,26,1,c,open?.45:.04);if(open){strip([g.x-25,g.y+25],[g.x+25,g.y+25],1.2,c,2,.45);}};
 const priorProp=propMesh;
 propMesh=function(a){if(!active()||!a.shipCargo)return priorProp(a);if(a.hp<=0)return;bevelBox(a.x,0,a.y,46,24,30,'#596475',6);for(const s of[-1,1])box(a.x+s*15,1,a.y,3,25,31,'#c89862');};
 const api={active,contains,roomAt,cameraPoints:()=>JSON.parse(JSON.stringify(cameraViews)),snapshot:()=>({active:active(),hull:hull.map(a=>a.slice()),bounds:980,spawn:{...stationPlan.spawn},rooms:rooms.map(a=>({...a,bounds:{x:a.cx-a.w/2,y:a.cy-a.d/2,w:a.w,d:a.d},waypoints:a.waypoints.map(p=>p.slice())})),doors:doors.map(a=>({...a})),stations:hubSites.map(a=>({...a})),portals:portals.map(a=>({...a})),routeWaypoints:[[0,60],[0,-180],[0,-490],[0,-660],[-230,-170],[-280,-130],[-310,-350],[-310,-560],[230,-170],[350,-130],[310,-350],[330,-595],[0,270],[-230,270],[-280,300],[230,270],[280,340],[0,475],[0,630],[0,755]]})};
 return api;
})();
