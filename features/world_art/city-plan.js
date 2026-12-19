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
 const placements=[],shells=[],used=new Set();let triangles=0;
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
  const floors=Math.max(2,Math.min(4,Math.round(h/38))),fh=(h-5)/floors;
  for(let n=0;n<4;n++){
   const f=face(b,n),bay=f.w/2;
   for(let floor=0;floor<floors;floor++)for(let j=0;j<2;j++){
    const id=take('facade',walls),e=models[id].extent,thick=Math.min(7,Math.max(1.2,e[2]/e[0]*bay));
    panel(id,f,(j-.5)*bay,1+floor*fh,bay+.02,fh,thick,'facade',.4);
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
   const dw=Math.min(22,f.w*.22),dh=Math.min(36,fh-1);
   panel(take('frame','DoorFrame_Trim'),f,0,.3,dw+4,dh+2,3,'door-frame',1);
   panel(take('door','Door_2'),f,0,.7,dw,dh,1.8,'door',1.4);
   if(cursor.entrance<owned.entrance.length)panel(take('entrance'),f,0,.02,dw+8,2.2,6,'entrance',3);
   if(cursor.stair<owned.stair.length)panel(take('stair'),f,0,.05,dw+6,3.5,7,'stair',3);
  }
 }
 const grid=[-570,-285,0,285,570].filter(x=>Math.abs(x)<area),r=69;
 for(const x of grid)for(const z of grid){
  if(Math.abs(x)<282&&Math.abs(z)<282)continue;
  add(take('junction','Street_4WayIntersection'),x,.01,z,r*2,1.1,r*2,0,'intersection');
 }
 const edges=[-area,...grid.flatMap(x=>[x-r,x+r]),area];
 for(const s of grid)for(let i=0;i<edges.length-1;i+=2){
  const a=edges[i],b=edges[i+1],len=b-a,mid=(a+b)/2;
  if(len<=0||Math.abs(s)<282&&Math.abs(mid)<282)continue;
  const count=Math.max(1,Math.ceil(len/74));
  for(let j=0;j<count;j++){
   const t=a+(j+.5)*len/count;
   add(take('road',['Street_4Lane','Street_2Lane']),t,.01,s,len/count,1.05,108,0,'road');
   add(take('road',['Street_4Lane','Street_2Lane']),s,.02,t,len/count,1.05,108,Math.PI/2,'road');
  }
 }
 for(let i=0;i<owned.asphalt.length;i++)add(take('asphalt'),(i%2?1:-1)*(area-63),.04,0,100,.10,120,Math.PI/2,'asphalt-shoulder');
 const curves=[];
 for(let i=0;i<owned.curve.length;i++){
  const x=(i%2?1:-1)*(area-72),z=(i<2?1:-1)*(area-72),a=i*Math.PI/2;
  curves.push({x,z,a});add(take('curve'),x,.06,z,116,1.12,116,a,'outer-access-curve');
 }
 for(let i=0;i<owned.decal.length;i++){
  const id=take('decal'),x=i%2?-570:570,z=-410+110*Math.floor(i/2),cross=id.includes('Crosswalk'),line=id.includes('Line')||id.includes('Yellow')||id.includes('Bikelane');
  add(id,x+(cross?0:21),1.22,z,cross?66:line?6:14,.02,cross?15:line?54:27,cross?0:Math.PI/2,'road-marking');
 }
 for(let i=0;i<owned.curveDecal.length;i++){const p=curves[i%Math.max(1,curves.length)]||{x:area-72,z:area-72,a:0};add(take('curveDecal'),p.x,1.28+i*.02,p.z,100,.02,100,p.a,'curve-marking');}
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
 if(triangles>170000)throw Error('Downtown static triangle budget exceeded '+triangles);
 return {stage,chapter,placements,shells,used:[...used].sort(),required,triangles};
}
if(typeof module!=='undefined'&&module.exports)module.exports=wcPlanDowntown;
