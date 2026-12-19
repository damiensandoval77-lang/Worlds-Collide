"""Integrate the traversable Zenith ship interior after the hero-identity module."""
from pathlib import Path
import hashlib,json,base64,struct
from importlib.util import spec_from_file_location,module_from_spec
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
# Cargo uses the existing heavy-object mechanics, but should not be described
# as a vehicle inside the ship. Preserve the original mission vehicle wording.
once("p.carry=a;say('Vehicle grabbed · USE to throw',3)",
     "p.carry=a;say(a.shipCargo?'Cargo grabbed · USE to throw':'Vehicle grabbed · USE to throw',3)")
once("say('Vehicle throw',1.2)",
     "say(a.shipCargo?'Cargo throw':'Vehicle throw',1.2)")
once('p.throwFx={x:p.x+p.dx*35,y:p.y+p.dy*35,z:65,t:0,dx:p.dx,dy:p.dy};',
     'p.throwFx={x:p.x+p.dx*35,y:p.y+p.dy*35,z:65,t:0,dx:p.dx,dy:p.dy,shipCargo:!!a.shipCargo};')
once("box(xx,55+(p.jumpHeight||0),zz,42,13,22,a.color>.5?'#a55042':'#527d9b',0,Math.atan2(p.dx,p.dy));",
     "if(a.shipCargo)WC.spaceship.cargoMesh(xx,55+(p.jumpHeight||0),zz,Math.atan2(p.dx,p.dy));else box(xx,55+(p.jumpHeight||0),zz,42,13,22,a.color>.5?'#a55042':'#527d9b',0,Math.atan2(p.dx,p.dy));")
once("box(a.x,Math.max(4,a.z),a.y,42,13,22,'#a55042',0,a.t*4)",
     "if(a.shipCargo)WC.spaceship.cargoMesh(a.x,Math.max(4,a.z),a.y,a.t*4);else box(a.x,Math.max(4,a.z),a.y,42,13,22,'#a55042',0,a.t*4)")
once('let i=WC.movement.drawLabels(0);',
     'let i=WC.spaceship?.active()?WC.spaceship.drawLabels(0):WC.movement.drawLabels(0);')
radar="if(stage<0)for(let a of hubSites)dot(a,hubClaims.includes(a.id)?'#83a5a8':'#f9db7b',5);"
once(radar,radar+"if(WC.spaceship?.active())for(const lift of WC.spaceship.lifts())dot(lift,'#c7a7ff',5.5);")
assert source.count('for(let a of hubSites)')>=2,'Expected original station label and radar loops'
source=source.replace('for(let a of hubSites)',
    'for(let a of (WC.spaceship?.active()?WC.spaceship.visibleStations():hubSites))')
marker='// Available only in explicitly requested verification sessions.'
assert source.count(marker)==1, 'Expected one verification marker for ship integration'
models=json.loads(Path('assets/environment/modular-scifi/models.json').read_text())
assert set(models)=={'wall','crate','vent'}
for name,m in models.items():
    raw=base64.b64decode(m['data'],validate=True)
    assert hashlib.sha256(raw).hexdigest()==m['sha256'], f'Modular asset integrity: {name}'
    count,faces=struct.unpack_from('<BH',raw)
    assert (count,faces)==(m['vertices'],m['triangles']) and len(raw)==3+3*count+5*faces
    assert all(max(raw[i:i+3])<count for i in range(3+3*count,len(raw),5))
compiler_spec=spec_from_file_location('wc_modular_compiler','features/world_art/compile_modular_uv.py')
compiler=module_from_spec(compiler_spec);compiler_spec.loader.exec_module(compiler)
uv=compiler.compile_assets(compiler.archive())
runtime=Path('features/world_art/modular-uv.js').read_text()
assert runtime.count('@@MODULAR_UV_MESHES@@')==1
placement=json.loads(Path('features/world_art/modular-placement.json').read_text())
selected=placement['selected']
assert len(selected)==len(set(selected)) and set(selected)<=set(uv['models'])
assert set(uv['aliases'].values())<=set(selected)
# Keep the complete converted asset library available without shipping every unused mesh into the startup script.
catalog=Path('_site/assets/modular-scifi/catalog.json');catalog.parent.mkdir(parents=True,exist_ok=True)
catalog.write_text(json.dumps({'sourceSHA256':uv['sourceSHA256'],'models':uv['models'],'aliases':uv['aliases']},separators=(',',':')))
embedded={'models':{k:uv['models'][k] for k in selected},'aliases':uv['aliases'],'palettes':placement['palettes'],'catalogCount':len(uv['models'])}
runtime=runtime.replace('@@MODULAR_UV_MESHES@@',json.dumps(embedded,separators=(',',':')))
# Pass the original verified texture bytes to the subsequent art-direction assembly.
ps=spec_from_file_location('wc_pack_atlas','features/world_art/pack_modular_atlases.py')
pc=module_from_spec(ps);ps.loader.exec_module(pc)
sheets=pc.pack(uv['textures'])
Path('_site/.modular-textures.json').write_text(json.dumps(sheets,separators=(',',':')))
modules=['features/missions/ship-activities.js','features/spaceship/service-diagnostic.js','features/world_art/ship-districts.js','spaceship-hub.js','ship-activity-adapter.js']
source=source.replace(marker,runtime+'\n'+'\n'.join(Path(module).read_text() for module in modules)+'\n'+marker)
once("say('ZENITH STATION · Visit Command, train, or deploy from the launch deck',5)","say('ZENITH · '+WC.spaceship.deck().label+'. Follow the marked lifts between decks.',5)")
once("""items+='<circle r="5" fill="white" stroke="#8de0ff" stroke-width="2"/>';""", """items+='<circle r="5" fill="white" stroke="#8de0ff" stroke-width="2"/>';if(WC.spaceship?.active()){const a=Math.atan2(p.dx,-p.dy)*180/Math.PI;items+='<text x="0" y="-79" text-anchor="middle" fill="#d5e2e7" font-size="12">N</text><path d="M0 -18L-5 -8H5Z" fill="#ffffff" transform="rotate('+a+')"/>';}""")
path.write_text(source)
build=json.loads(Path('_site/build.json').read_text())
build['sha256']=hashlib.sha256(source.encode()).hexdigest()
build['spaceship']={'decks':3,'deckIDs':['command','operations','engineering'],'enclosed':True,'inWorldLiftTravel':True,'stationActions':5,'chapterGates':8,'hullContainment':True,'groundRoutesForAllHeroes':True,'interiorCamera':True}
build['modularScifi']={'license':'CC0-1.0','source':'Quaternius Modular SciFi MegaKit Standard','sourceSHA256':uv['sourceSHA256'],'materialMode':'authored-base-color-UV','textureCount':len(uv['textures']),'packedAtlasCount':len(sheets),'packedAtlasBytes':sum(len(base64.b64decode(s)) for s in sheets),'catalogCount':len(uv['models']),'embeddedCount':len(selected),'embeddedAssets':selected,'catalogPath':'assets/modular-scifi/catalog.json','assets':{k:{'triangles':v['triangles'],'source':v['source']} for k,v in uv['models'].items()}}
Path('_site/build.json').write_text(json.dumps(build))
print('Integrated enclosed Zenith decks with connected hallways, in-world lifts and preserved stations')
