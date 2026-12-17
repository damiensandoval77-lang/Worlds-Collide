from pathlib import Path
p=Path('_site/index.html')
s=p.read_text()
code=Path('portrait-mesh.js').read_text()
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
