/* Original procedural Zenith artwork. No save/control/progression writes. */
WC.shipDistrictArt=(()=>{
 'use strict';
 const themes={
  conservatory:{deck:'command',floor:'#294b43',accent:'#91bd74',wall:{base:'#203932',lower:'#355c48',upper:'#9ba990',inset:'#46745d',rail:'#b0b996',ceiling:'#476957'}},
  'stellar-lounge':{deck:'command',floor:'#453d52',accent:'#d2b16b',wall:{base:'#2f2d3f',lower:'#4c4358',upper:'#a39bad',inset:'#5b5075',rail:'#c6ae82',ceiling:'#514964'}},
  'research-lab':{deck:'operations',floor:'#30545c',accent:'#87d8d0',wall:{base:'#193640',lower:'#2e5c66',upper:'#a6c6c5',inset:'#397b88',rail:'#b0d7cf',ceiling:'#416d77'}},
  'crew-ready-room':{deck:'operations',floor:'#4d443d',accent:'#df9a69',wall:{base:'#352f30',lower:'#584744',upper:'#b1a28b',inset:'#7b655b',rail:'#c0a581',ceiling:'#67554f'}},
  'cargo-foundry':{deck:'engineering',floor:'#4b4033',accent:'#e3ad5a',wall:{base:'#302e2a',lower:'#544d3a',upper:'#9c947e',inset:'#6b6654',rail:'#c6a574',ceiling:'#625c4c'}},
  'sensor-workshop':{deck:'engineering',floor:'#303d59',accent:'#a6b7e4',wall:{base:'#242f45',lower:'#3c4d70',upper:'#a0abc2',inset:'#4e608a',rail:'#b6c9d7',ceiling:'#4a5876'}}
 };
 let configured=false,rooms=[],features=[],anchors=[];
 const roomMap=new Map(),solidMap=new Map(),featureMap=new Map();
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function feature(r,id,kind,ox,oz,w,d,h,extra={}){
  const f={id:'district-'+id,room:r.id,deck:r.deck,kind,x:r.cx+ox,z:r.cy+oz,w,d,h,...extra};
  if(f.x-w/2<r.cx-r.w/2+12||f.x+w/2>r.cx+r.w/2-12||f.z-d/2<r.cy-r.d/2+12||f.z+d/2>r.cy+r.d/2-12)throw Error('District model leaves room: '+id);
  features.push(f);return f;
 }
 function control(r,id,activity,ox,oz,ax,az,extra={}){
  const crew=activity==='crew',f=feature(r,id,crew?'crew':'control',ox,oz,crew?32:46,crew?32:40,crew?72:66,{activity,...extra});
  anchors.push({id,deck:r.deck,room:r.id,x:f.x,y:f.z,height:45,approach:{x:r.cx+ax,y:r.cy+az},radius:72,solidId:f.id,colliderId:f.id,type:f.kind,activity,...extra});
 }
 function configure(input){
  if(!Array.isArray(input))throw Error('District art needs room descriptors.');
  rooms=[];features=[];anchors=[];roomMap.clear();solidMap.clear();featureMap.clear();
  for(const [id,theme]of Object.entries(themes)){
   const a=input.find(q=>q.id===id);
   if(!a||a.deck!==theme.deck||!['cx','cy','w','d'].every(k=>Number.isFinite(a[k]))||a.w<460||a.d<360)throw Error('Invalid district room '+id);
   const r={id,deck:a.deck,cx:a.cx,cy:a.cy,w:a.w,d:a.d,...theme};rooms.push(r);roomMap.set(id,r);
   if(id==='conservatory'){
    feature(r,id+'-canopy','greenhouse',-220,-70,102,148,208);
    feature(r,id+'-crop-wall','growbed',230,135,60,108,128);
    feature(r,id+'-seed-bed','growbed',0,185,200,70,94);
    control(r,'greenhouse-flow','greenhouse',-170,100,-170,40,{control:'flow'});
    control(r,'greenhouse-light','greenhouse',0,100,0,40,{control:'light'});
    control(r,'greenhouse-nutrients','greenhouse',170,100,170,40,{control:'nutrients'});
   }else if(id==='stellar-lounge'){
    feature(r,id+'-orrery','orrery',100,-100,160,150,158);
    feature(r,id+'-banquette','sofa',90,185,130,54,52,{color:'#93695e'});
    feature(r,id+'-reading-seat','sofa',220,80,64,106,52,{color:'#a17a5d'});
    feature(r,id+'-star-map','starmap',65,-190,172,32,122);
    control(r,'stellar-select','stellar',-110,70,-110,10);
   }else if(id==='research-lab'){
    feature(r,id+'-specimen','specimen',-220,85,112,88,174);
    feature(r,id+'-probe','specimen',140,-100,112,88,174,{variant:1});
    feature(r,id+'-analysis','labbench',-50,150,224,56,86);
   }else if(id==='crew-ready-room'){
    feature(r,id+'-lockers','lockers',195,30,60,140,128);
    feature(r,id+'-gear','gearbench',-160,80,110,56,64);
    feature(r,id+'-briefing','briefing',80,-105,140,28,136);
    feature(r,id+'-trunk','cargo',-170,145,100,38,44,{color:'#7d6553'});
    control(r,'crew-ready','crew',-170,-80,-130,-40);
   }else if(id==='cargo-foundry'){
    feature(r,id+'-crane','crane',150,100,200,170,236);
    feature(r,id+'-freight','cargo',-210,-80,100,105,110,{color:'#ab8457'});
    feature(r,id+'-press','press',-215,150,110,70,104);
    control(r,'cargo-align','cargo',-130,70,-130,10);
   }else{
    feature(r,id+'-dish','dish',190,75,150,140,194);
    feature(r,id+'-scope','sensorbench',-160,145,160,46,88);
    feature(r,id+'-receiver','antenna',100,-130,110,46,142);
   }
  }
  for(const deck of ['command','operations','engineering']){
   const fs=features.filter(f=>f.deck===deck);featureMap.set(deck,fs);
   solidMap.set(deck,fs.map(f=>Object.freeze({id:f.id,x:f.x-f.w/2,y:f.z-f.d/2,w:f.w,d:f.d,h:f.h,base:0,collidable:true,room:f.room})));
  }
  configured=true;return snapshot();
 }
 const controls=deck=>anchors.filter(a=>!deck||a.deck===deck).map(a=>({...a,approach:{...a.approach}}));
 const solids=deck=>solidMap.get(deck)||[];
 const floorStyle=id=>themes[id]?.floor||null,wallStyle=id=>themes[id]?.wall||null;
 function drawFeature(f,H,context){
  const {box,limb,ellipsoid,disc,hoop,bevelBox,screen,crew,surface,border,outline,strip,tint}=H;
  const x=f.x,z=f.z,w=f.w,d=f.d,time=Number(context.time)||0,accent=themes[f.room].accent;
  const state=context.activities?.[f.activity]||{},green=context.activities?.greenhouse||{},cargo=context.activities?.cargo||{},stellar=context.activities?.stellar||{};
  const growth=clamp(Number(green.progress)||0,0,3)/3,operating=green.phase==='complete'||green.completed;
  const foot=outline(x,z,w+10,d+10,12);surface(foot,1.62,'#1c2e36');for(let i=0;i<foot.length;i++)strip(foot[i],foot[(i+1)%foot.length],1.2,accent,1.7,.1);
  if(f.kind==='control'){
   const active=f.activity==='greenhouse'?(green.activeControl===f.control||green.completed):(state.phase==='running'||state.phase==='complete'||state.completed);
   bevelBox(x,0,z,w,36,d,'#3b5962',6);bevelBox(x,36,z+8,w-6,26,20,'#91a8a3',4);screen(x,43,z-4,w-14,17,active?'#b5ecb2':accent,Math.PI);
   box(x,36,z-9,w-10,2,10,'#1e3946');for(const q of[-1,0,1])box(x+q*9,38,z-10,4,1.8,4,q===1&&active?'#d9eeb3':accent,.3);
   if(f.activity==='cargo'){
    const cursor=clamp(Number(cargo.cursor)||0,0,1),lo=clamp(Number.isFinite(cargo.targetMin)?cargo.targetMin:.34,0,1),hi=clamp(Number.isFinite(cargo.targetMax)?cargo.targetMax:.66,0,1);
    const targetMin=Math.min(lo,hi),targetMax=Math.max(lo,hi),running=cargo.phase==='running',inside=cursor>=targetMin&&cursor<=targetMax;
    // All three layers sit in front of the north-facing screen and its status bars.
    box(x,48,z-7.65,29,6,.6,'#1a303c',.05);
    box(x+((targetMin+targetMax)/2-.5)*25,48.5,z-8.1,(targetMax-targetMin)*25,5,.4,'#58a66e',.38);
    box(x+(cursor-.5)*25,47,z-8.6,2.4,8,.5,cargo.completed||running&&inside?'#b8e7a2':running?'#f6d79b':'#d7b06a',.55);
   }
  }else if(f.kind==='greenhouse'){
   bevelBox(x,0,z,w,27,d,'#657d5c',9);surface(outline(x,z,w-12,d-12,8),27.2,'#293d2b');
   for(const sx of[-1,1])for(const sz of[-1,1])limb([x+sx*(w/2-7),27,z+sz*(d/2-7)],[x+sx*(w/2-7),180,z+sz*(d/2-7)],3.2,3.2,'#9ba98e',0,5);
   for(const sz of[-1,1]){limb([x-w/2+7,180,z+sz*(d/2-7)],[x,204,z+sz*(d/2-7)],3.2,3.2,'#c2c7a1',0,5);limb([x,204,z+sz*(d/2-7)],[x+w/2-7,180,z+sz*(d/2-7)],3.2,3.2,'#c2c7a1',0,5);}
   limb([x,204,z-d/2+7],[x,204,z+d/2-7],3,3,'#b9c5a0',0,5);
   for(const q of[-1,1]){
    box(x+q*28,169,z,4,3,d-28,operating?'#d0edb0':'#b4cf8a',.3+growth*.3);
    for(let n=0;n<3;n++){
     const pz=z-43+n*43,px=x+q*19;limb([px,28,pz],[px+q*2,118+n*9,pz],2.4,1.3,'#6b8c52',0,5);
     ellipsoid([px,111+n*9,pz],[24,28,20],n%2?'#83a65c':'#557d48',.02,0,3,6);
     ellipsoid([px-q*4,72+n*8,pz+3],[27,12,22],operating?'#98bc6c':'#688d50',.03,0,3,6);
    }
   }
   if(operating)for(let n=0;n<3;n++){const dz=((time*20+n*35)%105)-52;limb([x-32,158,z+dz],[x-30,145,z+dz],.6,.6,'#b8ded4',.32,4);}
  }else if(f.kind==='growbed'){
   bevelBox(x,0,z,w,26,d,'#7a8d69',8);surface(outline(x,z,w-10,d-10,6),26.3,'#243b2e');
   const wide=w>d,steps=wide?5:3;
   for(let n=0;n<steps;n++){
    const px=x+(wide?(n-(steps-1)/2)*(w-48)/(steps-1):0),pz=z+(wide?0:(n-(steps-1)/2)*(d-48)/(steps-1)),top=f.h-20-(n%2)*9;
    limb([px,27,pz],[px,top-9,pz],1.5,1,'#799659',0,5);
    ellipsoid([px,top-6,pz],[wide?17:20,16,wide?19:14],operating?'#92b86a':'#60894b',.04,0,3,6);
    ellipsoid([px,top-24,pz],[wide?20:23,9,wide?22:16],'#91ad64',0,n,3,6);
   }
   box(x,20,z-d/2+.4,w-14,3,.8,accent,.14+growth*.35);
  }else if(f.kind==='orrery'){
   bevelBox(x,0,z,106,26,92,'#695e57',12);bevelBox(x,26,z,86,16,72,'#b2a285',9);
   const colors=['#9dbddc','#c8ad77','#a9c4ad'],variant=(Math.floor(Number(stellar.variant)||0)%3+3)%3,col=colors[variant];
   disc(x,42.4,z,37,32,'#23394c',.15,16);limb([x,43,z],[x,104,z],2.8,2.8,'#b6a57d',.2,6);ellipsoid([x,103,z],[23,23,23],col,.32,0,5,10);
   hoop(x,103,z,45,1.8,'#d7ba79',.35,true);hoop(x,101,z,63,1.4,'#a7bec8',.25);
   for(let n=0;n<3;n++){const a=time*.32+variant*1.9+n*2.094;ellipsoid([x+Math.cos(a)*56,103+n*3,z+Math.sin(a)*56],[4.5+n,4.5+n,4.5+n],n===variant?'#f1d291':'#8ca8bf',.3,0,3,6);}
   for(const q of[-1,1])limb([x+q*39,42,z],[x+q*39,86,z],2,2,'#b8a47d',0,5);
  }else if(f.kind==='sofa'){
   bevelBox(x,0,z,w,18,d,'#443c4b',8);bevelBox(x,18,z+3,w-9,11,d-10,f.color,6);bevelBox(x,28,z-d/2+7,w-8,24,11,tint(f.color,.88),5);
   for(const q of[-1,1])bevelBox(x+q*(w/2-6),18,z,10,19,d-6,'#b5a58b',4);
   for(let q=-w/2+30;q<w/2-16;q+=32)strip([x+q,z-d/2+18],[x+q,z+d/2-8],.7,'#6c5050',29.2,0);
  }else if(f.kind==='starmap'){
   bevelBox(x,0,z,w,122,d,'#494358',7);box(x,38,z+d/2-.8,w-14,73,.8,'#203a4f');
   for(let n=0;n<6;n++){const px=x-w*.35+n*w*.14,py=51+((n*19)%43);box(px,py,z+d/2-.2,3,3,.3,n%2?'#d9bd7b':'#9bc6d4',.5);if(n<5)box(px+w*.07,py+7,z+d/2-.3,w*.12,1,.3,'#7e9ba8',.15);}
   box(x,21,z+d/2-.3,w-28,3,.4,'#c9aa6a',.2);
  }else if(f.kind==='specimen'){
   bevelBox(x,0,z,w,20,d,'#90aeae',9);bevelBox(x,20,z,w-12,16,d-12,'#315365',7);
   for(const q of[-1,1]){
    const px=x+q*25,light=q>0?'#7dced0':'#a1bfa7';
    // Open suspension frame: no opaque barrel encloses the specimen.
    disc(px,38,z,17,17,'#587d89',.08,12);disc(px,144,z,17,17,'#90b5b7',.12,12);
    box(px,46,z-16,6,89,2,light,.32);
    limb([px,39,z],[px,61,z],1.2,1.2,light,.3,5);limb([px,115,z],[px,142,z],1.2,1.2,light,.3,5);
    for(const y of[38,86,144])hoop(px,y,z,18,2.2,'#c0d2c6',.08);
    if(!WC.modularScifi)ellipsoid([px,87,z],[10,20+(f.variant||0)*5,10],q>0?'#d3c08a':'#ccdfb0',.35,0,4,6);
    for(const s of[-1,1])for(const side of[-1,1])limb([px+s*14,36,z+side*10],[px+s*14,149,z+side*10],1.7,1.7,'#99b8b9',0,5);
   }
   bevelBox(x,151,z,w-8,20,d-8,'#a5beb6',7);screen(x,24,z+d/2-6,42,14,'#87c9d4');
  }else if(f.kind==='labbench'||f.kind==='sensorbench'){
   const col=f.kind==='labbench'?'#9ebfb9':'#90a5c0';bevelBox(x,0,z,w,40,d,'#456976',6);box(x,40,z,w,5,d,col);
   for(const q of[-1,1]){const px=x+q*w*.27;bevelBox(px,45,z+5,w*.3,37,d*.38,'#254151',4);screen(px,51,z-d*.06,w*.24,24,accent,Math.PI);for(let n=0;n<3;n++)box(px-12+n*12,46,z-d*.3,6,2,5,n===0?'#d4b97c':accent,.22);}
  }else if(f.kind==='lockers'){
   bevelBox(x,0,z,w,8,d,'#343b43',5);
   for(let n=0;n<3;n++){const pz=z+(n-1)*43;bevelBox(x,8,pz,w-4,119,40,n===1?'#9b8067':'#7c776c',5);box(x-w/2+1,27,pz,1.3,84,31,'#3e494f');box(x-w/2+.4,67,pz-9,.7,13,3,'#d6ad7e',.08);for(let k=0;k<3;k++)box(x-w/2+.3,105-k*5,pz,.5,1.7,20,'#b6a384');}
  }else if(f.kind==='gearbench'){
   bevelBox(x,0,z,w,31,d,'#6f6960',6);box(x,31,z,w,5,d,'#b7a384');
   for(const q of[-1,1]){ellipsoid([x+q*25,49,z],[13,13,13],q<0?'#657e8a':'#9e7858',0,0,3,7);box(x+q*25,49,z+11,17,5,3,'#243d4d');}box(x,37,z-15,14,9,19,'#d2b98a');
  }else if(f.kind==='briefing'){
   bevelBox(x,0,z,w,136,d,'#69645e',6);box(x,50,z+d/2-.8,w-12,74,.8,'#2a3e4d');box(x,28,z+d/2-.5,w-24,6,.4,'#cf976d',.2);
   for(let n=0;n<3;n++){const px=x-42+n*42;box(px,76,z+d/2-.3,24,30,.4,n===1?'#83aebb':'#ad9877',.12);box(px,69,z+d/2-.1,18,2,.1,'#d5c7a4',.2);}
  }else if(f.kind==='cargo'){
   const columns=w>90?2:1,rows=d>80?2:1,levels=f.h>70?2:1,cw=(w-8)/columns,cd=(d-8)/rows,ch=(f.h-5)/levels;
   for(let a=0;a<columns;a++)for(let b=0;b<rows;b++)for(let c=0;c<levels;c++){
    const px=x+(a-(columns-1)/2)*(cw+3),pz=z+(b-(rows-1)/2)*(cd+3);bevelBox(px,c*ch,pz,cw-2,ch-3,cd-2,c%2?'#6f7976':f.color,4);
    for(const q of[-1,1])box(px+q*cw*.26,c*ch+1,pz,2,ch-4,cd-1,'#c6aa7d');box(px,c*ch+ch*.45,pz+(cd-1)/2,Math.min(23,cw*.5),5,.8,'#2e4855');
   }
  }else if(f.kind==='crane'){
   bevelBox(x,0,z,w,20,d,'#4b5555',10);border(outline(x,z,w-12,d-12,8),20.4,3,'#d0a453',.08);
   for(const q of[-1,1]){bevelBox(x+q*77,20,z+37,22,179,38,'#b39c6b',5);box(x+q*77,32,z+58,9,152,2,'#5a605b');limb([x+q*77,31,z+37],[x+q*44,179,z+37],3,3,'#c8b990',0,5);}
   bevelBox(x,199,z+37,178,23,43,'#b59e69',5);box(x,220,z+37,168,8,29,'#3b555c');
   const calibrated=!!cargo.completed,sweep=calibrated?Math.sin(time*.7)*28:0,raise=calibrated?22+Math.sin(time*.7)*10:0;
   bevelBox(x+sweep,187,z+33,35,12,31,'#577580',5);limb([x+sweep,187,z+33],[x+sweep,91+raise,z+33],1.6,1.6,'#c9c9ad',0,5);
   for(const q of[-1,1])limb([x+sweep,91+raise,z+33],[x+sweep+q*15,76+raise,z+33],2.5,2,'#bba76d',0,5);
   bevelBox(x+sweep,48+raise,z+33,38,29,36,'#839697',5);for(const q of[-1,1])box(x+sweep+q*10,49+raise,z+33,2,29,37,'#dbc08b');
   for(const q of[-1,1])box(x+q*66,17,z-46,12,6,18,calibrated?'#a2d399':'#e2a75a',.38);
  }else if(f.kind==='press'){
   bevelBox(x,0,z,w,33,d,'#53696b',8);bevelBox(x,33,z+18,w-16,64,24,'#8f9685',5);for(const q of[-1,1])limb([x+q*34,33,z-8],[x+q*34,94,z-8],5,5,'#a7b6aa',0,6);
   box(x,77,z-8,w-25,10,29,'#ad9465');screen(x,43,z+2,42,20,'#d6ae6e',Math.PI);
  }else if(f.kind==='dish'){
   bevelBox(x,0,z,118,23,110,'#526c82',10);limb([x,23,z],[x,94,z],13,10,'#a1b1bd',0,8);
   ellipsoid([x,129,z+8],[54,54,12],'#647e9a',0,0,5,12);hoop(x,129,z+21,52,4,'#b7c9d4',.12,true);hoop(x,129,z+21.8,35,1.5,'#8fb0ca',.16,true);
   limb([x-43,99,z+23],[x,129,z+56],3,3,'#bdc9ca',0,6);limb([x+43,99,z+23],[x,129,z+56],3,3,'#bdc9ca',0,6);ellipsoid([x,129,z+56],[6,6,6],'#b5d5df',.34,0,3,6);
   box(x,51,z+19,27,17,8,'#324c68');box(x,58,z+23.5,18,2,1,'#aac6e5',.4);
  }else if(f.kind==='antenna'){
   bevelBox(x,0,z,w,22,d,'#59718b',7);for(const q of[-1,1]){const px=x+q*30;limb([px,22,z],[px,129,z],4,3,'#a2b7c6',0,6);for(const y of[65,91,118])limb([px-14,y,z],[px+14,y,z],1.8,1.8,'#a4bfd2',0,5);ellipsoid([px,134,z],[5,5,5],'#a6cfe2',.3,0,3,6);}
  }else if(f.kind==='crew')crew(x,z,'#b69779','#946f53',Math.PI,false,Math.sin(time*1.4)*.4);
 }
 function floorDetails(r,H){
  const {surface,border,outline,strip,box}=H,x=r.cx,z=r.cy;
  if(r.id==='conservatory')for(const q of[-1,1]){strip([x+q*115,z-170],[x+q*115,z+35],4.5,'#93ac79',1.42,.08);strip([x+q*115,z+35],[x+q*65,z+80],4.5,'#93ac79',1.42,.08);}
  else if(r.id==='stellar-lounge'){surface(outline(x,z,300,210,65),1.4,'#51445b');border(outline(x,z,288,198,60),1.48,2.1,'#bc9b6b',.1);for(const q of[-1,1])strip([x+q*100,z-70],[x+q*145,z],2,'#ac997c',1.52,.08);}
  else if(r.id==='research-lab')for(const q of[-1,1]){strip([x+q*145,z-135],[x+q*145,z+85],5,'#80bac0',1.4,.12);strip([x+q*145,z+85],[x+q*60,z+85],5,'#80bac0',1.4,.12);}
  else if(r.id==='crew-ready-room'){surface(outline(x,z,250,180,20),1.4,'#665244');border(outline(x,z,240,170,18),1.48,2,'#b7895e',.08);for(let n=0;n<3;n++)strip([x-35+n*35,z-55],[x-35+n*35,z-25],7,'#b98d67',1.52,.04);}
  else if(r.id==='cargo-foundry'){for(let n=0;n<8;n++)strip([x+68+n*21,z-7],[x+81+n*21,z+7],5,'#d6ab5d',1.5,.06);strip([x-255,z-115],[x+245,z-115],5,'#bb9757',1.42,.1);}
  else if(r.id==='sensor-workshop'){for(const q of[-1,1]){strip([x+q*120,z-125],[x+q*120,z+70],3.4,'#99accb',1.4,.12);strip([x+q*120,z+70],[x+q*60,z+110],3.4,'#99accb',1.4,.12);}for(const q of[-1,0,1])box(x+q*28,1.5,z-73,15,.4,3,'#a8c7d7',.22);}
 }
 function draw(deck,H,context={}){
  if(!configured)return;
  for(const name of ['box','limb','ellipsoid','disc','hoop','bevelBox','screen','crew','surface','border','outline','strip','tint'])if(typeof H[name]!=='function')throw Error('District art needs helper '+name);
  const player=context.player,visible=r=>!player||!Number.isFinite(player.x)||!Number.isFinite(player.y)||Math.hypot(Math.max(0,Math.abs(player.x-r.cx)-r.w/2),Math.max(0,Math.abs(player.y-r.cy)-r.d/2))<=1100;
  for(const r of rooms)if(r.deck===deck&&visible(r))floorDetails(r,H);
  for(const f of featureMap.get(deck)||[])if(visible(roomMap.get(f.room)))drawFeature(f,H,context);
 }
 function drawStaticAssets(deck){
  if(!WC.modularScifi)return;
  const names=['Alien_Cyclop','Alien_Oculichrysalis','Alien_Scolitex','Alien_Cyclop'];let i=0;
  // Static specimens use the existing four lab pods, never enemy controllers or collision.
  for(const f of featureMap.get(deck)||[])if(f.kind==='specimen')for(const side of[-1,1]){
   WC.modularScifi.draw(names[i++%names.length],f.x+side*25,44,f.z,22,78,22);
  }
 }
 function snapshot(){return {configured,rooms:rooms.map(r=>({id:r.id,deck:r.deck,floor:r.floor,accent:r.accent})),featureCount:features.length,solidsByDeck:Object.fromEntries([...solidMap].map(([deck,a])=>[deck,a.length])),controls:controls(),provenance:'Original procedural geometry; no imported franchise assets.',cullingDistance:1100};}
 return Object.freeze({configure,controls,solids,draw,drawStaticAssets,floorStyle,wallStyle,snapshot});
})();
