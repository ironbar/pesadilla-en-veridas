#!/usr/bin/env python3
"""Unarmed avatar art: reaching for, touching, and withdrawing from a wrist-light button.
Coordinates are the existing HM08 +x toward fingers, +y radial, +z dorsal UV-retaining surface.
No object interaction/control/game world loads. Art pose only.
"""
import argparse,json,struct,sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--repo',type=Path,required=True);ap.add_argument('--source',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);arg=ap.parse_args()
repo,src,dst=arg.repo.resolve(),arg.source.resolve(),arg.out.resolve();assert repo!=dst
tool=(repo/'tools/rebake-fps-anatomy.py').read_text();sys.argv=['neutral',str(src),'--out',str(dst),'--reference',str(repo/'fps-anatomy.bin')]
exec(tool.split('# Props use an abstract visual presentation grip.')[0])
exec(tool[tool.index('# Retain the author'):tool.index('correctives=[]')])
exec(tool[tool.index('def subdivide(packed):'):tool.index('out=subdivide(out)')].replace("(dst/'fps-hand-settle.bin').write_bytes(asset)",'pass'))
M=source.T
def tr(p):return (np.array(p)-wrist)@M.T*scale
def rot(axis,angle):return Rotation.from_rotvec(norm(np.array(axis))*np.radians(angle)).as_matrix()
def pose(name,angles,spread,thumbOpp):
 X={b:(M,j(b),tr(j(b))) for b in sorted({b for i in used for b in ids[i]})};E=tr(elbow);be=norm([-.227,-.035,-.012])*np.linalg.norm(E);bend=shortest(E,be);torsion=rot(be,8);outJ={}
 for f in range(1,6):
  nm='finger%d-1'%f;b=bones[nm+'.R']['parent'].replace('.R','');baseHead=tr(j(nm));rm=np.eye(3);h0=baseHead
  if b.startswith('metacarpal'):
   rm=rot([1,0,0],[0,-1.,2.,6.,10.][f-1]);rm=rm@rot([0,1,0],[0,.8,1.5,2.4,4.5][f-1]);h=j(b);X[b]=(rm@M,h,tr(h));h0=tr(h)+rm@(baseHead-tr(h))
  h=h0.copy();R=rm.copy();points=[h.copy()]
  for k in range(3):
   nn='finger%d-%d'%(f,k+1);v=tr(j(nn,True))-tr(j(nn));axis=norm([-.5,.866,0] if f==1 else [-v[1],v[0],0])
   if f==1 and k==0:R=R@rot([1,0,0],thumbOpp)
   R=R@rot([0,0,1],spread[f-1][k])@rot(axis,angles[f-1][k]);X[nn]=(R@M,j(nn),h.copy());h=h+R@v;points.append(h.copy())
  outJ[str(f)]=np.array(points).tolist()
 xyz=dq_surface(X,M,tr);a=norm(E);xyz2={}
 qfull=Rotation.from_matrix(bend@torsion).as_rotvec()
 for i,p in xyz.items():
  tt=float(np.clip(t[i]/np.linalg.norm(elbow-wrist),0,1));ww=sstep(tt/.9);R=Rotation.from_rotvec(qfull*ww).as_matrix();along=float(p@a);rad=p-a*along
  xyz2[i]=a*along+(be/np.linalg.norm(E)-a)*along*ww+R@rad
 vals=np.array([xyz2[i] for i,h in rows]);shadow=ambient(vals,0)
 packed=out[:];chunk=np.array([np.zeros(3),be],'<f4').tobytes()+np.rint(vals*10000).astype('<i2').tobytes()+shadow.tobytes();packed.extend(chunk*6)
 global correctives
 correctives=[];sub=subdivide(packed);sv,si=struct.unpack_from('<II',sub);assert (sv,si)==(nv,ni);head=8+2*ni+6*nv
 pos=np.frombuffer(sub,'<i2',nv*3,head+24).reshape(-1,3)*.0001;sh=np.frombuffer(sub,'u1',nv,head+24+6*nv)
 (dst/(name+'.bin')).write_bytes(np.array(pos,'<f4').tobytes()+sh.tobytes()+np.array(be,'<f4').tobytes())
 (dst/(name+'.json')).write_text(json.dumps({'wrist':[0,0,0],'elbow':be.tolist(),'joints':outJ},indent=1));print(name,flush=True)
(dst/'neutral-layout.bin').write_bytes(reference[:8+2*ni+6*nv])
# Three stages of a natural everyday fingertip tap. All three are unarmed.
# Right hand, dorsum visible, loose cascade in the three waiting fingers.
# Index reaches ahead, then bends again as the hand returns to rest.
pose('approach75',[[0,5,4],[12,17,8],[23,31,16],[28,38,18],[33,43,20]],
 [[1,-2,0],[-4,-1,0],[0,0,0],[2,0,0],[5,1,1]],5)
pose('tap75',[[1,4,3],[2,5,3],[19,27,13],[25,32,17],[31,39,20]],
 [[1,-2,0],[-5,0,0],[0,0,0],[2,0,0],[5,1,1]],4)
pose('withdraw75',[[1,6,5],[14,22,8],[17,23,12],[23,29,15],[30,37,18]],
 [[1,-2,0],[-4,-1,0],[0,0,0],[3,0,-1],[5,1,1]],5)
