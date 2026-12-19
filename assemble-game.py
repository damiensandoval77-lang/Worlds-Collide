"""Assemble the verified original build, then apply the mesh and RPG upgrades."""
from pathlib import Path
import subprocess, sys
site = Path('_site')
site.mkdir(exist_ok=True)
parts = sorted(Path('build-parts').glob('part-*.txt'))
assert len(parts) == 14, 'Expected all fourteen source parts'
(site / 'index.html').write_bytes(b''.join(p.read_bytes() for p in parts))
from pathlib import Path
import hashlib, base64, zlib
p = Path('_site/index.html')
s = p.read_text(encoding='utf-8')
assert hashlib.sha256(s.encode()).hexdigest() == '5557d537bd3e8bfcfce17dea05dd33d42e2cfa3f94a48e73d445db2d102ff4c4', 'Unexpected source build'
# Sparse normal-data changes from the local graphics upgrade; positions and weights stay intact.
data = zlib.decompress(base64.b64decode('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'))
chars = list(s)
i = pos = 0
while i < len(data):
    shift = delta = 0
    while True:
        n = data[i]
        i += 1
        delta |= (n & 127) << shift
        if n < 128:
            break
        shift += 7
    pos += delta
    chars[pos] = chr(ord(chars[pos]) ^ data[i])
    i += 1
s = ''.join(chars)
pairs = [
    ('float rough=mr.g,metal=mr.b;', 'float rough=clamp(mr.g,.24,.95),metal=mr.b;'),
    ('tex*(.42+.16*n.y+diff*.88)*uSun+tex*vec3(.16,.24,.30)*fill', 'tex*(.34+.20*n.y+diff*.96)*uSun+tex*vec3(.24,.30,.38)*fill'),
    ('G.generateMipmap(G.TEXTURE_2D);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR_MIPMAP_LINEAR);resolve(t)', 'if((img.width&(img.width-1))===0&&(img.height&(img.height-1))===0){G.generateMipmap(G.TEXTURE_2D);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR_MIPMAP_LINEAR);const ext=G.getExtension("EXT_texture_filter_anisotropic");if(ext)G.texParameterf(G.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,G.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}resolve(t)')
]
for old, new in pairs:
    assert s.count(old) == 1
    s = s.replace(old, new)
assert len(s) == 6511632 and s.endswith('</html>')
assert hashlib.sha256(s.encode()).hexdigest() == '6716ed12468ffc8b01c61125059a5cba91d80160a0d060c00856f890bef5f1ac', 'Graphics upgrade mismatch'
p.write_bytes(s.encode())
print('Verified exact graphics-upgrade build SHA-256')

subprocess.run([sys.executable, 'apply-portrait-mesh.py'], check=True)
subprocess.run([sys.executable, 'apply-rpg.py'], check=True)
subprocess.run([sys.executable, 'apply-feel.py'], check=True)
subprocess.run([sys.executable, 'apply-presentation.py'], check=True)
subprocess.run([sys.executable, 'apply-identity.py'], check=True)
subprocess.run([sys.executable, 'apply-departments.py'], check=True)
subprocess.run([sys.executable, 'apply-spaceship.py'], check=True)
subprocess.run([sys.executable, 'apply-art-direction.py'], check=True)
subprocess.run([sys.executable, 'apply-city.py'], check=True)
(site / '.nojekyll').touch()
print('Worlds Collide v0.30 Living Worlds build ready')
