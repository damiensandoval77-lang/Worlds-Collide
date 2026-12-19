"""Free-asset pilot only. Download exact pinned CC0 files, verify Git blobs,
resize texture atlases, and generate a bounded textured mesh for the legacy renderer."""
import base64, hashlib, io, json, math, shutil, struct
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen, Request
from PIL import Image
root=Path(__file__).resolve().parent
site=root.parent/'_site'
out=site/'graphics-lab'
manifest=json.loads((root/'manifest.json').read_text())
original=site/'index.html'
expected='aa41c1ae5d25d4ce209ea1dfae756219d73ebe408cb3f5b60dfcbbfda21e6842'
assert hashlib.sha256(original.read_bytes()).hexdigest()==expected,'Unexpected v0.30 base; review integration anchors'
out.mkdir(exist_ok=True)
report={'baselineSha256':expected,'sourceCommit':manifest['commit'],'assets':[]}
for record in manifest['files']:
    url='https://raw.githubusercontent.com/'+manifest['source']+'/'+manifest['commit']+'/'+quote(record['path'],safe='/')
    dest=out/record['target'];dest.parent.mkdir(parents=True,exist_ok=True)
    with urlopen(Request(url,headers={'User-Agent':'Worlds-Collide-asset-pilot'}),timeout=60) as response:
        raw=response.read(record['bytes']+1)
    assert len(raw)==record['bytes'], record['path']
    assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==record['gitBlob'],record['path']
    if dest.suffix=='.png':
        im=Image.open(io.BytesIO(raw)).convert('RGB')
        im.thumbnail((512,512),Image.Resampling.LANCZOS)
        im.save(dest,format='PNG',optimize=True)
    else: dest.write_bytes(raw)
    report['assets'].append({'target':record['target'],'originalBytes':len(raw),'preparedBytes':dest.stat().st_size,'preparedSha256':hashlib.sha256(dest.read_bytes()).hexdigest()})
for name in ['index.html','style.css','manifest.json']:
    shutil.copyfile(root/name,out/name)
# Explicitly support this simple static glTF only; reject unexpected transforms or layouts.
j=json.loads((out/'assets/Prop_Locker.gltf').read_text())
assert j['asset']['version']=='2.0' and j['nodes']==[{'mesh':0,'name':'Prop_Locker'}]
assert len(j['meshes'])==1 and len(j['meshes'][0]['primitives'])==1
pr=j['meshes'][0]['primitives'][0]
assert pr.get('mode',4)==4
buf=(out/'assets/Prop_Locker.bin').read_bytes()
def accessor(index,kind,component):
    a=j['accessors'][index];v=j['bufferViews'][a['bufferView']]
    assert a['type']==kind and a['componentType']==component and not a.get('sparse') and v['buffer']==0
    count={'VEC3':3,'VEC2':2,'SCALAR':1}[kind]
    fmt='<'+('f' if component==5126 else 'H')*count
    size=struct.calcsize(fmt);stride=v.get('byteStride',size)
    start=v.get('byteOffset',0)+a.get('byteOffset',0)
    assert start+(a['count']-1)*stride+size<=len(buf)
    return [struct.unpack_from(fmt,buf,start+n*stride) for n in range(a['count'])]
pos=accessor(pr['attributes']['POSITION'],'VEC3',5126)
norm=accessor(pr['attributes']['NORMAL'],'VEC3',5126)
uv=accessor(pr['attributes']['TEXCOORD_0'],'VEC2',5126)
indices=accessor(pr['indices'],'SCALAR',5123)
assert len(pos)==len(norm)==len(uv)==474 and len(indices)==1272
lo=[min(p[d] for p in pos) for d in range(3)]; hi=[max(p[d] for p in pos) for d in range(3)]
# Fit three lockers into the unchanged 28 x 110 x 84 collision envelope.
# Local Z faces room interior (+world X); local X runs along world Z.
scale=[(110/3-1)/(hi[0]-lo[0]),84/(hi[1]-lo[1]),28/(hi[2]-lo[2])]
center=[(hi[d]+lo[d])/2 for d in range(3)]
verts=[]
for (idx,) in indices:
    assert 0<=idx<len(pos)
    p,n,t=pos[idx],norm[idx],uv[idx]
    nx,ny,nz=(n[d]/scale[d] for d in range(3)); length=math.sqrt(nx*nx+ny*ny+nz*nz)
    assert length>0 and all(math.isfinite(v) for v in (*p,*n,*t))
    verts.extend([(p[2]-center[2])*scale[2],(p[1]-lo[1])*scale[1],-(p[0]-center[0])*scale[0],nz/length,ny/length,-nx/length,t[0],t[1],0,-8])
