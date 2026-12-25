#!/usr/bin/env python3
"""Author continuous posed right hand / forearm from CC0 HM08 and the existing photo UV atlas.
A neutral decorative wooden ball (all units m) is the ONLY contact proxy.
Python + NumPy + SciPy; no game world or state is loaded or modified.
"""
import argparse,json,sys,struct
from pathlib import Path
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation
import numpy as np
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--repo',type=Path,required=True);ap.add_argument('--source',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);arg=ap.parse_args()
repo,src,dst=arg.repo.resolve(),arg.source.resolve(),arg.out.resolve();assert repo!=dst
tool=(repo/'tools/rebake-fps-anatomy.py').read_text();sys.argv=['neutral',str(src),'--out',str(dst),'--reference',str(repo/'fps-anatomy.bin')]
exec(tool.split('# Props use an abstract visual presentation grip.')[0])
exec(tool[tool.index('# Retain the author'):tool.index('correctives=[]')])
exec(tool[tool.index('def subdivide(packed):'):tool.index('out=subdivide(out)')].replace("(dst/'fps-hand-settle.bin').write_bytes(asset)",'pass'))
M=source.T
def tr(p):return (np.array(p)-wrist)@M.T*scale
def rot(axis,angle):return Rotation.from_rotvec(norm(np.array(axis))*np.radians(angle)).as_matrix()
def qrot(v,q):return Rotation.from_rotvec(Rotation.from_matrix(v).as_rotvec()*q).as_matrix()
joint=lambda f,s,t=False:tr(j('finger%d-%d'%(f,s),t))
def solve_variant(name,ball,r,relax):
 ball=np.array(ball);outJ={};X={b:(M,j(b),tr(j(b))) for b in sorted({b for i in used for b in ids[i]})};E=tr(elbow)
 # Pose forearm elbow toward the palmar neutral plane; strain/twist distributed along contiguous forearm.
 # Pull the "wrist side" of the old line toward neutral parametrically: hand remains unaffected.
 desired=norm([-.227,-.035,-.012])*np.linalg.norm(E)
 bend=shortest(E,desired)
 torsion=rot(desired,16 if not relax else 9)
 be=bend@E
 for f in range(1,6):
  # Respect the ACTUAL HM08 parent, incl. metacarpal4 for the little finger.
  # All joint heads are transported by their parent's transform before downstream rotation.
  nm='finger%d-1'%f;mb=bones[nm+'.R']['parent'].replace('.R','');baseHead=joint(f,1)
  if mb.startswith('metacarpal'):
   rm=rot([1,0,0],[0,-1.,2.,8.,12.][f-1]*(.85 if relax else 1.))
   rm=rm@rot([0,1,0],[0,.5,1.5,4.,7.][f-1]);h=j(mb)
   X[mb]=(rm@M,h,tr(h));pstart=tr(h)+rm@(baseHead-tr(h))
  else:rm=np.eye(3);pstart=baseHead
  # Each digit approaches a different meridian and curvature on the sphere, rather than a row of parallel hooks.
  if f!=1:
   lateral=[.63,.18,-.34,-.76][f-2]
   deep=[.35,.73,.68,.34][f-2] if not relax else [.55,.68,.64,.40][f-2]
   vx=np.sqrt(max(.02,1-lateral*lateral-deep*deep));target=ball+np.array([vx,lateral,-deep])*(r+[.0045,.0045,.004,.004][f-2])
   seed=np.array([35,42,19, 0,0,0, 0.]);low=[4,8,2,-14,-9,-8,-14];high=[94,102,65,16,9,8,14]
   if r<.029:seed[:3]=[57,68,31]
   if relax:seed[:3]=[21,32,14]
  else:
   v=norm(np.array([-.31,.77,-.55] if r>.029 else [-.28,.61,-.74]));target=ball+v*(r+.0042)
   seed=np.array([10,8,3,-7,-13,-5, 11.]);low=[-37,-24,-14,-50,-36,-20,-42];high=[32,49,49,22,22,24,47]
  def chain(q):
   p=pstart.copy();R=rm.copy();points=[p.copy()];poses=[]
   for k in range(3):
    ori=joint(f,k+1,True)-joint(f,k+1)
    if f==1:ax=norm(np.array([-.45,.88,0]))
    else:ax=norm(np.array([-ori[1],ori[0],0]))
    R=R@rot([1,0,0],q[6] if k==0 else 0)@rot([0,0,1],q[k+3])@rot(ax,q[k])
    poses.append((R.copy(),p.copy()));p+=R@ori;points.append(p.copy())
   return np.array(points),poses
  def err(q):
   pp,_=chain(q);sdf=[]
   for j0,(a,b) in enumerate(zip(pp[:-1],pp[1:])):
    v=b-a; t=np.clip((ball-a)@v/(v@v),0,1);closest=a+t*v
    radius=([.009,.008,.006] if f==1 else [.0085,.0078,.0068])[j0]
    sdf.append(500*min(0,np.linalg.norm(closest-ball)-(r+radius)))
   reg=np.array([.018,.012,.018,.052,.054,.06,.040]) if f>1 else np.array([.019,.025,.02,.023,.025,.030,.021])
   return np.r_[235*(pp[-1]-target),sdf,reg*(q-seed)]
  sol=least_squares(err,seed,bounds=(low,high),max_nfev=90);points,values=chain(sol.x);outJ[str(f)]=points.tolist()
  for k,(R,p) in enumerate(values):
   nj='finger%d-%d'%(f,k+1);X[nj]=(R@M,j(nj),p)
  print(name,f,'angles',np.round(sol.x), 'tip',np.around(points[-1],3))
 coords=dq_surface(X,M,tr);a=norm(E);xyz={}
 for i,p in coords.items():
  # C1 centreline and distributed radial twist. All metacarpals/fingers transport rigidly with wrist.
  t0=float(np.clip(t[i]/np.linalg.norm(elbow-wrist),0,1));along=float(p@a);rad=p-a*along
  b=sstep(t0/.9)
  R=qrot(bend@torsion,b)
  q=b*along
  center=a*along+(be/np.linalg.norm(E)-a)*along*b
  xyz[i]=center+R@rad
 vals=np.array([xyz[i] for i,h in rows]);shadow=ambient(vals,0)
 packed=out[:];chunk=np.array([np.zeros(3),be],'<f4').tobytes()+np.rint(vals*10000).astype('<i2').tobytes()+shadow.tobytes();packed.extend(chunk*6)
 global correctives
 correctives=[];sub=subdivide(packed);sv,si=struct.unpack_from('<II',sub);assert (sv,si)==(nv,ni);head=8+2*ni+6*nv
 pos=np.frombuffer(sub,'<i2',nv*3,head+24).reshape(-1,3)*.0001;sh=np.frombuffer(sub,'u1',nv,head+24+6*nv)
 (dst/(name+'.bin')).write_bytes(np.array(pos,'<f4').tobytes()+sh.tobytes()+np.array(be,'<f4').tobytes())
 (dst/(name+'.json')).write_text(json.dumps({'wrist':[0,0,0],'elbow':be.tolist(),'sphere':ball.tolist(),'radius':r,'joints':outJ},indent=1))
 s=np.linalg.norm(pos-ball,axis=1)-r
 print(name,'sphere vs actual polygonal surface',np.sum(s<0), 'vertices; max penetration mm',round(max(0,-s.min())*1000,1),flush=True)
 return
(dst/'neutral-layout.bin').write_bytes(reference[:8+2*ni+6*nv])
solve_variant('sphere73',[.078,.004,-.053],.033,False)
solve_variant('curl73',[.085,.003,-.041],.022,False)
solve_variant('offer73',[.083,.004,-.064],.043,True)
