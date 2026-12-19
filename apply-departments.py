"""Counted v0.30 campaign hooks; immutable base parts remain unchanged."""
from pathlib import Path
import json

path = Path('_site/index.html')
source = path.read_text()

def once(old, new):
    global source
    assert source.count(old) == 1, f'Unexpected department hook source: {old[:100]}'
    source = source.replace(old, new)

once('if(stage>=0&&!cleared){for(let e of enemies)',
     'WC.enemyTurns.prepare(dt);if(stage>=0&&!cleared){for(let e of enemies)')
once('}else if(e.cool<=0){e.attackCount++;',
     '}else if(e.cool<=0&&WC.enemyTurns.allow(e)){e.attackCount++;')
once('e.cool=e.boss?2.0:1.45} }let alive=enemies.filter(e=>e.hp>0);',
     'e.cool=e.boss?2.0:1.45;WC.enemyTurns.committed(e)} }let alive=enemies.filter(e=>e.hp>0);')
once('if(hit&&lineClear(e,p))damagePlayer(e.boss?19+stage*1.5:9+stage*.5,.55);e.mode=null',
     'WC.enemyTurns.beforeContact(e,kind,hit);if(hit&&lineClear(e,p))damagePlayer(e.boss?19+stage*1.5:9+stage*.5,.55);WC.enemyTurns.afterContact(e);e.mode=null')
once('function lose(){let can=checkpoint&&checkpoint.stage===stage;',
     "function lose(){WC.enemyTurns?.reset('defeat');let can=checkpoint&&checkpoint.stage===stage;")

hooks = json.loads(Path('company/requests/missions/MIS-001-hooks.json').read_text())['hooks']
for hook in hooks:
    assert hook['count'] == 1, hook['id']
    if hook['source'] == 'engine':
        once(hook['old'], hook['new'])

path.write_text(source)
print('Integrated counted chapter rescue and ordinary enemy-turn hooks')
