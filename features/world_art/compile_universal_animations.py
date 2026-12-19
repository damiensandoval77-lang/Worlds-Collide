"""Retarget the user's hash-pinned Quaternius in-place UAL1 to the existing 19-joint game rig."""
import base64,bisect,hashlib,json,math,os,struct,tempfile,urllib.request,zipfile
from pathlib import Path
SHA='cc73fc4e495b82958207316596317a3f40b9fa38065bde1027937452da537724'
GLB_SHA='69591853d817488edaa8fd9bf8fc1d821eaeaf789f8627b3cd23b41c4ed67997'
SIZE=15904933
URL='https://github.com/WaviestSun/atelier-packs/releases/download/characters-1/Universal-Animation-Library-Standard.zip'
PREFIX='Universal Animation Library[Standard]/'
TARGET=('pelvis','spine_02','spine_03','head','upperarm_r','lowerarm_r','hand_r','upperarm_l','lowerarm_l','hand_l','thigh_r','calf_r','foot_r','thigh_l','calf_l','foot_l')
HEROES=('Faultline','Daybreak','Stormwright','Nightglass','Silkshift','Aegis')
IDENT=(0.,0.,0.,1.)
def assignments(h):
    m={'idle':'Idle_Loop','walk':'Walk_Formal_Loop' if h==5 else 'Walk_Loop','run':'Sprint_Loop' if h in (3,4) else 'Jog_Fwd_Loop',
       'hurt':'Hit_Chest','jump':'Jump_Loop','jump_start':'Jump_Start','jump_land':'Jump_Land','interact':'Interact'}
    if h in (3,4):m.update(guard_idle='Crouch_Idle_Loop',guard_walk='Crouch_Fwd_Loop')
    if h not in (2,5):m.update(punch_left='Punch_Jab',punch_right='Punch_Cross')
    if h in (1,3,4):m['power']='Spell_Simple_Shoot'
    return m
def archive():
    local=os.getenv('WC_ANIMATION_ZIP');p=Path(local) if local else Path(tempfile.gettempdir())/('wc-ual-'+SHA+'.zip')
    if not p.exists():
        if local:raise FileNotFoundError(p)
        req=urllib.request.Request(URL,headers={'User-Agent':'WorldsCollide-AssetBuild/1.0'})
        with urllib.request.urlopen(req,timeout=90) as r:data=r.read(SIZE+1)
        if len(data)!=SIZE or hashlib.sha256(data).hexdigest()!=SHA:raise ValueError('Animation archive differs from user upload')
        p.write_bytes(data)
    if p.stat().st_size!=SIZE or hashlib.sha256(p.read_bytes()).hexdigest()!=SHA:raise ValueError('Animation archive integrity failed')
    return p
def norm(q):
    n=math.hypot(*q);assert n>1e-10 and math.isfinite(n)
    return tuple(v/n for v in q)
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def conj(q):return (-q[0],-q[1],-q[2],q[3])
def mul(a,b):
    x,y,z,w=a;X,Y,Z,W=b
    return (w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z)
def rotate(q,v):
    x,y,z,w=q;a,b,c=v
    tx,ty,tz=2*(y*c-z*b),2*(z*a-x*c),2*(x*b-y*a)
    return (a+w*tx+y*tz-z*ty,b+w*ty+z*tx-x*tz,c+w*tz+x*ty-y*tx)
def blend(a,b,t,rotation=False):
    if rotation:
        if dot(a,b)<0:b=tuple(-v for v in b)
        d=max(-1.,min(1.,dot(a,b)))
        if d<.9995:
            theta=math.acos(d);s=math.sin(theta)
            return norm(tuple((math.sin((1-t)*theta)*x+math.sin(t*theta)*y)/s for x,y in zip(a,b)))
    v=tuple(x+(y-x)*t for x,y in zip(a,b))
    return norm(v) if rotation else v
