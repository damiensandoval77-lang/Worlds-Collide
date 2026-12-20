"""Hash-verified, indexed UV conversion of the user's CC0 Downtown kit."""
from pathlib import Path
import base64,hashlib,io,json,math,os,shutil,struct,subprocess,tempfile,zipfile
from PIL import Image
from compile_modular_uv import mul,node_matrix,transform,normal
SOURCE_SHA='5b1a945576d54cdbb4ccc9c3d52711e6d530da74c74c586407ecc28b165335da'
GLTF_SHA='536a372f8ef968205f0705d34875d19dc2f11b3a106449956828f500f65afb7a'
GLTF_TREE='b6eb9d79f40925841a842e9024b4d7dd1228735b'
MIRROR='https://github.com/tilakpatell/tilakverse-assets.git'
COMMIT='85064399bbdacc0e8cc50807179490314bc4ff1c'
SUBDIR='quaternius/downtown-city-megakit'
EXPORT='Exports/glTF (Godot)'
TEXTURES=['T_Concrete_Asphalt_BaseColor.png','T_Concrete_BaseColor.png','T_Dirt_BaseColor.png',
'T_MarbleFloor_BaseColor.png','T_MetalConcrete_BaseColor.png','T_Ornaments_BaseColor.png',
'T_RedBrick_BaseColor.png','T_RoofSlate_BaseColor.png','T_Street_Decals.png','T_Trim_BaseColor.png',
'T_dark_interior.png','T_lit_interior_1.png','T_lit_interior_2.png']
def verify_source(path):
    files=sorted(p for p in path.iterdir() if p.is_file());assert len(files)==335,len(files)
    h=hashlib.sha256()
    for p in files:h.update((EXPORT+'/'+p.name).encode()+b'\0'+hashlib.sha256(p.read_bytes()).hexdigest().encode()+b'\n')
    assert h.hexdigest()==GLTF_SHA,'City source differs from uploaded exports'
    assert len(list(path.glob('*.gltf')))==153 and len(list(path.glob('*.bin')))==153 and len(list(path.glob('*.png')))==29
    return path
def source_directory():
    root=Path(tempfile.gettempdir())/('wc-downtown-'+GLTF_TREE)
    local=os.getenv('WC_CITY_ZIP')
    if local:
        source=Path(local);assert source.stat().st_size==234753092 and hashlib.sha256(source.read_bytes()).hexdigest()==SOURCE_SHA
        target=root/'uploaded';folder=target/EXPORT
        if not folder.exists():
            folder.mkdir(parents=True,exist_ok=True)
            with zipfile.ZipFile(source) as z:
                for n in z.namelist():
                    if n.startswith(EXPORT+'/') and not n.endswith('/'):
                        assert Path(n).parent.as_posix()==EXPORT
                        (folder/Path(n).name).write_bytes(z.read(n))
                (target/'License_Standard.txt').write_bytes(z.read('License_Standard.txt'))
        return verify_source(folder),target/'License_Standard.txt'
    repo=root/'mirror';target=repo/SUBDIR
    if not (target/EXPORT).exists():
        repo.mkdir(parents=True,exist_ok=True)
        def git(*args):subprocess.run(['git','-C',str(repo),*args],check=True,timeout=240)
        git('init','-q');git('config','core.autocrlf','false');git('config','core.sparseCheckout','true')
        git('remote','add','origin',MIRROR);git('config','remote.origin.promisor','true');git('config','remote.origin.partialclonefilter','blob:none')
        (repo/'.git/info/sparse-checkout').write_text('/'+SUBDIR+'/'+EXPORT+'/*\n/'+SUBDIR+'/License_Standard.txt\n')
        git('fetch','--depth=1','--filter=blob:none','origin',COMMIT);git('checkout','--detach','FETCH_HEAD')
    return verify_source(target/EXPORT),target/'License_Standard.txt'
