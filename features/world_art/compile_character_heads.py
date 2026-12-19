"""Compile the supplied, hash-pinned Quaternius Standard head meshes.
The 65-joint source bodies are retained separately; the first runtime increment
uses bind-pose head, hair, eyebrow and eye geometry on existing game joint 3.
"""
import base64,hashlib,io,json,math,os,struct,tempfile,urllib.request,zipfile
from pathlib import Path
from PIL import Image
SHA='fdbf1804c90dfc1ea03e992bff7da2dfd1a79318e13270a660180f9308455f40'
SIZE=128968391
URL='https://github.com/WaviestSun/atelier-packs/releases/download/packs-2/Universal-Base-Characters-Standard.zip'
PREFIX='Universal Base Characters[Standard]/'
HEROES=[('Faultline','Male','Dark',['Hair_Buzzed','Hair_Beard'],0x201b18),('Daybreak','Female','Light',['Hair_BuzzedFemale'],0x8d6035),('Stormwright','Male','Light',['Hair_SimpleParted'],0xc8d5df),('Nightglass','Female','Light',['Hair_Long'],0x181725),('Silkshift','Female','Dark',['Hair_Buns'],0x39201e),('Aegis','Male','Dark',['Hair_SimpleParted'],0x30201b)]
def verify(p):
    if p.stat().st_size!=SIZE or hashlib.sha256(p.read_bytes()).hexdigest()!=SHA:raise ValueError('Character archive integrity failed')
    return p
def archive():
    local=os.getenv('WC_CHARACTER_ZIP')
    p=Path(local) if local else Path(tempfile.gettempdir())/('wc-character-'+SHA+'.zip')
    if not p.exists():
        if local:raise FileNotFoundError(p)
        req=urllib.request.Request(URL,headers={'User-Agent':'WorldsCollide-AssetBuild/1.0'})
        with urllib.request.urlopen(req,timeout=120) as r:data=r.read(SIZE+1)
        if len(data)!=SIZE or hashlib.sha256(data).hexdigest()!=SHA:raise ValueError('Character source differs from upload')
        p.write_bytes(data)
    return verify(p)
def b64(b):return base64.b64encode(b).decode('ascii')
def norm(v):
    l=math.hypot(*v)
    return tuple(x/l for x in v) if l>1e-8 else (0.,1.,0.)
def rotate(v,q):
    x,y,z,w=q;a,b,c=v
    tx,ty,tz=2*(y*c-z*b),2*(z*a-x*c),2*(x*b-y*a)
    return (a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx)
