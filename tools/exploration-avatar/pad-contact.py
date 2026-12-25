#!/usr/bin/env python3
"""Contact-only corrective for the *neutral wooden ball* at selected joints.
Analytically adapts the compliant skin pads to the ball at sub-mm triangle accuracy.
Does not read or target any gameplay objects.
"""
from pathlib import Path
import numpy as np,json,struct,argparse
p=argparse.ArgumentParser(description=__doc__);p.add_argument('dir',type=Path);p.add_argument('name');arg=p.parse_args();d=arg.dir;name=arg.name
md=json.loads((d/(name+'.json')).read_text());ctr=np.array(md['sphere']);r=md['radius'];layout=(d/'neutral-layout.bin').read_bytes();nv,ni=struct.unpack_from('<II',layout);ix=np.frombuffer(layout,'<u2',ni,8).reshape(-1,3)
bb=(d/(name+'.bin')).read_bytes();pv=np.frombuffer(bb,'<f4',3*nv).reshape(-1,3).astype(float);lim=3*4*nv
def surface(p):
 a,b,c=np.swapaxes(p[ix]-ctr,0,1);u=b-a;v=c-a;n=np.cross(u,v)
 s=(a*n).sum(1)/np.maximum(1e-14,(n*n).sum(1));proj=n*s[:,None]
 inside=(np.cross(b-a,proj-a)*n).sum(1)>=0
 inside&=(np.cross(c-b,proj-b)*n).sum(1)>=0;inside&=(np.cross(a-c,proj-c)*n).sum(1)>=0
 best=np.where(inside,np.linalg.norm(proj,axis=1),1)
 for e,f in [(a,b),(b,c),(c,a)]:
  de=f-e;t=np.clip(-(e*de).sum(1)/np.maximum(1e-16,(de*de).sum(1)),0,1);best=np.minimum(best,np.linalg.norm(e+t[:,None]*de,axis=1))
 return best-r
base=surface(pv)
rays=pv-ctr;l=np.linalg.norm(rays,axis=1);s=l-r
# Soft max(s,offset) continuous over every boundary, no broken pieces.
# Keep the ball within 0.2mm of real triangle interiors where contacts take place.
for offset in np.arange(.00014,.00085,.000025):
 sig=.0003;p2=ctr+rays*((r+offset+sig*np.logaddexp(0,(s-offset)/sig))/l)[:,None];err=surface(p2)
 if err.min()>=-.000005:break
new=name+'-contact';md['pad_corrective']={'max_mm':float(np.linalg.norm(p2-pv,axis=1).max()*1000),'source_triangles_below_sphere':int((base<0).sum()),'after_triangles_below_sphere':int((err<-1e-5).sum()),'min_triangle_clearance_mm':float(err.min()*1000),'triangles_within_0.4mm':int((err<.0004).sum())}
(d/(new+'.bin')).write_bytes(p2.astype('<f4').tobytes()+bb[lim:]);(d/(new+'.json')).write_text(json.dumps(md,indent=2));print(new,md['pad_corrective'])
