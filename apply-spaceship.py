"""Integrate the traversable Zenith ship interior after the hero-identity module."""
from pathlib import Path
import hashlib,json
path=Path('_site/index.html')
source=path.read_text()
marker='// Available only in explicitly requested verification sessions.'
assert source.count(marker)==1, 'Expected one verification marker for ship integration'
source=source.replace(marker,Path('spaceship-hub.js').read_text()+'\n'+marker)
source=source.replace("say('ZENITH STATION · Visit Command, train, or deploy from the launch deck',5)","say('ZENITH · Explore the bridge, armory, holodeck and deployment hangar.',5)")
path.write_text(source)
build=json.loads(Path('_site/build.json').read_text())
build['sha256']=hashlib.sha256(source.encode()).hexdigest()
build['spaceship']={'rooms':9,'connectedDoors':10,'stationActions':5,'chapterGates':8,'hullContainment':True,'groundRoutesForAllHeroes':True}
Path('_site/build.json').write_text(json.dumps(build))
print('Integrated connected Zenith spaceship: bridge, concourse, quarters, armory, holodeck, observation, medbay, engineering and hangar')
