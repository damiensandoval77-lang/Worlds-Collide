"""Integrate reference-led ship architecture, original vista, and readable hero materials."""
from pathlib import Path
import base64,hashlib,json,re

path=Path('_site/index.html');source=path.read_text()
def once(old,new):
    global source
    assert source.count(old)==1,f'Art integration expected one match: {old[:100]}'
    source=source.replace(old,new)

visibility=Path('game-visibility.js').read_text()
cutaway=visibility.split('WC_VISIBILITY_FRAGMENT_BEGIN\n',1)[1].split('\nWC_VISIBILITY_FRAGMENT_END',1)[0]
fragment=Path('ship-atmosphere.frag').read_text().replace('/* WC_CAMERA_CUTAWAY */',cutaway)
source,count=re.subn(r'const FSH=`[\s\S]*?`;',lambda _: 'const FSH=`'+fragment+'`;',source,count=1)
assert count==1,'Expected shared world and hero shader'
runtime=Path('ship-atmosphere.js').read_text().replace('@@SHIP_VISTA@@',base64.b64encode(Path('assets/environment/zenith-vista.webp').read_bytes()).decode())
texture_file=Path('_site/.modular-textures.json')
assert runtime.count('@@MODULAR_TEXTURE_IMAGES@@')==1
runtime=runtime.replace('@@MODULAR_TEXTURE_IMAGES@@',texture_file.read_text())
texture_file.unlink()
marker='// Available only in explicitly requested verification sessions.'
once(marker,runtime+'\n'+marker)
once('</head>','<style>'+Path('art-direction.css').read_text()+'\n'+Path('control-settings.css').read_text()+'</style></head>')
once('eye=[cam.x+Math.sin(time*47)*wob,150*zoom,cam.y+194*zoom];let target=[cam.x,30,cam.y-49];vpMatrix=matmul(perspective(59*Math.PI/180,asp,2,1800),view(eye,target));',
     'const controlledCamera=wcShipInterior()?wcStationCamera({asp,zoom,wob}):wcWorldCamera({asp,zoom,wob});eye=controlledCamera?controlledCamera.eye:[cam.x+Math.sin(time*47)*wob,150*zoom,cam.y+194*zoom];let target=controlledCamera?controlledCamera.target:[cam.x,30,cam.y-49];vpMatrix=matmul(perspective((controlledCamera?controlledCamera.fov:59)*Math.PI/180,asp,controlledCamera?controlledCamera.near:2,controlledCamera?controlledCamera.far:1800),view(eye,target));')
once("dataset.gameVersion='0.24-zenith-starship'","dataset.gameVersion='0.30-living-worlds'")
path.write_text(source)
build=json.loads(Path('_site/build.json').read_text())
build.update(version='0.30-living-worlds',sha256=hashlib.sha256(source.encode()).hexdigest())
build['assetRelease']={'id':'zenith-complete-assets','characterSourceExports':18,'characterHeads':6,'weightedBodies':6,'sourceJoints':65,'runtimeJoints':19,'baseColorAtlases':8,'packedAtlases':2}
build['artDirection']={'hull':'enclosed-three-deck-station','heroMaterials':'rear-readable-v25','vistaSHA256':hashlib.sha256(Path('assets/environment/zenith-vista.webp').read_bytes()).hexdigest(),'embeddedVistaBytes':Path('assets/environment/zenith-vista.webp').stat().st_size,'originalArtwork':True,'camera':'manual-orbit-and-interior-collision-follow','preservedGameplay':True}
build['cameraControl']={'manualOrbit':True,'boundedPitch':True,'recenter':True,'heldMovementBasis':True,'shipAndMissions':True}
build['touchControls']={'rightThumbJump':True,'customLayouts':True,'minimumTargetPixels':44,'joystickDeadzone':.07,'intentionalSteeringRebasesCamera':True,'separateLocalPreferences':True}
build['movementResponse']={'speedBuffPercent':[25,15,18,10,12,22],'chargeWhileWalking':True,'responsiveStartStopTurn':True}
build['departmentImprovements']={'combat':'confirmed-contact-finisher','enemyTurns':'chapter-1-ordinary-pilot','heroMaterial':'nightglass-face-collar-scarf','shipActivity':'technician-service-diagnostic','mission':'two-persistent-rescue-groups','progression':'actual-clear-receipt-and-replay'}
animation=json.loads(Path('_site/assets/animations/catalog.json').read_text())
build['animationPack']={'sourceSHA256':animation['sourceSHA256'],'sourceClips':43,'runtimeAssignments':sum(len(h['clips']) for h in animation['heroes']),'sourceJoints':65,'runtimeJoints':19,'rootMotion':False,'sourceCatalog':'assets/animations/catalog.json','motion':'source-retargeted-weighted-heroes'}
Path('_site/build.json').write_text(json.dumps(build))
print('Integrated reference-led ship art, original space vista and rear-readable hero materials')
