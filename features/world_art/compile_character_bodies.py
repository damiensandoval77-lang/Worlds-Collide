"""Source-weighted full body retargeting to the canonical nineteen-joint rig."""
import base64, collections, json, math, struct, zipfile
from pathlib import Path
PREFIX='Universal Base Characters[Standard]/Base Characters/Godot - UE/'
def norm(v):
    length=math.hypot(*v)
    return tuple(a/length for a in v) if length>1e-9 else (0.,1.,0.)
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def inv_pos(m):
    a,b,c=[m[i:i+3] for i in (0,4,8)]
    def cross(x,y):return (x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])
    co=[cross(b,c),cross(c,a),cross(a,b)];det=dot(a,co[0]);assert abs(det)>1e-9
    return tuple(-dot(row,m[12:15])/det for row in co)
def read_body(z,sex):
    path=PREFIX+f'Superhero_{sex}_FullBody'
    g=json.loads(z.read(path+'.gltf'));raw=z.read(path+'.bin')
    def read(i):
        a=g['accessors'][i];b=g['bufferViews'][a['bufferView']]
        fmt='<'+{5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        start=b.get('byteOffset',0)+a.get('byteOffset',0);stride=b.get('byteStride',struct.calcsize(fmt))
        return [struct.unpack_from(fmt,raw,start+i*stride) for i in range(a['count'])]
    node=next(n for n in g['nodes'] if n.get('name','').lower()==f'superhero_{sex.lower()}')
    p=g['meshes'][node['mesh']]['primitives'][0];at=p['attributes'];skin=g['skins'][node['skin']]
    names=[g['nodes'][j]['name'].lower() for j in skin['joints']]
    rest={name:inv_pos(m) for name,m in zip(names,read(skin['inverseBindMatrices']))}
    return rest,names,read(at['POSITION']),read(at['NORMAL']),read(at['JOINTS_0']),read(at['WEIGHTS_0']),[v[0] for v in read(p['indices'])]
def mapped(name):
    if name in ('root','pelvis','spine_01'):return 0
    if name=='spine_02':return 1
    if name in ('spine_03','clavicle_l','clavicle_r'):return 2
    if name in ('neck_01','head'):return 3
    side=name[-1];assert side in 'lr',name
    if name.startswith('upperarm'):return 7 if side=='l' else 4
    if name.startswith('lowerarm'):return 8 if side=='l' else 5
    if name.startswith(('hand','thumb','index','middle','pinky','ring')):return 9 if side=='l' else 6
    if name.startswith('thigh'):return 13 if side=='l' else 10
    if name.startswith('calf'):return 14 if side=='l' else 11
    if name.startswith(('foot','ball')):return 15 if side=='l' else 12
    raise ValueError(name)
def fit(data,P,hero,sex):
    rest,names,pos,normal,joints,weights,indices=data
    broad=[1.26,.88,1,.88,.88,1.1][hero]
    cutoff=1.54 if sex=='Male' else 1.49
    transforms={}
    def affine(b,A,B,C,D,lateral,depth):
        u=norm((B[0]-A[0],B[1]-A[1]));v=norm((D[0]-C[0],D[1]-C[1]));s=math.hypot(D[0]-C[0],D[1]-C[1])/math.hypot(B[0]-A[0],B[1]-A[1])
        def f(p,n):
            x,y,z=sub(p,A);a=x*u[0]+y*u[1];t=-x*u[1]+y*u[0]
            q=(C[0]+a*s*v[0]-t*lateral*v[1],C[1]+a*s*v[1]+t*lateral*v[0],C[2]+z*depth)
            a=dot(n[:2],u)/s;t=dot(n[:2],(-u[1],u[0]))/lateral
            return q,norm((a*v[0]-t*v[1],a*v[1]+t*v[0],n[2]/depth))
        transforms[b]=f
    def straight(b,A,C,sx,sy,sz):
        transforms[b]=lambda p,n:(tuple(c+(q-a)*s for q,a,c,s in zip(p,A,C,(sx,sy,sz))),norm((n[0]/sx,n[1]/sy,n[2]/sz)))
    affine(0,rest['pelvis'],rest['spine_02'],P[0],P[1],37*broad,31*broad)
    affine(1,rest['spine_02'],rest['spine_03'],P[1],P[2],40*broad,31*broad)
    affine(2,rest['spine_03'],rest['neck_01'],P[2],(0,50,0),43*broad,32*broad)
    straight(3,(0,cutoff,0),(0,52,0),[4/.0906,3.35/.0889,3.65/.0906,3.35/.0889,3.35/.0889,3.65/.0906][hero],10.6/((1.8100767 if sex=='Male' else 1.7666439)-cutoff),32)
    for side,u,l,h,t,k,f in [('r',4,5,6,10,11,12),('l',7,8,9,13,14,15)]:
        A,B,C=(rest[x+'_'+side] for x in ('upperarm','lowerarm','hand'))
        arm=[40,30,34,30,29,36][hero]
        affine(u,A,B,P[u],P[l],arm,arm);affine(l,B,C,P[l],P[h],arm*.9,arm*.9)
        end=tuple(P[h][i]+(P[h][i]-P[l][i])*.49 for i in range(3));finger=tuple(C[i]+(C[i]-B[i])*.8 for i in range(3))
        affine(h,C,finger,P[h],end,arm*.85,arm*.85)
        A,B,C=(rest[x+'_'+side] for x in ('thigh','calf','foot'))
        leg=[42,34,36,34,34,38][hero]
        affine(t,A,B,P[t],P[k],leg,leg);affine(k,B,C,P[k],P[f],leg*.88,leg*.88)
        straight(f,C,P[f],leg*.85,40,33)
    fitted=[]
    for p,n,js,ws in zip(pos,normal,joints,weights):
        influence=collections.defaultdict(float)
        for j,w in zip(js,ws):
            if w>0:influence[mapped(names[j])]+=w
        top=sorted(influence.items(),key=lambda x:(-x[1],x[0]))[:4];total=sum(w for b,w in top);assert total>0
        top=[(b,w/total) for b,w in top];q=[0.,0.,0.];N=[0.,0.,0.]
        for b,w in top:
            v,vn=transforms[b](p,n)
            for i in range(3):q[i]+=v[i]*w;N[i]+=vn[i]*w
        fitted.append((tuple(q),norm(N),dict(top)))
    indices=[i for k in range(0,len(indices),3) if not all(pos[j][1]>=cutoff and abs(pos[j][0])<=.13 for j in indices[k:k+3]) for i in indices[k:k+3]]
    return fitted,indices
def cluster(verts,indices,step):
    groups={};sums=[];remap={}
    for i in sorted(set(indices)):
        p,n,w=verts[i];b=max(w,key=w.get)
        key=tuple(round(v/step) for v in p)+(b,) if step else (i,)
        if key not in groups:groups[key]=len(sums);sums.append([[0.]*3,[0.]*3,collections.defaultdict(float),0])
        k=groups[key];a=sums[k];remap[i]=k;a[3]+=1
        for j in range(3):a[0][j]+=p[j];a[1][j]+=n[j]
        for b,v in w.items():a[2][b]+=v
    faces=[];seen=set()
    for k in range(0,len(indices),3):
        f=tuple(remap[i] for i in indices[k:k+3]);key=tuple(sorted(f))
        if len(set(f))==3 and key not in seen:faces.extend(f);seen.add(key)
    used=sorted(set(faces));index={old:j for j,old in enumerate(used)};output=[]
    for i in used:
        p,n,w,c=sums[i];q=[v/c for v in p];N=norm(n);top=sorted(w.items(),key=lambda t:(-t[1],t[0]))[:4];total=sum(v for b,v in top);top=[(b,v/total) for b,v in top];top+= [(0,0.)]*(4-len(top));js,ws=zip(*top)
        assert all(math.isfinite(v) for v in q+list(N)+list(ws)) and abs(sum(ws)-1)<1e-6
        output.append((*q,*N,*js,*ws))
    return output,[index[i] for i in faces]
def compile_bodies(path,rig):
    results=[]
    with zipfile.ZipFile(path) as z:
        source={s:read_body(z,s) for s in ('Male','Female')}
        for hero,m in enumerate(rig['models']):
            sex='Female' if hero in (1,3,4) else 'Male';v,i=fit(source[sex],m['pos'],hero,sex)
            levels=[]
            for step in [0,.65,.85,1.05,1.3,1.6,2.0,2.5,3.0]:
                vv,ii=cluster(v,i,step)
                if len(ii)//3>8500:continue
                assert len(vv)<65536 and len(ii)%3==0
                for p in vv:assert abs(p[0])<40 and -4<p[1]<66 and abs(p[2])<16,(hero,p)
                levels.append({'vertices':len(vv),'triangles':len(ii)//3,'data':base64.b64encode(b''.join(struct.pack('<6f4B4f',*p) for p in vv)).decode(),'indices':base64.b64encode(struct.pack('<'+'H'*len(ii),*ii)).decode()})
                if len(ii)//3<1700:break
            assert levels and levels[-1]['triangles']<2500
            chosen=[]
            for budget in (5500,3500,2500):
                level=next((l for l in levels if l['triangles']<=budget),None)
                if level and level not in chosen:chosen.append(level)
            if levels[-1] not in chosen:chosen.append(levels[-1])
            results.append({'hero':hero,'body':sex,'levels':chosen})
    return {'sourceJoints':65,'targetJoints':19,'bodies':results,'mode':'weighted-source-body-existing-animation'}
