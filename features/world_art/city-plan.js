/* Connected urban grid. The old central mission coordinates remain valid. */
const WC_CITY_BOUNDS=1600,WC_CITY_GRID=Object.freeze([-1380,-940,-500,0,500,940,1380]),WC_CITY_ROAD_WIDTH=120;
function wcCityLayout(stage){
 if(![0,1,3].includes(stage))return null;
 const grid=WC_CITY_GRID,buildings=[];
 let seed=933+stage*107;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let ix=0;ix<grid.length-1;ix++)for(let iz=0;iz<grid.length-1;iz++){
  const l=grid[ix],r=grid[ix+1],t=grid[iz],b=grid[iz+1],x=(l+r)/2,z=(t+b)/2;
  if(Math.abs(x)<500&&Math.abs(z)<500)continue;
  // Streets, sidewalks, and a setback share this same block geometry.
  const w=Math.min(r-l-188,184+random()*52),d=Math.min(b-t-188,180+random()*55);
  const near=Math.max(Math.abs(x),Math.abs(z))<1000;
  const h=(near?174:215)+random()*(stage===3?154:114);
  buildings.push({x:x-w/2,y:z-d/2,w,d,h,c:random(),lit:random(),cityBlock:true,near});
 }
 buildings.sort((a,b)=>Math.hypot(a.x+a.w/2,a.y+a.d/2)-Math.hypot(b.x+b.w/2,b.y+b.d/2));
 // A taller landmark stays inside the civic square, away from the north road.
 buildings.push({x:-100,y:-414,w:200,d:110,h:192,c:.18,lit:0,landmark:true,cityBlock:true});
 return {area:WC_CITY_BOUNDS,grid:[...grid],buildings};
}
function wcCityRoadGraph(area){
 const grid=WC_CITY_GRID,nodes=[],edges=[],node=(x,z)=>x+','+z;
 const exists=(x,z)=>x!==0||z!==0;
 for(const x of grid)for(const z of grid)if(exists(x,z))nodes.push({id:node(x,z),x,z});
 for(const x of grid)for(let i=0;i<grid.length-1;i++){
  const a=grid[i],b=grid[i+1];
  if(exists(a,x)&&exists(b,x))edges.push({a:node(a,x),b:node(b,x),x:(a+b)/2,z:x,length:b-a,angle:0,width:WC_CITY_ROAD_WIDTH});
  if(exists(x,a)&&exists(x,b))edges.push({a:node(x,a),b:node(x,b),x,z:(a+b)/2,length:b-a,angle:Math.PI/2,width:WC_CITY_ROAD_WIDTH});
 }
 return {nodes,edges,area,roadWidth:WC_CITY_ROAD_WIDTH};
}
/* Deterministic architecture over immutable campaign collision footprints. */
function wcPlanDowntown(models,stage,buildings,area){
 const chapter=[0,1,3].indexOf(stage);if(chapter<0)return null;
 const ids=Object.keys(models).sort(),groups={};
 function role(id){
  if(id.startsWith('Building_'))return 'building';
  if(id.startsWith('Decal_'))return id.includes('Curve')?'curveDecal':'decal';
  if(id.startsWith('Street_'))return id.includes('Curve')?'curve':id.includes('Intersection')?'junction':id.includes('Asphalt')?'asphalt':'road';
  if(id.startsWith('Sidewalk_'))return id.includes('Corner')?'sideCorner':'sidewalk';
  if(id.startsWith('Floor_'))return 'floor';
  if(id.startsWith('Prop_'))return 'prop';
  if(id.startsWith('Roof_'))return id.startsWith('Roof_Slate')?'slate':'roof';
  if(id.startsWith('DoorFrame_'))return 'frame';
  if(id.startsWith('Door_'))return 'door';
  if(id.startsWith('Entrance_'))return 'entrance';
  if(id.startsWith('Stairs_'))return 'stair';
  if(id.startsWith('Cornice_')||id.startsWith('Brick_TopTrim'))return /90Angle|Corner/.test(id)?'corniceCorner':'cornice';
  if(/BottomTrim|HalfTrim|Ornament_Horizontal|Wall_Guard/.test(id))return 'band';
  if(id.includes('Column')&&!id.includes('Window'))return /Bottom/.test(id)?'columnBase':/Top|Cap/.test(id)?'columnTop':'column';
  if(/90Angle|Corner/.test(id))return 'corner';
  return 'facade';
 }
 for(const id of ids)(groups[role(id)]??=[]).push(id);
 const owned={},cursor={};
 for(const [key,list] of Object.entries(groups)){owned[key]=list.filter((_,i)=>i%3===chapter);cursor[key]=0;}
 const placements=[],shells=[],roadBeds=[],used=new Set();let triangles=0;
 function add(id,x,y,z,w,h,d,angle,kind){
  if(!models[id])throw Error('Unknown downtown asset '+id);
  if(![x,y,z,w,h,d,angle].every(Number.isFinite)||w<=0||h<=0||d<=0)throw Error('Invalid downtown placement '+id);
  placements.push({id,x,y,z,w,h,d,angle,kind});used.add(id);triangles+=models[id].triangles;
 }
 function take(key,fallback){
  const a=owned[key],i=cursor[key]++;
  return i<a.length?a[i]:Array.isArray(fallback)?fallback[(i-a.length)%fallback.length]:fallback;
 }
 const face=(b,n)=>{const a=n*Math.PI/2,c=Math.cos(a),s=Math.sin(a);return {a,c,s,w:n%2?b.d:b.w,depth:n%2?b.w:b.d,x:b.x+b.w/2,z:b.y+b.d/2};};
 const panel=(id,f,t,y,w,h,d,kind,out=0)=>{
  const radius=f.depth/2-d/2+out;
  add(id,f.x+t*f.c+radius*f.s,y,f.z-t*f.s+radius*f.c,w,h,d,f.a,kind);
 };
 const regular=buildings.filter(b=>!b.landmark&&b.w>=50&&b.d>=50&&b.h>=35),landmark=buildings.find(b=>b.landmark)||regular[0];
 if(!landmark||regular.length<6)throw Error('Downtown requires existing urban collision blocks');
 // One authored complete building serves as each district landmark.
 add(owned.building[0],landmark.x+landmark.w/2,0,landmark.y+landmark.d/2,landmark.w,landmark.h,landmark.d,0,'landmark');
 const walls=chapter===0?['Brick_Window_Square_Single','Brick_Plain_3','Brick_Window_Square_Single']:chapter===1?['Brick_Window_Trim_Single','Brick_Plain_3','Brick_Window_Square_Single']:['Metal_Window_Half','Metal_Plain_3','Metal_FirstFloor_Window'];
 for(const [bi,b] of regular.entries()){
  if(b===landmark)continue;
  const x=b.x+b.w/2,z=b.y+b.d/2,h=b.h;
  shells.push({x,y:0,z,w:b.w-2,h:Math.max(1,h-.18),d:b.d-2,kind:'building',color:chapter===0?'#70574d':chapter===1?'#55505a':'#435863'});
  const detailed=bi<12,floors=Math.max(3,Math.min(5,Math.round(h/64))),fh=(h-5)/floors;
  for(let n=0;n<4;n++){
   const f=face(b,n),bays=detailed?3:2,bay=f.w/bays;
   for(let floor=0;floor<floors;floor++)for(let j=0;j<bays;j++){
    // Inner blocks get source window detail on all elevations. Outer blocks
    // keep their mass and a cheaper repeated window pattern.
    const id=cursor.facade<owned.facade.length?take('facade'):detailed?walls[(floor+j+n)%walls.length]:(j===0&&floor%2===0?'Brick_Window_Square_Single':'Brick_Plain_3');
    const e=models[id].extent,thick=Math.min(7,Math.max(1.2,e[2]/e[0]*bay));
    panel(id,f,(j-(bays-1)/2)*bay,1+floor*fh,bay+.02,fh,thick,'facade',.4);
   }
   panel(take('cornice',chapter===2?'Cornice_Metal_Center':'Cornice_Brick_Center'),f,0,h-5,f.w,5.1,4,'cornice',.5);
   if(cursor.band<owned.band.length)panel(take('band'),f,0,Math.max(1,fh-3),f.w,3,3,'masonry-band',.8);
   const colW=Math.min(8,f.w*.10);
   for(const [key,yy,hh] of [['columnBase',0,6],['column',6,Math.max(5,h-12)],['columnTop',h-6,6]])if(cursor[key]<owned[key].length)panel(take(key),f,-f.w/2+colW/2,yy,colW,hh,4,'column',.6);
   if(cursor.corner<owned.corner.length)panel(take('corner'),f,f.w/2-4,1,8,Math.min(24,h-6),5,'masonry-corner',.6);
   if(cursor.corniceCorner<owned.corniceCorner.length)panel(take('corniceCorner'),f,f.w/2-5,h-5,10,5,7,'cornice-corner',.8);
   if(cursor.slate<owned.slate.length)panel(take('slate'),f,0,h-12,Math.min(34,f.w*.5),12,8,'slate-roof',.4);
   const sid=take('sidewalk','Sidewalk_Straight_3m'),rad=f.depth/2+5;
   add(sid,f.x+rad*f.s,.03,f.z+rad*f.c,f.w+10,1.15,10,f.a,'sidewalk');
   if(cursor.sideCorner<owned.sideCorner.length){const t=f.w/2+5;add(take('sideCorner'),f.x+t*f.c+rad*f.s,.04,f.z-t*f.s+rad*f.c,10,1.17,10,f.a,'sidewalk-corner');}
  }
  for(let a=0;a<2;a++)for(let d=0;d<2;d++)add(take('roof','Roof_4x4'),x+(a-.5)*b.w/2,h-.09,z+(d-.5)*b.d/2,b.w/2,.11,b.d/2,0,'roof');
  const n=Math.abs(x)>Math.abs(z)?(x>0?3:1):(z>0?2:0),f=face(b,n);
  if(bi<3){
   const dw=Math.min(36,f.w*.22),dh=Math.min(58,fh-1);
   panel(take('frame','DoorFrame_Trim'),f,0,.3,dw+4,dh+2,3,'door-frame',1);
   panel(take('door','Door_2'),f,0,.7,dw,dh,1.8,'door',1.4);
   if(cursor.entrance<owned.entrance.length)panel(take('entrance'),f,0,.02,dw+8,2.2,6,'entrance',3);
   if(cursor.stair<owned.stair.length)panel(take('stair'),f,0,.05,dw+6,3.5,7,'stair',3);
  }
 }
 const graph=wcCityRoadGraph(area),r=90,scale=10;
 // The intersection bounds include transparent markings beyond the actual
 // asphalt. Place native geometry using its source origin, not its AABB center.
 function nativeRoad(id,x,z,length,angle,kind,depthScale=scale){
  const m=models[id],e=m.extent,center=m.center||[0,0],sx=length==null?scale:length/e[0],sz=depthScale,c=Math.cos(angle),s=Math.sin(angle);
  add(id,x+center[0]*sx*c+center[1]*sz*s,.035,z-center[0]*sx*s+center[1]*sz*c,e[0]*sx,Math.max(.035,e[1]*scale),e[2]*sz,angle,kind);
 }
 function bed(x,z,length,width,angle,kind='network'){
  roadBeds.push({x,z,length,width,angle,kind});
 }
 // One four-lane road width (12 authored meters). Every edge connects two
 // junction origins. A continuous base eliminates cracks and guarantees an
 // asphalt surface below both tiled segments and transparent decal overhangs.
 for(const edge of graph.edges){
  bed(edge.x,edge.z,edge.length,graph.roadWidth,edge.angle);
  const length=edge.length-2*r,count=Math.ceil(length/60),tile=length/count,c=Math.cos(edge.angle),s=Math.sin(edge.angle);
  for(let k=0;k<count;k++){
   const along=(k+.5)*tile-length/2;
   // Both four-lane source variants have exactly the same asphalt width.
   const id=k===0&&((Math.round(edge.x+edge.z)&3)===0)?'Street_4Lane':'Street_4Lane_noSidewalk';
   nativeRoad(id,edge.x+along*c,edge.z-along*s,tile,edge.angle,'road');
  }
 }
 for(const n of graph.nodes){
  // Only the north/south civic-square approaches omit their inward arm.
  const tee=n.x===0&&Math.abs(n.z)===500;
  nativeRoad(tee?'Street_TIntersection':'Street_4WayIntersection',n.x,n.z,null,tee&&n.z>0?Math.PI:0,'intersection');
  bed(n.x,n.z,180,graph.roadWidth,0,'junction');
  if(!tee)bed(n.x,n.z,180,graph.roadWidth,Math.PI/2,'junction');
  else bed(n.x,n.z+(n.z<0?-45:45),90,graph.roadWidth,Math.PI/2,'junction');
 }
 // Two-lane civic access streets join the four-lane arterial at both sides.
 // Keep a consistent 6m asphalt width, including the no-sidewalk variant.
 for(const sign of [-1,1]){
  bed(sign*350,0,300,60,0,'civic-access');
  bed(sign*430,0,100,120,0,'civic-apron');
  for(let i=0;i<3;i++)nativeRoad(i===1?'Street_2Lane':'Street_2Lane_noSidewalk',sign*(285+i*60),0,60,sign<0?Math.PI:0,'access-road');
 }
 // Curved source variants are attached to a real paved perimeter access
 // apron, not dropped into empty ground between disconnected main roads.
 const curves=[];
 for(let i=0;i<owned.curve.length;i++){
  const sx=i%2?1:-1,sz=i<2?1:-1,x=sx*1490,z=sz*1380,a=(i%4)*Math.PI/2;
  bed(sx*1460,z,160,120,0,'perimeter-access');
  bed(x,z,176,176,0,'perimeter-apron');
  curves.push({x,z,a});add(take('curve'),x,.07,z,116,1.12,116,a,'outer-access-curve');
 }
 for(let i=0;i<owned.asphalt.length;i++){
  const sign=i%2?1:-1,x=sign*1450,z=sign*940;
  bed(sign*1430,z,150,120,0,'parking-access');
  add(take('asphalt'),x,.045,z,90,.025,100,0,'asphalt-shoulder');
 }
 for(let i=0;i<owned.decal.length;i++){
  const id=take('decal'),x=i%2?-500:500,z=-370+110*Math.floor(i/2),cross=id.includes('Crosswalk'),line=id.includes('Line')||id.includes('Yellow')||id.includes('Bikelane');
  add(id,x+(cross?0:21),.10,z,cross?66:line?6:14,.02,cross?15:line?54:27,cross?0:Math.PI/2,'road-marking');
 }
 for(let i=0;i<owned.curveDecal.length;i++){
  const p=curves[i%Math.max(1,curves.length)]||{x:1490,z:1380,a:0};
  if(!curves.length){bed(1460,1380,160,120,0,'perimeter-access');bed(p.x,p.z,176,176,0,'perimeter-apron');}
  add(take('curveDecal'),p.x,1.28+i*.02,p.z,100,.02,100,p.a,'curve-marking');
 }
 const plaza=265,side=8,cell=plaza*2/side;
 for(let a=0;a<side;a++)for(let b=0;b<side;b++)add(take('floor','Floor_4x4'),-plaza+(a+.5)*cell,1.08,-plaza+(b+.5)*cell,cell,.12,cell,0,'plaza-floor');
 for(const [i,id] of owned.prop.entries()){
  const b=regular[i%regular.length];
  if(id.includes('ACUnit'))add(id,b.x+b.w*.72,b.h+.02,b.y+b.d*.68,12,8,8,0,'roof-equipment');
  else if(id.includes('Bollard'))add(id,b.x+b.w+3,.04,b.y+b.d-3,3,11,3,0,'street-furniture');
  else if(id.includes('Planter'))add(id,253,1.26,125,29,4.5,29,0,'plaza-planter');
  else add(id,i%2?570:-570,1.24,190+i*27,8,.12,8,0,'road-utility');
 }
 const required=Object.values(owned).flat(),missing=required.filter(id=>!used.has(id));
 if(missing.length)throw Error('Unplaced downtown source models: '+missing.join(', '));
 if(triangles>330000)throw Error('Downtown static triangle budget exceeded '+triangles);
 return {stage,chapter,placements,shells,roadBeds,graph,used:[...used].sort(),required,triangles};
}
if(typeof module!=='undefined'&&module.exports){module.exports=wcPlanDowntown;module.exports.layout=wcCityLayout;module.exports.roadGraph=wcCityRoadGraph;}
