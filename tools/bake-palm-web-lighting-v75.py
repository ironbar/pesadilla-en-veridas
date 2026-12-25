#!/usr/bin/env python3
"""Optional isolated-hand shading bake, independent of props and major joint pose.
Uses the original CC0 neutral HM08 anatomical chart to identify both banks of the
thenar web. A short-range Gaussian normal/cavity mean removes the polygonal
lighting discontinuity across the deeply folded web. No positions, normals
outside the selected region, UVs, morph weights, topology or joint motion change.
Usage: python tools/bake-palm-web-lighting-v75.py --atlas fps-anatomy.bin --rest assets/exploration-avatar/hang74.bin --out fps-palm-web.bin
Requires NumPy + SciPy only. Input atlas must be the v75 isolated hand bake.
"""
import numpy as np,struct,argparse,hashlib
from pathlib import Path
from scipy.spatial import cKDTree
import scipy.sparse as sp

def generate(atlas,rest):
 data=atlas.read_bytes();nv,ni=struct.unpack_from('<II',data)
 ix=np.frombuffer(data,'<u2',ni,8).reshape(-1,3)
 if hashlib.sha256(ix.tobytes()).hexdigest()!='afb4bf00a77bc96f7ddb1bf00fe3f908efed53086fba8d2163970a207e2d3dab':raise ValueError('Unknown hand topology')
 H=np.fromfile(rest,'<f4',count=nv*3).reshape(-1,3)
 _,first,inv=np.unique(np.round(H,5),axis=0,return_index=True,return_inverse=True)
 # Canonical pelvis-relative coordinates of the isolated rest hand, in metres.
 q=np.linalg.norm((H[first]-[.067,.032,-.023])/[.035,.021,.036],axis=1)
 mask=np.clip((1.45-q)/.55,0,1);mask=(mask*mask*(3-2*mask)*.98)[inv];ids=np.flatnonzero(mask>=1./255)
 norm=lambda x:x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-12)
 start=8+2*ni+nv*6;stride=24+nv*7
 out=bytearray(struct.pack('<4sHHH',b'HWS1',nv,len(ids),6));out.extend(ids.astype('<u2').tobytes());out.extend(np.rint(mask[ids]*255).astype('u1').tobytes())
 for k in range(6):
  off=start+k*stride+24;x=np.frombuffer(data,'<i2',nv*3,off).reshape(-1,3).astype(float)*.0001
  ao=np.frombuffer(data,'u1',nv,off+6*nv).astype(float)
  tri=x[ix];n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);n*=(-1 if k in (3,5) else 1);normal=np.zeros((len(first),3))
  for j in range(3):np.add.at(normal,inv[ix[:,j]],n)
  normal=norm(normal)[inv]
  pts=x[ids];T=cKDTree(pts);R=T.sparse_distance_matrix(T,.012,output_type='coo_matrix')
  w=mask[ids][R.col]*np.exp(-.5*(R.data/.0073)**2);G=sp.coo_matrix((w,(R.row,R.col)),shape=(len(ids),len(ids))).tocsr()
  normal=norm(G@normal[ids]);val=(G@ao[ids])/(G.sum(axis=1).A[:,0]+1e-12)
  records=np.empty((len(ids),4),'u1');records[:,:3]=np.rint(normal*127).astype(np.int8).view('u1');records[:,3]=np.rint(np.clip(val,0,255)).astype('u1')
  out.extend(records.tobytes())
 return out
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--atlas',type=Path,required=True);p.add_argument('--rest',type=Path,required=True);p.add_argument('--out',type=Path,required=True);args=p.parse_args()
 result=generate(args.atlas,args.rest);args.out.write_bytes(result);print(len(result),'bytes;',hashlib.sha256(result).hexdigest())
