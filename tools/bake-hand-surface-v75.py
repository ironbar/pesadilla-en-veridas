#!/usr/bin/env python3
"""Offline, prop-independent human skin corrective, v75.
Bake from the released v74 fps-anatomy.bin; do not recursively rebake the result.
Requires Python 3, numpy, scipy and vtk. Source topology, rest hand and CC0 original
digit weights are fixed inputs. Does not move the wrist/elbow or change pose transforms.
Usage (run with a separate pristine v74 checkout):
  python tools/bake-hand-surface-v75.py --base /path/to/v74 --out ./fps-anatomy.bin
"""
import argparse, hashlib
import numpy as np, struct,sys,re,base64,zlib
from pathlib import Path
from vtkmodules.vtkCommonCore import vtkPoints,vtkIdTypeArray
from vtkmodules.vtkCommonDataModel import vtkCellArray,vtkPolyData
from vtkmodules.vtkFiltersCore import vtkImplicitPolyDataDistance
from vtkmodules.util.numpy_support import numpy_to_vtk,numpy_to_vtkIdTypeArray
from scipy.spatial import cKDTree
a=argparse.ArgumentParser(description=__doc__);a.add_argument('--base',type=Path,required=True);a.add_argument('--out',type=Path,required=True);a.add_argument('--weights',type=Path,default=Path(__file__).with_name('hand-surface-digit-weights-v75.npz'));args=a.parse_args()
repo=args.base;output=args.out;raw=(repo/'fps-anatomy.bin').read_bytes()
if hashlib.sha256(raw).hexdigest() != 'e0525d5d0c0de7054adc038693c6869354b70535a09b7230b2295980bb098e1d': raise ValueError('Expected v74 atlas; do not apply the corrective twice')
nv,ni=struct.unpack_from('<II',raw);start=8+2*ni+6*nv;stride=24+7*nv;ix=np.frombuffer(raw,'<u2',ni,8).reshape(-1,3).astype(int);W=np.load(args.weights)['weights'];fw=W.sum(2)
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


def pose(k):return np.frombuffer(raw,'<i2',nv*3,start+stride*k+24).reshape(-1,3).astype(float)*.0001

def mesh_sdf(x,tri):
 p=vtkPoints();p.SetData(numpy_to_vtk(np.ascontiguousarray(x,dtype='float64'),deep=1));c=vtkCellArray();c.SetData(numpy_to_vtkIdTypeArray(np.arange(0,tri.size+1,3,dtype=np.int64),deep=1),numpy_to_vtkIdTypeArray(np.ascontiguousarray(tri.ravel(),dtype=np.int64),deep=1));m=vtkPolyData();m.SetPoints(p);m.SetPolys(c);f=vtkImplicitPolyDataDistance();f.SetInput(m);return f


import scipy.sparse as sp, json
cap_mm=2.8;gap_mm=.7;smooth=.8
# Weld original seam duplicates for common fairing; neutral rest coordinates identify seam copies (before corrective).
H=np.fromfile(repo/'assets/exploration-avatar/hang74.bin','<f4',count=nv*3).reshape(-1,3)
_,first,inv=np.unique(np.round(H,5),axis=0,return_index=True,return_inverse=True); nw=len(first);X=inv[ix];edges=np.vstack([X[:,[0,1]],X[:,[0,2]],X[:,[1,2]]]);edges=np.unique(np.sort(edges,axis=1),axis=0);edges=edges[edges[:,0]!=edges[:,1]];adj=sp.coo_matrix((np.ones(len(edges)),edges.T),shape=(nw,nw)).tocsr();adj=adj+adj.T;adj=sp.diags(1./np.maximum(1,adj.sum(axis=1).A[:,0]))@adj

def clamp(v,m):return v*np.minimum(1,m/np.maximum(np.linalg.norm(v,axis=-1),1e-12))[:,None]

