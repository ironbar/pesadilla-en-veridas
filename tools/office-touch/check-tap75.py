"""Verify neutral pose interpolation geometry at 9 intermediate samples per transition."""
from pathlib import Path
import tempfile,subprocess,sys,numpy as np,struct,json
repo,d=map(Path,sys.argv[1:]);atlas=repo/'fps-anatomy.bin';n,ni=struct.unpack_from('<II',atlas.read_bytes())
names=['withdraw75','approach75','tap75'];P={name:np.fromfile(d/(name+'.bin'),'<f4',count=n*3).reshape(-1,3) for name in names}
with tempfile.TemporaryDirectory(prefix='neutral-v75-tap-') as td:
 files=[];pairs=[]
 for a,b in [('withdraw75','approach75'),('approach75','tap75'),('withdraw75','tap75')]:
  print(a,b,'max vertex displacement mm',round(float(np.linalg.norm(P[b]-P[a],axis=1).max()*1000),2))
  for i,t in enumerate(np.linspace(0,1,9)):
   f=Path(td)/(a+'-'+b+'-'+str(i)+'.bin');rest=(d/(a+'.bin')).read_bytes();f.write_bytes(((1-t)*P[a]+t*P[b]).astype('<f4').tobytes()+rest[12*n:]);files.append(str(f))
 r=subprocess.run([sys.executable,str(repo/'tools/check-hand-overlaps.py'),'--atlas',str(atlas),'--neutral',*files],check=True,capture_output=True,text=True);print(r.stdout)
 assert all(line.endswith(' 0 {}') for line in r.stdout.splitlines()),'Neutral interpolation crosses classified digit surfaces'
