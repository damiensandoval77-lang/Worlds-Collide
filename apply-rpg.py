"""Integrate the hero systems without replacing the verified base or saved campaign."""
from pathlib import Path
import hashlib, json, shutil, struct

p = Path('_site/index.html')
s = p.read_text()

def replace_once(old, new):
    global s
    assert s.count(old) == 1, f'Unexpected source while integrating RPG UI: {old[:100]}'
    s = s.replace(old, new)

assert 'portrait-v16' in s, 'The working character renderer must be applied first'
assert 'worlds-collide-rpg-v1' not in s, 'RPG layer already applied'
css = Path('rpg-ui.css').read_text() + '\n' + Path('rpg-art.css').read_text() + '\n' + Path('features/progression/completion.css').read_text()
combat = '\n'.join(Path(name).read_text() for name in ['features/progression/clear-receipt.js', 'rpg-combat.js', 'features/combat/finisher-presentation.js', 'features/enemies/attack-director.js', 'features/enemies/attack-director-adapter.js', 'features/missions/meridian-rescue.js', 'features/missions/meridian-rescue-adapter.js'])
art_manifest = {}
art_dir = Path('_site/assets/skills')
art_dir.mkdir(parents=True, exist_ok=True)
for hero_id in ['faultline', 'daybreak', 'stormwright', 'nightglass', 'silkshift', 'aegis']:
    source = Path('assets/skills') / (hero_id + '.png')
    raw = source.read_bytes()
    assert raw[:8] == b'\x89PNG\r\n\x1a\n', f'{hero_id}: expected original PNG atlas'
    width, height = struct.unpack('>II', raw[16:24])
    assert width == height and width >= 1024, f'{hero_id}: expected a square high-resolution atlas'
    assert raw[25] in (4, 6), f'{hero_id}: atlas must retain generated alpha transparency'
    digest = hashlib.sha256(raw).hexdigest()
    shutil.copyfile(source, art_dir / source.name)
    art_manifest[hero_id] = {'url':f'assets/skills/{source.name}?v={digest[:12]}', 'width':width, 'height':height, 'sha256':digest, 'bytes':len(raw), 'icons':16}
art = Path('rpg-art.js').read_text().replace('__WC_ART_MANIFEST__', json.dumps(art_manifest, separators=(',', ':')))
ui = Path('features/progression/completion-adapter.js').read_text() + '\n' + Path('rpg-ui.js').read_text()
replace_once('</style></head>', '\n' + css + '\n</style></head>')
replace_once("$('special').textContent=p.energy<35?'CHARGING':'POWER';", '')
replace_once("$('interact').textContent=p.carry?'THROW':stage<0?'USE':phase==='relay'?'USE':'GRAB / USE';", '')
replace_once("$('jump').textContent=hero().name==='Daybreak'?(p.flight?'LAND':'FLY'):'JUMP';", '')
replace_once("const stick=$('stick'),knob=$('knob');", '\n' + combat + '\n' + art + '\n' + ui + '\n' + "const stick=$('stick'),knob=$('knob');")
replace_once('<title>Worlds Collide</title>', '<title>Worlds Collide · Heroes Awaken</title>')
replace_once("hub();menu();initRigs().then(", "document.documentElement.dataset.gameVersion='0.21-skill-art';hub();menu();initRigs().then(")
# The query-gated verifier exercises the real game functions in isolated CI sessions.
verify = Path('rpg-verify.js').read_text() + '\n' + Path('tests/world_art/nightglass-study-fixture.js').read_text() + '\n' + Path('features/progression/verification-fixture.js').read_text() + '\n' + Path('tests/enemies/attack-turns-fixture.js').read_text() + '\n' + Path('tests/missions/meridian-rescue-fixture.js').read_text()
replace_once("if(new URLSearchParams(location.search).has('verify'))window.__wcVerifyPixels=()=>{", verify + "\nif(new URLSearchParams(location.search).has('verify'))window.__wcVerifyPixels=()=>{")
p.write_text(s)
Path('_site/build.json').write_text(json.dumps({'version':'0.21-skill-art', 'sha256':hashlib.sha256(s.encode()).hexdigest(), 'skillArt':art_manifest}))
print('Integrated six hero kits, persistent skill trees and 96 original generated skill icons')