def getpairs(x):
 ts=x[ix];cen=ts.mean(1);rad=np.linalg.norm(ts-cen[:,None],axis=-1).max(1);out={}
 for a in range(1,6):
  for b in range(a+1,6):
   i=np.flatnonzero(gid==a);j=np.flatnonzero(gid==b);tree=cKDTree(cen[j]);hits=tree.query_ball_point(cen[i],rad[i]+max(rad[j]));r=np.repeat(i,np.array(list(map(len,hits))))
   if not len(r):continue
   c=j[np.concatenate([h for h in hits if len(h)])];sel=np.linalg.norm(cen[r]-cen[c],axis=1)<rad[r]+rad[c];r,c=r[sel],c[sel];rt,ct=ts[r],ts[c];hit=np.zeros(len(r),bool)
   for t in range(3):hit|=segment(rt[:,t],rt[:,(t+1)%3],ct)|segment(ct[:,t],ct[:,(t+1)%3],rt)
   if np.any(hit):out[a,b]=r[hit],c[hit]
 return out

def vecunit(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)

import numpy as np
from scipy.spatial import cKDTree

def centerlines(x,H,fw):
 profiles=[]
 for f in range(5):
  I=np.where(fw[:,f]>.7)[0]; h=H[I]; u,s,v=np.linalg.svd(h-h.mean(0),full_matrices=False);t=(h-h.mean(0))@v[0];ti=np.linspace(t.min(),t.max(),55);w=np.exp(-.5*((t[:,None]-ti)/.0038)**2);w/=w.sum(axis=0);p=w.T@x[I];Z=np.argmin(abs(t[:,None]-ti),axis=1);dirs=np.gradient(p,axis=0);dirs/=np.maximum(1e-10,np.linalg.norm(dirs,axis=1,keepdims=True));delta=x[I]-p[Z];rad=np.linalg.norm(delta-np.sum(delta*dirs[Z],axis=1,keepdims=True)*dirs[Z],axis=1);rr=(w.T@rad);profiles.append((p,rr,cKDTree(p)))
 return profiles

