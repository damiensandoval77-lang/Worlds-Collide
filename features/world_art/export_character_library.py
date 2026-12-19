"""Archive all 18 source glTF exports and their exact referenced dependencies."""
import json,posixpath,zipfile
from pathlib import Path
def export_library(archive,site):
    prefix='Universal Base Characters[Standard]/'
    repairs={'T_Eye_Normal_png.png':'T_Eye_Normal.png','T_Hair_1_Normal_png.png':'T_Hair_1_Normal.png'}
    files={};models=[]
    with zipfile.ZipFile(archive) as z:
        available=set(z.namelist())
        gltfs=sorted(n for n in available if n.startswith(prefix) and n.endswith('.gltf'))
        assert len(gltfs)==18
        for source in gltfs:
            model=json.loads(z.read(source))
            for part in model.get('images',[])+model.get('buffers',[]):
                uri=part.get('uri')
                if not uri:continue
                if uri.startswith('data:'):continue
                uri=repairs.get(uri,uri);part['uri']=uri
                dep=posixpath.normpath(posixpath.join(posixpath.dirname(source),uri))
                assert dep in available and dep.startswith(prefix),dep
                files[dep[len(prefix):]]=z.read(dep)
            rel=source[len(prefix):];files[rel]=json.dumps(model,separators=(',',':')).encode()
            models.append({'path':rel,'skins':len(model.get('skins',[])),'animations':len(model.get('animations',[]))})
        for name in sorted(available):
            if name.startswith(prefix+'Base Characters/Textures/') and name.lower().endswith('.png'):files[name[len(prefix):]]=z.read(name)
        files['License_Standard.txt']=z.read(prefix+'License_Standard.txt')
    root=Path(site)/'assets/characters';root.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(root/'universal-base-characters-gltf.zip','w',zipfile.ZIP_DEFLATED,compresslevel=1) as out:
        for name,data in sorted(files.items()):
            info=zipfile.ZipInfo(name,date_time=(2020,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;out.writestr(info,data)
    catalog={'models':models,'sourceJoints':65,'repairs':repairs,'fileCount':len(files),'download':'assets/characters/universal-base-characters-gltf.zip'}
    (root/'source-catalog.json').write_text(json.dumps(catalog,separators=(',',':')))
    return catalog
