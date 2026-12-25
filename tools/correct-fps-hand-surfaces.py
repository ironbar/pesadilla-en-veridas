#!/usr/bin/env python3
"""Offline soft-sculpt transfer for the HM08 avatar. Needs NumPy and the CC0 source.
No props, world geometry, cameras, simulation, input or network access.
Run on the unmodified v70/v71 pose atlas; see docs/hand-silhouettes.md.
All poses retain the authored distal regions, topology, UVs and texture maps.
"""
import argparse,json,struct,hashlib
from pathlib import Path
import numpy as np
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source',type=Path,required=True,help='CC0 HM08 source directory')
parser.add_argument('--input',type=Path,required=True,help='unmodified v70/v71 FPS atlas')
parser.add_argument('--neutral',type=Path,required=True,help='closed neutral palm7.bin study')
parser.add_argument('--output',type=Path,required=True)
args=parser.parse_args()
src=args.source
vs=[];faces=[];group=''
for l in open(src/'base.obj'):
 p=l.split()
 if not p:continue
 if p[0]=='v':vs.append(list(map(float,p[1:4])))
 elif p[0]=='g':group=p[1]
 elif p[0]=='f' and group=='body':faces.append([tuple(int(v)-1 for v in x.split('/')[:2]) for x in p[1:]])
vs=np.array(vs);s=json.load(open(src/'default.mhskel'));bones=s['bones'];joints={k:vs[i].mean(0) for k,i in s['joints'].items()};j=lambda k:joints[bones[k+'.R']['head']]
ws={};weights=json.load(open(src/'default_weights.mhw'))['weights']
for b,entries in weights.items():
 if b.endswith('.R') and any(v in b for v in ['finger','wrist','metacarpal','lowerarm','upperarm02']):
  for i,q in entries:ws.setdefault(i,{})[b[:-2]]=q
w=j('wrist');el=j('lowerarm01');ax=(el-w)/np.linalg.norm(el-w);t=(vs-w)@ax;keep={i for i in ws if sum(ws[i].values())>.98 and t[i]<2.31}
pairs=list(dict.fromkeys(pair for face in faces if all(i in keep for (i,k) in face) for pair in face))
pair_idx={k:i for i,k in enumerate(pairs)}
tri=[]
for face in faces:
 if not all(i in keep for i,k in face):continue
 xs=[pair_idx[p] for p in face]
 for j in range(1,len(xs)-1):tri.append([xs[0],xs[j],xs[j+1]])
mid=[];seen=set()
for a,b,c in tri:
 for ab in [(a,b),(b,c),(c,a)]:
  key=tuple(sorted(ab))
  if key not in seen:seen.add(key);mid.append(key)
W=np.array([[ws[i].get('finger'+str(fi+1)+'-'+str(seg+1),0) for fi in range(5) for seg in range(3)] for i,k in pairs]);W=np.vstack((W,W[np.asarray(mid)].mean(1))).reshape(-1,5,3);fw=W.sum(2)
orig=args.input.read_bytes()
if hashlib.sha256(orig).hexdigest()!='8ac40d225854379f7ac0bcbd2e076e323f93212102cefc347cd148ec7d405b8c':
 raise ValueError('Expected the original HM08 v70/v71 posed surface; refusing to compound or misapply corrections')
if hashlib.sha256(args.neutral.read_bytes()).hexdigest()!='c2f9b2a2ad0a6adf409d905ffebf3144b300755686888048262c4e79e0d9a96f':
 raise ValueError('Expected the approved collision-free compact neutral sculpture')
n,i=struct.unpack_from('<II',orig);header=8+2*i+6*n;bs=24+7*n
def basis(F,U,side):
 f=np.asarray(F);f=f/np.linalg.norm(f);u=np.asarray(U);u=u-f*(u@f);u=u/np.linalg.norm(u)
 return np.column_stack((f,u,np.cross(f,u)*side))
b=basis([-.32,.68,-.66],[-.63,.69,.55],1);r=basis([-.36,.68,-.65],[-.55,.74,.54],1);l=basis([.69,.42,-.57],[.61,.62,.48],-1);l2=basis([.34,.80,-.48],[.22,.31,.92],-1)
def center(x,w):return (x.T@w)/w.sum()
def fit(a,x,w):
 ca=center(a,w);cx=center(x,w);u,_,v=np.linalg.svd((a-ca).T@((x-cx)*w[:,None]));D=np.ones(3);D[-1]=np.linalg.det(u@v)
 return ((a-ca)@(u*D)@v+cx)
out=bytearray(orig)
# Common anatomical correction; weights are artistic strengths for the six
# existing surface atlas slots. Leave both rejected compact-view changes out.
strength=[.8,.72,0.,0.,.68,.7]
# Only correct a digital lane where the closed sculpture's retarget still
# crossed. Coefficients were fit using inter-digit triangle pairs alone.
params=[(1,7,[(1,2,1.,.009),(0,1,0.,.006)]),
        (1,7,[(1,2,1.,.009),(0,1,.3,.006)]),None,None,
        (1,7,[(1,2,1.,.009),(0,1,0.,.006)]),(.9,5,[])]
for j,B in enumerate([b,b,r,l,r,l2]):
 if not strength[j]:continue
 off=header+bs*j;wr=np.frombuffer(orig,'<f4',count=3,offset=off).copy();G=np.frombuffer(orig,'<i2',n*3,off+24).reshape(-1,3)*.0001
 A=np.fromfile(args.neutral,'<f4',n*3).reshape(-1,3);x=(G-wr)@B
 pred=np.zeros_like(x)
 for f in range(5):
  # Preserve the knuckle-side root and distal contact region, reconstruct
  # the middle section from a natural compact, generic palm sculpture.
  w=W[:,f];goal=fit(A,x,.35*w[:,0]+.10*w[:,1]+1.5*w[:,2])
  field=goal-x;mag=np.linalg.norm(field,axis=1);field*=np.minimum(1,.018/np.maximum(1e-10,mag))[:,None]
  # Pin fingertip/nail surfaces to the original photograph's contact region.
  pred+=field*(fw[:,f]*np.maximum(0,1.-w[:,2])**1.25)[:,None]
 # A common gentle spread over the 4 fingers, following the original
 # transverse knuckle arc rather than a pre-set world direction.
 fp=[center(x,W[:,f,0]) for f in range(5)];d0=fp[4]-fp[1];d0/=np.linalg.norm(d0)
 # Keep thumb independent; it has its own saddle.
 spread=np.zeros_like(x)
 for f in range(1,5):
  spread+=(fw[:,f]*(.2+.8*(W[:,f,1]+.45*W[:,f,2]))*(f-2.5))[:,None]*d0
 amount,separation,lanes=params[j]
 best=x+pred*amount+spread*separation*.001
 for a,b,frac,step in lanes:
  axis=fp[b]-fp[a];axis/=np.linalg.norm(axis)
  def midweight(f):return (fw[:,f]*(1.-.91*W[:,f,2]**1.3))[:,None]
  best+=((1-frac)*midweight(b)-frac*midweight(a))*(step*axis)
 # Round the candidate to the stored atlas precision before blending. Neither
 # the render-time pose transforms nor the texture/settle inputs change.
 corrected=np.rint((wr+best@B.T)*1e4)
 idx=np.frombuffer(out,'<i2',n*3,off+24).reshape(-1,3)
 idx[:]=np.rint((1-strength[j])*idx+strength[j]*corrected)
args.output.write_bytes(out)
