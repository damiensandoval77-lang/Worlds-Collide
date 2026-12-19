from pathlib import Path
p=Path('_site/index.html')
s=p.read_text()
from importlib.util import spec_from_file_location,module_from_spec
import json
spec=spec_from_file_location('wc_character_compiler','features/world_art/compile_character_heads.py')
compiler=module_from_spec(spec);spec.loader.exec_module(compiler)
archive=compiler.archive()
heads=compiler.compile_heads(archive)
# Only two/three useful detail bands travel in the startup document.
for head in heads['heads']:
    choices=[]
    for budget in (3200,1700,1000):
        level=next((l for l in head['levels'] if l['triangles']<=budget),None)
        if level and level not in choices:choices.append(level)
    if head['levels'][-1] not in choices:choices.append(head['levels'][-1])
    head['levels']=choices
import re
rig=json.loads(re.search(r'<script[^>]*id=["\']rigdata["\'][^>]*>([\s\S]*?)</script>',s).group(1))
bs=spec_from_file_location('wc_bodies','features/world_art/compile_character_bodies.py')
bc=module_from_spec(bs);bs.loader.exec_module(bc)
bodies=bc.compile_bodies(archive,rig)
assert len(bodies['bodies'])==6
# Retain complete source assets independently of the runtime payload.
es=spec_from_file_location('wc_source_library','features/world_art/export_character_library.py')
ec=module_from_spec(es);es.loader.exec_module(ec)
ec.export_library(archive,'_site')
assert len(heads['heads'])==6 and heads['joint']==3
us=spec_from_file_location('wc_animation_compiler','features/world_art/compile_universal_animations.py')
uc=module_from_spec(us);us.loader.exec_module(uc)
motion,motion_report=uc.compile_animations(uc.archive(),rig,'_site')
assert len(motion['models'])==6 and sum(len(m) for m in motion['models'])==63
print('UAL1 retargeted 63 hero clip assignments; archived all 43 source clips')
code='const WC_IMPORTED_HEADS='+json.dumps(heads,separators=(',',':'))+';\nconst WC_IMPORTED_BODIES='+json.dumps(bodies,separators=(',',':'))+';\nconst WC_IMPORTED_MOTION='+json.dumps(motion,separators=(',',':'))+';\n'+Path('features/world_art/nightglass-materials.js').read_text()+'\n'+Path('portrait-mesh.js').read_text()
def sub(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
sub('function rigDecode(s,Type)',code+'\nfunction rigDecode(s,Type)')
sub('let v=rigDecode(m.v,Float32Array),i=rigDecode(m.i,Uint16Array),vb=', 'let [v,i]=wcMesh(rigDecode(m.v,Float32Array),rigDecode(m.i,Uint16Array),models.length,m.pos),vb=')
sub('count:m.count,local:m.local','count:i.length,local:m.local')
sub('vec3 tex=texture2D(uAlbedo,vUV).rgb;', 'vec3 tex=texture2D(uAlbedo,vUV).rgb;if(vUV.y<-.5){float c=floor((-vUV.x-1.)*16777216.+.5);tex=vec3(floor(c/65536.),mod(floor(c/256.),256.),mod(c,256.))/255.;}')
sub('const RIG_FS=`precision mediump float;', 'const RIG_FS=`precision highp float;')
p.write_text(s)

# Combat responsiveness, movement smoothing, impact feedback; preserve damage and campaign rules.
s=p.read_text()
sub('if(paused||guarding||p.attack>0||cleared)return;let h=hero();','if(paused||guarding||cleared)return;if(p.attack>0){p.attackBufferedUntil=time+.18;return;}p.attackBufferedUntil=0;let h=hero();')
sub('p.combo=(p.combo||0)%3+1;','p.combo=(time-(p.lastAttackTime||-10)>1.0?0:(p.combo||0))%3+1;p.lastAttackTime=time;')
sub('if(alive.length){combo++;comboTime=2.5;}','if(alive.length){combo++;comboTime=2.5;let e=alive[0];burst(e.x,e.y,h.color,p.combo===3?15:7);}')
sub('smashProps(h.range);hitSite();shake=2','smashProps(h.range);hitSite();shake=alive.length?(p.combo===3?5:2.5):.4')
sub('if(paused||guarding||p.energy<35||cleared)return;','if(paused||guarding||p.energy<35||cleared||p.dash>0||time<(p.powerReady||0))return;p.powerReady=time+.65;')
sub('p.rigMove=0;combo=0;','p.rigMove=0;p.moveX=p.moveY=0;p.attackBufferedUntil=0;p.lastAttackTime=-10;p.powerReady=0;combo=0;')
sub('move(p,x*speed*dt,y*speed*dt);','if(l<=.09&&p.dash<=0){x=0;y=0;}let ease=1-Math.exp(-dt*(p.dash>0?60:20));p.moveX=(p.moveX||0)+(x-(p.moveX||0))*ease;p.moveY=(p.moveY||0)+(y-(p.moveY||0))*ease;move(p,p.moveX*speed*dt,p.moveY*speed*dt);')
sub("if(attacking||keys[' '])attack();","if(p.attack<=0&&(attacking||keys[' ']||(!guarding&&p.attackBufferedUntil>time)))attack();")
sub('cam.x+=(p.x-cam.x)*Math.min(1,dt*8);cam.y+=(p.y-cam.y)*Math.min(1,dt*8);','let follow=1-Math.exp(-dt*9);cam.x+=(p.x+(p.moveX||0)*12-cam.x)*follow;cam.y+=(p.y+(p.moveY||0)*12-cam.y)*follow;')
sub("p.dash=.24;p.inv=.35;","p.dash=.24;p.inv=.35;p.attack=0;p.attackBufferedUntil=0;p.moveX=p.dx;p.moveY=p.dy;")
p.write_text(s)

# Prevent stale installed builds and silent renderer fallback.
s=p.read_text()
sub('ORIGINAL SUPERHERO PROTOTYPE · V0.11','ORIGINAL SUPERHERO PROTOTYPE · V0.13')
sub("hub();menu();initRigs();requestAnimationFrame(loop);","hub();menu();initRigs().then(()=>{document.documentElement.dataset.heroRenderer=rigAssets?'portrait-v13':'failed';if(!rigAssets)say('Character graphics failed to load. Reload online.',8);});requestAnimationFrame(loop);")
sub("console.warn('Rigged mesh initialization failed; retained legacy character renderer:',e)","console.error('Portrait character renderer failed:',e)")
# Existing source may already contain improved texture filtering; replace the entire function instead.
a=s.index('function rigTexture(b64)')
b=s.index('async function initRigs()',a)
s=s[:a]+"""function rigTexture(b64){const t=G.createTexture();return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{try{G.bindTexture(G.TEXTURE_2D,t);G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,false);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,img);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR);resolve(t)}catch(e){reject(e)}};img.onerror=reject;img.src='data:image/png;base64,'+b64})}
"""+s[b:]
# Match varying precision on mobile WebGL and expose renderer state without altering save data.
sub('varying vec3 vP,vN;varying vec2 vUV;void main(){mat4 s=', 'varying highp vec3 vP,vN;varying highp vec2 vUV;void main(){mat4 s=')
sub('varying vec3 vP,vN;varying vec2 vUV;void main(){vec3 n=', 'varying highp vec3 vP,vN;varying highp vec2 vUV;void main(){vec3 n=')
p.write_text(s)

# Runtime proof: never silently display the legacy player after loading.
s=p.read_text()
sub("if(!isEnemy&&rigAssets){shadow(o.x,o.y,h.name==='Faultline'?18:13);return;}","if(!isEnemy){shadow(o.x,o.y,h.name==='Faultline'?18:13);return;}")
sub("rigAssets={parents:a.parents,models};pausedRender=false;", "rigAssets={parents:a.parents,models};document.documentElement.dataset.meshCounts=models.map(m=>m.count).join(',');pausedRender=false;")
sub("G.useProgram(pr);rigDraws++","G.useProgram(pr);rigDraws++;document.documentElement.dataset.drawnHero=hero().name;document.documentElement.dataset.rigDraws=String(rigDraws);")
sub("ORIGINAL SUPERHERO PROTOTYPE · V0.13","ORIGINAL SUPERHERO PROTOTYPE · V0.14")
sub("portrait-v13","portrait-v14")
# A legacy offline cache can intercept even query-string URLs. Retire only this game's registration.
a=s.index("if('serviceWorker'in navigator&&window.isSecureContext")
b=s.index("})();</script>",a)
s=s[:a]+"""if('serviceWorker'in navigator&&window.isSecureContext){navigator.serviceWorker.getRegistrations().then(async rs=>{for(const r of rs)if(r.scope===new URL('./',location.href).href)await r.unregister();if('caches'in window)for(const k of await caches.keys())if(k.startsWith('worlds-collide-'))await caches.delete(k);if(navigator.serviceWorker.controller&&!sessionStorage.getItem('wc-v14-refresh')){sessionStorage.setItem('wc-v14-refresh','1');location.reload();}}).catch(console.warn);}
"""+s[b:]
p.write_text(s)

# Remove texture decoding dependency for the fully procedural mesh and use direct RGB UV encoding.
s=p.read_text()
sub("let [albedo,mr]=await Promise.all([rigTexture(m.albedo),rigTexture(m.mr)]);","let albedo=wcSolidTexture([160,160,160,255]),mr=wcSolidTexture([0,145,35,255]);")
sub("async function initRigs(){","function wcSolidTexture(rgba){let t=G.createTexture();G.bindTexture(G.TEXTURE_2D,t);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,1,1,0,G.RGBA,G.UNSIGNED_BYTE,new Uint8Array(rgba));G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.NEAREST);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.NEAREST);return t;}async function initRigs(){")
sub("G.drawElements(G.TRIANGLES,m.count,G.UNSIGNED_SHORT,0);","G.drawElements(G.TRIANGLES,m.count,G.UNSIGNED_SHORT,0);let glError=G.getError();if(glError!==G.NO_ERROR){document.documentElement.dataset.rigGlError=String(glError);}")
sub("ORIGINAL SUPERHERO PROTOTYPE · V0.14","ORIGINAL SUPERHERO PROTOTYPE · V0.15")
sub("portrait-v14","portrait-v15")
p.write_text(s)

# v0.16: CPU skin the new indexed meshes through the already-working world renderer.
# Do not compile a second shader or load old character textures or vertices.
s=p.read_text()
a=s.index('async function initRigs(){')
b=s.index('function rigTR(',a)
s=s[:a]+"""async function initRigs(){
try{
 const data=JSON.parse(document.getElementById('rigdata').textContent),models=[];
 for(let h=0;h<data.models.length;h++){
   const m=data.models[h],[v,i]=wcMesh(null,null,h,m.pos);
   if(v.length%16||v.length/16>65535||!i.length||v.some(x=>!Number.isFinite(x))||i.some(x=>x>=v.length/16))throw Error('Invalid replacement geometry: '+WC_NAMES[h]);
   const imported=WC_IMPORTED_MOTION.models[h],motion=WC_IMPORTED_MOTION.assignments[h];
   if(!imported||!motion)throw Error('Missing imported animation bank '+WC_NAMES[h]);
   const clips={};for(const [k,c] of Object.entries({...m.anim,...imported})){
     const q=rigDecode(c[2],Float32Array),tr=rigDecode(c[3],Float32Array);
     if(q.length!==c[1]*19*4||tr.length!==c[1]*3)throw Error('Invalid animation clip '+k);
     clips[k]={duration:c[0],frames:c[1],q,tr};
   }
   for(const k of ['idle','walk','run']){const c=m.anim[k];clips['carry_'+k]={duration:c[0],frames:c[1],q:rigDecode(c[2],Float32Array),tr:rigDecode(c[3],Float32Array)};}
   const ib=G.createBuffer(),vb=G.createBuffer();G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,ib);G.bufferData(G.ELEMENT_ARRAY_BUFFER,i,G.STATIC_DRAW);G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,null);
   const frame=new Float32Array(v.length/16*10);
   for(let n=0,j=0;n<v.length;n+=16,j+=10){const rgb=Math.round((-v[n+6]-1)*16777216);frame[j+6]=(rgb>>16&255)/255;frame[j+7]=(rgb>>8&255)/255;frame[j+8]=(rgb&255)/255;frame[j+9]=0;}
   models.push({name:WC_NAMES[h],v,i,ib,vb,frame,count:i.length,local:m.local,pos:m.pos,clips,motion});
 }
 if(models.length!==6)throw Error('Expected six replacement meshes');
 rigAssets={parents:data.parents,models};document.documentElement.dataset.meshCounts=models.map(m=>m.count).join(',');document.documentElement.dataset.animationPack='ual1-standard-cc0';pausedRender=false;
 console.info('Original replacement meshes initialized',models.map(m=>m.name+':'+m.count).join(', '));
}catch(e){rigError=String(e);console.error('Replacement mesh initialization failed',e);document.documentElement.dataset.heroError=String(e);}
}
"""+s[b:]
a=s.index('function rigDrawHero(')
b=s.index('function draw(){',a)
s=s[:a]+"""function rigDrawHero(){
 if(!rigAssets)return;
 const m=rigAssets.models[save.hero],a=rigAnimation(),bones=rigPose(m,rigAssets.parents,...a),f=Math.atan2(p.dx,p.dy),cs=Math.cos(f),sn=Math.sin(f),scale=hero().name==='Faultline'?1.28:1;
 const v=m.v,o=m.frame,lift=p.jumpHeight||0;
 for(let k=0,j=0;k<v.length;k+=16,j+=10){
   const b=v[k+8]*16,x=v[k],y=v[k+1],z=v[k+2],nx=v[k+3],ny=v[k+4],nz=v[k+5];
   const X=bones[b]*x+bones[b+4]*y+bones[b+8]*z+bones[b+12],Y=bones[b+1]*x+bones[b+5]*y+bones[b+9]*z+bones[b+13],Z=bones[b+2]*x+bones[b+6]*y+bones[b+10]*z+bones[b+14];
   const NX=bones[b]*nx+bones[b+4]*ny+bones[b+8]*nz,NY=bones[b+1]*nx+bones[b+5]*ny+bones[b+9]*nz,NZ=bones[b+2]*nx+bones[b+6]*ny+bones[b+10]*nz;
   o[j]=p.x+scale*(cs*X+sn*Z);o[j+1]=lift+scale*Y;o[j+2]=p.y+scale*(-sn*X+cs*Z);o[j+3]=cs*NX+sn*NZ;o[j+4]=NY;o[j+5]=-sn*NX+cs*NZ;
 }
 G.useProgram(pr);G.bindBuffer(G.ARRAY_BUFFER,m.vb);G.bufferData(G.ARRAY_BUFFER,o,G.DYNAMIC_DRAW);
 for(const [id,n,offset] of [[loc.p,3,0],[loc.n,3,12],[loc.c,3,24],[loc.g,1,36]]){G.enableVertexAttribArray(id);G.vertexAttribPointer(id,n,G.FLOAT,false,40,offset);}
 G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,m.ib);G.drawElements(G.TRIANGLES,m.count,G.UNSIGNED_SHORT,0);G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,null);
 const err=G.getError();if(err!==G.NO_ERROR){document.documentElement.dataset.rigGlError=String(err);return;}
 rigDraws++;document.documentElement.dataset.drawnHero=m.name;document.documentElement.dataset.rigDraws=String(rigDraws);
}
"""+s[b:]
sub("ORIGINAL SUPERHERO PROTOTYPE · V0.15","ORIGINAL SUPERHERO PROTOTYPE · V0.16")
sub("portrait-v15","portrait-v16")
# Do not let users enter with an invisible character. Initialization failure is explicit.
sub("$('play').onclick=()=>{if(H>W)return;","$('play').onclick=()=>{if(H>W)return;if(!rigAssets){$('offline').textContent=rigError?'New character graphics failed: '+rigError:'Loading new character models…';return;}")
p.write_text(s)

# Verify the actual rendered pixels, not merely the presence of a model or a draw call.
s=p.read_text()
sub('function rigDrawHero(){\n if(!rigAssets)return;', 'let wcHideHero=false;function rigDrawHero(){\n if(!rigAssets||wcHideHero)return;')
sub('hub();menu();initRigs().then(', """if(new URLSearchParams(location.search).has('verify'))window.__wcVerifyPixels=()=>{
 const wasPaused=paused,wasRendered=pausedRender;paused=true;pausedRender=true;
 try{
   const w=G.drawingBufferWidth,h=G.drawingBufferHeight,a=new Uint8Array(w*h*4),b=new Uint8Array(w*h*4);
   wcHideHero=false;draw();G.readPixels(0,0,w,h,G.RGBA,G.UNSIGNED_BYTE,a);
   wcHideHero=true;draw();G.readPixels(0,0,w,h,G.RGBA,G.UNSIGNED_BYTE,b);
   let pixels=0,minX=w,minY=h,maxX=0,maxY=0;for(let i=0;i<a.length;i+=4){if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12){pixels++;const x=(i/4)%w,y=Math.floor(i/4/w);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}}
   return {hero:hero().name,pixels,bounds:[minX,minY,maxX,maxY],triangles:rigAssets.models[save.hero].count/3,glError:G.getError()};
 }finally{wcHideHero=false;draw();paused=wasPaused;pausedRender=wasRendered;}
};hub();menu();initRigs().then(""")
p.write_text(s)

# Artwork polish: sharper native-resolution edges and stronger material definition.
s=p.read_text()
sub("antialias:!matchMedia('(pointer:coarse)').matches","antialias:true")
sub("matchMedia('(pointer:coarse)').matches?1.15:1.5","matchMedia('(pointer:coarse)').matches?1.65:2")
sub("float amount=vPos.y<3.?0.09:0.025;","float amount=vPos.y<3.?0.055:0.008;")
sub("float spec=pow(max(dot(n,normalize(view+normalize(vec3(-.55,.82,.32)))),0.),24.);","float spec=pow(max(dot(n,normalize(view+normalize(vec3(-.55,.82,.32)))),0.),36.);")
sub("c+=spec*.21*(1.-vGlow);","c+=spec*.25*(1.-vGlow);")
p.write_text(s)