def compile_heads(path):
    verify(path)
    with zipfile.ZipFile(path) as z:
        def get(p):return z.read(PREFIX+p)
        tex={}
        def texture(p):
            if p not in tex:tex[p]=Image.open(io.BytesIO(get(p))).convert('RGB')
            return tex[p]
        def sample(im,uv):
            x=min(im.width-1,max(0,round(uv[0]*(im.width-1))))
            y=min(im.height-1,max(0,round(uv[1]*(im.height-1))))
            return im.getpixel((x,y))
        def read_parts(path,sex=None,skin=None,hair_tint=None):
            g=json.loads(get(path+'.gltf'));raw=get(path+'.bin')
            def read(i):
                a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
                fmt='<'+{5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]*n
                off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',struct.calcsize(fmt))
                return [struct.unpack_from(fmt,raw,off+j*stride) for j in range(a['count'])]
            out=[]
            for node in g['nodes']:
                if 'mesh' not in node:continue
                for p in g['meshes'][node['mesh']]['primitives']:
                    assert p.get('mode',4)==4
                    at=p['attributes'];pos=read(at['POSITION']);ns=read(at['NORMAL']);uv=read(at['TEXCOORD_0']);ix=[a[0] for a in read(p['indices'])]
                    m=g['materials'][p['material']]['name'];kind='body' if 'Superhero' in m else 'eye' if 'Eyes' in m else 'hair'
                    if sex and kind=='body':
                        lo=1.54 if sex=='Male' else 1.49
                        ix=[j for k in range(0,len(ix),3) if all(pos[i][1]>=lo and abs(pos[i][0])<=.13 for i in ix[k:k+3]) for j in ix[k:k+3]]
                    q=node.get('rotation',[0,0,0,1]);s=node.get('scale',[1,1,1]);t=node.get('translation',[0,0,0]);assert not node.get('matrix')
                    ps=[tuple(a+b for a,b in zip(rotate(tuple(v*k for v,k in zip(p,s)),q),t)) for p in pos]
                    nn=[norm(rotate(tuple(v/k for v,k in zip(n,s)),q)) for n in ns]
                    if kind=='body':
                        name=(f'T_Superhero_Female_{skin}_BaseColor.png' if sex=='Female' else 'T_Superhero_Male_Dark.png' if skin=='Dark' else 'T_Superhero_Male_Ligh.png')
                    else:name='T_Eye_Brown.png' if kind=='eye' else 'T_Hair_1_BaseColor.png' if m=='MI_Hair_1' else 'T_Hair_2_BaseColor.png'
                    im=texture('Base Characters/Textures/'+name);used=sorted(set(ix));remap={k:j for j,k in enumerate(used)};verts=[]
                    for j in used:
                        c=sample(im,uv[j])
                        if kind=='hair' and hair_tint is not None:
                            tint=tuple((hair_tint>>v)&255 for v in (16,8,0));lum=sum(c)/(3*255);factor=.55+.65*lum
                            c=tuple(min(255,round(k*factor)) for k in tint)
                        verts.append((*ps[j],*nn[j],*c))
                    out.append((kind,verts,[remap[j] for j in ix]))
            return out
        def cluster(verts,indices,step):
            if step==0:return verts,indices
            groups={};sums=[];remap=[]
            for v in verts:
                key=tuple(round(a/step) for a in v[:3]);k=groups.get(key)
                if k is None:k=len(sums);groups[key]=k;sums.append([0.]*10)
                for j,a in enumerate(v):sums[k][j]+=a
                sums[k][9]+=1;remap.append(k)
            new=[];seen=set()
            for i in range(0,len(indices),3):
                f=tuple(remap[x] for x in indices[i:i+3]);key=tuple(sorted(f))
                if len(set(f))==3 and key not in seen:seen.add(key);new.extend(f)
            out=[tuple(v[i]/v[9] for i in range(3))+norm(v[3:6])+tuple(round(v[i]/v[9]) for i in range(6,9)) for v in sums]
            used=sorted(set(new));r={k:j for j,k in enumerate(used)}
            return [out[i] for i in used],[r[i] for i in new]
        heads=[]
        for hero,sex,skin,hairs,tint in HEROES:
            parts=read_parts(f'Base Characters/Godot - UE/Superhero_{sex}_FullBody',sex,skin,tint)
            for hair in hairs:parts+=read_parts('Hairstyles/Origin at 0/glTF (Godot)/'+hair,hair_tint=tint)
            lower=1.54 if sex=='Male' else 1.49;upper=1.8100767 if sex=='Male' else 1.7666439
            widths={'Faultline':4.0,'Daybreak':3.35,'Stormwright':3.65,'Nightglass':3.35,'Silkshift':3.35,'Aegis':3.65}
            xscale=widths[hero]/(.0906 if sex=='Male' else .0889);yscale=10.6/(upper-lower);zscale=32
            levels=[]
            for step in [0,.003,.005,.007,.009,.012,.015,.020,.025,.032]:
                allv=[];alli=[]
                for kind,v,i in parts:
                    vv,ii=cluster(v,i,step*(.6 if kind=='eye' else 1))
                    offset=len(allv);allv.extend(vv);alli.extend(j+offset for j in ii)
                assert len(allv)<65536 and len(alli)%3==0 and all(0<=i<len(allv) for i in alli)
                data=bytearray()
                for x,y,z0,nx,ny,nz,r,g,b in allv:
                    p=(x*xscale,52+(y-lower)*yscale,z0*zscale);n=norm((nx/xscale,ny/yscale,nz/zscale))
                    assert all(math.isfinite(a) for a in (*p,*n))
                    assert -12<=p[0]<=12 and 44<=p[1]<=70 and -12<=p[2]<=12,(hero,p)
                    rgb=(max(0,min(255,r))<<16)|(max(0,min(255,g))<<8)|(max(0,min(255,b))&254)
                    data.extend(struct.pack('<6fI',*p,*n,rgb))
                levels.append({'triangles':len(alli)//3,'vertices':len(allv),'data':b64(data),'indices':b64(struct.pack('<'+'H'*len(alli),*alli))})
                if len(alli)//3<=850:break
            assert levels[-1]['triangles']<=1300
            # Limit startup payload: retain up to one level per useful budget band.
            chosen=[]
            for budget in [4500,3200,2400,1700,1300,850]:
                level=next((v for v in levels if v['triangles']<=budget),None)
                if level and level not in chosen:chosen.append(level)
            if levels[-1] not in chosen:chosen.append(levels[-1])
            heads.append({'hero':hero,'body':sex,'skin':skin,'hair':hairs,'levels':chosen})
    return {'sourceSHA256':SHA,'heads':heads,'joint':3,'materialMode':'source-atlas-vertex-colors','animationMode':'existing-head-joint'}
if __name__=='__main__':
    out=compile_heads(archive())
    print(json.dumps([{'hero':h['hero'],'lodTriangles':[v['triangles'] for v in h['levels']]} for h in out['heads']]))