def b64(b):return base64.b64encode(b).decode('ascii')
def atlas_pack(path):
    atlases=[]
    for a in range(2):
        sheet=Image.new('RGBA',(2048,2048),(0,0,0,0))
        for k,name in enumerate(TEXTURES[a*9:a*9+9]):
            tile=Image.open(path/name).convert('RGBA').resize((666,666),Image.Resampling.LANCZOS)
            x=(k%3)*682+8;y=(k//3)*682+8;sheet.paste(tile,(x,y))
            for crop,at,size in [((0,0,666,1),(x,y-8),(666,8)),((0,665,666,666),(x,y+666),(666,8)),((0,0,1,666),(x-8,y),(8,666)),((665,0,666,666),(x+666,y),(8,666))]:
                sheet.paste(tile.crop(crop).resize(size),at)
            for dx in (-1,1):
                for dy in (-1,1):sheet.paste(Image.new('RGBA',(8,8),tile.getpixel((0 if dx<0 else 665,0 if dy<0 else 665))),(x+(-8 if dx<0 else 666),y+(-8 if dy<0 else 666)))
        out=io.BytesIO();sheet.save(out,'WEBP',quality=89,method=4);data=out.getvalue()
        assert Image.open(io.BytesIO(data)).size==(2048,2048);atlases.append(data)
    return atlases
def compile_model(file):
    g=json.loads(file.read_text());raw=(file.parent/g['buffers'][0]['uri']).read_bytes()
    assert len(g['buffers'])==1 and len(raw)==g['buffers'][0]['byteLength']
    def read(i):
        a=g['accessors'][i];b=g['bufferViews'][a['bufferView']];ct=a['componentType']
        assert b.get('buffer',0)==0 and not a.get('sparse')
        fmt='<'+{5121:'B',5123:'H',5125:'I',5126:'f'}[ct]*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        stride=b.get('byteStride',struct.calcsize(fmt));start=b.get('byteOffset',0)+a.get('byteOffset',0)
        return [struct.unpack_from(fmt,raw,start+j*stride) for j in range(a['count'])]
    world={};identity=[[int(i==j) for j in range(4)] for i in range(4)]
    def visit(i,parent):
        node=g['nodes'][i];assert i not in world and 'skin' not in node
        world[i]=mul(parent,node_matrix(node))
        for j in node.get('children',[]):visit(j,world[i])
    for i in g['scenes'][g.get('scene',0)]['nodes']:visit(i,identity)
    parts=[];points=[]
    for i,mat in world.items():
        node=g['nodes'][i]
        if 'mesh' not in node:continue
        for pr in g['meshes'][node['mesh']]['primitives']:
            assert pr.get('mode',4)==4
            attr=pr['attributes'];ps=[transform(mat,p,1) for p in read(attr['POSITION'])]
            ns=[normal(mat,n) for n in read(attr['NORMAL'])]
            uv=read(attr['TEXCOORD_0']);idx=[v[0] for v in read(pr['indices'])]
            assert len(ps)==len(ns)==len(uv)<65536 and len(idx)%3==0 and max(idx)<len(ps)
            material=g['materials'][pr['material']];pbr=material.get('pbrMetallicRoughness',{})
            t=pbr.get('baseColorTexture');tex=TEXTURES.index(g['images'][g['textures'][t['index']]['source']]['uri']) if t else -1
            if t:assert t.get('texCoord',0)==0 and not t.get('extensions')
            col=pbr.get('baseColorFactor',[1,1,1,1])[:3]
            # Standard exports omit Source-tier fake interior shaders.
            # Use an opaque, readable window treatment in the WebGL1 batch.
            if material['name']=='MI_Glass':col=[.095,.17,.22]
            if material['name']=='MI_FakeInterior':col=[.14,.19,.22]
            points.extend(ps);parts.append((ps,ns,uv,idx,tex,col,material['name']))
    lo=[min(p[i] for p in points) for i in range(3)];hi=[max(p[i] for p in points) for i in range(3)]
    ext=[hi[i]-lo[i] for i in range(3)];result=[];triangles=0
    for ps,ns,uv,idx,tex,col,material in parts:
        data=bytearray()
        for p,n,u in zip(ps,ns,uv):
            L=math.hypot(*n);assert L>1e-9 and all(math.isfinite(v) for v in (*p,*n,*u))
            pos=[max(0,min(65535,round((p[i]-lo[i])/ext[i]*65535))) if ext[i]>1e-7 else (0 if i==1 else 32768) for i in range(3)]
            no=[max(-32767,min(32767,round(v/L*32767))) for v in n]
            data.extend(struct.pack('<3H3h2f',*pos,*no,*u))
        result.append({'vertices':len(ps),'indices':len(idx),'data':b64(data),'indexData':b64(struct.pack('<'+'H'*len(idx),*idx)),'texture':tex,'color':col,'material':material})
        triangles+=len(idx)//3
    return {'extent':[max(.001,v) for v in ext],'center':[(lo[0]+hi[0])/2,(lo[2]+hi[2])/2],'triangles':triangles,'parts':result}
def compile_city(site):
    path,license=source_directory()
    models={p.stem:compile_model(p) for p in sorted(path.glob('*.gltf'))}
    assert len(models)==153 and sum(m['triangles'] for m in models.values())==111098
    assert set(p['texture'] for m in models.values() for p in m['parts'] if p['texture']>=0)==set(range(13))
    atlases=atlas_pack(path);target=Path(site)/'assets/city';target.mkdir(parents=True,exist_ok=True)
    shutil.copytree(path,target/'source',dirs_exist_ok=True)
    shutil.copyfile(license,target/'License_Standard.txt')
    catalog={'sourceArchiveSHA256':SOURCE_SHA,'sourceGLTFSHA256':GLTF_SHA,'sourceGitTree':GLTF_TREE,'mirrorCommit':COMMIT,'license':'CC0-1.0',
    'meshCount':153,'sourceTriangles':111098,'sourceTextures':29,'runtimeColorTextures':13,'packedAtlases':2,'cityChapters':[0,1,3],
    'models':{k:{'extent':v['extent'],'center':v['center'],'triangles':v['triangles'],'materials':sorted(set(p['material'] for p in v['parts']))} for k,v in models.items()}}
    (target/'catalog.json').write_text(json.dumps(catalog,separators=(',',':')))
    for i,data in enumerate(atlases):(target/f'city-atlas-{i}.webp').write_bytes(data)
    return {'models':models,'images':[b64(a) for a in atlases]},catalog
if __name__=='__main__':
    import sys
    _,c=compile_city(sys.argv[1] if len(sys.argv)>1 else '_site')
    print('Verified and compiled',c['meshCount'],'meshes;',c['sourceTriangles'],'triangles;',c['runtimeColorTextures'],'base-color textures')