def b64f(a):return base64.b64encode(struct.pack('<'+'f'*len(a),*a)).decode('ascii')
def old_quats(c):return struct.unpack('<'+'f'*(c[1]*19*4),base64.b64decode(c[2]))
class Source:
    def __init__(self,path):
        with zipfile.ZipFile(path) as z:self.blob=z.read(PREFIX+'Unreal-Godot/UAL1_Standard.glb')
        assert hashlib.sha256(self.blob).hexdigest()==GLB_SHA
        magic,version,size=struct.unpack_from('<4sII',self.blob);assert (magic,version,size)==(b'glTF',2,len(self.blob))
        length,kind=struct.unpack_from('<I4s',self.blob,12);assert kind==b'JSON'
        self.g=json.loads(self.blob[20:20+length]);length2,kind2=struct.unpack_from('<I4s',self.blob,20+length);assert kind2==b'BIN\0'
        self.raw=self.blob[28+length:28+length+length2];self.nodes=self.g['nodes'];self.names={n['name'].lower():i for i,n in enumerate(self.nodes)}
        assert len(self.g['skins'][0]['joints'])==65 and len(self.g['animations'])==43
        self.parents={child:i for i,n in enumerate(self.nodes) for child in n.get('children',[])}
        self.q=[norm(n.get('rotation',IDENT)) for n in self.nodes];self.t=[tuple(n.get('translation',[0,0,0])) for n in self.nodes]
        self.order=[]
        def visit(i):
            self.order.append(i)
            for child in self.nodes[i].get('children',[]):visit(child)
        for i in range(len(self.nodes)):
            if i not in self.parents:visit(i)
        assert len(set(self.order))==len(self.nodes)
        self.rest=self.world(self.q,self.t);self.clips={a['name']:a for a in self.g['animations']};self.cache={}
    def read(self,i):
        a=self.g['accessors'][i];b=self.g['bufferViews'][a['bufferView']];assert a['componentType']==5126 and b.get('buffer',0)==0 and not a.get('sparse')
        n={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']];fmt='<'+n*'f';stride=b.get('byteStride',4*n);start=b.get('byteOffset',0)+a.get('byteOffset',0)
        return [struct.unpack_from(fmt,self.raw,start+k*stride) for k in range(a['count'])]
    def world(self,q,t):
        out={}
        for i in self.order:
            p=self.parents.get(i)
            if p is None:out[i]=(q[i],t[i])
            else:
                Q,T=out[p];out[i]=(norm(mul(Q,q[i])),add(T,rotate(Q,t[i])))
        return out
    def frames(self,name):
        if name in self.cache:return self.cache[name]
        a=self.clips[name];tracks=[];duration=0.
        for c in a['channels']:
            target=c['target'];path=target['path'];s=a['samplers'][c['sampler']]
            if path=='scale':continue
            times=[v[0] for v in self.read(s['input'])];values=self.read(s['output']);rotation=path=='rotation'
            assert s.get('interpolation','LINEAR') in ('LINEAR','STEP') and len(times)==len(values)>0
            if rotation:values=[norm(q) for q in values]
            tracks.append((target['node'],rotation,times,values,s.get('interpolation')=='STEP'));duration=max(duration,times[-1])
        count=round(duration*30)+1;assert count>=2
        output=[]
        for k in range(count):
            t=duration*k/(count-1);q=self.q.copy();tr=self.t.copy()
            for node,rotation,times,values,step in tracks:
                j=max(0,min(len(times)-1,bisect.bisect_right(times,t)-1));n=min(j+1,len(times)-1)
                u=0 if step or j==n else max(0,min(1,(t-times[j])/(times[n]-times[j])))
                v=blend(values[j],values[n],u,rotation)
                if rotation:q[node]=v
                else:tr[node]=v
            output.append(self.world(q,tr))
        self.cache[name]=(duration,output)
        return self.cache[name]
def retarget(source,model,parents,h,key,name):
    P=model['pos'];local=model['local'];rest=source.rest;names=source.names
    # Undo the T-to-A rest transform used by the imported-body fitter.
    next_source={0:'spine_02',1:'spine_03',2:'neck_01',4:'lowerarm_r',5:'hand_r',6:'middle_01_r',7:'lowerarm_l',8:'hand_l',9:'middle_01_l',10:'calf_r',11:'foot_r',13:'calf_l',14:'foot_l'}
    next_target={0:1,1:2,2:3,4:5,5:6,7:8,8:9,10:11,11:12,13:14,14:15}
    correction=[]
    for j,n in enumerate(TARGET):
        if j in next_source:
            sv=sub(rest[names[next_source[j]]][1],rest[names[n]][1]);tv=sub(P[next_target[j]],P[j]) if j in next_target else sub(P[j],P[j-1])
            a=math.atan2(sv[1],sv[0])-math.atan2(tv[1],tv[0]);q=(0.,0.,math.sin(a/2),math.cos(a/2))
        else:q=IDENT
        correction.append(q)
    duration,frames=source.frames(name);num=len(frames);out=[];roots=[];last=[None]*19
    old=model['anim'].get(key,model['anim']['idle']);oldq=old_quats(old)
    pelvis0=rest[names['pelvis']][1];ground=key not in ('jump','jump_start')
    report={'source':name,'duration':duration,'frames':num,'groundMin':1e9,'groundMax':-1e9,'headMin':1e9,'headMax':-1e9,'maxRootOffset':0.,'maxStepAngle':0.}
    clamp=lambda x,l,r:max(l,min(r,x))
    for k,frame in enumerate(frames):
        desired=[];relative=[]
        for j,n in enumerate(TARGET):
            i=names[n];Q=norm(mul(mul(frame[i][0],conj(rest[i][0])),correction[j]));desired.append(Q)
            par=parents[j];relative.append(Q if par<0 else norm(mul(conj(desired[par]),Q)))
        # Preserve the original three cape joints and the weapon-holding arm.
        f=k/(num-1)*(old[1]-1);a=int(f);b=min(a+1,old[1]-1)
        prior=lambda j:blend(oldq[(a*19+j)*4:(a*19+j)*4+4],oldq[(b*19+j)*4:(b*19+j)*4+4],f-a,True)
        for j in range(16,19):relative.append(prior(j))
        if h in (2,5) and key in ('idle','walk','run'):
            for j in ((7,8,9) if h==2 else (4,5,6)):relative[j]=blend(relative[j],prior(j),.85,True)
        pelvis=frame[names['pelvis']][1]
        root=[clamp((pelvis[0]-pelvis0[0])*25,-1.6,1.6),P[0][1],clamp((pelvis[2]-pelvis0[2])*20,-2.4,2.4)]
        positions=[]
        for j in range(16):
            par=parents[j];positions.append(tuple(root) if par<0 else add(positions[par],rotate(desired[par],local[j])))
        floor=min(positions[j][1]+rotate(desired[j],(0,-P[j][1],z))[1] for j in (12,15) for z in (-1.8,2.8))
        dy=clamp(-floor,-12,8) if ground else clamp((pelvis[1]-pelvis0[1])*12,-7,4)
        root[1]+=dy;roots.extend(root)
        report['groundMin']=min(report['groundMin'],floor+dy);report['groundMax']=max(report['groundMax'],floor+dy)
        report['headMin']=min(report['headMin'],positions[3][1]+dy);report['headMax']=max(report['headMax'],positions[3][1]+dy);report['maxRootOffset']=max(report['maxRootOffset'],abs(dy))
        for j,q in enumerate(relative):
            if last[j] is not None:
                if dot(last[j],q)<0:q=tuple(-x for x in q)
                report['maxStepAngle']=max(report['maxStepAngle'],2*math.acos(clamp(dot(last[j],q),-1,1)))
            last[j]=q;out.extend(q)
        assert all(math.isfinite(x) for x in root)
    assert len(out)==num*19*4 and len(roots)==num*3
    assert report['headMax']<70 and report['headMin']>6,(HEROES[h],key,report)
    if key in ('idle','walk','run','hurt','punch_left','punch_right','power','interact'):assert abs(report['groundMin'])<2 and abs(report['groundMax'])<2,(HEROES[h],key,report)
    if key in ('idle','walk','run','guard_idle','guard_walk'):
        # Source loops close naturally. Smooth retained weapon/cape legacy
        # joints across the last three samples so their seam also closes.
        for j in range(19):
            for k in range(max(1,num-3),num):
                u=(k-(num-3))/2;offset=k*76+j*4
                out[offset:offset+4]=blend(out[offset:offset+4],out[j*4:j*4+4],u*u*(3-2*u),True)
        for k in range(max(1,num-3),num):
            u=(k-(num-3))/2
            roots[k*3:k*3+3]=blend(roots[k*3:k*3+3],roots[:3],u*u*(3-2*u))
    return [duration,num,b64f(out),b64f(roots)],report
def compile_animations(path,rig,site=None):
    src=Source(path);assert len(rig['models'])==6 and len(rig['parents'])==19
    models=[];reports=[]
    for h,m in enumerate(rig['models']):
        clips={};metrics={}
        for key,name in assignments(h).items():clips[key],metrics[key]=retarget(src,m,rig['parents'],h,key,name)
        models.append(clips);reports.append({'hero':HEROES[h],'clips':metrics})
    result={'sourceSHA256':SHA,'glbSHA256':GLB_SHA,'sourceClipCount':43,'sourceJoints':65,'targetJoints':19,'models':models,'assignments':[assignments(h) for h in range(6)]}
    if site is not None:
        root=Path(site)/'assets/animations';root.mkdir(parents=True,exist_ok=True)
        (root/'UAL1_Standard.glb').write_bytes(src.blob)
        with zipfile.ZipFile(path) as z:
            (root/'License.txt').write_bytes(z.read(PREFIX+'License.txt'))
            (root/'README.txt').write_bytes(z.read(PREFIX+'README.txt'))
        (root/'catalog.json').write_text(json.dumps({'sourceSHA256':SHA,'sourceClipCount':43,'sourceJoints':65,'targetJoints':19,'sourceClips':sorted(src.clips),'source':'UAL1_Standard.glb','rootMotion':False,'heroes':reports},separators=(',',':')))
    return result,reports
