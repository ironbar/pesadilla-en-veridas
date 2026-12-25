"""Validate the static FPS packages without starting the browser (Python 3/std library)."""
import math
from pathlib import Path
import struct
ROOT = Path(__file__).resolve().parents[1]
buf = (ROOT / 'fps-anatomy.bin').read_bytes()
verts, count = struct.unpack_from('<II', buf)
assert 1500 <= verts <= 65535 and count % 3 == 0
assert 8 + 2 * count + 6 * verts + 6 * (24 + 7 * verts) == len(buf)
offset = 8
ix = struct.unpack_from(f'<{count}H', buf, offset)
assert max(ix) < verts and len(set(ix)) == verts
offset += 2*count + 4*verts
for weight in range(2):
    weights = buf[offset:offset+verts]
    assert min(weights) == 0 and max(weights) >= 240
    offset += verts
for name in ['axe', 'bat', 'pistol', 'pistol-support', 'shotgun', 'shotgun-support']:
    arm = struct.unpack_from('<6f', buf, offset)
    assert all(map(math.isfinite, arm)) and .12 < math.dist(arm[:3], arm[3:]) < .4
    offset += 24
    pos = struct.unpack_from(f'<{3*verts}h', buf, offset)
    assert max(map(abs, pos)) < 10000 and max(pos) - min(pos) > 1600
    offset += 6 * verts
    cavity = buf[offset:offset+verts]
    assert min(cavity) == 0 and max(cavity) > 120
    offset += verts
assert offset == len(buf)
relax = (ROOT/'fps-hand-settle.bin').read_bytes()
assert len(relax) == 6*verts*3
for pose in range(6):
    xyz = list(struct.iter_unpack('bbb', relax[pose*verts*3:(pose+1)*verts*3]))
    radii = [math.sqrt(x*x+y*y+z*z)*.025 for x,y,z in xyz] # mm
    assert 0.8 < max(radii) <= 2.24
    assert sum(r>.20 for r in radii)>200
    assert sum(r==0 for r in radii)>800
hdr = (ROOT/'fps-studio.f16').read_bytes()
assert len(hdr) == 256 * 128 * 8
for r, g, b, alpha in struct.iter_unpack('<4e', hdr):
    assert alpha == 1 and all(0 <= v <= 6.01 for v in [r,g,b])
for filename in ['dermis', 'dermis-relief', 'oak', 'weave', 'metal-finish', 'hand-normal']:
    data = (ROOT/f'fps-{filename}.webp').read_bytes()
    assert data.startswith(b'RIFF') and data[8:12] == b'WEBP' and len(data) > 1024
print(f'OK: six posed meshes, {verts} UV vertices / {count//3} triangles, six visual textures, signed finger correctives and HDR reflection probe')