def run(k):
 x=pose(k);P=getpairs(x);orig=x[first];goal=np.zeros_like(orig);strength=np.zeros(nw);sgn=1 if k in [0,1,2,4] else -1;profiles=centerlines(x,H,fw)
 for (a,b), (hitA,hitB) in P.items():
  for d,opp,hits in [(a,b,hitA),(b,a,hitB)]:
   tid=ix[gid==d]; tid2=ix[gid==opp]; nearby=np.unique(tid); dist=cKDTree(x[np.unique(ix[hits])]).query(x[nearby])[0]; I=np.unique(inv[nearby[dist<.018]]);other=mesh_sdf(x,tid2);pts=orig[I].copy();df=np.array([other.EvaluateFunction(z) for z in pts])*sgn
   # Contact shell; widen the contact margin so diagonal faces are clear after quantisation.
   valid=df<.004; I=I[valid]; pts=pts[valid]; X0=pts.copy()
   A,ra,ta=profiles[d-1];B,rb,tb=profiles[opp-1];
   for _ in range(4):
    da,ia=ta.query(pts);db,ib=tb.query(pts);va=pts-A[ia];vb=pts-B[ib];dena=np.maximum(.0055,ra[ia]);denb=np.maximum(.0055,rb[ib]);# symmetrically divide overlap at equal relative skin radius.
    field=(db/denb-da/dena);dg=vecunit(vb)/denb[:,None]-vecunit(va)/dena[:,None];dist=field/np.maximum(np.linalg.norm(dg,axis=1),.01);dt=np.maximum(0,.001*gap_mm-dist);delta=vecunit(dg)*dt[:,None];pts+=clamp(delta,.0018);pts=X0+clamp(pts-X0,cap_mm*.001)
   goal[I]+=pts-X0;strength[I]=1
 # Clamp and blend in 3D while approximately preserving local skin thickness.
 # diffusion on welded mesh, regularize extreme local gradients; feature-preserving screened harmonic blend, not whole-digit movement
 goal=clamp(goal,cap_mm*.001);d=goal.copy()
 for it in range(18):
  neigh=adj@d;alpha=np.where(strength>0,.44*smooth,.94);d=d*(1-alpha[:,None])+alpha[:,None]*neigh
  d=strength[:,None]*(d*.68+goal*.32)+(1-strength[:,None])*d
 # Isotropic lowpass on each digit in 3D; explicitly bound the spatial gradient and avoid compression spikes.
 z=d.copy(); label=np.argmax(fw[first],axis=1);weight=fw[first].max(1);sig=.0015
 for fidx in range(5):
  I=np.where((label==fidx)&(weight>.03))[0];tree=cKDTree(orig[I]);
  row,col=tree.sparse_distance_matrix(tree,3.2*sig,output_type='coo_matrix').nonzero();delta=orig[I[row]]-orig[I[col]];q=np.exp(-np.sum(delta*delta,1)/(2*sig**2));G=sp.coo_matrix((q,(row,col)),shape=(len(I),len(I))).tocsr()+sp.eye(len(I));G=sp.diags(1/G.sum(1).A[:,0])@G
  z[I]=G@d[I]
 d=z
 # Local strain backtracker with quantisation. Keep the final stored triangles oriented, noncollapsed and close to prior face area.
 x0=x[ix];n0=np.cross(x0[:,1]-x0[:,0],x0[:,2]-x0[:,0]);L0=np.linalg.norm(n0,axis=1);ww=np.ones(nw)
 for it in range(140):
  test=np.rint((x+d[inv]*ww[inv,None])*1e4)*.0001;xt=test[ix];nn=np.cross(xt[:,1]-xt[:,0],xt[:,2]-xt[:,0]);LL=np.linalg.norm(nn,axis=1);c=(vecunit(nn)*vecunit(n0)).sum(1)
  bad=(L0>1e-8)&((LL<.60*L0)|(LL>1.55*L0)|(c<.74))
  if not np.any(bad):break
  J=np.unique(X[bad]);tmp=np.ones(nw);tmp[J]=.79;fac=np.minimum(tmp,.75*tmp+.25*(adj@tmp));ww*=fac
 d*=ww[:,None]
 # compact influence to avoid moving unimplicated palm/arm geometry
 d[np.linalg.norm(d,axis=1)<.000045]=0
 y=np.rint((x+d[inv])*1e4)*.0001
 return y,P

if __name__=='__main__':
 out=bytearray(raw);report=[]
 for k in range(6):
  x=pose(k);y,P=run(k);p0=count(x);p1=count(y);dv=np.linalg.norm(y-x,axis=1)*1000; off=start+stride*k+24;np.frombuffer(out,'<i2',nv*3,off)[:]=np.rint(y.ravel()*1e4)
  n0=np.cross(x[ix[:,1]]-x[ix[:,0]],x[ix[:,2]]-x[ix[:,0]]);n1=np.cross(y[ix[:,1]]-y[ix[:,0]],y[ix[:,2]]-y[ix[:,0]]);L=np.linalg.norm(n0,axis=1);L1=np.linalg.norm(n1,axis=1);nvalid=(L>1e-8)&(L1>1e-8);cos=(vecunit(n0[nvalid])*vecunit(n1[nvalid])).sum(1); deg=(L>1e-8)&(L1<=1e-8); C=[]
  for fi in range(5):
   for s in range(3):
    ww=W[:,fi,s];C.append(np.linalg.norm((y-x).T@ww/ww.sum())*1000)
  u=dict(k=k,cross0=sum(p0.values()),cross1=sum(p1.values()),p1=p1,changed=int((dv>0).sum()),max_disp_mm=round(dv.max(),3),bone_center_mm=round(max(C),3),new_degen=int(deg.sum()),flips=int((cos<0).sum()),low_ncos=round(float(cos.min()),2));print(u,flush=True);report.append(u)
 output.write_bytes(out);print('Saved',output,hashlib.sha256(out).hexdigest());output.with_suffix('.metrics.json').write_text(json.dumps(report,indent=2))
