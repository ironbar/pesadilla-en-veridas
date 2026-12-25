"""Offline gallery pose. Palm with a wooden puzzle piece; no game state or production updates.
Original CC0 mesh, UVs and weights exactly as in the v71 authoring tool.
Reuses welded Loop refinement and normalized dual quaternion blending.
"""
from pathlib import Path
import json,sys,struct
import numpy as np
from scipy.spatial.transform import Rotation
# This art-only authoring tool is intended to run against the original v71
# offline MakeHuman baker and CC0 source inputs; no game world is executed.
import argparse
cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('--repo',type=Path,required=True,help='game root with the v71 tools/rebake-fps-anatomy.py')
cli.add_argument('--source',type=Path,required=True,help='CC0 HM08 base.obj, default.mhskel, default_weights.mhw')
cli.add_argument('--out',type=Path,required=True,help='standalone output directory, separate from game root')
cli.add_argument('--variants',default='1,2,3,6,7',help='1 relaxed, 2/3 cupped, 6/7 closed. 4/5 rejected revisions retained only for history.')
cli=cli.parse_args();base=cli.repo.resolve();src=cli.source.resolve();art=cli.out.resolve();art.mkdir(parents=True,exist_ok=True)
if art==base:raise ValueError('Neutral prototypes must be generated separately from production files')
variants=cli.variants
shared=(base/'tools/rebake-fps-anatomy.py').read_text()
sys.argv=['neutral',str(src),'--out',str(art),'--reference',str(base/'fps-anatomy.bin')]
exec(shared.split('# Props use an abstract visual presentation grip.')[0])
# x towards metacarpals; y towards thumb; z towards dorsal skin. All rotations
# are local to the metacarpal/phalange chains rather than Cartesian tip targets.
M=source.T
trans=lambda v:scale*((v-wrist)@M.T)
def art_pose(version):
 tr={b:(M,j(b),trans(j(b))) for b in set(b for i in used for b in ids[i])}
 def rotate(axis,deg):return Rotation.from_rotvec(norm(np.array(axis))*np.radians(deg)).as_matrix()
 centerBones={}
 for f in range(1,6):
  # Two mobile metacarpals gently cup across the heel of the hand.
  # Each root change travels into the finger bases rather than pinching its web.
  metan='metacarpal'+str(f)
  # This rig names its metacarpals with a dash.
  metan=next((k for k in tr if k.startswith('metacarpal') and k.endswith(str(f))),None)
  roll0=([0,0,1,7,16] if version==1 else [0,-1,2,12,22])[f-1]
  if version>=5 and f==5:roll0=10
  cp=trans(wrist);r0=rotate([1,0,0],roll0); r=r0@M
  if metan:
   mh=j(metan);cp=trans(mh);tr[metan]=(r,mh,cp)
  hh=j(f'finger{f}-1');p0=cp+r0@(trans(hh)-cp)
  # A little radial opening at the thumb changes the thenar contour while
  # letting its surface follow the existing bones. No detached corrective mesh.
  if f==1:
   spread=[-4,-9,-14] if version==1 else [-12,-13,-10]
   flex=[4,8,7] if version==1 else [18,13,11]
   pivotRoll=[-13,-4,0] if version==1 else [-15,-4,1]
  else:
   if version==1:
    flex=[[12,19,7],[20,25,11],[29,34,14],[32,35,18]][f-2]
    spread=[[0,-2,-1],[-1,0,1],[-1,1,2],[0,2,3]][f-2]
   else:
    flex=[[23,32,14],[30,39,19],[38,44,21],[40,48,25]][f-2]
    spread=[[-4,-3,0],[-1,0,0],[1,1,2],[3,2,2]][f-2]
   pivotRoll=[(f-3)*1.3,1,0]
  if version>=4 and f!=1:
   # The three joint arcs make a relaxed closing gesture (a small wooden token),
   # with small bone-specific roll and outward spread, not a row of parallel hooks.
   flex=[[60,59,25],[62,69,29],[59,71,29],[56,63,29]][f-2]
   spread=[[-2,-1,-1],[-1,0,0],[1,1,1],[2,1,2]][f-2]
   pivotRoll=[[-2,-1,0],[0,0,1],[1.5,1.3,1],[3,2,1]][f-2]
  if version==6 and f==2:flex=[43,43,20];spread=[4,2,1]
  if version>=7 and f==2:flex=[48,52,21];spread=[2,2,1]
  if version>=5 and f==5:spread=[-12,-2,1];pivotRoll=[1,0,1]
  if version>=3 and f==1:
   from scipy.optimize import least_squares
   # Only this neutral gallery pose cradles a wooden sphere. Preserve the
   # thumb's segment lengths and solve for an oblique, relaxed opposition arc.
   ball=np.array([.0855,.0055,-.0365]);rr=.022 if version==3 else .014
   if version>=4:ball=np.array([.0845,.012,-.0315])
   desired=ball+np.array([.0055,.020,-.0166])
   if version>=4:desired=ball+np.array([.004,.012,-.018])
   if version>=5:desired=np.array([.081,.018,-.064])
   if version>=7:desired=np.array([.078,.015,-.069])
   def simulate(q):
    R=r0.copy();p=p0.copy();chain=[p.copy()]
    for l in range(3):
     name=f'finger1-{l+1}';diff=trans(j(name,True))-trans(j(name))
     R=R@rotate([0,0,1],q[l])@rotate([-.62,.78,0],q[l+3])@rotate([1,0,0],q[l+6])
     p=p+R@diff;chain.append(p.copy())
    return np.array(chain)
   seed=np.array([-5,-8,-10,-1,2,3,2,2,1.]);low=[-35,-36,-29,-23,-12,-12,-15,-9,-9];high=[5,14,16,24,24,26,22,10,10]
   def residual(q):
    chain=simulate(q); clearance=[]
    for l in range(3):
     for t in [.0,.25,.5,.75,1.]:
      mid=chain[l]*(1-t)+chain[l+1]*t
      clearance.append(260*min(0,np.linalg.norm(mid-ball)-(rr+[.009,.008,.006][l])))
    return np.r_[260*(chain[-1]-desired),clearance,(q-seed)*.0075,np.diff(q[:3])*.003, (230*(chain[-2]-np.array([.069,.03,-.061])) if version>=7 else [])]
   sol=least_squares(residual,seed,bounds=(low,high));spread,flex,pivotRoll=sol.x[:3],sol.x[3:6],sol.x[6:]
   print('sculpt thumb degrees',np.round(sol.x,1),'tip',np.round(simulate(sol.x)[-1],4))
  ends=[p0.copy()]
  for k in range(1,4):
   name=f'finger{f}-{k}';h=j(name);tt=j(name,True);vec=trans(tt)-trans(h)
   # x-> -z bend; the thumb's flexion plane is oblique to the fingers.
   haxis=norm(np.array([-.62,.78,0]) if f==1 else np.array([-.25*vec[1]/max(.001,vec[0]),1,0]))
   r0=r0 @ rotate([0,0,1],spread[k-1]) @ rotate(haxis,flex[k-1]) @ rotate([1,0,0],pivotRoll[k-1])
   r=r0@M;tr[name]=(r,h,p0.copy());p0=p0+r@(tt-h)*scale;ends.append(p0.copy())
  centerBones[f]=np.round(np.array(ends),5).tolist()
 print('pose',version,json.dumps(centerBones))
 return dq_surface(tr,M,trans)
