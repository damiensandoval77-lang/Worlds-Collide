"""Integrate input, animation, rendering and menu refinements after the verified base."""
from pathlib import Path
import hashlib, json, re

path = Path('_site/index.html')
source = path.read_text()

def replace_once(old, new):
    global source
    assert source.count(old) == 1, f'Unexpected source in game-feel integration: {old[:100]}'
    source = source.replace(old, new)

start = source.index("const stick=$('stick'),knob=$('knob');")
end = source.index('// Available only in explicitly requested verification sessions.', start)
visibility = Path('game-visibility.js').read_text()
source = source[:start] + Path('features/world_art/living-motion.js').read_text() + '\n' + Path('game-performance.js').read_text() + '\n' + visibility + '\n' + Path('control-settings.js').read_text() + '\n' + Path('game-input.js').read_text() + '\n' + source[end:]

# The cutaway is active only during the static-world draw, never for characters.
shader = re.search(r'const FSH=`([\s\S]*?)`;', source)
assert shader, 'Missing world fragment shader'
uniform = visibility.split('WC_VISIBILITY_UNIFORM_BEGIN\n', 1)[1].split('\nWC_VISIBILITY_UNIFORM_END', 1)[0]
fragment = visibility.split('WC_VISIBILITY_FRAGMENT_BEGIN\n', 1)[1].split('\nWC_VISIBILITY_FRAGMENT_END', 1)[0]
world_shader = shader.group(1)
assert world_shader.count('uniform vec3 uEye,uFog,uSun;') == 1
assert world_shader.count('void main(){') == 1
world_shader = world_shader.replace('uniform vec3 uEye,uFog,uSun;', 'uniform vec3 uEye,uFog,uSun;' + uniform)
world_shader = world_shader.replace('void main(){', 'void main(){' + fragment)
source = source[:shader.start(1)] + world_shader + source[shader.end(1):]

console_loop = "if(stage<0){for(let a of hubSites){let done=hubClaims.includes(a.id),c=done?'#91adac':'#69c8ed';box(a.x,2,a.y,36,5,36,'#657986');box(a.x,7,a.y,24,29,19,'#253a4e');box(a.x,25,a.y+10,18,9,1,c,.8);hoop(a.x,2,a.y,29,1.8,c,.55)}}"
replace_once(console_loop, 'if(stage<0)wcDrawHubConsoles();')
replace_once('o.walkBlend=(o.walkBlend||0)*.7+(Math.abs(stepDelta)>.001?1:0)*.3;', 'o.walkBlend=wcEnemyWalkBlend(o,Math.abs(stepDelta)>.001);')

draw_start = source.index('function draw(){')
hud_start = source.index("$('guard').classList.toggle('active',guarding);", draw_start)
radar_start = source.index("if(time-mapTimer>.13||!$('radar').innerHTML)", hud_start)
source = source[:hud_start] + 'wcDrawStatus();' + source[radar_start:]

replace_once("if(msgUntil<time)$('message').textContent='';", "if(msgUntil<time&&$('message').firstChild)$('message').textContent='';")
replace_once('p.rigMove=l;if(l>.09){', 'p.rigMove=l;if(l>.001){')
replace_once('if(l<=.09&&p.dash<=0){', 'if(l<=.001&&p.dash<=0){')
replace_once('let ease=1-Math.exp(-dt*(p.dash>0?60:20));', 'let ease=1-Math.exp(-dt*(p.dash>0?60:l>.001?30:45));')
replace_once('let follow=1-Math.exp(-dt*9);cam.x+=(p.x+(p.moveX||0)*12-cam.x)*follow;cam.y+=(p.y+(p.moveY||0)*12-cam.y)*follow;', 'let follow=1-Math.exp(-dt*(p.dash>0?18:11));cam.x+=(p.x+(p.moveX||0)*8-cam.x)*follow;cam.y+=(p.y+(p.moveY||0)*8-cam.y)*follow;')
replace_once('let wob=shake*.4;', "let wob=Math.min(3,shake)*.22*(wcReducedMotion.matches?0:1);")
replace_once("const C=document.querySelector('#world'),$=id=>document.getElementById(id),PI=Math.PI,TAU=PI*2;", "const C=document.querySelector('#world'),$=id=>document.getElementById(id),PI=Math.PI,TAU=PI*2;const wcReducedMotion=matchMedia('(prefers-reduced-motion: reduce)');")

# Old texture/mesh payloads are no longer read by the procedural character renderer.
match = re.search(r'(<script\b[^>]*\bid=["\']rigdata["\'][^>]*>)([\s\S]*?)(</script>)', source)
assert match, 'Missing embedded skeleton and animation data'
rig = json.loads(match.group(2))
trimmed = {key:rig[key] for key in ['parents','bones']}
trimmed['models'] = [{key:model[key] for key in ['name','pos','local','anim']} for model in rig['models']]
rig_text = json.dumps(trimmed, separators=(',', ':'), ensure_ascii=False)
source = source[:match.start(2)] + rig_text + source[match.end(2):]
replace_once("dataset.gameVersion='0.21-skill-art'", "dataset.gameVersion='0.24-zenith-starship'")
path.write_text(source)
build = json.loads(Path('_site/build.json').read_text())
build.update(version='0.24-zenith-starship',sha256=hashlib.sha256(source.encode()).hexdigest())
build['gameFeel'] = {'frameTarget':60,'rigDataBefore':len(match.group(2).encode()),'rigDataAfter':len(rig_text.encode()),'sameCharacterGeometry':True}
Path('_site/build.json').write_text(json.dumps(build))
print(f'Integrated game-feel pass; removed {build["gameFeel"]["rigDataBefore"]-build["gameFeel"]["rigDataAfter"]:,} unused character-data bytes')
