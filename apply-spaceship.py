"""Integrate the traversable Zenith ship interior after the hero-identity module."""
from pathlib import Path
import hashlib,json
path=Path('_site/index.html')
source=path.read_text()
def once(old,new):
    global source
    assert source.count(old)==1, f'Expected one station integration point: {old[:100]}'
    source=source.replace(old,new)

# Keep canonical station IDs/counts for saves while rendering and interacting
# only with the stations on the currently occupied deck.
once('let a=hubSites.find(a=>distance(p,a)<85);',
     'let a=hubSites.find(a=>(!WC.spaceship?.active()||WC.spaceship.stationActive(a))&&distance(p,a)<85);')
once('let i=WC.movement.drawLabels(0);',
     'let i=WC.spaceship?.active()?WC.spaceship.drawLabels(0):WC.movement.drawLabels(0);')
radar="if(stage<0)for(let a of hubSites)dot(a,hubClaims.includes(a.id)?'#83a5a8':'#f9db7b',5);"
once(radar,radar+"if(WC.spaceship?.active())for(const lift of WC.spaceship.lifts())dot(lift,'#c7a7ff',5.5);")
assert source.count('for(let a of hubSites)')>=2,'Expected original station label and radar loops'
source=source.replace('for(let a of hubSites)',
    'for(let a of (WC.spaceship?.active()?WC.spaceship.visibleStations():hubSites))')
marker='// Available only in explicitly requested verification sessions.'
assert source.count(marker)==1, 'Expected one verification marker for ship integration'
source=source.replace(marker,Path('spaceship-hub.js').read_text()+'\n'+marker)
once("say('ZENITH STATION · Visit Command, train, or deploy from the launch deck',5)","say('ZENITH · '+WC.spaceship.deck().label+'. Follow the marked lifts between decks.',5)")
once("""items+='<circle r="5" fill="white" stroke="#8de0ff" stroke-width="2"/>';""", """items+='<circle r="5" fill="white" stroke="#8de0ff" stroke-width="2"/>';if(WC.spaceship?.active()){const a=Math.atan2(p.dx,-p.dy)*180/Math.PI;items+='<text x="0" y="-79" text-anchor="middle" fill="#d5e2e7" font-size="12">N</text><path d="M0 -18L-5 -8H5Z" fill="#ffffff" transform="rotate('+a+')"/>';}""")
path.write_text(source)
build=json.loads(Path('_site/build.json').read_text())
build['sha256']=hashlib.sha256(source.encode()).hexdigest()
build['spaceship']={'decks':3,'deckIDs':['command','operations','engineering'],'enclosed':True,'inWorldLiftTravel':True,'stationActions':5,'chapterGates':8,'hullContainment':True,'groundRoutesForAllHeroes':True,'interiorCamera':True}
Path('_site/build.json').write_text(json.dumps(build))
print('Integrated enclosed Zenith decks with connected hallways, in-world lifts and preserved stations')