exec(shared[shared.index('# Retain the author'):shared.index('correctives=[]')])
# Reuse original welded subdivision on positions/values; no change in topology.
section=shared[shared.index('def subdivide(packed):'):shared.index('out=subdivide(out)')]
section=section.replace("(dst/'fps-hand-settle.bin').write_bytes(asset)",'pass')
exec(section)
orig=reference;nv,ni=struct.unpack_from('<II',orig);head=8+2*ni+6*nv
# v71's first authored hand is a useful already-curled neutral comparison.
wr,el=np.frombuffer(orig,'<f4',count=6,offset=head).reshape(2,3)
g0=np.frombuffer(orig,'<i2',nv*3,head+24).reshape(-1,3)*.0001
b0=basis([-.32,.68,-.66],[-.63,.69,.55],1)
val0=(g0-wr)@b0;origshadow=np.frombuffer(orig,'u1',nv,head+24+6*nv)
def dump(name,pts,shadow,elbow):
 file=art/(name+'.bin');file.write_bytes(np.array(pts,'<f4').tobytes()+np.array(shadow,'u1').tobytes()+np.array(elbow,'<f4').tobytes())
dump('control',val0,origshadow,(el-wr)@b0)
for k in map(int,variants.split(',')):
 xyz=art_pose(k);val=np.array([xyz[i] for i,h in rows]);shadow=ambient(val,0)
 packed=out[:]
 chunk=np.array([[0,0,0],trans(elbow)],'<f4').tobytes()+np.rint(val*10000).astype('<i2').tobytes()+shadow.tobytes()
 packed.extend(chunk*6);correctives=[]
 sub=subdivide(packed);sv,si=struct.unpack_from('<II',sub)
 assert (sv,si)==(nv,ni)
 pos=np.frombuffer(sub,'<i2',nv*3,head+24).reshape(-1,3)*.0001
 sh=np.frombuffer(sub,'u1',nv,head+24+6*nv)
 dump('palm'+str(k),pos,sh,trans(elbow))
(art/'neutral-layout.bin').write_bytes(orig[:head])
