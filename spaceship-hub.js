/* Zenith Station: three enclosed, loop-connected decks. Canonical hero/save/station/gate identities are unchanged. */
WC.spaceship=(()=>{
 'use strict';
 const CEILING=320,WALL=16,deckKey='wcZenithDeckV1';
 const rectangle=(id,name,cx,cy,w,d,kind='room',accent='#c6ad7f')=>({id,name,cx,cy,w,d,kind,accent,bounds:{x:cx-w/2,y:cy-d/2,w,d},waypoints:[[cx,cy]]});
 const deckSpecs=[
  {id:'command',index:0,level:1,name:'COMMAND',label:'DECK 01 · COMMAND',accent:'#d9bc81',wall:'#b8bdb4',spawn:{x:0,y:60},zones:[
   rectangle('command-atrium','COMMAND COMMONS',0,0,600,460),
   rectangle('bridge-passage','BRIDGE PASSAGE',0,-340,280,420,'corridor'),
   rectangle('bridge','PANORAMIC BRIDGE',0,-690,760,400),
   rectangle('port-gallery','CREW GALLERY',-335,0,370,260,'corridor'),
   rectangle('quarters','CREW QUARTERS',-680,0,420,400,'room','#bd9899'),
   rectangle('crew-commons','CREW MESS & COMMONS',-350,185,340,220,'room','#bc9a78'),
   rectangle('lounge-passage','LOUNGE PASSAGE',315,0,330,260,'corridor'),
   rectangle('lounge-turn','OBSERVATION GALLERY',390,-190,260,380,'corridor'),
   rectangle('observation','OBSERVATION LOUNGE',610,-310,420,380,'room','#9dbfc5'),
   rectangle('aft-passage','COMMAND TRANSFER HALL',0,310,280,360,'corridor'),
   rectangle('command-lifts','COMMAND LIFT BANK',0,650,620,340)
  ]},
  {id:'operations',index:1,level:2,name:'OPERATIONS',label:'DECK 02 · OPERATIONS',accent:'#85c5cc',wall:'#a6b4af',spawn:{x:0,y:60},zones:[
   rectangle('operations-atrium','OPERATIONS COMMONS',0,0,620,460,'room','#d6b273'),
   rectangle('tactical-passage','TACTICAL PASSAGE',0,-340,280,420,'corridor'),
   rectangle('tactical','TACTICAL CONTROL',0,-690,560,340),
   rectangle('armory-passage','ARMORY HALL',-355,0,390,260,'corridor','#deb574'),
   rectangle('armory','PORT ARMORY',-730,0,460,440,'room','#deb574'),
   rectangle('east-passage','EAST TRANSFER HALL',330,0,340,260,'corridor'),
   rectangle('east-turn','HOLODECK JUNCTION',410,-180,260,360,'corridor'),
   rectangle('holo-passage','HOLODECK APPROACH',600,-270,220,260,'corridor'),
   rectangle('holodeck','STARBOARD HOLODECK',900,-270,460,420,'room','#74c8d8'),
   rectangle('medical-passage','MEDICAL TRANSFER HALL',0,320,280,380,'corridor'),
   rectangle('medical-link','MEDICAL APPROACH',-230,320,280,260,'corridor','#9ccdbb'),
   rectangle('medical','MEDICAL BAY',-620,320,560,400,'room','#9ccdbb'),
   rectangle('operations-mess','CREW GALLEY',230,250,300,280,'room','#d4b07e'),
   rectangle('operations-lifts','CENTRAL LIFT BANK',0,650,620,340)
  ]},
  {id:'engineering',index:2,level:3,name:'ENGINEERING',label:'DECK 03 · ENGINEERING',accent:'#e1a45c',wall:'#889b9b',spawn:{x:0,y:60},zones:[
   rectangle('engineering-junction','ENGINEERING COMMONS',0,40,620,420,'room','#dda364'),
   rectangle('maintenance-passage','PORT SERVICE HALL',-350,40,340,260,'corridor','#dda364'),
   rectangle('maintenance','MAINTENANCE BAY',-710,40,460,420,'room','#b7aa7d'),
   rectangle('reactor-passage','REACTOR ACCESS',350,40,340,260,'corridor','#dda364'),
   rectangle('engineering','REACTOR CHAMBER',730,40,520,470,'room','#e4a45b'),
   rectangle('hangar-passage','DEPLOYMENT TRANSFER HALL',0,-300,300,440,'corridor','#d6b378'),
   rectangle('service-alcove','DRONE SERVICE BAY',-240,-230,340,280,'room','#e0ab67'),
   rectangle('hangar','DEPLOYMENT HANGAR',0,-760,1100,560,'room','#dbb16e'),
   rectangle('engineering-aft','ENGINEERING LIFT HALL',0,320,280,320,'corridor','#dda364'),
   rectangle('engineering-lifts','ENGINEERING LIFT BANK',0,650,620,340)
  ]}
 ];
 // Preserve the exact v0.28 footprint for measured expansion reporting.
 const baselineAreas=Object.fromEntries(deckSpecs.map(d=>[d.id,buildPlan(d).floorArea]));
 const additions={
  command:[
   rectangle('conservatory','HYDROPONIC CONSERVATORY',-760,560,600,480,'room','#82b69b'),
   rectangle('stellar-lounge','STELLAR CARTOGRAPHY LOUNGE',790,330,560,480,'room','#a498d8'),
   rectangle('garden-promenade','GARDEN PROMENADE',-680,230,260,340,'corridor','#82b69b'),
   rectangle('garden-return','GARDEN RETURN GALLERY',-330,450,460,240,'corridor','#82b69b'),
   rectangle('stellar-promenade','STELLAR PROMENADE',610,-20,260,360,'corridor','#a498d8'),
   rectangle('stellar-return','STELLAR RETURN GALLERY',350,450,520,240,'corridor','#a498d8')
  ],
  operations:[
   rectangle('research-lab','XENOSCIENCE LABORATORY',800,420,640,420,'room','#81cbd1'),
   rectangle('crew-ready-room','CREW READY ROOM',-680,-450,520,380,'room','#d9a174'),
   rectangle('research-gallery','RESEARCH GALLERY',900,100,260,460,'corridor','#81cbd1'),
   rectangle('research-return','LABORATORY CROSSWALK',400,350,560,220,'corridor','#81cbd1'),
   rectangle('ready-room-approach','READY ROOM APPROACH',-690,-220,260,200,'corridor','#d9a174'),
   rectangle('briefing-gallery','TACTICAL BRIEFING GALLERY',-360,-610,440,220,'corridor','#d9a174')
  ],
  engineering:[
   rectangle('cargo-foundry','CARGO FOUNDRY',-760,600,620,500,'room','#d8a15d'),
   rectangle('sensor-workshop','SENSOR WORKSHOP',800,520,640,440,'room','#8dbccc'),
   rectangle('foundry-approach','FOUNDRY TRANSFER HALL',-710,300,260,300,'corridor','#d8a15d'),
   rectangle('foundry-return','FOUNDRY CROSSWALK',-330,450,460,240,'corridor','#d8a15d'),
   rectangle('sensor-approach','SENSOR ACCESS',730,280,260,220,'corridor','#8dbccc'),
   rectangle('sensor-return','SENSOR CROSSWALK',350,470,520,240,'corridor','#8dbccc')
  ]
 };
 for(const d of deckSpecs)for(const z of additions[d.id]){z.expanded=true;d.zones.push(z);}
 const expansionRooms=()=>deckSpecs.flatMap(d=>d.zones.filter(z=>z.expanded&&z.kind==='room').map(z=>({...z,deck:d.id,bounds:{...z.bounds},waypoints:z.waypoints.map(p=>p.slice())})));
 WC.shipDistrictArt?.configure(expansionRooms());
 for(const d of deckSpecs)for(const z of d.zones){
  if(z.id.endsWith('-lifts'))z.waypoints=[[0,505]];
  if(z.id==='observation')z.waypoints=[[620,-235]];
  if(z.id==='medical')z.waypoints=[[-540,370]];
  if(z.id==='engineering')z.waypoints=[[650,95]];
 }
 const canonicalStations={
  east:{name:'Armory · Heroes',deck:'operations',x:-740,y:-50},
  west:{name:'Holodeck · Training',deck:'operations',x:900,y:-270},
  south:{name:'Medical Bay',deck:'operations',x:-620,y:320},
  north:{name:'Bridge · Command',deck:'command',x:0,y:-760},
  observatory:{name:'Observation Lounge',deck:'command',x:610,y:-315}
 };
 const chapterGates=[[-285,-650],[-95,-650],[95,-650],[285,-650],[-285,-915],[-95,-915],[95,-915],[285,-915]];
 const liftLinks=[{id:'command-lift',x:-120,y:650,a:'command',b:'operations'},{id:'engineering-lift',x:120,y:650,a:'operations',b:'engineering'}];
 // Lift lobbies are open transfer spaces. Only room entries have portal frames;
 // a second frame directly outside the cabin creates a needless camera slot.
 const deckDoors={
  command:[{id:'bridge',x:0,y:-540,width:244,axis:'x'},{id:'quarters',x:-515,y:0,width:214,axis:'y'},{id:'observation',x:475,y:-270,width:234,axis:'y'},
   {id:'garden-entry',x:-680,y:350,width:244,axis:'x',color:'#82b69b'},{id:'garden-return',x:-470,y:450,width:214,axis:'y',color:'#82b69b'},
   {id:'stellar-entry',x:610,y:110,width:244,axis:'x',color:'#a498d8'},{id:'stellar-return',x:530,y:450,width:214,axis:'y',color:'#a498d8'}],
  operations:[{id:'tactical',x:0,y:-545,width:244,axis:'x'},{id:'armory',x:-545,y:0,width:214,axis:'y'},{id:'holodeck',x:705,y:-270,width:214,axis:'y'},{id:'medical',x:-365,y:320,width:214,axis:'y'},
   {id:'research-entry',x:900,y:230,width:244,axis:'x',color:'#81cbd1'},{id:'research-return',x:500,y:350,width:194,axis:'y',color:'#81cbd1'},
   {id:'ready-entry',x:-690,y:-280,width:244,axis:'x',color:'#d9a174'},{id:'ready-return',x:-440,y:-610,width:194,axis:'y',color:'#d9a174'}],
  engineering:[{id:'maintenance',x:-515,y:40,width:214,axis:'y'},{id:'reactor',x:515,y:40,width:214,axis:'y'},{id:'hangar',x:0,y:-515,width:244,axis:'x'},
   {id:'foundry-entry',x:-710,y:370,width:244,axis:'x',color:'#d8a15d'},{id:'foundry-return',x:-470,y:450,width:214,axis:'y',color:'#d8a15d'},
   {id:'sensor-entry',x:730,y:330,width:244,axis:'x',color:'#8dbccc'},{id:'sensor-return',x:500,y:470,width:214,axis:'y',color:'#8dbccc'}]
 };
 // Furnished pockets leave the cross-deck travel lanes open. Every substantial
 // object uses the same conservative bounds for movement and camera collision.
 const commonsFeatures={
  command:[
   ['commons-sofa','sofa',-225,-140,108,44,48,'#9c7654'],
   ['navigation-desk','console',225,-140,82,54,76,'#84b7c5'],
   ['commons-garden','planter',240,135,52,52,96,'#819b69'],
   ['mess-counter','counter',-445,245,90,40,64,'#b89d74'],
   ['mess-table','table',-350,245,66,42,32,'#a78b69'],
   ['mess-seat','sofa',-265,252,72,40,48,'#a1775f'],
   ['mess-garden','planter',-484,125,42,42,88,'#739781']
  ],
  operations:[
   ['dispatch-map','dispatch',-216,-130,116,82,88,'#75c6d1'],
   ['flight-terminal','console',225,-140,82,54,76,'#dea45e'],
   ['commons-garden','planter',260,82,48,48,92,'#81aa86'],
   ['galley-counter','galley',334,300,46,136,84,'#b9a27d'],
   ['galley-table','table',200,310,64,40,32,'#b99a74'],
   ['galley-seat','sofa',210,355,108,34,46,'#a87b58'],
   ['medical-supplies','supply',-402,447,52,80,66,'#96b7ad']
  ],
  engineering:[
   ['junction-pump','generator',-224,-104,82,64,104,'#a6b9b3'],
   ['systems-terminal','console',225,-105,90,62,76,'#d9a35e'],
   ['service-bench','workbench',-345,-280,62,112,62,'#b8a17a'],
   ['spare-components','supply',-116,-296,52,64,58,'#a68c63'],
   ['service-arm','repairarm',-270,-155,66,54,110,'#b6a178'],
   ['hangar-port-cargo','supply',-500,-800,62,100,82,'#a78c5f'],
   ['hangar-starboard-cargo','supply',500,-800,62,100,82,'#9caa9d']
  ]
 };
 const cameraViews={
  spawn:{deck:'operations',x:0,y:60,dx:0,dy:-1},briefing:{deck:'command',x:0,y:-690,dx:0,dy:-1},
  boundary:{deck:'engineering',x:950,y:140,dx:1,dy:0},armory:{deck:'operations',x:-730,y:40,dx:0,dy:-1},
  holodeck:{deck:'operations',x:900,y:-190,dx:0,dy:-1},engineering:{deck:'engineering',x:650,y:95,dx:1,dy:0},
  hangar:{deck:'engineering',x:0,y:-750,dx:0,dy:-1},'ceiling-launch':{deck:'engineering',x:780,y:-20,z:138,dx:0,dy:-1}
 };
 let currentId='operations';
 try{const saved=localStorage.getItem(deckKey);if(deckSpecs.some(d=>d.id===saved))currentId=saved;}catch(_){}
 let shipWorld=null,plan=null,rooms=[],doors=[],hull=[],orientation=1,cameraData=null,transit=null,revision=0;
 const plans=new Map(),active=()=>stage<0&&shipWorld===buildings&&!WC.movement.isTraining();
 const spec=()=>deckSpecs.find(d=>d.id===currentId);
 const deck=()=>{const d=spec();return {id:d.id,index:d.index,level:d.level,name:d.name,label:d.label};};
 const decks=()=>deckSpecs.map(d=>({id:d.id,index:d.index,level:d.level,name:d.name,label:d.label}));
 const stationActive=a=>!active()||canonicalStations[a.id]?.deck===currentId;
 const visibleStations=()=>hubSites.filter(a=>canonicalStations[a.id]?.deck===currentId);
 const lifts=()=>liftLinks.filter(l=>l.a===currentId||l.b===currentId).map(l=>{
  const to=l.a===currentId?l.b:l.a,target=deckSpecs.find(d=>d.id===to),direction=target.index<spec().index?'UP':'DOWN';
  return {...l,from:currentId,to,direction,destination:target.label,useRadius:64,approach:{x:l.x,y:l.y-105},arrival:{x:l.x,y:l.y-36}};
 });
 function segmentDistance(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);}
 function buildPlan(d){
  const rects=d.zones.map(z=>({...z.bounds})),xs=[...new Set(rects.flatMap(r=>[r.x,r.x+r.w]))].sort((a,b)=>a-b),zs=[...new Set(rects.flatMap(r=>[r.y,r.y+r.d]))].sort((a,b)=>a-b);
  const cells=[],occupied=new Set(),key=(i,j)=>i+','+j;
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
   const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;
   if(rects.some(r=>x>r.x&&x<r.x+r.w&&z>r.y&&z<r.y+r.d)){occupied.add(key(i,j));cells.push({i,j,x:xs[i],y:zs[j],w:xs[i+1]-xs[i],d:zs[j+1]-zs[j]});}
  }
  const raw=[];
  for(const c of cells){
   if(!occupied.has(key(c.i-1,c.j)))raw.push({axis:'z',line:c.x,start:c.y,end:c.y+c.d,normal:1});
   if(!occupied.has(key(c.i+1,c.j)))raw.push({axis:'z',line:c.x+c.w,start:c.y,end:c.y+c.d,normal:-1});
   if(!occupied.has(key(c.i,c.j-1)))raw.push({axis:'x',line:c.y,start:c.x,end:c.x+c.w,normal:1});
   if(!occupied.has(key(c.i,c.j+1)))raw.push({axis:'x',line:c.y+c.d,start:c.x,end:c.x+c.w,normal:-1});
  }
  const groups=new Map(),edges=[];
  for(const edge of raw){const k=[edge.axis,edge.line,edge.normal].join('|');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(edge);}
  for(const group of groups.values())for(const edge of group.sort((a,b)=>a.start-b.start)){
   const last=edges.at(-1);if(last&&last.axis===edge.axis&&last.line===edge.line&&last.normal===edge.normal&&Math.abs(last.end-edge.start)<.001)last.end=edge.end;else edges.push({...edge});
  }
  const bridge=d.zones.find(z=>z.id==='bridge'),lounge=d.zones.find(z=>z.id==='observation');
  edges.forEach((e,i)=>{e.id=d.id+'-wall-'+i;e.window=d.id==='command'&&((e.axis==='x'&&e.line===bridge.bounds.y)||(e.axis==='z'&&e.line===lounge.bounds.x+lounge.bounds.w));e.window=e.window||d.id==='command'&&e.axis==='z'&&(e.line===-1060||e.line===1070);e.a=e.axis==='x'?[e.start,e.line]:[e.line,e.start];e.b=e.axis==='x'?[e.end,e.line]:[e.line,e.end];});
  // Extract the exact non-convex boundary above, then coalesce coplanar
  // floor/ceiling cells instead of rendering every coordinate intersection.
  const rows=new Map(),runs=[];
  for(const c of cells){if(!rows.has(c.j))rows.set(c.j,[]);rows.get(c.j).push(c);}
  for(const row of [...rows.values()].sort((a,b)=>a[0].y-b[0].y)){
   let run=null;for(const c of row.sort((a,b)=>a.x-b.x)){
    if(run&&run.x+run.w===c.x)run.w+=c.w;else{run={...c};runs.push(run);}
   }
  }
  const merged=[],lastBySpan=new Map();
  for(const r of runs){const key=r.x+'|'+r.w,last=lastBySpan.get(key);if(last&&last.y+last.d===r.y)last.d+=r.d;else{const copy={...r};merged.push(copy);lastBySpan.set(key,copy);}}
  const floorArea=cells.reduce((sum,c)=>sum+c.w*c.d,0);
  const bounds={x:xs[0]-WALL,y:zs[0]-WALL,w:xs.at(-1)-xs[0]+WALL*2,d:zs.at(-1)-zs[0]+WALL*2};
  const ribs=[];
  for(const z of d.zones.filter(z=>z.kind==='corridor')){const vertical=z.d>=z.w,span=vertical?z.d:z.w;for(let q=-span/2+80;q<span/2-20;q+=135)ribs.push({x:vertical?z.cx-z.w/2:z.cx+q-6,y:vertical?z.cy+q-6:z.cy-z.d/2,w:vertical?z.w:12,d:vertical?12:z.d,base:306,h:14});}
  return {id:d.id,rects,cells:merged,rawCellCount:cells.length,floorArea,edges,ribs,bounds,hull:[[bounds.x,bounds.y],[bounds.x+bounds.w,bounds.y],[bounds.x+bounds.w,bounds.y+bounds.d],[bounds.x,bounds.y+bounds.d]]};
 }
 function contains(x,y,r=17){
  if(!plan||!Number.isFinite(x)||!Number.isFinite(y)||!plan.rects.some(a=>x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.d))return false;
  return plan.edges.every(e=>segmentDistance(x,y,e.a,e.b)>=r-.001);
 }
 function roomAt(x=p.x,y=p.y){
  const candidates=spec().zones.filter(a=>x>=a.bounds.x&&x<=a.bounds.x+a.w&&y>=a.bounds.y&&y<=a.bounds.y+a.d);
  return candidates.find(a=>a.kind==='room')||candidates[0]||spec().zones[0];
 }
 function addSolid(id,x,y,w,d,h,tag='furniture',base=0,collidable=true){
  if(collidable)buildings.push({id,x,y,w,d,h:base+h,c:.2,lit:0,stationWall:true,shipPart:tag});
  cameraData.solids.push({id,xmin:x,ymin:base,zmin:y,xmax:x+w,ymax:base+h,zmax:y+d});
 }
 function addFurniture(){
  for(const a of visibleStations()){
   const size=a.action==='roster'?[65,36,43]:a.action==='medical'?[58,80,19]:a.action==='briefing'?[74,44,10]:a.action==='observation'?[60,38,30]:null;
   if(size)addSolid('station-'+a.id,a.x-size[0]/2,a.y-size[1]/2,size[0],size[1],size[2],'console');
   else for(const s of[-1,1])addSolid('emitter-'+s,a.x+s*65-9,a.y-45,18,20,59,'emitter');
  }
  if(currentId==='command'){
   for(const x of[-170,170]){addSolid('bridge-bank-'+x,x-51,-802,102,34,36);addSolid('bridge-chair-'+x,x-20,-742,40,38,51);}
   for(const x of[-760,-610])addSolid('berth-'+x,x-29,-115,58,106,80,'berth');
   addSolid('quarters-locker',-833,45,28,110,84);addSolid('lounge-port',500,-430,74,45,44);addSolid('lounge-starboard',655,-430,74,45,44);addSolid('lounge-table',575,-410,54,40,28);
  }else if(currentId==='operations'){
   addSolid('weapon-rack',-895,-125,42,158,78,'weapon-rack');addSolid('armory-bench',-840,105,100,48,35);
   for(const x of[-150,150]){addSolid('tactical-bank-'+x,x-43,-785,86,35,51);}
   addSolid('medical-bed-a',-812,225,52,108,25);addSolid('medical-bed-b',-812,377,52,98,25);addSolid('medical-scanner',-819,212,66,16,76);
   for(const x of[760,1040])addSolid('holo-bank-'+x,x-17,-420,34,65,70);
  }else{
   addSolid('main-reactor',736,-64,88,88,138,'reactor');addSolid('reactor-pipes',900,-100,30,185,146);addSolid('maintenance-rack',-893,-100,32,210,100);addSolid('maintenance-bench',-830,160,140,38,47);
   for(const x of[-400,400])addSolid('shuttle-'+x,x-60,-850,120,136,34,'shuttle');
   props.push({x:850,y:165,hp:2,type:'car',color:.6,shipCargo:true,heavy:true});
  }
 }
 const priorLayout=stationLayout,priorStationMesh=stationMesh,priorCollide=collide,priorMove=move,priorDistrict=districtAt;
 stationLayout=function(){
  const d=spec();if(!plans.has(currentId))plans.set(currentId,buildPlan(d));plan=plans.get(currentId);rooms=d.zones.filter(z=>z.kind==='room');doors=deckDoors[currentId].map(a=>({...a,color:a.color||d.accent}));hull=plan.hull;
  area=Math.ceil(Math.max(...hull.flatMap(a=>a.map(Math.abs)))+40);buildings=[];shipWorld=buildings;props=[];collected=[];
  for(const a of hubSites)Object.assign(a,canonicalStations[a.id]);
  stationPlan.bounds=area;stationPlan.spawn={...d.spawn};stationPlan.gates=currentId==='engineering'?chapterGates.map(a=>a.slice()):[];
  portals=stationPlan.gates.map(([x,y],i)=>({x,y,i}));
  cameraData={revision:currentId+':'+(++revision),floorY:0,ceilingY:CEILING,playerFootCeiling:210,ceilingBodyClearance:110,hull:hull.map(a=>a.slice()),regions:plan.rects.map(a=>({...a})),solids:[],contains};
  for(const e of plan.edges){
   const horizontal=e.axis==='x',low=e.line-WALL/2-(e.normal<0?2.8:0),high=e.line+WALL/2+(e.normal>0?2.8:0);
   // Include the visible inner cladding face, not just the structural slab.
   addSolid(e.id,horizontal?e.start:low,horizontal?low:e.start,horizontal?e.end-e.start:high-low,horizontal?high-low:e.end-e.start,CEILING,e.window?'window':'bulkhead');
  }
  for(const c of plan.cells)addSolid('ceiling-'+c.i+'-'+c.j,c.x,c.y,c.w,c.d,12,'ceiling',CEILING,false);
  for(const [i,r]of plan.ribs.entries())addSolid('ceiling-rib-'+i,r.x,r.y,r.w,r.d,r.h+1,'ceiling',r.base-1,false);
  for(const d of doors){
   for(const side of[-1,1]){const x=d.x+(d.axis==='x'?side*(d.width/2+7):0),z=d.y+(d.axis==='x'?0:side*(d.width/2+7));addSolid(d.id+'-post-'+side,x-(d.axis==='x'?7:12),z-(d.axis==='x'?12:7),d.axis==='x'?14:24,d.axis==='x'?24:14,CEILING,'door-post');}
   addSolid(d.id+'-header',d.x-(d.axis==='x'?d.width/2+14:12),d.y-(d.axis==='x'?12:d.width/2+14),d.axis==='x'?d.width+28:24,d.axis==='x'?24:d.width+28,34,'door-header',286,false);
  }
  for(const l of lifts()){
   addSolid(l.id+'-back',l.x-100,758,200,14,CEILING,'lift-wall');
   for(const side of[-1,1])addSolid(l.id+'-side-'+side,l.x+side*100-7,540,14,232,CEILING,'lift-wall');
   addSolid(l.id+'-header',l.x-100,530,200,20,34,'lift-header',286,false);
   for(const side of[-1,1])addSolid(l.id+'-door-pocket-'+side,l.x+side*90-8,530,16,12,286,'lift-wall');
  }
  addFurniture();
  for(const a of WC.shipDistrictArt?.solids(currentId)||[])addSolid(a.id,a.x,a.y,a.w,a.d,a.h,'district-art',a.base||0,a.collidable!==false);
  for(const [id,type,x,z,w,d,h] of commonsFeatures[currentId])addSolid(id,x-w/2,z-d/2,w,d,h,'commons-'+type);
  for(const side of[-1,1])addSolid('lift-waiting-seat-'+side,side*276-13,475,26,84,36,'waiting-seat');
  // New working crew occupy side pockets, never the required centreline.
  const positions=currentId==='command'?[[-415,190],[225,-73]]:currentId==='operations'?[[-216,-52],[288,300]]:[[-286,-285],[220,-32]];
  for(const [i,[x,z]] of positions.entries())addSolid('working-crew-'+i,x-15,z-15,30,30,70,'crew');
 };
 collide=function(x,y,r=15){if(active()&&!contains(x,y,r))return true;return priorCollide(x,y,r);};
 move=function(o,dx,dy){
  if(!active())return priorMove(o,dx,dy);if(transit&&o===p)return;
  const count=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/7)),sx=dx/count,sy=dy/count;
  for(let n=0;n<count;n++){if(contains(o.x+sx,o.y,17))priorMove(o,sx,0);if(contains(o.x,o.y+sy,17))priorMove(o,0,sy);}
 };
 districtAt=function(x,y){return active()?roomAt(x,y).name:priorDistrict(x,y);};
 const priorClearPath=WC.movement.clearPathAt;
 if(priorClearPath)WC.movement.clearPathAt=function(x,y,foot,r=17){return (!active()||contains(x,y,r))&&priorClearPath(x,y,foot,r);};
 // The interior camera remains inside the enclosure; the earlier circular and
 // section holes are deliberately not part of the new architecture.
 function foregroundCutaway(){return null;}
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
 function screen(x,y,z,w,h,c='#64bed0',ang=0){
  // Recessed screens have dark glass, short status bars and unmistakable warm/cool controls.
  box(x,y,z,w+5,h+5,4,'#101f2b',0,ang);box(x+Math.sin(ang)*2.3,y+2,z+Math.cos(ang)*2.3,w,h,1,c,.34,ang);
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
 function crew(x,z,coat='#c3b7a3',skin='#b48161',ang=0,seated=false,work=0){
  // Existing crew stay static; working crew use a small bounded hand gesture.
  const lift=seated?7:0,cs=Math.cos(ang),sn=Math.sin(ang),P=(a,y,c)=>[x+a*cs+c*sn,y+lift,z-a*sn+c*cs];
  const joint=(a,b,r1,r2,col)=>limb(P(...a),P(...b),r1,r2,col,0,5);
  for(const q of[-1,1]){joint([q*4,2,0],[q*4,20,seated?7:0],3,3.3,'#273746');joint([q*4,20,seated?7:0],[q*4,30,0],3.3,4,'#273746');}
  limb(P(0,29,0),P(0,49,0),8,10,coat,0,7);ellipsoid(P(0,59,0),[6,8,6],skin,0,ang,4,7);ellipsoid(P(0,64,-1),[6.3,3.7,6.3],'#303235',0,ang,3,6);
  for(const q of[-1,1]){joint([q*9,46,0],[q*12,35,6],3.5,2.8,coat);joint([q*12,35,6],[q*9,32+work*(q===1?3:1),13+work*2],2.8,2,skin);}
  box(x,39+lift,z+7,3,5,1,'#dca95a',.12,ang);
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
 function drawWall(e){
  const horizontal=e.axis==='x',length=e.end-e.start,x=horizontal?(e.start+e.end)/2:e.line,z=horizontal?e.line:(e.start+e.end)/2;
  const dims=h=>[horizontal?length:WALL,h,horizontal?WALL:length];
  const panel=(at,y,w,h,col,glow=0,detail=false)=>{
   // Slab face=8.0, cladding face=9.4, mounted detail face=10.6.
   // Each visible surface has real separation; nested panels are never coplanar.
   const offset=detail?10.2:8.8,depth=detail?.8:1.2;
   box(horizontal?at:x+e.normal*offset,y,horizontal?z+e.normal*offset:at,horizontal?w:depth,h,horizontal?depth:w,col,glow);
  };
  if(e.window){
   box(x,0,z,...dims(42),'#344853');box(x,274,z,...dims(46),'#82918f');
   const count=Math.max(2,Math.ceil(length/130));
   for(let n=0;n<=count;n++){const q=e.start+n*length/count;WC.modularScifi.draw('Column_Astra',horizontal?q:x,42,horizontal?z:q,horizontal?10:16,232,horizontal?16:10);}
   const angle=horizontal?(e.normal>0?0:Math.PI):e.normal*Math.PI/2;
   for(let n=0;n<count;n++){const q=e.start+(n+.5)*length/count,m=(id,y,h)=>WC.modularScifi.draw(id,horizontal?q:x+e.normal*9.3,y,horizontal?z+e.normal*9.3:q,length/count-3,h,2,angle);m(n%2?'WallWindow_Cap_A':'WallWindow_Cap_B',7,30);m('TopWindow_Straight',276,39);}
   panel((e.start+e.end)/2,38,length,4,'#e0cf9d',.38);panel((e.start+e.end)/2,270,length,4,'#8fcad0',.32);
   return;
  }
  const defaultFinish={command:{base:'#273744',lower:'#354957',upper:'#c4c8bd',inset:'#728894',rail:'#a3a9a4',ceiling:'#5b707c'},operations:{base:'#1d303b',lower:'#294652',upper:'#a1b8b8',inset:'#416c79',rail:'#739699',ceiling:'#45656f'},engineering:{base:'#252d32',lower:'#3b4448',upper:'#858e8d',inset:'#4b545b',rail:'#857b68',ceiling:'#505960'}}[currentId];
  const inwardRoom=roomAt(x+(horizontal?0:e.normal*22),z+(horizontal?e.normal*22:0));
  const finish=WC.shipDistrictArt?.wallStyle(inwardRoom.id)||defaultFinish;
  box(x,0,z,...dims(CEILING),finish.base);
  const count=Math.max(1,Math.ceil(length/110)),span=length/count,palette=WC.modularScifi.palette(currentId);
  for(let n=0;n<count;n++){
   const q=e.start+(n+.5)*span;
   // Actual Quaternius cladding, fitted into the old decorative envelope.
   const angle=horizontal?(e.normal>0?0:Math.PI):e.normal*Math.PI/2;
   const mount=(id,y,w,h,depth,offset)=>WC.modularScifi.draw(id,horizontal?q:x+e.normal*offset,y,horizontal?z+e.normal*offset:q,w,h,depth,angle);
   if(span>18){
    const k=Math.abs(Math.round(e.line/17+e.start/23+n));
    mount(palette.walls[k%palette.walls.length],90,span-7,161,2.5,9.5);
    mount(palette.lower[k%palette.lower.length],15,span-7,69,2.5,9.5);
    mount(currentId==='engineering'?'BottomMetal_Straight':'BottomSimple_Straight',1.6,span-3,4,2.2,9.3);
    if(span>83&&k%11===0)mount(['Door_Metal','Door_DarkMetal','Door_Simple'][k%3],13,span*.62,238,.6,10.35);
    if(span>48&&k%7===0)mount(['Prop_Vent_Small','Prop_Vent_Big','Prop_Vent_Wide'][k%3],38,span*.55,span*.12,.6,10.35);
   }else{
    panel(q,15,span-7,69,finish.lower);panel(q,96,span-9,155,finish.upper);
   }
   // Keep decorative geometry within existing cladding thickness; no new collision.
   if(currentId==='engineering'&&span>48&&n%3===0)mount('vent',38,span*.66,span*.10,.8,10.1);
   if(currentId==='operations'&&n%2===0){panel(q,211,span*.52,3,'#80c4cf',.27,true);}
   if(currentId==='command'&&n%2===0){panel(q,64,span*.55,2,'#b1a68c',0,true);}
   panel(q,224,span*.75,4,'#e0d3b2',.2,true);if(span>18)mount(palette.upper[(Math.abs(Math.round(e.line/17+e.start/23+n)))%palette.upper.length],257,span-4,44,2.5,9.5);else{panel(q,260,span-5,20,'#344c57');panel(q,284,span-4,16,finish.ceiling);}
   if(n%3===1){panel(q,131,Math.min(13,span*.3),10,spec().accent,.4,true);panel(q,122,Math.min(13,span*.3),3,'#293f4a',0,true);}
  }
  panel((e.start+e.end)/2,7,length,4,'#8b9690');panel((e.start+e.end)/2,87,length,3,spec().accent,.22);
  panel((e.start+e.end)/2,304,length,6,'#c9cebd',.12);
 }
 function drawDoor(d){
  const across=d.axis==='x',t=across?[1,0]:[0,1];
  for(const side of[-1,1]){
   const x=d.x+t[0]*side*(d.width/2+7),z=d.y+t[1]*side*(d.width/2+7);
   const columns=WC.modularScifi.palette(currentId).columns;WC.modularScifi.draw(columns[side<0?0:1],x,0,z,across?14:24,CEILING,across?24:14);
   box(x+(across?-side*5:0),36,z+(across?0:-side*5),across?2:25,180,across?25:2,d.color,.22);
   box(x,0,z,across?14:24,22,across?24:14,'#364d58');
  }
  bevelBox(d.x,286,d.y,across?d.width+28:24,34,across?24:d.width+28,'#94a5a2',5);
  box(d.x,290,d.y,across?d.width-22:25,4,across?25:d.width-22,'#e4d2a2',.35);
  const a=[d.x-t[0]*d.width/2,d.y-t[1]*d.width/2],b=[d.x+t[0]*d.width/2,d.y+t[1]*d.width/2];
  strip(a,b,6,'#182c38',1.42,0);strip(a,b,1.5,d.color,1.65,.2);
 }
 function deckFloorAndCeiling(){
  for(const c of plan.cells){
   box(c.x+c.w/2,-6,c.y+c.d/2,c.w,6,c.d,'#192a35');
   // Non-overlapping canonical plan cells: actual floor meshes, not a flat color overlay.
   const nx=Math.max(1,Math.ceil(c.w/100)),nz=Math.max(1,Math.ceil(c.d/100)),w=c.w/nx,d=c.d/nz;
   const floors=WC.modularScifi.palette(currentId).floors;
   for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){
    const x=c.x+(ix+.5)*w,z=c.y+(iz+.5)*d;
    const k=Math.abs(Math.round(c.x/37+c.y/53+ix+iz*3));WC.modularScifi.draw(floors[k%floors.length],x,.15,z,w-.25,.55,d-.25);
   }
   box(c.x+c.w/2,CEILING,c.y+c.d/2,c.w,12,c.d,'#34464f');
  }
  let layer=0;const palette=WC.modularScifi.palette(currentId);
  for(const z of spec().zones){
   const h=.7+(layer++)*.009,room=z.kind==='room',color=room?(z.id.includes('medical')?'#435a5c':z.id.includes('quarters')?'#47494d':z.id.includes('hangar')?'#29353b':currentId==='command'?'#3d4955':currentId==='operations'?'#314951':'#3b4144'):(currentId==='command'?'#303f4d':currentId==='operations'?'#253f49':'#30383d');
   const floorColor=WC.shipDistrictArt?.floorStyle(z.id)||color;
   const mark=palette.decals[(layer-1)%palette.decals.length],w=Math.min(z.w*.2,mark.includes('Line')?68:25),d=Math.min(z.d*.2,mark.includes('Line')?68:36);
   WC.modularScifi.draw(mark,z.cx-z.w*.22,2.2,z.cy-z.d*.21,w,.1,d);
   WC.modularScifi.draw(palette.lights[(layer-1)%palette.lights.length],z.cx,315,z.cy,Math.min(65,z.w*.34),3,Math.min(27,z.d*.18));
   /* Source texture tiles supply the deck surface; preserve the original room-edge markers. */border(outline(z.cx,z.cy,z.w-23,z.d-23,12),h+.05,1.2,'#7f928f');
   if(!room){
    const vertical=z.d>=z.w,span=vertical?z.d:z.w;
    for(let q=-span/2+55;q<span/2-20;q+=105){
     const x=z.cx+(vertical?0:q),y=z.cy+(vertical?q:0);
     if(vertical){strip([x-z.w/2+19,y],[x+z.w/2-19,y],1.4,'#65797e',1.18,0);for(const s of[-1,1])floorGrate(x+s*(z.w/2-24),y+22,17,38);}
     else{strip([x,y-z.d/2+19],[x,y+z.d/2-19],1.4,'#65797e',1.18,0);for(const s of[-1,1])floorGrate(x+22,y+s*(z.d/2-24),37,17);}
    }
    for(const s of[-1,1]){
     const x=z.cx+(vertical?s*(z.w/2-38):0),y=z.cy+(vertical?0:s*(z.d/2-38));
     box(x,315,y,vertical?4:z.w-32,3,vertical?z.d-32:4,'#e4d6b5',.48);
     box(x+(vertical?s*10:0),311,y+(vertical?0:s*10),vertical?8:z.w-32,7,vertical?z.d-32:8,'#233d49');
    }
   }else{
    for(let xx=z.cx-z.w/2+75;xx<z.cx+z.w/2-25;xx+=150)for(let zz=z.cy-z.d/2+75;zz<z.cy+z.d/2-25;zz+=150){
     box(xx,317,zz,70,3,3,'#b6c9c3',.28);box(xx,317,zz-44,70,3,3,'#b6c9c3',.28);
    }
    const inset=outline(z.cx,z.cy,z.w*.7,z.d*.64,18);border(inset,1.15,.7,z.accent,.06);
   }
  }
  for(const [i,r] of plan.ribs.entries()){box(r.x+r.w/2,r.base,r.y+r.d/2,r.w,r.h,r.d,'#78918f');if(r.w>18&&r.d>6)WC.modularScifi.draw(i%3===0?'Column_MetalSupport_Curve':'Column_MetalSupport',r.x+r.w/2,r.base-1,r.y+r.d/2,r.w-16,2,r.d-4);}
 }
 function deckDigit(x,y,z,number,accent){
  const segments=[[0,19,16,3],[8,11,3,14],[8,-7,3,14],[0,-15,16,3],[-8,-7,3,14],[-8,11,3,14],[0,2,16,3]],digits=[[0,1,2,3,4,5],[1,2],[0,1,6,4,3],[0,1,6,2,3]];
  for(const k of digits[number]){const [dx,dy,w,h]=segments[k];box(x+dx,y+dy,z,w,h,1.2,accent,.4);}
 }
 function drawLift(l){
  surface(outline(l.x,l.y,180,214,12),1.6,'#456168');border(outline(l.x,l.y,171,205,12),1.8,1.7,spec().accent,.25);
  for(const side of[-1,1]){
   box(l.x+side*100,0,656,14,CEILING,232,'#516e77');
   box(l.x+side*91.8,36,656,2,160,206,'#aabbb5');box(l.x+side*90,91,656,2,4,190,spec().accent,.25);
   box(l.x+side*90,0,536,16,286,12,'#3b5863');box(l.x+side*89,284,530,18,5,4,'#e5ca91',.45);
  }
  box(l.x,0,765,200,CEILING,14,'#728c91');box(l.x,38,757,164,172,2,'#a9bab2');box(l.x,90,755.5,152,5,1,'#668b96');
  box(l.x,286,540,200,34,20,'#afbeb6');box(l.x,290,528,166,6,2,spec().accent,.45);
  for(let n=0;n<3;n++){box(l.x+77,155+n*17,749,7,7,2,n===spec().index?spec().accent:'#354f5b',n===spec().index?.45:0);}
  deckDigit(l.x,210,755,Number(l.destination.slice(5,7)),spec().accent);
  const sign=l.direction==='UP'?-1:1;
  strip([l.x-13,l.y-65+sign*8],[l.x,l.y-65-sign*7],2.6,spec().accent,2.0,.25);strip([l.x,l.y-65-sign*7],[l.x+13,l.y-65+sign*8],2.6,spec().accent,2.0,.25);
 }
 function berth(x,z,color){
  bevelBox(x,1,z,58,14,106,'#526b77',8);bevelBox(x,15,z,48,7,91,'#b7c1b4',8);box(x,22,z+10,47,2,49,color);bevelBox(x,24,z-34,44,5,20,'#d9d6ba',6);
  box(x,0,z-51,58,80,8,'#a6b7ae');box(x,74,z-4,58,6,102,'#657c83');box(x,72,z,42,2,70,'#d6ccac',.24);screen(x,42,z-45,30,15,'#b88f63');
 }
 function commandFurnishings(){
  for(const x of[-170,170]){bridgeBank(x,-785);chair(x,-723,'#9a704e',Math.PI);crew(x,-723,'#b4c4b7',x<0?'#b68a67':'#8b654c',Math.PI,true);}
  for(const x of[-275,275]){bevelBox(x,1,-703,32,64,95,'#5c737b',6);screen(x,51,-660,22,18,'#76b4c3');}
  berth(-760,-62,'#9e7161');berth(-610,-62,'#638493');
  bevelBox(-819,0,100,28,84,110,'#a7b8b0',4);for(const z of[63,100,137]){box(-803.8,10,z,1.5,64,29,'#395463');box(-802.5,40,z,1,10,3,'#d8bc82');}
  for(const x of[537,692]){bevelBox(x,1,-408,74,14,45,'#425865',8);bevelBox(x,15,-408,68,10,37,'#b99161',9);bevelBox(x,25,-424,68,19,9,'#c7a176',5);}
  bevelBox(602,0,-390,54,28,40,'#6d878b',7);box(602,29,-390,57,3,43,'#afb9a7');bevelBox(590,32,-392,15,3,20,'#507d91',2);limb([614,32,-390],[614,39,-390],3,3,'#dcc599',0,6);
  crew(675,-225,'#aab7a7','#9e7256',-.6);
 }
 function operationsFurnishings(){
  bevelBox(-874,0,-46,42,78,158,'#83958e',7);box(-851.9,15,-46,1.5,53,140,'#253e4c');
  for(let n=0;n<5;n++){const z=-102+n*29;limb([-850.8,25,z],[-850.8,65,z+9],2.4,1.5,'#c4cfc4',0,6);box(-849.5,43,z+4,2,7,18,'#d4a364');}
  bevelBox(-790,0,129,100,30,48,'#a18156',7);box(-790,30,129,104,5,52,'#a4b5ad');for(const x of[-821,-790,-759]){bevelBox(x,35,124,22,11,20,'#284958',3);box(x,47,124,15,1,12,'#c1cfc1');}
  crew(-840,38,'#b69862','#9d7051',-Math.PI/2);
  for(const x of[-150,150]){bevelBox(x,0,-767,86,31,35,'#4f6f7b',7);screen(x,32,-756,70,19,'#69aebe');crew(x,-710,'#b4c0ae',x<0?'#a47956':'#8a6655',Math.PI);}
  for(const z of[279,426]){bevelBox(-786,0,z,52,16,102,'#94b2ab',10);bevelBox(-786,16,z,45,7,94,'#c7d3bd',10);box(-786,24,z+13,44,1.5,45,'#648f87');}
  bevelBox(-786,0,220,66,76,16,'#adbeb4',6);screen(-786,44,230,43,18,'#7ec5a6');
  for(const side of[-1,1])limb([-786+side*32,6,273],[-786+side*32,64,273],3.4,3.4,'#8eaaa7',0,5);limb([-818,64,273],[-754,64,273],4,4,'#c1cfbe',0,6);
  crew(-710,425,'#c3cbb5','#bd9471',Math.PI/2);
  for(const x of[760,1040]){bevelBox(x,0,-387,34,70,65,'#8aa2a2',5);screen(x,42,-354,25,20,'#74c8d4');}
  for(const z of[-410,-140]){floorGrate(900,z,196,24);strip([804,z-18],[996,z-18],2.4,'#6fb8ca',1.8,.2);}
 }
 function reactorMesh(x,z){
  disc(x,1.6,z,85,75,'#213844',0,32);hoop(x,2,z,77,1.6,'#d4a56b',.22);
  limb([x,6,z],[x,23,z],40,38,'#395867',0,16);limb([x,112,z],[x,138,z],36,39,'#5d7c83',0,16);limb([x,23,z],[x,113,z],22,22,'#7cc7cf',.48,16);
  for(const y of[21,54,85,115])hoop(x,y,z,42,3,'#a1b5ae',.08);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;limb([x+40*Math.cos(a),17,z+40*Math.sin(a)],[x+38*Math.cos(a),124,z+38*Math.sin(a)],4,4,'#ba9a68',0,6);}
 }
 function engineeringFurnishings(){
  reactorMesh(780,-20);
  bevelBox(926,0,-7.5,8,146,185,'#657f88',5);for(const [i,z] of [-68,-9,50].entries())WC.modularScifi.draw(['Prop_Cable_1','Prop_Cable_3','Prop_Fan_Small'][i],914,12,z,24,130,46);
  screen(885,81,94,37,24,'#cf985e',Math.PI/2);crew(875,120,'#b7915c','#9c7554',Math.PI/2);
  bevelBox(-877,0,5,32,100,210,'#899d9a',6);for(const z of[-68,-8,52])box(-859,12,z,4,72,47,'#2e4d5e');
  bevelBox(-760,0,179,140,41,38,'#a28a60',5);box(-760,42,179,144,5,42,'#b1bdb1');for(const x of[-805,-758,-715])bevelBox(x,48,177,24,16,22,'#355666',3);
  crew(-815,105,'#c49c66','#8b6551',Math.PI);
  for(const x of[-400,400]){shipShuttle(x,-786);surface(outline(x,-786,135,165,18),1.3,'#203541');border(outline(x,-786,135,165,18),1.4,2,'#cbaa72',.2);}
  for(const x of[-450,450])for(const z of[-575,-970]){WC.modularScifi.draw('crate_big',x,0,z,47,44,36);}
  for(const g of portals){
   surface(outline(g.x,g.y,116,90,12),1.4,'#263f4b');border(outline(g.x,g.y,111,85,12),1.6,1.7,'#c1a275',.2);
   for(const side of[-1,1]){bevelBox(g.x+side*39,0,g.y,15,62,24,'#a1b4ab',5);box(g.x+side*39,12,g.y+13,11,12,2,'#456c7b');}
   bevelBox(g.x,62,g.y,96,14,25,'#5b7a84',6);
  }
 }
 function commonsFurniture(){
  // Low occupied islands, side seating and work areas give each deck a purpose
  // without placing a large obstruction on its cross-deck travel lanes.
  for(const [id,type,x,z,w,d,h,c] of commonsFeatures[currentId]){
   surface(outline(x,z,w+13,d+13,12),1.38,'#203641');
   border(outline(x,z,w+13,d+13,12),1.5,.9,currentId==='engineering'?'#b89a65':'#749d9e',.12);
   if(type==='sofa'){
    bevelBox(x,0,z,w,15,d,'#324955',7);bevelBox(x,15,z+2,w-8,10,d-8,c,8);
    bevelBox(x,25,z-d/2+6,w-6,h-25,10,tint(c,1.12),5);
    for(const side of[-1,1])bevelBox(x+side*(w/2-6),19,z,10,15,d-4,'#6c827f',3);
    for(let q=-w/2+30;q<w/2-15;q+=30)strip([x+q,z-d/2+14],[x+q,z+d/2-7],.7,'#715c4d',25.2,0);
   }else if(type==='planter'){
    bevelBox(x,0,z,w,24,d,'#657f80',9);surface(outline(x,z,w-9,d-9,7),24.2,'#283b32');
    for(let n=0;n<5;n++){
     const a=n*2.399,rad=Math.min(w,d)*.12,px=x+Math.cos(a)*rad,pz=z+Math.sin(a)*rad,top=37+n*(h-62)/4;
     limb([px,24,pz],[px+(n%2?2:-2),top,pz],1.5,1,'#687c4c',0,5);
     ellipsoid([px,top+8,pz],[w*.20,13,d*.20],n%2?c:tint(c,.83),0,a,4,7);
     ellipsoid([px+Math.cos(a)*5,top-5,pz+Math.sin(a)*5],[w*.22,6,d*.19],tint(c,1.12),0,a,3,7);
    }
   }else if(type==='dispatch'){
    bevelBox(x,0,z,w-18,20,d-12,'#476877',9);bevelBox(x,20,z,w,13,d,'#9caba4',12);
    surface(outline(x,z,w-13,d-13,10),33.2,'#193946');border(outline(x,z,w-15,d-15,9),33.5,1.1,c,.55);
    for(let i=0;i<4;i++)strip([x-w*.32+i*w*.21,z-d*.33],[x-w*.32+i*w*.21,z+d*.33],.8,'#72bcc5',34,.24);
    for(const [dx,dz]of[[-29,16],[0,-17],[30,9]]){disc(x+dx,35,z+dz,3,3,'#d8bc7b',.65,10);limb([x+dx,36,z+dz],[x+dx,48,z+dz],.7,.7,c,.45,5);}
    hoop(x,56,z,24,1.2,c,.5);hoop(x,62,z,18,.9,'#b8e0de',.45);
    limb([x-28,37,z+16],[x,46,z-17],.8,.8,c,.6,5);limb([x,46,z-17],[x+30,40,z+9],.8,.8,c,.6,5);
   }else if(type==='console'){
    WC.modularScifi.draw(currentId==='engineering'?'Prop_AccessPoint':'computer',x,0,z,w,h,d);
   }else if(type==='counter'||type==='table'){
    const top=type==='table'?28:43;bevelBox(x,0,z,w-8,top-3,d-8,'#526669',7);bevelBox(x,top-3,z,w,4,d,c,7);
    bevelBox(x-w*.2,top+1,z,14,3,18,'#406876',2);
    limb([x+w*.22,top+1,z+2],[x+w*.22,top+10,z+2],3,3,'#d7c5a2',0,7);
    if(type==='counter'){bevelBox(x-w*.27,top+1,z-4,24,17,20,'#8c9b91',4);screen(x-w*.27,top+6,z+6,13,7,'#dcaf72');}
   }else if(type==='galley'){
    bevelBox(x,0,z,w,47,d,'#597377',6);box(x,47,z,w+1,3,d+1,'#bba785');
    bevelBox(x+10,53,z,24,29,d-8,'#aab6aa',5);screen(x-w*.38,58,z,d-26,17,'#d8b279',-Math.PI/2);
    for(const dz of[-42,0,42]){bevelBox(x-10,51,z+dz,14,7,23,'#344f5a',3);limb([x-11,58,z+dz],[x-11,66,z+dz],2.8,2.8,'#d5c7a5',0,6);}
   }else if(type==='supply'){
    const levels=h>70?3:2,cw=w*.43,cd=d*.43,ch=(h-5)/levels;
    for(let layer=0;layer<levels;layer++)for(const side of[-1,1]){
     const px=x+side*w*.24,pz=z+(layer%2?1:-1)*d*.19;
     const id=layer===0?(side===-1?'barrel':'Prop_Chest'):side===-1?'crate':'crate_big';WC.modularScifi.draw(id,px,layer*ch,pz,cw,ch-3,cd);
    }
   }else if(type==='generator'){
    bevelBox(x,0,z,w,21,d,'#354e5b',8);
    for(const side of[-1,1]){
     const px=x+side*w*.23;limb([px,21,z],[px,88,z],14,14,c,0,10);
     for(const y of[24,45,69,86])hoop(px,y,z,15,2,'#536c76');
     box(px,36,z+14.2,7,33,1,'#bd975a',.28);
    }
    bevelBox(x,90,z,w-6,12,d-10,'#93a6a1',6);screen(x,45,z+d/2-3,w*.34,22,'#d4a260');
   }else if(type==='workbench'){
    bevelBox(x,0,z,w,42,d,'#697d79',7);box(x,42,z,w+1,5,d+1,c);
    for(const [i,dz] of [-33,0,33].entries())WC.modularScifi.draw(['Prop_Clamp','Prop_ItemHolder','Prop_PipeHolder'][i],x,47,z+dz,w*.5,13,23);
   }else if(type==='repairarm'){
    bevelBox(x,0,z,w,18,d,'#3b5664',8);disc(x,19,z,22,20,c,0,16);hoop(x,20,z,18,1.5,'#cfad70',.25);
   }
  }
  for(const side of[-1,1]){
   const x=side*276;bevelBox(x,0,517,26,16,84,'#536e79',5);bevelBox(x,16,517,25,10,80,'#b2a37c',6);
   box(x+side*9,26,517,7,10,80,'#8a9d96');
  }
 }
 function commonsFloor(){
  const center=currentId==='engineering'?[0,40]:[0,0],c=spec().accent;
  WC.modularScifi.draw('Platform_Round1',center[0],1.04,center[1],410,.22,278);
  border(outline(center[0],center[1],396,264,64),1.35,1.3,c,.1);
  for(const side of[-1,1]){
   strip([side*160,center[1]-55],[side*160,center[1]+55],2.2,c,1.5,.12);
   strip([side*160,center[1]-55],[side*123,center[1]-90],2.2,c,1.5,.12);
   strip([side*160,center[1]+55],[side*123,center[1]+90],2.2,c,1.5,.12);
  }
  const nook=currentId==='command'?[-350,185,300,180,'#625751']:currentId==='operations'?[230,250,260,242,'#5a5750']:[-240,-230,300,242,'#4a4c48'];
  surface(outline(nook[0],nook[1],nook[2],nook[3],32),1.25,nook[4]);border(outline(nook[0],nook[1],nook[2]-12,nook[3]-12,28),1.4,1.1,c,.12);
  if(currentId==='engineering')for(let n=0;n<8;n++)strip([-382+n*17,-330],[-370+n*17,-315],4.5,'#c5a467',1.55,.05);
 }
 function workingCrew(){
  const gesture=Math.sin(time*1.9)*.6,soft=Math.sin(time*.8)*.4;
  WC.shipServiceDiagnostic?.observe({active:active(),deck:currentId,worldId:cameraData?.revision,transit:!!transit,training:WC.movement.isTraining()});
  if(currentId==='command'){
   crew(-415,190,'#a4b5ab','#ac8160',Math.PI,false,gesture);crew(225,-73,'#b7bdab','#92684f',Math.PI,false,soft);
  }else if(currentId==='operations'){
   crew(-216,-52,'#a3b8b6','#ab7d5b',Math.PI,false,gesture);crew(288,300,'#c5b88e','#815f4e',Math.PI/2,false,soft);
   const lift=71+Math.sin(time*1.1)*3;disc(-216,lift,-130,5,5,'#c6e5df',.65,12);
  }else{
   const diagnostic=WC.shipServiceDiagnostic?.visualState(),service=diagnostic?.override?diagnostic:null;
   crew(-286,-285,'#c4a36c','#9f7655',-Math.PI/2,false,service?service.gesture:gesture);crew(220,-32,'#b49b6b','#805d4c',Math.PI,false,soft);
   const x=-270,z=-155,a=[x,21,z],b=service?service.elbow:[x-17,72+Math.sin(time*.9)*4,z-8],end=service?service.end:[x+13+Math.sin(time*.9)*5,52,z+11],span=service?service.clawSpan:4;
   limb(a,b,5,4,service?service.upperColor:'#a69b7d',0,7);ellipsoid(b,[7,7,7],service?service.jointColor:'#405e6c',0,0,4,7);limb(b,end,4,3,service?service.lowerColor:'#b7bca9',0,7);
   for(const side of[-1,1])limb([end[0]+side*span,end[1],end[2]],[end[0]+side*(span*.75),end[1]-9,end[2]],1.7,1.3,service?service.clawColor:'#718d91',0,5);
  }
 }
 function spaceView(){if(typeof wcDrawShipSky==='function')wcDrawShipSky();}
 const districtHelpers={box,limb,ellipsoid,disc,hoop,bevelBox,screen,crew,surface,border,outline,strip,tint};
 const districtContext={time:0,player:null,activities:null};
 function shipMesh(){
  WC.modularScifi.beginDeck(currentId);spaceView();deckFloorAndCeiling();commonsFloor();for(const e of plan.edges)drawWall(e);for(const d of doors)drawDoor(d);for(const l of lifts())drawLift(l);
  for(const a of visibleStations())stationConsole(a);
  if(currentId==='command')commandFurnishings();else if(currentId==='operations')operationsFurnishings();else engineeringFurnishings();commonsFurniture();
  WC.shipDistrictArt?.drawStaticAssets?.(currentId);
 }
 stationMesh=function(){if(active())shipMesh();else priorStationMesh();};
 const priorConsoles=wcDrawHubConsoles;
 wcDrawHubConsoles=function(){
  if(!active())return priorConsoles();
  workingCrew();
  // The station mesh is cached at rebuild. Room visibility and activity
  // animation must be evaluated for the current view on every rendered frame.
  districtContext.time=time;districtContext.player=p;districtContext.activities=WC.shipActivities?.visualState?.()||null;
  WC.shipDistrictArt?.draw(currentId,districtHelpers,districtContext);
  for(const a of visibleStations())if(distance(p,a)<150)hoop(a.x,1.9,a.y,43,.7,hubClaims.includes(a.id)?'#759a95':roomAt(a.x,a.y).accent,.18);
  if(transit){
   const l=liftLinks.find(l=>l.id===transit.liftId),closing=transit.elapsed<.35?transit.elapsed/.35:transit.elapsed>.95?Math.max(0,(1.3-transit.elapsed)/.35):1;
   for(const side of[-1,1])box(l.x+side*(94-45*closing),0,535,8+90*closing,286,9,'#97aaa3');
   const shift=(transit.elapsed*80*(transit.toIndex<transit.fromIndex?1:-1))%45;
   for(let n=0;n<5;n++)for(const side of[-1,1])box(l.x+side*91,70+n*45+shift,700,2,9,34,spec().accent,.65);
  }
 };
 const priorGate=gateMesh;
 gateMesh=function(g){if(!active())return priorGate(g);const open=g.i<save.unlocked,c=open?missions[g.i].color:'#526979';box(g.x,58,g.y+13.1,61,4,1,c,open?.65:.08);for(const s of[-1,1])box(g.x+s*39,15,g.y+13.2,2,29,1,c,open?.45:.04);if(open)strip([g.x-25,g.y+25],[g.x+25,g.y+25],1.2,c,2,.45);};
 const priorProp=propMesh;
 function cargoMesh(x,y,z,angle=0){
  const start=verts.length,cs=Math.cos(angle),sn=Math.sin(angle);
  WC.modularScifi.draw('crate',0,0,0,46,26,31);
  // Use the same crate geometry on the floor, in Faultline's hands and in
  // flight; rotate both vertices and normals with the existing throw motion.
  for(let i=start;i<verts.length;i+=10){
   const vx=verts[i],vz=verts[i+2],nx=verts[i+3],nz=verts[i+5];
   verts[i]=x+vx*cs+vz*sn;verts[i+1]+=y;verts[i+2]=z-vx*sn+vz*cs;
   verts[i+3]=nx*cs+nz*sn;verts[i+5]=-nx*sn+nz*cs;
  }
 }
 propMesh=function(a){if(!active()||!a.shipCargo)return priorProp(a);if(a.hp>0)cargoMesh(a.x,0,a.y);};
 function liftPrompt(){
  if(!active()||transit||p.carry||(p.jumpHeight||0)>3)return null;
  const l=lifts().find(l=>distance(p,l)<l.useRadius);
  return l?{available:true,label:l.direction,prompt:'USE · LIFT '+l.direction+' TO '+l.destination,kind:'lift',targetName:l.destination,liftId:l.id,to:l.to}:null;
 }
 function useLift(){
  const prompt=liftPrompt();if(!prompt)return false;
  const l=lifts().find(l=>l.id===prompt.liftId),target=deckSpecs.find(d=>d.id===l.to);
  WC.input?.clear();WC.movement.clearHeld();
  p.x=l.x;p.y=l.y;p.jumpHeight=p.vJump=p.flight=p.attack=p.dash=p.moveX=p.moveY=0;p.dx=0;p.dy=-1;
  cam.x=p.x;cam.y=p.y;transit={active:true,liftId:l.id,from:currentId,to:l.to,fromIndex:spec().index,toIndex:target.index,elapsed:0,remaining:1.3,phase:'departing',swapped:false};
  say(l.direction+' · '+target.label,1.6);pausedRender=false;return true;
 }
 const priorContext=WC.contextInteraction;
 WC.contextInteraction=function(){
  if(active()&&transit)return {available:false,label:'LIFT',prompt:transit.phase==='arriving'?'ARRIVING · '+spec().label:'LIFT · '+deckSpecs.find(d=>d.id===transit.to).label,kind:'transit',targetName:transit.to};
  return liftPrompt()||priorContext();
 };
 const priorInteract=interact;
 interact=function(){if(active()&&transit)return false;if(active()&&useLift())return true;return priorInteract();};
 const priorUpdate=update;
 update=function(dt){
  if(active()&&transit){
   time+=dt;transit.elapsed+=dt;transit.remaining=Math.max(0,1.3-transit.elapsed);p.attack=p.dash=p.jumpHeight=p.vJump=p.flight=p.moveX=p.moveY=0;
   if(transit.elapsed>=.65&&!transit.swapped){
    currentId=transit.to;stationLayout();transit.swapped=true;transit.phase='arriving';
    try{localStorage.setItem(deckKey,currentId);}catch(_){}
    const lift=liftLinks.find(l=>l.id===transit.liftId);p.x=lift.x;p.y=lift.y;cam.x=p.x;cam.y=p.y;
    particles=[];rings=[];beams=[];floating=[];
   }
   if(transit.elapsed>=1.3){
    const lift=liftLinks.find(l=>l.id===transit.liftId);p.x=lift.x;p.y=lift.y-36;cam.x=p.x;cam.y=p.y;transit=null;WC.input?.clear();WC.movement.clearHeld();say(spec().label+' · '+roomAt().name,2.2);
   }
   pausedRender=false;return;
  }
  const result=priorUpdate(dt);
  if(active()&&(p.jumpHeight||0)>210){p.jumpHeight=210;if(p.vJump>0)p.vJump=0;}
  return result;
 };
 // Input handlers can call combat directly before the next simulation tick.
 // Guard those entry points as well, so a held touch or key cannot leak into a lift ride.
 const priorAttack=attack,priorDash=dash;
 attack=function(...args){return active()&&transit?false:priorAttack(...args);};
 dash=function(...args){return active()&&transit?false:priorDash(...args);};
 if(typeof setGuard==='function'){const priorGuard=setGuard;setGuard=function(value){return priorGuard(active()&&transit?false:value);};}
 for(const name of['jumpPress','jumpRelease']){const prior=WC.movement[name];WC.movement[name]=function(...args){return active()&&transit?false:prior(...args);};}
 for(const name of['cast','ultimate']){const prior=WC[name];if(prior)WC[name]=function(...args){return active()&&transit?false:prior(...args);};}
 function drawLabels(index=0){
  if(!active())return index;
  for(const l of lifts())if(distance(p,l)<230)labelAt(index++,'LIFT '+l.direction+' · '+l.destination,l.x,147,l.y-95,spec().accent);
  const directions=currentId==='command'?[['BRIDGE',0,-210],['CREW QUARTERS',-310,0],['OBSERVATION',350,-150]]:currentId==='operations'?[['ARMORY',-340,0],['HOLODECK',410,-205],['MEDICAL',-225,320],['LIFTS · COMMAND / ENGINEERING',0,400]]:[['REACTOR',345,40],['MAINTENANCE',-340,40],['DEPLOYMENT HANGAR',0,-260]];
  for(const [text,x,y]of directions)if(Math.hypot(p.x-x,p.y-y)<150)labelAt(index++,text,x,122,y,spec().accent);
  const newDirections=currentId==='command'?[['CONSERVATORY',-680,230],['STELLAR LOUNGE',610,-20]]:currentId==='operations'?[['RESEARCH LAB',900,100],['READY ROOM',-690,-220]]:[['CARGO FOUNDRY',-710,300],['SENSOR WORKSHOP',730,280]];
  for(const [text,x,y]of newDirections)if(Math.hypot(p.x-x,p.y-y)<150)labelAt(index++,text,x,122,y,spec().accent);
  return index;
 }
 function visualCases(){return [
  {id:'command-atrium',deck:'command',x:0,y:60,kind:'room',room:'command-atrium'},
  {id:'command-bridge-window',deck:'command',x:0,y:-800,dx:0,dy:-1,kind:'boundary',room:'bridge',tags:['room','boundary']},
  {id:'command-quarters-doorway',deck:'command',x:-555,y:0,dx:-1,dy:0,kind:'doorway',room:'quarters',tags:['room','doorway']},
  {id:'command-observation',deck:'command',x:620,y:-235,kind:'room',room:'observation'},
  {id:'command-crew-commons',deck:'command',x:-350,y:185,kind:'room',room:'crew-commons'},
  {id:'command-lift-bank',deck:'command',x:-120,y:515,kind:'lift',room:'command-lifts'},
  {id:'command-enclosed-hall',deck:'command',x:0,y:-280,kind:'corridor',tags:['corridor']},
  {id:'command-lateral-gallery',deck:'command',x:-335,y:0,dx:-1,dy:0,kind:'corridor',tags:['corridor','lateral']},
  {id:'operations-atrium',deck:'operations',x:0,y:60,kind:'room',room:'operations-atrium'},
  {id:'operations-tactical',deck:'operations',x:0,y:-650,kind:'room',room:'tactical'},
  {id:'operations-armory-boundary',deck:'operations',x:-873,y:80,dx:-1,dy:0,kind:'boundary',room:'armory',tags:['room','boundary']},
  {id:'operations-holodeck-doorway',deck:'operations',x:740,y:-270,dx:1,dy:0,kind:'doorway',room:'holodeck',tags:['room','doorway']},
  {id:'operations-medical',deck:'operations',x:-540,y:370,kind:'room',room:'medical'},
  {id:'operations-crew-galley',deck:'operations',x:230,y:245,kind:'room',room:'operations-mess'},
  {id:'operations-lift-bank',deck:'operations',x:0,y:495,kind:'lift',room:'operations-lifts'},
  {id:'operations-hallway-corner',deck:'operations',x:410,y:-175,kind:'corner',tags:['corridor','corner']},
  {id:'operations-lateral-armory-hall',deck:'operations',x:-355,y:0,dx:-1,dy:0,kind:'corridor',tags:['corridor','lateral']},
  {id:'engineering-junction',deck:'engineering',x:0,y:60,kind:'room',room:'engineering-junction'},
  {id:'engineering-maintenance',deck:'engineering',x:-710,y:75,kind:'room',room:'maintenance'},
  {id:'outer-engineering',deck:'engineering',x:950,y:140,dx:1,dy:0,kind:'boundary',room:'engineering',tags:['room','boundary','outer-engineering']},
  {id:'engineering-hangar-doorway',deck:'engineering',x:0,y:-555,dx:0,dy:-1,kind:'doorway',room:'hangar',tags:['room','doorway']},
  {id:'engineering-service-bay',deck:'engineering',x:-225,y:-230,kind:'room',room:'service-alcove'},
  {id:'engineering-lift-bank',deck:'engineering',x:0,y:500,kind:'lift',room:'engineering-lifts'},
  {id:'engineering-service-hall',deck:'engineering',x:0,y:-310,kind:'corridor',tags:['corridor']},
  {id:'engineering-lateral-reactor-hall',deck:'engineering',x:350,y:40,dx:1,dy:0,kind:'corridor',tags:['corridor','lateral']}
  ,{id:'command-conservatory',deck:'command',x:-760,y:560,kind:'room',room:'conservatory',tags:['room','expansion']}
  ,{id:'command-stellar-lounge',deck:'command',x:790,y:330,kind:'room',room:'stellar-lounge',tags:['room','expansion']}
  ,{id:'command-garden-return',deck:'command',x:-330,y:450,dx:-1,dy:0,kind:'corridor',tags:['corridor','expansion','loop']}
  ,{id:'command-garden-doorway',deck:'command',x:-680,y:375,kind:'doorway',room:'conservatory',tags:['doorway','expansion']}
  ,{id:'command-garden-boundary',deck:'command',x:-1025,y:600,dx:-1,dy:0,kind:'boundary',room:'conservatory',tags:['boundary','expansion']}
  ,{id:'operations-research-lab',deck:'operations',x:800,y:420,kind:'room',room:'research-lab',tags:['room','expansion']}
  ,{id:'operations-ready-room',deck:'operations',x:-680,y:-450,kind:'room',room:'crew-ready-room',tags:['room','expansion']}
  ,{id:'operations-research-gallery',deck:'operations',x:900,y:100,kind:'corridor',tags:['corridor','expansion','loop']}
  ,{id:'operations-research-doorway',deck:'operations',x:535,y:350,dx:1,dy:0,kind:'doorway',room:'research-lab',tags:['doorway','expansion']}
  ,{id:'operations-research-boundary',deck:'operations',x:1085,y:420,dx:1,dy:0,kind:'boundary',room:'research-lab',tags:['boundary','expansion']}
  ,{id:'engineering-cargo-foundry',deck:'engineering',x:-760,y:600,kind:'room',room:'cargo-foundry',tags:['room','expansion']}
  ,{id:'engineering-sensor-workshop',deck:'engineering',x:800,y:520,kind:'room',room:'sensor-workshop',tags:['room','expansion']}
  ,{id:'engineering-foundry-return',deck:'engineering',x:-330,y:450,dx:-1,dy:0,kind:'corridor',tags:['corridor','expansion','loop']}
  ,{id:'engineering-foundry-doorway',deck:'engineering',x:-710,y:395,kind:'doorway',room:'cargo-foundry',tags:['doorway','expansion']}
  ,{id:'engineering-sensor-boundary',deck:'engineering',x:1085,y:520,dx:1,dy:0,kind:'boundary',room:'sensor-workshop',tags:['boundary','expansion']}
 ].map(c=>({dx:0,dy:-1,...c}));}
 function snapshot(){
  return {active:active(),deck:deck(),decks:decks(),hull:hull.map(a=>a.slice()),bounds:area,spawn:{...stationPlan.spawn},
   rooms:rooms.map(a=>({...a,bounds:{...a.bounds},waypoints:a.waypoints.map(p=>p.slice())})),corridors:spec().zones.filter(a=>a.kind==='corridor').map(a=>({...a,bounds:{...a.bounds}})),
   doors:doors.map(a=>({...a})),lifts:lifts(),stations:visibleStations().map(a=>({...a})),allStations:hubSites.map(a=>({...a})),portals:portals.map(a=>({...a})),
   routeWaypoints:[...spec().zones.flatMap(a=>a.waypoints.map(p=>p.slice())),...lifts().flatMap(l=>[[l.approach.x,l.approach.y],[l.x,l.y]])],
   floorArea:plan.floorArea,baselineFloorArea:baselineAreas[currentId],floorCells:plan.cells.length,rawFloorCells:plan.rawCellCount,expandedRooms:expansionRooms(),
   transit:transit?{...transit}:null,playerFootCeiling:210,ceilingBodyClearance:110,ceilingY:CEILING,saveKey:deckKey};
 }
 const api={active,contains,roomAt,deck,decks,expansionRooms,lifts,liftPrompt,useLift,stationActive,visibleStations,drawLabels,cargoMesh,foregroundCutaway,cameraGeometry:()=>cameraData,cameraPoints:()=>JSON.parse(JSON.stringify(cameraViews)),visualCases,snapshot};
 if(typeof location!=='undefined'&&new URLSearchParams(location.search).has('verify'))api.setDeckForVerification=function(id){
  if(!deckSpecs.some(d=>d.id===id))throw Error('Unknown station deck '+id);currentId=id;transit=null;stationLayout();WC.input?.clear();WC.movement.clearHeld();p.x=stationPlan.spawn.x;p.y=stationPlan.spawn.y;p.jumpHeight=p.vJump=p.flight=p.attack=p.dash=p.moveX=p.moveY=0;cam.x=p.x;cam.y=p.y;pausedRender=false;return snapshot();
 };
 return api;
})();
