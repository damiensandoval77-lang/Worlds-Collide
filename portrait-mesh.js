// Original six-hero meshes. Broad material masses and rear silhouettes remain readable at phone size.
// The existing nineteen-bone rig, head positions and animation clips are retained.
const WC_NAMES=['Faultline','Daybreak','Stormwright','Nightglass','Silkshift','Aegis'];
const WC_PALETTES=[[0xa57457,0x201b18,0x514c48,0xffb143],[0xd9a582,0x613d27,0xefe9d8,0xffc459],[0xc6a38c,0xc8d5df,0x345a82,0x86e6ff],[0xc59b83,0x181725,0x484365,0xb18af2],[0x99634c,0x39201e,0xb93d58,0x77e4e6],[0xb77d58,0x30201b,0x3d6384,0xe9c57a]];
function wcMesh(v,idx,hero,positions){
 const out=[],faces=[],female=[1,3,4].includes(hero),P=positions,pal=WC_PALETTES[hero];
 const importedBody=typeof WC_IMPORTED_BODIES!=='undefined';
 const suit=pal[2],trim=pal[3],dark=[0x292b30,0x746e68,0x20354c,0x25243c,0x263342,0x24374c][hero];
 const broad=hero===0?1.26:hero===5?1.1:female?.88:1;
 const edge=hero===0?0x9a9185:hero===1?0xffedba:hero===2?0xb3ccd9:hero===3?0x777395:hero===4?0xe18394:0xacbcc6;
 // Packing in float32 leaves 23 fraction bits here: keep blue even to avoid a carry into green.
 function vertex(point,normal,color,bone){
  const i=out.length/16;out.push(...point,...normal,-1-(color&0xfffffe)/16777216,-1,bone,0,0,0,1,0,0,0);return i;
 }
 function face(a,b,c,color,bone,inside,normalFor){
  let u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);
  let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],len=Math.hypot(...n);
  if(len<1e-8)return;
  if(inside){const mid=a.map((x,i)=>(x+b[i]+c[i])/3-inside[i]);if(n.reduce((s,x,i)=>s+x*mid[i],0)<0){[b,c]=[c,b];n=n.map(x=>-x);}}
  n=n.map(x=>x/len);const start=out.length/16;vertex(a,normalFor?normalFor(a,n):n,color,bone);vertex(b,normalFor?normalFor(b,n):n,color,bone);vertex(c,normalFor?normalFor(c,n):n,color,bone);faces.push(start,start+1,start+2);
 }
 // Eight-sided bevelled rectangle, with a flat front and back instead of a ball joint.
 const outline=[[-1,-.60],[-.60,-1],[.60,-1],[1,-.60],[1,.60],[.60,1],[-.60,1],[-1,.60]];
 function armor(x,y,z,rows,color,bone=2,tilt=0,smooth=0){
  const co=Math.cos(tilt),si=Math.sin(tilt),T=(X,Y,Z)=>[x+X*co-Y*si,y+X*si+Y*co,z+Z];
  const rings=rows.map(r=>outline.map(o=>T(o[0]*r[1]+(r[3]||0),r[0],o[1]*r[2]+(r[4]||0))));
  const center=[x,y,z];
  // Blend only the side faces of flexible suit sections; hard armor plates and caps stay crisp.
  const normalFor=smooth?(q,n)=>{const X=(q[0]-x)*co+(q[1]-y)*si,Z=q[2]-z;const l=Math.hypot(X,Z)||1;const radial=[X/l*co,X/l*si,Z/l];const v=n.map((v,i)=>v*(1-smooth)+radial[i]*smooth);const m=Math.hypot(...v)||1;return v.map(v=>v/m);}:null;
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<8;k++){const l=(k+1)%8;face(rings[j][k],rings[j+1][k],rings[j][l],color,bone,center,normalFor);face(rings[j][l],rings[j+1][k],rings[j+1][l],color,bone,center,normalFor);}
  for(const j of [0,rings.length-1]){const r=rows[j],c=T(r[3]||0,r[0],r[4]||0);for(let k=0;k<8;k++)face(c,rings[j][k],rings[j][(k+1)%8],color,bone,center);}
 }
 function ell(x,y,z,rx,ry,rz,color,tilt=0,bone=3,rings=10,sides=16){
  const start=out.length/16,co=Math.cos(tilt),si=Math.sin(tilt);
  for(let j=0;j<=rings;j++)for(let k=0;k<=sides;k++){
   const t=Math.PI*j/rings,p=2*Math.PI*k/sides,nx=Math.sin(t)*Math.cos(p),ny=Math.cos(t),nz=Math.sin(t)*Math.sin(p),X=rx*nx,Y=ry*ny,NX=nx/rx,NY=ny/ry,NZ=nz/rz,L=Math.hypot(NX,NY,NZ);
   vertex([x+X*co-Y*si,y+X*si+Y*co,z+rz*nz],[(NX*co-NY*si)/L,(NX*si+NY*co)/L,NZ/L],color,bone);
  }
  for(let j=0;j<rings;j++)for(let k=0;k<sides;k++){const a=start+j*(sides+1)+k,b=a+sides+1;faces.push(a,b,a+1,a+1,b,b+1);}
 }
 function segment(a,b,rx,rz,color,bone,armored=true){
  const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),rows=armored?[[-L*.53,rx*.68,rz*.68],[-L*.42,rx*.93,rz*.9],[L*.15,rx,rz],[L*.48,rx*.74,rz*.72],[L*.54,rx*.64,rz*.64]]:[[-L*.54,rx*.72,rz*.7],[0,rx,rz],[L*.53,rx*.65,rz*.65]];
  armor((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,rows,color,bone,-Math.atan2(dx,dy),hero===0?.24:hero===5?.40:.68);
 }
 function plate(x,y,z,w,h,depth,color,bone=2,tilt=0){armor(x,y,z,[[-h*.5,w*.72,depth*.55],[-h*.34,w,depth],[h*.31,w,depth],[h*.5,w*.72,depth*.6]],color,bone,tilt);}
 // Flat inlays use only a few triangles. They make large legible costume breaks without
 // increasing the CPU-skinned mesh cost with many stacked bevelled boxes.
 function inlay(points,z,color,bone=2,side=-1){
  const c=points.reduce((a,p)=>[a[0]+p[0]/points.length,a[1]+p[1]/points.length],[0,0]),inside=[c[0],c[1],z-side];
  for(let i=1;i<points.length-1;i++)face([...points[0],z],[...points[i],z],[...points[i+1],z],color,bone,inside);
 }
 function seam(ax,ay,bx,by,width,z,color,bone=2,side=-1){
  const d=Math.hypot(bx-ax,by-ay)||1,nx=(ay-by)*width/d*.5,ny=(bx-ax)*width/d*.5;
  inlay([[ax+nx,ay+ny],[bx+nx,by+ny],[bx-nx,by-ny],[ax-nx,ay-ny]],z,color,bone,side);
 }
 function rearBadge(x,y,z,w,h,color,bone=2,tilt=0){
  const co=Math.cos(tilt),si=Math.sin(tilt);
  inlay(outline.map(p=>[x+p[0]*w*co-p[1]*h*si,y+p[0]*w*si+p[1]*h*co]),z,color,bone);
 }
 // A long chest plane, a narrow flexible waist and a separate pelvis read as a person in armor.
 if(!importedBody)armor(0,27.2,0,[[-3.8,6.8*broad,3.5],[-2,7.3*broad,4.1],[1.5,7.1*broad,4.1],[3,6.4*broad,3.4]],dark,0);
 if(!importedBody)armor(0,34.5,0,[[-4.5,5.7*broad,3.3],[1.8,6.5*broad,3.6],[5.3,7.8*broad,4]],dark,1,0,.65);
 if(!importedBody)armor(0,42,0,[[-4.7,6.7*broad,3.6],[-2.4,8.4*broad,4.3],[3.4,10.2*broad,4.2],[5.8,8.1*broad,3.2]],suit,2);
 // Overlapping breastplate facets and raised collar; accent is a seam, not an inflated shoulder.
 for(const s of [-1,1]){
  plate(s*4.3*broad,43.6,4.15,4.5*broad,7.6,.58,hero===1?0xf1ebd9:edge,2,s*-.11);
  plate(s*4.0*broad,43.9,4.78,3.8*broad,5.8,.24,suit,2,s*-.11);
  plate(s*3.8*broad,38.2,4,3.3*broad,1.1,.30,trim,2,s*.14);
  plate(s*6.3*broad,30.3,3.5,1.4,2.9,1.0,suit,0,s*.12);
 }
 armor(0,29.7,0,[[-.8,7.0*broad,3.9],[.7,7.0*broad,3.9]],edge,0);
 plate(0,29.8,4.1,1.6,2.8,.5,trim,0);
 if(!importedBody)ell(0,50.0,0,2.3,3.6,2.2,pal[0],0,2,8,12);
 armor(0,49,-.1,[[-1.9,3.7,2.9],[1.2,3.5,2.7],[2.0,2.7,2.1]],wcNightglassMaterials.color(hero,'neck-collar',dark),2);
 plate(0,42.8,5.25,hero===0?1.25:.9,4.0,.3,trim,2);
 // Tailored limbs follow the original joints exactly; elbows and knees remain narrow.
 for(const [u,l,h,t,k,f] of [[4,5,6,10,11,12],[7,8,9,13,14,15]]){
  const s=P[u][0]<0?-1:1,arm=hero===0?3.7:hero===5?3.1:female?2.25:2.75;
  if(!importedBody)segment(P[u],P[l],arm,arm*.93,suit,u);
  if(!importedBody)segment(P[l],P[h],arm*.87,arm*.84,dark,l);
  if(!importedBody)ell(...P[l],arm*.65,arm*.65,arm*.65,dark,0,l,6,10);
  plate(P[u][0]*.96,P[u][1]+.9,.0,arm*1.15,4.7,arm*.96,suit,u,s*-.23);
  plate(P[u][0]*.96,P[u][1]+2.15,2.1,arm*.91,1.1,.45,edge,u,s*-.23);
  const fore=[(P[l][0]+P[h][0])/2,(P[l][1]+P[h][1])/2,(P[l][2]+P[h][2])/2];
  plate(fore[0],fore[1],2.15,arm*.77,5.7,.8,hero===0?edge:suit,l,s*-.17);
  plate(fore[0],fore[1]+1,3.02,arm*.5,1.2,.22,trim,l,s*-.17);
  if(!importedBody)armor(P[h][0],P[h][1],P[h][2],[[-2.6,arm*.64,arm*.63],[-1.6,arm*.8,arm*.74],[1.8,arm*.72,arm*.72],[2.5,arm*.55,arm*.58]],dark,h);
  if(hero===0)for(let n=-1;n<=1;n++)plate(P[h][0]+n*1.3,P[h][1]-.4,P[h][2]+2.6,.53,1.7,.25,edge,h);
  const thigh=hero===0?4:hero===5?3.7:female?2.9:3.3;
  if(!importedBody)segment(P[t],P[k],thigh,thigh*.87,suit,t);
  if(!importedBody)segment(P[k],P[f],thigh*.74,thigh*.69,dark,k);
  plate(P[k][0],P[k][1]+.3,2.7,thigh*.7,3.7,.9,edge,k);
  plate(P[k][0],P[k][1]+.3,3.6,thigh*.48,2.5,.26,suit,k);
  plate(P[k][0],P[k][1]-4.5,2.6,thigh*.62,5.5,.65,suit,k);
  plate(P[k][0],P[k][1]-4.6,3.25,.40,3.0,.18,trim,k);
  if(!importedBody)armor(P[f][0],2.6,1.6,[[-2.2,thigh*.82,3.7],[.0,thigh*.8,3.9],[2.9,thigh*.63,2.5,0,-.8],[4.5,thigh*.55,1.9,0,-1.25]],dark,f);
  plate(P[f][0],1.1,5.55,thigh*.65,1.2,.28,edge,f);
  // Boots and forearms keep a deliberate color break in the normal rear camera.
  rearBadge(fore[0],fore[1],-arm*.88,arm*.64,2.5,hero===1?0xe4d7ac:suit,l,s*-.17);
  seam(fore[0]-arm*.58,fore[1]+1.4,fore[0]+arm*.58,fore[1]+1.4,1.1,-arm*.89,trim,l);
  rearBadge(P[k][0],P[k][1]-4.4,-thigh*.71,thigh*.53,2.45,hero===0?0x80776b:suit,k);
  rearBadge(P[f][0],2.6,-2.43,thigh*.60,.78,hero===0?trim:edge,f);
 }
 // Gear silhouettes stay distinct even when the character is only a few dozen pixels tall.
 if(hero===0){
  for(const s of [-1,1]){plate(s*8.8,43.7,4.5,1.6,7.8,.6,0x727c81,2,s*.3);plate(s*8.8,43.7,5.2,.36,5.2,.18,trim,2,s*.3);}
  for(let i=0;i<3;i++)plate(0,35.7-i*2.0,3.8,3.5-i*.3,1.2,.6,suit,1);
  // One heavier shoulder and an exposed split basalt carapace: recognisable from behind.
  armor(P[4][0]-.7,P[4][1]+1.5,0,[[-3.5,4.4,3.8],[1.6,5.25,4.4],[4.7,3.7,3.2]],0x8b7966,4,-.2);
  armor(0,42,-4.45,[[-5.2,6.6,.6],[1.3,8.4,1.15],[5.1,6.0,.7]],0x736959,2);
  rearBadge(-4.2,44,-5.63,3.0,3.1,0x988675,2,-.14);
  rearBadge(4.0,43.0,-5.64,3.6,3.7,0x4b4745,2,.12);
  for(const a of [[-.4,47.0,1.8,44.8],[1.8,44.8,-.6,42.2],[-.6,42.2,.7,37.0],[-.6,42.2,-6.6,40.2],[1.8,44.8,7.0,45.5]])seam(...a,1.25,-5.82,trim,2);
  seam(P[4][0]-4.0,P[4][1]+2.1,P[4][0]+1.9,P[4][1]-1.7,1.55,-4.52,trim,4);
  rearBadge(0,29.9,-4.05,6.2,.65,trim,0);
 }
 if(hero===1){
  // Short split solar mantle, with bright blade-like tips rather than a padded cape.
  for(const s of [-1,1]){
   armor(s*6.4,43.5,-5.0,[[-5.8,3.1,.55],[2.0,5.7,.75],[5.9,3.0,.55]],0xf8edcf,16,s*.18);
   plate(s*8.1,32.4,-8.5,3.8,16,.5,0xf1dfaa,17,s*.18);
   plate(s*9.4,19.6,-12,2.7,11,.42,trim,18,s*.2);
   seam(s*7.8,39.0,s*9.3,47.4,2.2,-5.86,trim,16);
   seam(s*8.2,26.0,s*10.8,37.6,1.6,-9.04,trim,17);
  }
  // Solar disc and long mantle tips form a bright wing silhouette in flight and on foot.
  rearBadge(0,44.6,-5.9,3.3,4.0,trim,16);
  rearBadge(0,44.6,-5.94,1.65,2.1,0xfff3d2,16);
  plate(0,43.8,5.6,1.5,4.6,.2,trim,2);
 }
 if(hero===2){
  for(const s of [-1,1]){
   plate(s*5.0,43.8,-4.8,4.4,11,.65,0x9dbdce,16,s*-.1);
   plate(s*5.1,30,-8.3,4.3,17,.5,0x3c638b,17);
   plate(s*5.5,15.2,-12,4.0,14,.4,0x213e60,18,s*-.09);
   seam(s*7.2,38.8,s*8.6,47.5,1.4,-5.5,trim,16);
   seam(s*8.1,22.5,s*8.1,37.5,1.45,-8.84,trim,17);
   seam(s*7.6,9.1,s*8.4,20.8,1.25,-12.45,trim,18);
  }
  inlay([[-2.7,48],[1.2,48],[-.8,44],[3.0,44],[-2.6,38.8],[-.9,43.0],[-3.7,43.0]],-5.58,0x466b94,16);
  const hand=P[9];armor(hand[0]+1,hand[1]+4,hand[2]+2,[[-20,.85,.85],[18,.85,.85]],0xb9cbd1,9);
  for(const s of [-1,1])plate(hand[0]+1+s*3.2,hand[1]+23,hand[2]+2,.85,8.2,1.0,edge,9,s*-.25);
  armor(hand[0]+1,hand[1]+23.5,hand[2]+2,[[-3.4,.6,.7],[0,2.65,2.4],[4.3,.08,.08]],trim,9);
 }
 if(hero===3){
  for(const s of [-1,1]){plate(s*3.8,36.2,3.6,.8,8,.4,edge,1,s*-.25);plate(s*6.8,28.7,2.6,1.2,4.8,1.0,0x3c4055,0,s*.12);}
  // A short diagonal scarf and a narrow assassin silhouette, never a full heavy cape.
  plate(0,46.1,-4.7,6.1,4.1,.65,wcNightglassMaterials.color(hero,'scarf-root',0x8c67bd),16,-.12);
  plate(-5.0,37.4,-7.0,2.15,12.8,.4,wcNightglassMaterials.color(hero,'scarf-middle',0x76549f),17,-.28);
  plate(-7.7,27.0,-10.2,1.65,9.6,.32,wcNightglassMaterials.color(hero,'scarf-tip',0xb18af2),18,-.22);
  rearBadge(2.6,40.8,-4.54,3.0,3.3,0x60527e,2,-.16);
  seam(-5.9,45.8,5.2,37.0,1.35,-4.61,0xc8b5df,2);
  // A short high collar and a readable violet mask distinguish the assassin from the brawler.
  plate(0,58.1,3.0,3.5,1.5,.7,dark,3);
 }
 if(hero===4){
  for(const s of [-1,1]){plate(s*5.0,42.5,4.7,.45,8.2,.25,trim,2,s*.26);plate(s*3.2,34.3,3.7,.35,5.5,.25,trim,1,s*-.25);}
  // Twin filament cartridges are the large rear landmark, with pale cyan cable routes.
  armor(0,42.2,-4.5,[[-5.1,5.2,.65],[3.8,5.7,1.0],[5.0,3.7,.6]],0x712a43,2);
  for(const s of [-1,1]){
   armor(s*3.1,42.8,-5.7,[[-3.5,1.8,.7],[-2.5,2.2,1.0],[2.5,2.2,1.0],[3.5,1.8,.7]],0xcee5dd,2);
   rearBadge(s*3.1,42.8,-6.78,1.55,2.4,trim,2);
   seam(s*3.2,39.5,s*6.3,36.8,1.3,-5.6,trim,2);
  }
  rearBadge(0,33.7,-3.9,4.3,1.3,0xd97689,1);
  for(const [b,s]of[[5,-1],[8,1]]){const hand=P[b+1];armor(hand[0],hand[1]+4,hand[2]+1.5,[[-1.8,2.5,2.3],[1.8,2.5,2.3]],suit,b);plate(hand[0],hand[1]+4,hand[2]+3.9,.55,2.6,.18,trim,b);}
 }
 if(hero===5){
  const f=P[5];
  // A tall kite shield has a flat face, a thick bevel and a visible crest.
  armor(f[0]-1,f[1]-2,4,[[-10.8,.7,1.0],[-7.3,5.9,1.2],[5.8,7.1,1.4],[9.0,5.2,1.2],[10.2,1.7,.8]],edge,5,-.12);
  armor(f[0]-1,f[1]-2,5.25,[[-8.9,.5,.3],[-6.5,4.7,.4],[5.1,5.8,.42],[7.6,4.2,.4],[8.4,1.2,.3]],suit,5,-.12);
  plate(f[0]-1,f[1]-.8,5.85,.6,12,.2,trim,5,-.12);
  plate(f[0]-1,f[1]+2.4,5.85,3.8,1.1,.2,trim,5,-.12);
  // The shield's rear is dressed as carefully as its face; it is visible while advancing.
  rearBadge(f[0]-1,f[1]-2,2.52,5.6,8.2,0xb49150,5,-.12);
  rearBadge(f[0]-1,f[1]-2,2.48,4.5,6.7,0x36516d,5,-.12);
  seam(f[0]-1.2,f[1]-8.1,f[0]-.2,f[1]+5.1,1.45,2.44,trim,5);
  armor(0,43,-4.3,[[-5.1,6.0,.5],[3.1,8.1,.8],[5.0,5.4,.5]],0x506e89,2);
  for(const s of [-1,1])seam(s*6.4,46.9,s*4.8,39.4,1.7,-5.17,trim,2);
  inlay([[-2.3,46.5],[2.3,46.5],[2.3,41.6],[0,38.9],[-2.3,41.6]],-5.2,trim,2);
  rearBadge(0,29.8,-4.04,6.1,.72,trim,0);
  plate(0,42.7,5.5,1.8,5.5,.3,trim,2);
 }
 // Imported Quaternius face, eye, eyebrow and hair geometry.
 // Existing unit fixtures intentionally exercise the procedural fallback only;
 // assembled game always defines WC_IMPORTED_HEADS and fails explicitly on bad data.
 if(typeof WC_IMPORTED_HEADS!=='undefined'){
  const h=WC_IMPORTED_HEADS.heads[hero];
  if(importedBody){
   const source=WC_IMPORTED_BODIES.bodies[hero],reserve=Math.min(2600,h.levels[0].triangles);
   const level=source.levels.find(v=>v.triangles<=12000-faces.length/3-reserve-400&&out.length/16+v.vertices<63000);
   if(!level||source.hero!==hero)throw Error('Imported body exceeds budget: '+hero);
   const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),vb=bytes(level.data),ib=bytes(level.indices),v=new DataView(vb.buffer),i=new DataView(ib.buffer),offset=out.length/16;
   if(v.byteLength!==level.vertices*44||i.byteLength!==level.triangles*6)throw Error('Imported body data length mismatch');
   const baseColors=[dark,dark,suit,pal[0],suit,dark,dark,suit,dark,dark,suit,dark,dark,suit,dark,dark];
   for(let j=0;j<level.vertices;j++){
    const b=j*44,point=[0,4,8].map(k=>v.getFloat32(b+k,true)),normal=[12,16,20].map(k=>v.getFloat32(b+k,true));
    const bones=[0,1,2,3].map(k=>v.getUint8(b+24+k)),weights=[0,1,2,3].map(k=>v.getFloat32(b+28+k*4,true));
    if(!point.concat(normal,weights).every(Number.isFinite)||bones.some(b=>b>15)||Math.abs(weights.reduce((a,b)=>a+b,0)-1)>.001)throw Error('Invalid weighted body');
    const channels=[16,8,0].map(shift=>Math.round(weights.reduce((sum,w,k)=>sum+w*((baseColors[bones[k]]>>shift)&255),0)));
    const color=(channels[0]<<16)|(channels[1]<<8)|(channels[2]&254);
    out.push(...point,...normal,-1-(color&0xfffffe)/16777216,-1,...bones,...weights);
   }
   for(let j=0;j<i.byteLength;j+=2){const index=i.getUint16(j,true);if(index>=level.vertices)throw Error('Imported body index');faces.push(offset+index);}
   if(typeof document!=='undefined')document.documentElement.dataset.importedCharacterBodies='weighted-65-to-19';
  }
  const budget=12000-faces.length/3-400;
  if(!h||h.hero!==WC_NAMES[hero])throw Error('Imported head identity mismatch');
  const lod=h.levels.find(v=>v.triangles<=budget&&out.length/16+v.vertices<65536);
  if(!lod)throw Error('Imported head exceeds existing geometry budget: '+h.hero);
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),vb=bytes(lod.data),ib=bytes(lod.indices),v=new DataView(vb.buffer),i=new DataView(ib.buffer),offset=out.length/16;
  if(v.byteLength!==lod.vertices*28||i.byteLength!==lod.triangles*6)throw Error('Imported head data length mismatch');
  for(let j=0;j<lod.vertices;j++){const b=j*28,point=[0,4,8].map(k=>v.getFloat32(b+k,true)),normal=[12,16,20].map(k=>v.getFloat32(b+k,true)),color=v.getUint32(b+24,true);if(!point.concat(normal).every(Number.isFinite))throw Error('Invalid imported vertex');vertex(point,normal,color,3);}
  for(let j=0;j<i.byteLength;j+=2){const index=i.getUint16(j,true);if(index>=lod.vertices)throw Error('Invalid imported index');faces.push(offset+index);}
  if(hero===3){plate(0,58.1,4.0,3.3,1.1,.35,dark,3);for(const s of[-1,1])plate(s*1.2,57.95,4.25,.63,.33,.16,trim,3);}
  if(typeof document!=='undefined')document.documentElement.dataset.importedCharacterHeads=WC_IMPORTED_HEADS.sourceSHA256.slice(0,12);
  return [Float32Array.from(out),Uint16Array.from(faces)];
 }
 // The face stays organic and smaller than the armor silhouette. No oversized shiny shoulder spheres.
 const w=female?3.35:hero===0?4.0:3.65;
 ell(0,57.3,0,w,5.05,3.1,wcNightglassMaterials.color(hero,'head',pal[0]));
 armor(0,54.5,.6,[[-2.0,w*.57,1.7],[-.2,w*.79,2.5],[1.9,w*.88,2.7]],wcNightglassMaterials.color(hero,'jaw',pal[0]),3);
 for(const s of[-1,1]){
  ell(s*w*.96,57.0,0,.48,1.0,.55,wcNightglassMaterials.color(hero,'ear',pal[0]),0,3,6,8);
  ell(s*1.25,57.9,2.82,.65,.28,.22,0xd9d4c9,0,3,6,8);
  ell(s*1.25,57.9,3.02,.25,.25,.13,hero===2?trim:0x2d2d36,0,3,6,8);
  plate(s*1.25,58.65,2.89,.82,.37,.18,pal[1],3,s*.10);
 }
 ell(0,56.8,3.04,.5,.86,.53,wcNightglassMaterials.color(hero,'nose',pal[0]),0,3,6,8);
 plate(0,55.0,2.83,.93,.27,.16,0x805a52,3);
 armor(0,60.5,-.35,[[-1.5,w*.99,2.9],[.8,w,2.9],[2.4,w*.65,2.2],[2.8,w*.2,1]],pal[1],3);
 armor(0,57.2,-1.9,[[-2.3,w*.8,1.0],[1.6,w,1.5],[3.6,w*.7,1.2]],pal[1],3);
 if(hero===2||hero===3){for(let k=0;k<4;k++)plate(-2+k*.85,60.2-k*.25,1.6,.68,3.0,.85,pal[1],3,-.5);}
 if(hero===4){for(let k=0;k<8;k++){const t=k*Math.PI/4;ell(Math.cos(t)*3.0,60+Math.sin(t)*1.7,-.8,1.15,1.3,1.1,pal[1],0,3,7,9);}}
 if(hero===5){for(const s of[-1,1])for(let k=0;k<4;k++)plate(s*(2.7+.1*k),57.8-k*1.3,-1.6,.55,1.7,.65,pal[1],3,s*.15);}
 if(hero===3){plate(-3.0,57.6,1.0,.95,5.2,.7,pal[1],3,-.25);for(const s of[-1,1])plate(s*1.2,57.95,3.3,.63,.33,.16,trim,3);}
 return [new Float32Array(out),new Uint16Array(faces)];
}
