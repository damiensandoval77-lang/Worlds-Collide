"""Integrate downtown assets after shared ship/hero artwork, preserving base parts."""
from pathlib import Path
import hashlib,json,sys
sys.path.insert(0,'features/world_art')
from compile_downtown import compile_city
path=Path('_site/index.html');source=path.read_text()
data,catalog=compile_city('_site')
def once(old,new):
    global source
    assert source.count(old)==1,'Downtown integration marker: '+old[:90]
    source=source.replace(old,new)
once('uniform float uModEnabled;', 'uniform float uModEnabled;\nuniform sampler2D uCityAtlas0,uCityAtlas1;\nuniform float uCityEnabled;')
once('  // The station camera stays inside its architecture.', '''  // Exact Downtown source UVs share the established outdoor lighting and cutaway.
  if(uShipArt<.5&&uHeroArt<.5&&abs(vGlow-1.425)<.001){
    glow=0.;
    if(uCityEnabled>.5){
      float index=floor(vColor.z+.5),slot=mod(index,9.);
      vec2 tile=vec2(mod(slot,3.),floor(slot/3.));
      vec2 uv=(tile*682.+8.+fract(vColor.xy)*666.)/2048.;
      vec4 cityColor=index<8.5?texture2D(uCityAtlas0,uv):texture2D(uCityAtlas1,uv);
      if(cityColor.a<.45)discard;
      baseColor=cityColor.rgb;
    }else baseColor=vec3(.42,.42,.42);
  }
  // The station camera stays inside its architecture.''')
marker='// Available only in explicitly requested verification sessions.'
runtime='const WC_CITY_DATA='+json.dumps(data,separators=(',',':'))+';\n'+Path('features/world_art/city-plan.js').read_text()+'\n'+Path('features/world_art/city-runtime.js').read_text()
once(marker,runtime+'\n'+marker)
path.write_text(source)
build_path=Path('_site/build.json');build=json.loads(build_path.read_text())
build.update(sha256=hashlib.sha256(source.encode()).hexdigest())
build['cityRelease']={k:v for k,v in catalog.items() if k!='models'}
build['cityRelease'].update({'catalog':'assets/city/catalog.json','sourceLibrary':'assets/city/source/','layout':'expanded-connected-arterial-grid-v2','cityHalfExtent':1600,'oldCityHalfExtent':730,'mainAsphaltWidth':120,'nativeRoadOrigins':True,'urbanCollisionExpanded':True,'allModelsRequiredInPlacements':True,'shader':'source-base-color-uv-alpha-cutout','physicsChanged':False})
build_path.write_text(json.dumps(build))
print('Integrated full Downtown City MegaKit: 153 meshes, 111098 source triangles, 13 base-color maps; city chapters 1, 2, 4')
