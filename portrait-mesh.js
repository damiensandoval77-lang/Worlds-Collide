// Original portrait-inspired head geometry; existing skeletal animation retained.
const WC_NAMES=['Faultline','Daybreak','Stormwright','Nightglass','Silkshift','Aegis'];
const WC_PALETTES=[[0x9b6950,0x211b19,0x302a28,0xf27c35],[0xd9a582,0x5b3b23,0xf2eee2,0xd9a842],[0xc6a38c,0xc8d5df,0x344d69,0x69cfff],[0xc59b83,0x17151d,0x242631,0x786ca0],[0x99634c,0x39201e,0x9f2337,0x24202d],[0xb77d58,0x30201b,0x395b86,0xbfcddd]];
function wcMesh(v,idx,hero,positions){
 const out=[],faces=[],female=hero>=3,pal=WC_PALETTES[hero];
 const P=positions; const suit=pal[2],trim=pal[3],dark=[0x282326,0xb8b7ae,0x23354a,0x191b24,0x24202d,0x243c54][hero];
 function ell(x,y,z,rx,ry,rz,color,tilt=0,bone=3){
 const start=out.length/16, rings=rx<1.5?10:18, sides=rx<1.5?16:28, co=Math.cos(tilt),si=Math.sin(tilt);
 for(let j=0;j<=rings;j++)for(let k=0;k<=sides;k++){
 let t=Math.PI*j/rings,p=2*Math.PI*k/sides, nx=Math.sin(t)*Math.cos(p),ny=Math.cos(t),nz=Math.sin(t)*Math.sin(p);
 let X=rx*nx,Y=ry*ny,NX=nx/rx,NY=ny/ry,NZ=nz/rz,L=Math.hypot(NX,NY,NZ);
 out.push(x+X*co-Y*si,y+X*si+Y*co,z+rz*nz,(NX*co-NY*si)/L,(NX*si+NY*co)/L,NZ/L,-1-color/16777216,-1,bone,0,0,0,1,0,0,0)}
 for(let j=0;j<rings;j++)for(let k=0;k<sides;k++){let a=start+j*(sides+1)+k,b=a+sides+1;faces.push(a,b,a+1,a+1,b,b+1)}
 }
 // New complete body geometry built on the original rest-pose skeleton.
 function segment(a,b,rx,rz,c,bone){const dx=b[0]-a[0],dy=b[1]-a[1];ell((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,rx,Math.hypot(dx,dy)/2+rx*.55,rz,c,-Math.atan2(dx,dy),bone)}
 const broad=hero===0?1.32:female?.87:1;
 ell(0,28,0,(female?7.3:7.7)*broad,5.7,4.1,dark,0,0);
 ell(0,35,0,(female?5.9:7.2)*broad,7.4,4.4,suit,0,1);
 ell(0,42,0,(female?8.1:9.1)*broad,8.0,5.0,suit,0,2);
 ell(0,50,0,2.65,4,2.6,pal[0],0,2);
 ell(0,29.3,0,7.3*broad,1.1,4.45,trim,0,0);
 for(const [u,l,h,t,k,f] of [[4,5,6,10,11,12],[7,8,9,13,14,15]]){
  const sign=P[u][0]<0?-1:1;
  segment(P[u],P[l],3.2*broad,3.3*broad,suit,u);
  segment(P[l],P[h],2.6*broad,2.7*broad,dark,l);
  ell(...P[h],2.2*broad,3.1,2.2*broad,hero===0?pal[0]:dark,0,h);
  ell(P[u][0]*.90,P[u][1]+1.3,0,3.9*broad,3.4,3.7,hero===4?suit:trim,sign*-.22,u);
  ell((P[l][0]+P[h][0])/2,(P[l][1]+P[h][1])/2,0,2.75*broad,3.3,2.9,trim,sign*-.25,l);
  segment(P[t],P[k],3.5*broad,3.5,suit,t);
  segment(P[k],P[f],2.65*broad,2.8,dark,k);
  ell(P[k][0],P[k][1],2.0,2.8*broad,2.8,1.7,trim,0,k);
  ell(P[f][0],2.7,1.6,2.8*broad,2.4,4.4,dark,0,f);
  ell(sign*3.6*broad,43,3.6,3.9*broad,3.2,1.65,hero===1?0xe8e3d6:suit,sign*-.16,2);
 }
 // Original chest insignia and distinct costume accents.
 ell(0,42.4,5.0,1.55,2.3,.65,trim,0,2);
 if(hero===0){for(let i=0;i<5;i++)ell((i%2?1:-1)*(2+i*.8),46-i*3,4.6,.5,2.2,.5,trim,(i%2?1:-1)*.6,2)}
 if(hero===1||hero===2){for(let j=0;j<3;j++)ell(0,42-j*12,-5-j*3,8-j*.8,8,1.2,hero===1?0xece1ba:0x344b67,0,16+j)}
 if(hero===5){ell(-11,32,2,5.8,8,1.2,0xbfcddd,-.15,5);ell(-11,32,3,4.7,6.7,.8,0x395b86,-.15,5)}
 if(hero===2){ell(17,23,1,1,12,1,0x647b8f,0,9);ell(17,35,1,2.4,3,2.4,trim,0,9)}
 const w=female?3.5:hero===0?4.4:3.9;
 ell(0,57.7,0,w,5.5,3.5,pal[0]);ell(0,54.8,1.1,w*.79,2.8,2.8,pal[0]);
 for(let s of [-1,1]){ell(s*w*.95,57.4,0,.65,1.3,.75,pal[0]);ell(s*1.35,58.3,3.12,.82,.38,.42,0xe5d9cf);ell(s*1.35,58.3,3.46,.31,.31,.19,hero===2?0x75c9ef:0x45332a);ell(s*1.35,59.05,3.05,.96,.22,.36,pal[1],s*.12)}
 ell(0,57.3,3.36,.64,1.05,.78,pal[0]);ell(0,55.6,3.12,1.12,.22,.35,0x815047);
 ell(0,61.1,-.45,w*1.06,2.5,3.55,pal[1]);ell(0,58.6,-2.2,w*1.04,3.9,1.8,pal[1]);
 if(hero===2||hero===3){for(let k=0;k<5;k++)ell(-2.4+k*.9,61.1-k*.28,1.65,1.05,2.3,1.7,pal[1],-.55)}
 if(hero===4){for(let k=0;k<12;k++){let t=k*Math.PI/6;ell(Math.cos(t)*3.5,60+Math.sin(t)*2.4,-.6,1.45,1.55,1.65,pal[1])}}
 if(hero===5){for(let s of [-1,1])for(let k=0;k<5;k++)ell(s*(3.1+.13*k),58-k*1.35,-1.7,.8,1.05,.8,pal[1],s*.2)}
 if(hero===3)ell(-3,57.8,1.4,1.2,3.5,1.3,pal[1],-.28);
 return [new Float32Array(out),new Uint16Array(faces)];
}
