"""Apply the v0.23 hub/material cleanup after the existing feel integration."""
from pathlib import Path
import hashlib, json
path=Path('_site/index.html')
source=path.read_text()
def once(old,new):
    global source
    assert source.count(old)==1, f'Presentation integration expected one match: {old[:100]}'
    source=source.replace(old,new)
# Restrained floor and wall finishes keep the six character palettes readable.
once("box(0,-8,0,1300,8,1300,'#233549');", "box(0,-8,0,1300,8,1300,'#162431');")
once("(Math.round(x/100+z/100)%2===0)?'#34495a':'#3b5061'", "(Math.round(x/100+z/100)%2===0)?'#293b49':'#2c3e4d'")
once("box(x,1.2,0,5,.7,620,'#73d8ec',.8)", "box(x,1.2,0,2.5,.7,620,'#538da5',.35)")
once("box(0,1.2,z,540,.7,5,'#73d8ec',.8)", "box(0,1.2,z,540,.7,2.5,'#538da5',.35)")
once("box(x,0,z,b.w,b.h,b.d,'#364b60');box(x,b.h,z,b.w+3,4,b.d+3,'#7795a9');if(b.w>100)box(x,b.h-8,z,b.w,3,b.d+1,'#79cce3',.55);else box(x,b.h-8,z,b.w+1,3,b.d,'#79cce3',.55);", "box(x,0,z,b.w,b.h,b.d,'#233746');box(x,b.h,z,b.w+2,2,b.d+2,'#566f80');if(b.w>100)box(x,b.h-7,z,b.w,1.4,b.d+1,'#5a9db4',.26);else box(x,b.h-7,z,b.w+1,1.4,b.d,'#5a9db4',.26);")
once("disc(0,1.3,0,100,100,'#1e3448');hoop(0,1.5,0,97,3,'#81e2f4',.8);hoop(0,1.6,0,75,2,'#4e9dc1',.6);", "if(!(typeof WC!=='undefined'&&WC.movement?.routeSnapshot?.().active)){disc(0,1.3,0,64,48,'#182d3c');hoop(0,1.5,0,61,1.4,'#527f94',.25);hoop(0,1.6,0,41,1,'#3a627b',.18);}")
once("box(0,2,0,58,12,58,'#526f83');ellipsoid([0,48,0],[24,24,24],'#3b8da9',.65,0,12,20);hoop(0,48,0,32,1.5,'#a5edff',.9,true);", "if(!(typeof WC!=='undefined'&&WC.movement?.routeSnapshot?.().active)){box(0,2,0,42,7,42,'#3a5263');box(0,9,0,34,1.4,34,'#77909c');ellipsoid([0,22,0],[8,8,8],'#62bbd3',.45,0,7,12);hoop(0,22,0,12,.65,'#91d8e6',.45,true);}")
path.write_text(source)
build=json.loads(Path('_site/build.json').read_text())
build['gameFeel']['sameCharacterGeometry']=False
build['sha256']=hashlib.sha256(source.encode()).hexdigest()
build['presentation']={'meshStyle':'bevelled-armor-v23','briefingCoreDiameter':16,'briefingCoreHeight':22,'retainedSkeletonBones':19}
Path('_site/build.json').write_text(json.dumps(build))
print('Integrated six sculpted armor silhouettes and a low, unobtrusive command hologram')
