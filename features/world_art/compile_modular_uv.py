import base64, hashlib, json, math, os, struct, tempfile, urllib.request, zipfile
from pathlib import Path
URL='https://store.godotengine.org/asset/quaternius/modular-sci-fi-megakit/download/143/'
SHA='6fae60cf5189e44dff0bd91097f094a765acc6d57d64a85a0cc0dd56e03035e3'
SIZE=48559316
PREFIX='Modular SciFi MegaKit[Standard]/'
ALIASES={'wall':'WallAstra_Straight','wall_div':'WallAstra_Straight_Divided','wall_flat':'WallAstra_Straight_Flat','floor':'Platform_3Plates','floor_metal':'Platform_Metal','floor_square':'Platform_Squares','floor_dark':'Platform_DarkPlates','computer':'Prop_Computer','crate':'Prop_Crate3','crate_big':'Prop_Crate4','vent':'Prop_Vent_Wide','barrel':'Prop_Barrel_Large'}
TEXTURES=['T_Trim_01_BaseColor_Red.png','T_Trim_02_BaseColor.png','T_Trim_02_BaseColor_Red.png','T_Trim_03_BaseColor.png','T_Trim_03_Cables.png','T_Decals.png','T_PaddedWall_BaseColor.png','T_Trim_01_BaseColor.png']
def archive():
    local=os.getenv('WC_SCIFI_ZIP')
    path=Path(local) if local else Path(tempfile.gettempdir())/('wc-scifi-'+SHA+'.zip')
    if not path.exists():
        if local: raise FileNotFoundError(path)
        req=urllib.request.Request(URL,headers={'User-Agent':'WorldsCollide-AssetBuild/1.0'})
        with urllib.request.urlopen(req,timeout=60) as response: data=response.read(SIZE+1)
        if len(data)!=SIZE or hashlib.sha256(data).hexdigest()!=SHA: raise ValueError('Archive differs from upload')
        path.write_bytes(data)
    if path.stat().st_size!=SIZE or hashlib.sha256(path.read_bytes()).hexdigest()!=SHA: raise ValueError('Asset ZIP integrity failed')
    return path
