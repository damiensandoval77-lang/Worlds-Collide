from pathlib import Path
p=Path('_site/index.html')
s=p.read_text()
code=Path('portrait-mesh.js').read_text()
def sub(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
sub('function rigDecode(s,Type)',code+'\nfunction rigDecode(s,Type)')
sub('let v=rigDecode(m.v,Float32Array),i=rigDecode(m.i,Uint16Array),vb=', 'let [v,i]=wcMesh(rigDecode(m.v,Float32Array),rigDecode(m.i,Uint16Array),models.length),vb=')
sub('count:m.count,local:m.local','count:i.length,local:m.local')
sub('vec3 tex=texture2D(uAlbedo,vUV).rgb;', 'vec3 tex=texture2D(uAlbedo,vUV).rgb;if(vUV.y<-.5){float c=floor((-vUV.x-1.)*16777216.+.5);tex=vec3(floor(c/65536.),mod(floor(c/256.),256.),mod(c,256.))/255.;}')
sub('const RIG_FS=`precision mediump float;', 'const RIG_FS=`precision highp float;')
p.write_text(s)
