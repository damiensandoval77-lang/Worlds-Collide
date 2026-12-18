"""Apply hero-specific movement after the verified v0.22 integration."""
from pathlib import Path
import hashlib,json

path=Path('_site/index.html')
source=path.read_text()

def replace_once(old,new):
    global source
    assert source.count(old)==1, f'Unexpected hero-identity source: {old[:110]}'
    source=source.replace(old,new)

# Module is in the engine closure; existing saves and the mission state machine stay untouched.
marker='// Available only in explicitly requested verification sessions.'
replace_once(marker,Path('hero-movement.js').read_text()+'\n'+marker)

start=source.index('if(p.flight){p.jumpHeight+=(68-p.jumpHeight)')
end=source.index('if(p.throwFx){',start)
source=source[:start]+'WC.movement.vertical(dt);'+source[end:]

start=source.index('let x=joy.x+(keys.d||keys.ArrowRight?1:0)',source.index('function update(dt){'))
end=source.index('for(let a of collected)',start)
source=source[:start]+'WC.movement.update(dt);'+source[end:]

replace_once('let follow=1-Math.exp(-dt*(p.dash>0?18:11));cam.x+=(p.x+(p.moveX||0)*8-cam.x)*follow;cam.y+=(p.y+(p.moveY||0)*8-cam.y)*follow;',
             'WC.movement.camera(dt);')

replace_once("let i=0;if(stage<0)for(let a of hubSites)labelAt", "let i=WC.movement.drawLabels(0);if(stage<0&&!WC.movement.isTraining())for(let a of hubSites)labelAt")
replace_once('if(stage<0)wcDrawHubConsoles();', 'if(stage<0)wcDrawHubConsoles();else WC.movement.drawLedges();')

path.write_text(source)
build=json.loads(Path('_site/build.json').read_text())
build['sha256']=hashlib.sha256(source.encode()).hexdigest()
build['heroIdentity']={'roster':6,'sharedControls':True,'jumpBufferSeconds':.16,'coyoteSeconds':.12,'practiceRoute':True}
Path('_site/build.json').write_text(json.dumps(build))
print('Integrated six hero movement identities and shared practice course')
