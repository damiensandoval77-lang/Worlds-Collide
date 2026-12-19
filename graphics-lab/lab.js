import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const view=document.querySelector('#view'), loading=document.querySelector('#loading'), stats=document.querySelector('#stats'), clips=document.querySelector('#clips');
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
view.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#172431');
const camera=new THREE.PerspectiveCamera(37,1,.05,40);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.minDistance=1.2;controls.maxDistance=10;controls.maxPolarAngle=Math.PI*.49;
const pmrem=new THREE.PMREMGenerator(renderer), room=new RoomEnvironment(), env=pmrem.fromScene(room,.04);
room.dispose();pmrem.dispose();scene.environment=env.texture;scene.environmentIntensity=.75;
const hemi=new THREE.HemisphereLight('#cce9ff','#31312a',1.5);scene.add(hemi);
const key=new THREE.DirectionalLight('#fff1db',3);key.position.set(3,5,4);key.castShadow=true;
Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.2,far:14});key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.025;scene.add(key);
const rim=new THREE.DirectionalLight('#65c7ff',2.2);rim.position.set(-3,3,-4);scene.add(rim);
const floor=new THREE.Mesh(new THREE.CircleGeometry(6,64),new THREE.MeshStandardMaterial({color:'#334451',roughness:.78,metalness:.12}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const platform=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.47,.18,64),new THREE.MeshStandardMaterial({color:'#263941',roughness:.52,metalness:.45}));platform.position.y=.09;platform.receiveShadow=true;platform.castShadow=true;scene.add(platform);
const entries={hero:{file:'Spacesuit.gltf',name:'Spacesuit character base',defaultClip:'Idle'},drone:{file:'Enemy_EyeDrone.gltf',name:'Eye drone',defaultClip:'Idle'},locker:{file:'Prop_Locker.gltf',name:'Ship locker',defaultClip:null}};
const loader=new GLTFLoader();let generation=0,model=null,mixer=null,action=null,asset=null,animations=[],metrics=null,neutral=false,frames=0;
function dispose(root){const gs=new Set(),ms=new Set(),ts=new Set();root.traverse(o=>{if(!o.isMesh)return;gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());}
function animate(name){if(!mixer)return;const clip=animations.find(c=>c.name===name);if(!clip)return;action?.stop();action=mixer.clipAction(clip);action.reset().play();mixer.update(0);}
async function load(id){
  const token=++generation;loading.hidden=false;loading.textContent='Loading local asset…';document.body.dataset.state='loading';
  try{
    const gltf=await loader.loadAsync('assets/'+entries[id].file);
    if(token!==generation){dispose(gltf.scene);return;}
    if(model){mixer?.stopAllAction();mixer?.uncacheRoot(model);scene.remove(model);dispose(model);}
    model=gltf.scene;asset=id;animations=gltf.animations;mixer=new THREE.AnimationMixer(model);action=null;
    model.updateMatrixWorld(true);let bounds=new THREE.Box3().setFromObject(model);const size=bounds.getSize(new THREE.Vector3());const scale=2.25/Math.max(size.x,size.y,size.z);
    if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid model bounds');
    model.scale.multiplyScalar(scale);model.updateMatrixWorld(true);bounds.setFromObject(model);const center=bounds.getCenter(new THREE.Vector3());model.position.add(new THREE.Vector3(-center.x,.20-bounds.min.y,-center.z));model.updateMatrixWorld(true);
    let triangles=0,meshes=0,skinned=0,textures=new Set(),materials=new Set();
    model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;meshes++;if(o.isSkinnedMesh)skinned++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;for(const m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
    scene.add(model);
    controls.target.set(0,1.3,0);camera.position.set(3.4,2.5,4.6);controls.update();
    clips.replaceChildren(...animations.map(a=>{const o=document.createElement('option');o.value=a.name;o.textContent=a.name;return o;}));
    clips.disabled=!animations.length;if(!animations.length){const o=document.createElement('option');o.textContent='Static model';clips.append(o);}
    else{const name=animations.find(a=>a.name===entries[id].defaultClip)?.name??animations[0].name;clips.value=name;animate(name);}
    metrics={id,triangles,meshes,skinned,textures:textures.size,materials:materials.size,clips:animations.map(a=>a.name)};
    stats.textContent=entries[id].name+'\n'+triangles.toLocaleString()+' triangles · '+materials.size+' materials\n'+textures.size+' textures · '+animations.length+' clips';
    for(const b of document.querySelectorAll('[data-asset]'))b.setAttribute('aria-pressed',String(b.dataset.asset===id));
    document.body.dataset.state='ready';loading.hidden=true;
  }catch(error){if(token!==generation)return;loading.textContent='Asset load failed: '+error.message;document.body.dataset.state='failed';console.error(error);}
}
for(const b of document.querySelectorAll('[data-asset]'))b.onclick=()=>load(b.dataset.asset);
clips.onchange=()=>animate(clips.value);
document.querySelector('#lighting').onclick=()=>{neutral=!neutral;key.intensity=neutral?1.6:3;rim.intensity=neutral?.2:2.2;scene.environmentIntensity=neutral?.3:.75;};
function resize(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio,Number(document.querySelector('#quality').value)));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(view);document.querySelector('#quality').onchange=resize;resize();
let previous=performance.now();
renderer.setAnimationLoop(now=>{const dt=Math.min(.05,Math.max(0,(now-previous)/1000));previous=now;mixer?.update(dt);controls.update();renderer.render(scene,camera);frames++;});
if(new URLSearchParams(location.search).has('verify'))window.__wcLab=()=>({asset,metrics,frames,clip:action?.getClip().name??null,clipTime:action?.time??null,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,webgl:renderer.getContext().getError(),size:renderer.getSize(new THREE.Vector2()).toArray()});
load('hero');
