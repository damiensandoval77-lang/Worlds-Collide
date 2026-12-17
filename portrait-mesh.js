// Original portrait-inspired head geometry; existing skeletal animation retained.
const WC_NAMES=['Faultline','Daybreak','Stormwright','Nightglass','Silkshift','Aegis'];
const WC_PALETTES=[[0x9b6950,0x211b19,0x302a28,0xf27c35],[0xd9a582,0x5b3b23,0xf2eee2,0xd9a842],[0xc6a38c,0xc8d5df,0x344d69,0x69cfff],[0xc59b83,0x17151d,0x242631,0x786ca0],[0x99634c,0x39201e,0x9f2337,0x24202d],[0xb77d58,0x30201b,0x395b86,0xbfcddd]];
function wcMesh(v,idx,hero){
 const out=Array.from(v), faces=[], female=hero>=3, pal=WC_PALETTES[hero];
 // Sculpt original body silhouettes without changing bone indices or weights.
 for(let k=0;k<out.length;k+=16){
   const y=out[k+1],x=out[k],z=out[k+2], ax=Math.abs(x);
   if(y>5&&y<53){
     const torso=Math.max(0,1-Math.abs(y-39)/17), waist=Math.max(0,1-Math.abs(y-29)/9), hip=Math.max(0,1-Math.abs(y-23)/9);
     const central=ax<13?1:Math.max(0,1-(ax-13)/9);
     const sx=1+central*(female?-.16*torso-.12*waist+.09*hip:hero===0?.16*torso-.07*waist:.05*torso-.08*waist);
     const sz=1+central*(female?.09*torso-.1*waist:hero===0?.13*torso:0);
     out[k]=x*sx;out[k+2]=z*sz;
     let nx=out[k+3]/sx,ny=out[k+4],nz=out[k+5]/sz,L=Math.hypot(nx,ny,nz)||1;
     out[k+3]=nx/L;out[k+4]=ny/L;out[k+5]=nz/L;
     // Keep original material detail on limbs; give torso a distinct costume palette.
     if(central>.85&&y>25&&y<49&&Math.abs(z)>2){
       const trim=Math.abs(ax-(4.5+(49-y)*.09))<.65||Math.abs(y-29)<.8;
       const c=trim?pal[3]:pal[2];
       out[k+6]=-1-c/16777216;out[k+7]=-1;
     }
   }
 }
 for(let i=0;i<idx.length;i+=3){let a=idx[i],b=idx[i+1],c=idx[i+2];if([a,b,c].every(k=>v[k*16+1]>53&&Math.abs(v[k*16])<9))continue;faces.push(a,b,c)}
 function ell(x,y,z,rx,ry,rz,color,tilt=0){
 const start=out.length/16, rings=12, sides=20, co=Math.cos(tilt),si=Math.sin(tilt);
 for(let j=0;j<=rings;j++)for(let k=0;k<=sides;k++){
 let t=Math.PI*j/rings,p=2*Math.PI*k/sides, nx=Math.sin(t)*Math.cos(p),ny=Math.cos(t),nz=Math.sin(t)*Math.sin(p);
 let X=rx*nx,Y=ry*ny,NX=nx/rx,NY=ny/ry,NZ=nz/rz,L=Math.hypot(NX,NY,NZ);
 out.push(x+X*co-Y*si,y+X*si+Y*co,z+rz*nz,(NX*co-NY*si)/L,(NX*si+NY*co)/L,NZ/L,-1-color/16777216,-1,3,0,0,0,1,0,0,0)}
 for(let j=0;j<rings;j++)for(let k=0;k<sides;k++){let a=start+j*(sides+1)+k,b=a+sides+1;faces.push(a,b,a+1,a+1,b,b+1)}
 }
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
