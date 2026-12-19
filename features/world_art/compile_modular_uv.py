"""Compile the exact user-supplied Standard zip into renderer-native indexed UV meshes.
No external Python dependency. The free public archive is accepted only at the
SHA-256 measured on the user's actual upload; local WC_SCIFI_ZIP also works.
"""
import base64, hashlib, json, math, os, struct, tempfile, urllib.request, zipfile
from pathlib import Path
URL='https://store.godotengine.org/asset/quaternius/modular-sci-fi-megakit/download/143/'
SHA='6fae60cf5189e44dff0bd91097f094a765acc6d57d64a85a0cc0dd56e03035e3'
SIZE=48559316
PREFIX='Modular SciFi MegaKit[Standard]/'
MODELS={'wall':'Walls/WallAstra_Straight','wall_div':'Walls/WallAstra_Straight_Divided','wall_flat':'Walls/WallAstra_Straight_Flat','floor':'Platforms/Platform_3Plates','floor_metal':'Platforms/Platform_Metal','floor_square':'Platforms/Platform_Squares','floor_dark':'Platforms/Platform_DarkPlates','computer':'Props/Prop_Computer','crate':'Props/Prop_Crate3','crate_big':'Props/Prop_Crate4','vent':'Props/Prop_Vent_Wide','barrel':'Props/Prop_Barrel_Large'}
TEXTURES=['T_Trim_01_BaseColor_Red.png','T_Trim_02_BaseColor.png','T_Trim_02_BaseColor_Red.png','T_Trim_03_BaseColor.png','T_Trim_03_Cables.png','T_Decals.png']
def archive():
    local=os.getenv('WC_SCIFI_ZIP')
    path=Path(local) if local else Path(tempfile.gettempdir())/('wc-scifi-'+SHA+'.zip')
    if not path.exists():
        if local: raise FileNotFoundError(path)
        req=urllib.request.Request(URL,headers={'User-Agent':'WorldsCollide-AssetBuild/1.0'})
        with urllib.request.urlopen(req,timeout=60) as response:
            data=response.read(SIZE+1)
        if len(data)!=SIZE or hashlib.sha256(data).hexdigest()!=SHA:
            raise ValueError('Public archive is not byte-identical to the user upload; provide WC_SCIFI_ZIP')
        path.write_bytes(data)
    if path.stat().st_size!=SIZE or hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        raise ValueError('Asset ZIP integrity failed')
    return path
def encode(data):return base64.b64encode(data).decode('ascii')
def compile_assets(path):
    result={}
    with zipfile.ZipFile(path) as z:
        def get(p):return z.read(PREFIX+p)
        textures=[encode(get('Textures/'+name)) for name in TEXTURES]
        for id,name in MODELS.items():
            g=json.loads(get('glTF/'+name+'.gltf')); raw=get('glTF/'+name+'.bin')
            assert len(g['nodes'])==1 and len(g['meshes'])==1
            node=g['nodes'][0]
            assert node.get('mesh')==0 and not any(k in node for k in ['matrix','translation','rotation','children','skin'])
            scale=node.get('scale',[1,1,1])
            def read(a):
                a=g['accessors'][a]; b=g['bufferViews'][a['bufferView']]
                assert b.get('buffer',0)==0 and not a.get('sparse') and not a.get('normalized')
                fmt='<'+{5123:'H',5125:'I',5126:'f'}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
                stride=b.get('byteStride',struct.calcsize(fmt)); start=b.get('byteOffset',0)+a.get('byteOffset',0)
                return [struct.unpack_from(fmt,raw,start+i*stride) for i in range(a['count'])]
            def orient(p):
                x,y,z=p
                if id.startswith('wall'):return (-z,y,x) # authored +X faces room; rotate to local +Z
                if id=='vent':return (x,-z,y) # authored upward-facing grille, rotate to wall
                return (x,y,z)
            parts=[]; allpoints=[]
            for primitive in g['meshes'][0]['primitives']:
                assert primitive.get('mode',4)==4
                attr=primitive['attributes']; ps=[orient(tuple(v*s for v,s in zip(p,scale))) for p in read(attr['POSITION'])]
                ns=[orient(tuple(v/s for v,s in zip(n,scale))) for n in read(attr['NORMAL'])]
                uv=read(attr['TEXCOORD_0']); idx=[x[0] for x in read(primitive['indices'])]
                assert len(ps)==len(ns)==len(uv) and len(idx)%3==0 and max(idx)<len(ps)
                material=g['materials'][primitive['material']].get('pbrMetallicRoughness',{})
                t=material.get('baseColorTexture')
                tex=TEXTURES.index(g['images'][g['textures'][t['index']]['source']]['uri']) if t else -1
                color=material.get('baseColorFactor',[1,1,1,1])[:3]
                allpoints.extend(ps);parts.append((ps,ns,uv,idx,tex,color))
            lo=[min(p[i] for p in allpoints) for i in range(3)]
            hi=[max(p[i] for p in allpoints) for i in range(3)]
            ext=[hi[i]-lo[i] for i in range(3)]
            ext=[e if e>1e-6 else 1 for e in ext]
            origin=[(hi[0]+lo[0])/2,lo[1],(hi[2]+lo[2])/2]
            output=[];faces=0
            for ps,ns,uv,idx,tex,color in parts:
                data=bytearray()
                for p,n,u in zip(ps,ns,uv):
                    v=[(p[i]-origin[i])/ext[i] for i in range(3)]+[n[i]*ext[i] for i in range(3)]+list(u)
                    assert all(math.isfinite(x) for x in v)
                    data.extend(struct.pack('<8f',*v))
                assert len(ps)<65536
                indices=struct.pack('<'+'H'*len(idx),*idx)
                output.append({'vertices':len(ps),'indices':len(idx),'data':encode(data),'indexData':encode(indices),'texture':tex,'color':color})
                faces+=len(idx)//3
            result[id]={'source':name,'triangles':faces,'parts':output}
    assert len(result)==12 and len(textures)==6
    return {'models':result,'textures':textures,'sourceSHA256':SHA}
if __name__=='__main__':
    out=compile_assets(archive())
    print(json.dumps({'models':{k:v['triangles'] for k,v in out['models'].items()},'textureCount':len(out['textures']),'archiveSHA256':out['sourceSHA256']}))
