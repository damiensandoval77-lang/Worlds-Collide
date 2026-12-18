// Original six-hero meshes. Armor uses bevelled planes; the existing nineteen-bone rig is retained.
const WC_NAMES=['Faultline','Daybreak','Stormwright','Nightglass','Silkshift','Aegis'];
const WC_PALETTES=[[0xa57457,0x201b18,0x393b40,0xf3963c],[0xd9a582,0x613d27,0xe6e1cf,0xf4c65d],[0xc6a38c,0xc8d5df,0x294461,0x72ddff],[0xc59b83,0x181725,0x252733,0xab8cef],[0x99634c,0x39201e,0x9f3048,0x99e0e2],[0xb77d58,0x30201b,0x345675,0xd9c490]];
function wcMesh(v,idx,hero,positions){
 const out=[],faces=[],female=[1,3,4].includes(hero),P=positions,pal=WC_PALETTES[hero];
 const suit=pal[2],trim=pal[3],dark=[0x20272c,0x777c80,0x162c41,0x121b29,0x222d3b,0x1d3146][hero];
 const broad=hero===0?1.26:hero===5?1.1:female?.88:1;
 const edge=hero===0?0x87949c:hero===1?0xf7ebc6:hero===2?0x617d92:hero===3?0x505870:hero===4?0xc96b7b:0x8aa5b9;
 // Packing in float32 leaves 23 fraction bits here: keep blue even to avoid a carry into green.
 function vertex(point,normal,color,bone){
  const i=out.length/16;out.push(...point,...normal,-1-(color&0xfffffe)/16777216,-1,bone,0,0,0,1,0,0,0);return i;
 }
 function face(a,b,c,color,bone,inside){
  let u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);
  let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],len=Math.hypot(...n);
  if(len<1e-8)return;
  if(inside){const mid=a.map((x,i)=>(x+b[i]+c[i])/3-inside[i]);if(n.reduce((s,x,i)=>s+x*mid[i],0)<0){[b,c]=[c,b];n=n.map(x=>-x);}}
  n=n.map(x=>x/len);const start=out.length/16;vertex(a,n,color,bone);vertex(b,n,color,bone);vertex(c,n,color,bone);faces.push(start,start+1,start+2);
 }
 // Eight-sided bevelled rectangle, with a flat front and back instead of a ball joint.
 const outline=[[-1,-.60],[-.60,-1],[.60,-1],[1,-.60],[1,.60],[.60,1],[-.60,1],[-1,.60]];
 function armor(x,y,z,rows,color,bone=2,tilt=0){
  const co=Math.cos(tilt),si=Math.sin(tilt),T=(X,Y,Z)=>[x+X*co-Y*si,y+X*si+Y*co,z+Z];
  const rings=rows.map(r=>outline.map(o=>T(o[0]*r[1]+(r[3]||0),r[0],o[1]*r[2]+(r[4]||0))));
  const center=[x,y,z];
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<8;k++){const l=(k+1)%8;face(rings[j][k],rings[j+1][k],rings[j][l],color,bone,center);face(rings[j][l],rings[j+1][k],rings[j+1][l],color,bone,center);}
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
  armor((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,rows,color,bone,-Math.atan2(dx,dy));
 }
 function plate(x,y,z,w,h,depth,color,bone=2,tilt=0){armor(x,y,z,[[-h*.5,w*.72,depth*.55],[-h*.34,w,depth],[h*.31,w,depth],[h*.5,w*.72,depth*.6]],color,bone,tilt);}
 // A long chest plane, a narrow flexible waist and a separate pelvis read as a person in armor.
 armor(0,27.2,0,[[-3.8,6.8*broad,3.5],[-2,7.3*broad,4.1],[1.5,7.1*broad,4.1],[3,6.4*broad,3.4]],dark,0);
 armor(0,34.5,0,[[-4.5,5.7*broad,3.3],[1.8,6.5*broad,3.6],[5.3,7.8*broad,4]],dark,1);
 armor(0,42,0,[[-4.7,6.7*broad,3.6],[-2.4,8.4*broad,4.3],[3.4,10.2*broad,4.2],[5.8,8.1*broad,3.2]],suit,2);
 // Overlapping breastplate facets and raised collar; accent is a seam, not an inflated shoulder.
 for(const s of [-1,1]){
  plate(s*4.3*broad,43.6,4.15,4.5*broad,7.6,.58,hero===1?0xf1ebd9:edge,2,s*-.11);
  plate(s*4.0*broad,43.9,4.78,3.8*broad,5.8,.24,suit,2,s*-.11);
  plate(s*3.8*broad,38.2,4,3.3*broad,1.1,.30,trim,2,s*.14);
  plate(s*6.3*broad,30.3,3.5,1.4,2.9,1.0,suit,0,s*.12);
 }
 armor(0,29.7,0,[[-.8,7.0*broad,3.9],[.7,7.0*broad,3.9]],edge,0);
 plate(0,29.8,4.1,1.6,2.8,.5,trim,0);
 ell(0,50.0,0,2.3,3.6,2.2,pal[0],0,2,8,12);
 armor(0,49,-.1,[[-1.9,3.7,2.9],[1.2,3.5,2.7],[2.0,2.7,2.1]],dark,2);
 plate(0,42.8,5.25,hero===0?1.25:.9,4.0,.3,trim,2);
 // Tailored limbs follow the original joints exactly; elbows and knees remain narrow.
 for(const [u,l,h,t,k,f] of [[4,5,6,10,11,12],[7,8,9,13,14,15]]){
  const s=P[u][0]<0?-1:1,arm=hero===0?3.7:hero===5?3.1:female?2.25:2.75;
  segment(P[u],P[l],arm,arm*.93,suit,u);
  segment(P[l],P[h],arm*.87,arm*.84,dark,l);
  ell(...P[l],arm*.65,arm*.65,arm*.65,dark,0,l,6,10);
  plate(P[u][0]*.96,P[u][1]+.9,.0,arm*1.15,4.7,arm*.96,suit,u,s*-.23);
  plate(P[u][0]*.96,P[u][1]+2.15,2.1,arm*.91,1.1,.45,edge,u,s*-.23);
  const fore=[(P[l][0]+P[h][0])/2,(P[l][1]+P[h][1])/2,(P[l][2]+P[h][2])/2];
  plate(fore[0],fore[1],2.15,arm*.77,5.7,.8,hero===0?edge:suit,l,s*-.17);
  plate(fore[0],fore[1]+1,3.02,arm*.5,1.2,.22,trim,l,s*-.17);
  armor(P[h][0],P[h][1],P[h][2],[[-2.6,arm*.64,arm*.63],[-1.6,arm*.8,arm*.74],[1.8,arm*.72,arm*.72],[2.5,arm*.55,arm*.58]],dark,h);
  if(hero===0)for(let n=-1;n<=1;n++)plate(P[h][0]+n*1.3,P[h][1]-.4,P[h][2]+2.6,.53,1.7,.25,edge,h);
  const thigh=hero===0?4:hero===5?3.7:female?2.9:3.3;
  segment(P[t],P[k],thigh,thigh*.87,suit,t);
  segment(P[k],P[f],thigh*.74,thigh*.69,dark,k);
  plate(P[k][0],P[k][1]+.3,2.7,thigh*.7,3.7,.9,edge,k);
  plate(P[k][0],P[k][1]+.3,3.6,thigh*.48,2.5,.26,suit,k);
  plate(P[k][0],P[k][1]-4.5,2.6,thigh*.62,5.5,.65,suit,k);
  plate(P[k][0],P[k][1]-4.6,3.25,.40,3.0,.18,trim,k);
  armor(P[f][0],2.6,1.6,[[-2.2,thigh*.82,3.7],[.0,thigh*.8,3.9],[2.9,thigh*.63,2.5,0,-.8],[4.5,thigh*.55,1.9,0,-1.25]],dark,f);
  plate(P[f][0],1.1,5.55,thigh*.65,1.2,.28,edge,f);
 }
 // Gear silhouettes stay distinct even when the character is only a few dozen pixels tall.
 if(hero===0){
  for(const s of [-1,1]){plate(s*8.8,43.7,4.5,1.6,7.8,.6,0x727c81,2,s*.3);plate(s*8.8,43.7,5.2,.36,5.2,.18,trim,2,s*.3);}
  for(let i=0;i<3;i++)plate(0,35.7-i*2.0,3.8,3.5-i*.3,1.2,.6,suit,1);
 }
 if(hero===1){
  // Short split solar mantle, with bright blade-like tips rather than a padded cape.
  for(const s of [-1,1]){
   plate(s*6.0,44.5,-4.9,4.1,10,.65,0xe8dcae,16,s*.12);
   plate(s*7.8,32.4,-8.5,3.2,16,.5,0xd4c18b,17,s*.16);
   plate(s*8.6,19.6,-12,2.1,11,.42,trim,18,s*.17);
   plate(s*8.7,44.5,-5.6,.5,8,.25,trim,16,s*.12);
  }
  plate(0,43.8,5.6,1.5,4.6,.2,trim,2);
 }
 if(hero===2){
  for(const s of [-1,1]){plate(s*5.0,43.8,-4.8,4.4,11,.65,0x314a67,16,s*-.1);plate(s*5.1,30,-8.3,4.3,17,.5,0x203a54,17);plate(s*5.5,15.2,-12,4.0,14,.4,0x162d45,18,s*-.09);}
  const hand=P[9];armor(hand[0]+1,hand[1]+4,hand[2]+2,[[-20,.65,.65],[18,.65,.65]],0x8b9aa4,9);
  for(const s of [-1,1])plate(hand[0]+1+s*2,hand[1]+22,hand[2]+2,.7,7.4,.9,edge,9,s*-.2);
  armor(hand[0]+1,hand[1]+22.5,hand[2]+2,[[-2.3,.6,.8],[0,1.6,1.5],[3,.05,.05]],trim,9);
 }
 if(hero===3){
  for(const s of [-1,1]){plate(s*3.8,36.2,3.6,.8,8,.4,edge,1,s*-.25);plate(s*6.8,28.7,2.6,1.2,4.8,1.0,0x3c4055,0,s*.12);}
  plate(0,42.8,-4.5,1.3,8,.8,trim,2,.3);
  // A short high collar and a readable violet mask distinguish the assassin from the brawler.
  plate(0,58.1,3.0,3.5,1.5,.7,dark,3);
 }
 if(hero===4){
  for(const s of [-1,1]){plate(s*5.0,42.5,4.7,.45,8.2,.25,trim,2,s*.26);plate(s*3.2,34.3,3.7,.35,5.5,.25,trim,1,s*-.25);}
  plate(0,43.5,-4.6,2.0,6.1,.65,trim,2);
  for(const [b,s]of[[5,-1],[8,1]]){const hand=P[b+1];armor(hand[0],hand[1]+4,hand[2]+1.5,[[-1.8,2.5,2.3],[1.8,2.5,2.3]],suit,b);plate(hand[0],hand[1]+4,hand[2]+3.9,.55,2.6,.18,trim,b);}
 }
 if(hero===5){
  const f=P[5];
  // A tall kite shield has a flat face, a thick bevel and a visible crest.
  armor(f[0]-1,f[1]-2,4,[[-10.8,.7,1.0],[-7.3,5.9,1.2],[5.8,7.1,1.4],[9.0,5.2,1.2],[10.2,1.7,.8]],edge,5,-.12);
  armor(f[0]-1,f[1]-2,5.25,[[-8.9,.5,.3],[-6.5,4.7,.4],[5.1,5.8,.42],[7.6,4.2,.4],[8.4,1.2,.3]],suit,5,-.12);
  plate(f[0]-1,f[1]-.8,5.85,.6,12,.2,trim,5,-.12);
  plate(f[0]-1,f[1]+2.4,5.85,3.8,1.1,.2,trim,5,-.12);
  plate(0,42.7,5.5,1.8,5.5,.3,trim,2);
 }
 // The face stays organic and smaller than the armor silhouette. No oversized shiny shoulder spheres.
 const w=female?3.35:hero===0?4.0:3.65;
 ell(0,57.3,0,w,5.05,3.1,pal[0]);
 armor(0,54.5,.6,[[-2.0,w*.57,1.7],[-.2,w*.79,2.5],[1.9,w*.88,2.7]],pal[0],3);
 for(const s of[-1,1]){
  ell(s*w*.96,57.0,0,.48,1.0,.55,pal[0],0,3,6,8);
  ell(s*1.25,57.9,2.82,.65,.28,.22,0xd9d4c9,0,3,6,8);
  ell(s*1.25,57.9,3.02,.25,.25,.13,hero===2?trim:0x2d2d36,0,3,6,8);
  plate(s*1.25,58.65,2.89,.82,.37,.18,pal[1],3,s*.10);
 }
 ell(0,56.8,3.04,.5,.86,.53,pal[0],0,3,6,8);
 plate(0,55.0,2.83,.93,.27,.16,0x805a52,3);
 armor(0,60.5,-.35,[[-1.5,w*.99,2.9],[.8,w,2.9],[2.4,w*.65,2.2],[2.8,w*.2,1]],pal[1],3);
 armor(0,57.2,-1.9,[[-2.3,w*.8,1.0],[1.6,w,1.5],[3.6,w*.7,1.2]],pal[1],3);
 if(hero===2||hero===3){for(let k=0;k<4;k++)plate(-2+k*.85,60.2-k*.25,1.6,.68,3.0,.85,pal[1],3,-.5);}
 if(hero===4){for(let k=0;k<8;k++){const t=k*Math.PI/4;ell(Math.cos(t)*3.0,60+Math.sin(t)*1.7,-.8,1.15,1.3,1.1,pal[1],0,3,7,9);}}
 if(hero===5){for(const s of[-1,1])for(let k=0;k<4;k++)plate(s*(2.7+.1*k),57.8-k*1.3,-1.6,.55,1.7,.65,pal[1],3,s*.15);}
 if(hero===3){plate(-3.0,57.6,1.0,.95,5.2,.7,pal[1],3,-.25);for(const s of[-1,1])plate(s*1.2,57.95,3.3,.63,.33,.16,trim,3);}
 return [new Float32Array(out),new Uint16Array(faces)];
}
