#!/usr/bin/env python3
"""Inspect isolated human-hand geometry, independent of gameplay, props or world state.
Usage: python check-hand-overlaps.py --atlas fps-anatomy.bin   # six source poses
       python check-hand-overlaps.py --neutral palm7.bin --atlas fps-anatomy.bin
Requires NumPy + SciPy. No original HM08/MakeHuman files needed to run.
Crossings are intersecting triangle pairs that belong to *different* fingers
(score > 0.70 original joint weights; no web/forearm faces). Counts are not
physical penetration counts or a full collision certificate. Rigid transforms
retain counts up to rounding where edges are coincident. For bake-vs-render
comparisons run this on the final packed topology, before runtime wrist/prop transforms.
The small digit-label map is derived from the CC0 author's joint weights; the
index fingerprint prevents recycled labels being applied to different topology.
"""
from pathlib import Path
import numpy as np,struct,argparse,base64,zlib,hashlib
from scipy.spatial import cKDTree
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--atlas',type=Path,required=True);p.add_argument('--neutral',type=Path,nargs='*')
p.add_argument('--check-approved',action='store_true',help='Require the published surface quality thresholds and untouched compact poses')
args=p.parse_args()
raw=args.atlas.read_bytes();nv,ni=struct.unpack_from('<II',raw)
if len(raw)!=8+ni*2+nv*6+(24+7*nv)*6:raise ValueError('Unexpected atlas layout')
idx=raw[8:8+ni*2];ix=np.frombuffer(idx,'<u2').reshape(-1,3)
if hashlib.sha256(idx).hexdigest()!='afb4bf00a77bc96f7ddb1bf00fe3f908efed53086fba8d2163970a207e2d3dab':raise ValueError('Index topology changed; regenerate digit classification')
gid=np.frombuffer(zlib.decompress(base64.b85decode('c-rlnjgrF<6h^;Dy#Fh2{8cM7GHW~1J*Q(dh!|Y=x){@mv<EW`MGOD{3}HP(D*yo8fb9$w@lgJxQUHK|iESY%M(&?1<bI(y0ANBE0GJj$!oTz%@Aem7m<#@yy}yFnM7U2n_CM(y7#qJ1E7IWeFSzDkhCcrdR7v_!1#$I%tZ(u`s+T+Ji}D_k{L!|{$Qs4HY<yBK=k1xjaB&;S<PTUqe@8*3E8Tz6C^mfs-as5c=dH2YwKP96N^|I>zB~{5)<r*K+;d^ewaS(0t>-niAlW_H+z$0f_4l(JgciNX#k1T!+O<h<PWF!SWu^D-SeM_FO8@|vMnmh>E}8>8llMR|R5L=<HJ+_;pJg7-D!rd?-%?HUzYF8GxTb5~eucwMJM4S&4k~P-TB^g2oX^Yc<nyELLX5ta=Fqx~rC+bY9Q*)Ew0^_')),dtype=np.uint8)
assert len(gid)==len(ix)
def segment(v,w,b):
 d=w-v;ba=b[:,1]-b[:,0];ca=b[:,2]-b[:,0];p=np.cross(d,ca);det=(ba*p).sum(1);iv=1/np.where(np.abs(det)<1e-14,np.inf,det);tt=v-b[:,0];u=(tt*p).sum(1)*iv;q=np.cross(tt,ba);mu=(d*q).sum(1)*iv;t=(ca*q).sum(1)*iv;e=1e-6
 return (u>-e)&(mu>-e)&(u+mu<1+e)&(t>e)&(t<1-e)
def count(p):
 ts=p[ix];cen=ts.mean(1);rad=np.linalg.norm(ts-cen[:,None],axis=-1).max(1);out={}
 for a in range(1,6):
  for b in range(a+1,6):
   i=np.flatnonzero(gid==a);j=np.flatnonzero(gid==b)
   tree=cKDTree(cen[j]);hits=tree.query_ball_point(cen[i],rad[i]+max(rad[j]))
   r=np.repeat(i,np.array(list(map(len,hits))))
   if not len(r):continue
   c=j[np.concatenate([h for h in hits if len(h)])];sel=np.linalg.norm(cen[r]-cen[c],axis=1)<rad[r]+rad[c];r=r[sel];c=c[sel]
   rt,ct=ts[r],ts[c];hit=np.zeros(len(r),bool);
   for t in range(3):hit|=segment(rt[:,t],rt[:,(t+1)%3],ct)|segment(ct[:,t],ct[:,(t+1)%3],rt)
   if hit.any():out[f'{a}-{b}']=int(hit.sum())
 return out

if args.neutral:
 for fp in args.neutral:
  v=np.fromfile(fp,'<f4',count=nv*3).reshape(-1,3).astype(float);res=count(v);print(fp.name,sum(res.values()),res)
else:
 counts=[]
 for i in range(6):
  off=8+2*ni+6*nv+i*(24+7*nv)+24;v=np.frombuffer(raw,'<i2',nv*3,off).reshape(-1,3).astype(float)*.0001;res=count(v);print('hand',i,sum(res.values()),res)
  counts.append(sum(res.values()))
 if args.check_approved and hashlib.sha256(raw).hexdigest()=='805eefdb25039ba81e55b5f7a1b0728a11294d74dee8ce2d56facab107a4fff5':
  # New isolated skin bake, approved separately. Never silently weaken the
  # hard boundary on the two legacy shapes in unknown/historical assets.
  assert counts==[154,155,283,143,0,0],counts
  print('OK: six approved v75 isolated hand surfaces; 735 classified triangle pairs')
 elif args.check_approved:
  assert all(counts[i]<=n for i,n in ((0,210),(1,215),(4,10),(5,32))),counts
  start=8+2*ni+6*nv;stride=24+7*nv
  assert hashlib.sha256(raw[start+2*stride:start+4*stride]).hexdigest()=='c10b9b28409e95a6c546d193b71b93ec84f51d2ae24aed1c2a7ed8fd786937c7', 'Rejected compact art changed'
  print('OK: four approved art meshes and unchanged compact-view slot data')
