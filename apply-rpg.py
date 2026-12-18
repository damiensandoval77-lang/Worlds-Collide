"""Integrate the hero systems without replacing the verified base or saved campaign."""
from pathlib import Path
import hashlib, json

p = Path('_site/index.html')
s = p.read_text()

def replace_once(old, new):
    global s
    assert s.count(old) == 1, f'Unexpected source while integrating RPG UI: {old[:100]}'
    s = s.replace(old, new)

assert 'portrait-v16' in s, 'The working character renderer must be applied first'
assert 'worlds-collide-rpg-v1' not in s, 'RPG layer already applied'
css = Path('rpg-ui.css').read_text()
combat = Path('rpg-combat.js').read_text()
ui = Path('rpg-ui.js').read_text()
replace_once('</style></head>', '\n' + css + '\n</style></head>')
replace_once("$('special').textContent=p.energy<35?'CHARGING':'POWER';", '')
replace_once("$('interact').textContent=p.carry?'THROW':stage<0?'USE':phase==='relay'?'USE':'GRAB / USE';", '')
replace_once("$('jump').textContent=hero().name==='Daybreak'?(p.flight?'LAND':'FLY'):'JUMP';", '')
replace_once("const stick=$('stick'),knob=$('knob');", '\n' + combat + '\n' + ui + '\n' + "const stick=$('stick'),knob=$('knob');")
replace_once('<title>Worlds Collide</title>', '<title>Worlds Collide · Heroes Awaken</title>')
replace_once("hub();menu();initRigs().then(", "document.documentElement.dataset.gameVersion='0.20-rpg';hub();menu();initRigs().then(")
# The query-gated verifier exercises the real game functions in isolated CI sessions.
verify = Path('rpg-verify.js').read_text()
replace_once("if(new URLSearchParams(location.search).has('verify'))window.__wcVerifyPixels=()=>{", verify + "\nif(new URLSearchParams(location.search).has('verify'))window.__wcVerifyPixels=()=>{")
p.write_text(s)
Path('_site/build.json').write_text(json.dumps({'version':'0.20-rpg', 'sha256':hashlib.sha256(s.encode()).hexdigest()}))
print('Integrated original RPG interface, six hero kits and persistent skill trees')