def encode(b):return base64.b64encode(b).decode('ascii')
def mul(a,b):return [[sum(a[i][k]*b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
def mat(v):return [[v[j*4+i] for j in range(4)] for i in range(4)]
def transform(m,p,w):return tuple(sum(m[i][j]*p[j] for j in range(3))+m[i][3]*w for i in range(3))
def normal(m,n):
    a,b,c=[tuple(m[i][j] for i in range(3)) for j in range(3)]
    def cross(x,y):return (x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])
    co=[cross(b,c),cross(c,a),cross(a,b)]; det=sum(a[i]*co[0][i] for i in range(3))
    assert abs(det)>1e-12
    return tuple(sum(co[j][i]*n[j] for j in range(3))/det for i in range(3))
def node_matrix(node):
    if 'matrix' in node:return mat(node['matrix'])
    x,y,z,w=node.get('rotation',[0,0,0,1]);s=node.get('scale',[1,1,1]);t=node.get('translation',[0,0,0]);r=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
    return [[r[i][j]*s[j] for j in range(3)]+[t[i]] for i in range(3)]+[[0,0,0,1]]
def compile_assets(path):
    result={}
    with zipfile.ZipFile(path) as z:
        def get(p):return z.read(PREFIX+p)
        textures=[encode(get('Textures/'+name)) for name in TEXTURES]
        files=sorted(n for n in z.namelist() if n.startswith(PREFIX+'glTF/') and n.endswith('.gltf'))
        assert len(files)==190
        for file in files:
            name=file[len(PREFIX+'glTF/'):-5]; category,id=name.split('/')
            assert id not in result
            g=json.loads(z.read(file));raw=get('glTF/'+name+'.bin')
            def read(i):
                a=g['accessors'][i];b=g['bufferViews'][a['bufferView']];ct=a['componentType'];assert b.get('buffer',0)==0 and not a.get('sparse')
                fmt='<'+{5121:'B',5123:'H',5125:'I',5126:'f'}[ct]*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
                stride=b.get('byteStride',struct.calcsize(fmt));start=b.get('byteOffset',0)+a.get('byteOffset',0)
                v=[struct.unpack_from(fmt,raw,start+i*stride) for i in range(a['count'])]
                if a.get('normalized'):v=[tuple(x/{5121:255,5123:65535}[ct] for x in p) for p in v]
                return v
            nodes=g['nodes']; world={};identity=[[int(i==j) for j in range(4)] for i in range(4)]
            def visit(i,parent):
                assert i not in world
                world[i]=mul(parent,node_matrix(nodes[i]))
                for child in nodes[i].get('children',[]):visit(child,world[i])
            for i in g['scenes'][g.get('scene',0)]['nodes']:visit(i,identity)
            def orient(p):
                x,y,z=p
                if category=='Walls':return (-z,y,x)
                if id.startswith('Prop_Vent'):return (x,-z,y)
                return (x,y,z)
            parts=[];allpoints=[];posed=False
            for ni,matrix in world.items():
                node=nodes[ni]
                if 'mesh' not in node:continue
                joints=None
                if 'skin' in node:
                    skin=g['skins'][node['skin']];inv=read(skin['inverseBindMatrices'])
                    joints=[mul(world[j],mat(v)) for j,v in zip(skin['joints'],inv)];posed=True
                for primitive in g['meshes'][node['mesh']]['primitives']:
                    assert primitive.get('mode',4)==4
                    attr=primitive['attributes'];p=read(attr['POSITION']);n=read(attr['NORMAL']);uv=read(attr['TEXCOORD_0']);idx=[x[0] for x in read(primitive['indices'])]
                    assert len(p)==len(n)==len(uv) and len(idx)%3==0 and max(idx)<len(p)
                    if joints is None:ps=[orient(transform(matrix,v,1)) for v in p];ns=[orient(normal(matrix,v)) for v in n]
                    else:
                        js=read(attr['JOINTS_0']);ws=read(attr['WEIGHTS_0']);ps=[];ns=[]
                        for v,nv,j,w in zip(p,n,js,ws):
                            total=sum(w);assert total>0
                            pp=[0.,0.,0.];nn=[0.,0.,0.]
                            for k,weight in zip(j,w):
                                if weight==0:continue
                                q=transform(joints[k],v,1);r=normal(joints[k],nv)
                                for a in range(3):pp[a]+=q[a]*weight/total;nn[a]+=r[a]*weight/total
                            ps.append(orient(pp));ns.append(orient(nn))
                    material=g['materials'][primitive['material']].get('pbrMetallicRoughness',{});t=material.get('baseColorTexture')
                    tex=TEXTURES.index(g['images'][g['textures'][t['index']]['source']]['uri']) if t else -1
                    factor=material.get('baseColorFactor',[1,1,1,1])[:3]
                    colors=read(attr['COLOR_0']) if 'COLOR_0' in attr else [(1,1,1)]*len(ps)
                    colors=[tuple(c[i]*factor[i] for i in range(3)) for c in colors]
                    allpoints.extend(ps);parts.append((ps,ns,uv,idx,tex,colors))
            lo=[min(p[i] for p in allpoints) for i in range(3)];hi=[max(p[i] for p in allpoints) for i in range(3)]
            ext=[h-l for h,l in zip(hi,lo)];ext=[v if v>1e-6 else 1 for v in ext];origin=[(hi[0]+lo[0])/2,lo[1],(hi[2]+lo[2])/2]
            output=[];faces=0
            for ps,ns,uv,idx,tex,colors in parts:
                data=bytearray()
                for p,n,u,c in zip(ps,ns,uv,colors):
                    v=[(p[i]-origin[i])/ext[i] for i in range(3)]+[n[i]*ext[i] for i in range(3)]+list(u)+list(c)
                    assert all(math.isfinite(x) for x in v) and math.hypot(*n)>1e-8
                    data.extend(struct.pack('<11f',*v))
                assert len(ps)<65536
                output.append({'vertices':len(ps),'indices':len(idx),'data':encode(data),'indexData':encode(struct.pack('<'+'H'*len(idx),*idx)),'texture':tex})
                faces+=len(idx)//3
            result[id]={'source':name,'category':category,'triangles':faces,'posed':posed,'parts':output}
    assert len(result)==190 and len(textures)==8 and sum(m['posed'] for m in result.values())==5
    return {'models':result,'textures':textures,'sourceSHA256':SHA,'aliases':ALIASES}
if __name__=='__main__':
    out=compile_assets(archive());from collections import Counter
    print(json.dumps({'count':len(out['models']),'categories':Counter(m['category'] for m in out['models'].values()),'triangles':sum(m['triangles'] for m in out['models'].values()),'posed':[k for k,m in out['models'].items() if m['posed']],'atlasCount':len(out['textures']),'modelBytes':len(json.dumps(out['models']))}))