for a,b in [(0,14.0001),(2,110/6)]:
    assert max(abs(verts[k+a]) for k in range(0,len(verts),10))<=b
assert min(verts[1::10])>=-1e-5 and max(verts[1::10])<=84.0001
report['legacyMesh']={'trianglesPerLocker':len(indices)//3,'lockers':3,'triangles':3*len(indices)//3,'bounds':[-833,0,45,-805,84,155]}
# Build an opt-in actual game variant; keep base HTML as a byte-identical sibling.
shutil.copyfile(original,site/'baseline.html')
s=original.read_text()
def once(old,new):
    global s
    assert s.count(old)==1, 'Missing or ambiguous integration: '+old[:100]
    s=s.replace(old,new)
once('uniform sampler2D uShipVista;','uniform sampler2D uShipVista;\nuniform sampler2D uGraphicsAlbedo;')
once('void main(){\n  bool shipBulkhead=', '''void main(){
  // Imported static mesh uses the existing 10-float vertex stream, with UV
  // carried in the color slots and a reserved material discriminator.
  if(vGlow < -7.5){
    vec3 n=normalize(vNormal), view=normalize(uEye-vPos);
    vec3 albedo=texture2D(uGraphicsAlbedo,vColor.xy).rgb;
    vec3 key=normalize(vec3(-.35,.86,.48));
    float ndl=max(dot(n,key),0.);
    vec3 lit=albedo*(.37+.13*n.y+.65*ndl);
    lit+=vec3(.10)*pow(max(dot(n,normalize(view+key)),0.),36.);
    lit+=albedo*.16*max(dot(n,normalize(vec3(.65,.28,-.66))),0.);
    gl_FragColor=vec4(mix(lit,uFog,smoothstep(650.,1950.,length(uEye-vPos))*.29),1.);
    return;
  }
  bool shipBulkhead=''')
# Assets loaded before the first game draw; original geometry remains until ready.
runtime=(root/'legacy-import.js').read_text().replace('@MESH@',json.dumps([round(v,7) for v in verts],separators=(',',':'))).replace('@ALBEDO@',base64.b64encode((out/'assets/T_Trim_02_BaseColor.png').read_bytes()).decode())
marker='// Available only in explicitly requested verification sessions.'
once(marker,runtime+'\n'+marker)
old="bevelBox(-819,0,100,28,84,110,'#a7b8b0',4);for(const z of[63,100,137]){box(-803.8,10,z,1.5,64,29,'#395463');box(-802.5,40,z,1,10,3,'#d8bc82');}"
once(old,'if(!wcGraphicsPilot.enabled){'+old+'}')
# The original station mesh is cached at rebuild. Put only the opt-in furniture
# in the existing dynamic detail pass, so texture readiness cannot poison that cache.
once('if(!active())return priorConsoles();\n  workingCrew();','if(!active())return priorConsoles();\n  if(currentId===\'command\'&&wcGraphicsPilot.enabled&&!wcGraphicsPilot.lockers(-819,100)){'+old+'}\n  workingCrew();')
original.write_text(s)
report['prototypeSha256']=hashlib.sha256(original.read_bytes()).hexdigest()
(out/'asset-report.json').write_text(json.dumps(report,indent=2))
print('GRAPHICS ASSET PREPARATION PASS',json.dumps(report['legacyMesh']))
