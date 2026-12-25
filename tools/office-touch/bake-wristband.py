"""Tailored, nonfunctional silicone wrist-light switch sized to the deformed local neutral hand. """
import numpy as np,json,struct
from pathlib import Path
import sys
left,layout,out=map(Path,sys.argv[1:]);src=left.read_bytes();nv=7844;p=np.frombuffer(src,'<f4',count=nv*3).reshape(-1,3)
e=np.frombuffer(src,'<f4',count=3,offset=nv*13);a=e/np.linalg.norm(e);rad=np.eye(3)[1];rad-=a*np.dot(rad,a);rad/=np.linalg.norm(rad);u=np.cross(rad,a)
src=layout.read_bytes();n,m=struct.unpack_from('<II',src);idx=np.frombuffer(src,'<u2',count=m,offset=8).reshape(-1,3)
tt=p[idx];ee1=tt[:,1]-tt[:,0];ee2=tt[:,2]-tt[:,0];a0=tt[:,0]
steps=64;rings=[];Q=[];I=[];C=[];hits=[]
tcenter=.109
for t,bias,shade in [(.067,.00020,.62),(.069,.00145,.83),(.073,.0023,1),(.083,.00255,1),(.136,.00255,1),(.144,.0023,.96),(.148,.00145,.9),(.150,.00020,.60)]:
 org=e*t-u*.0105;offset=org-a0
 for j,theta in enumerate(np.linspace(0,2*np.pi,steps,endpoint=False)):
  v=np.cos(theta)*rad+np.sin(theta)*u
  h=np.cross(np.broadcast_to(v,ee2.shape),ee2);det=np.sum(ee1*h,1)
  inv=1/np.where(np.abs(det)<1e-14,np.inf,det);b1=inv*np.sum(offset*h,1);q=np.cross(offset,ee1);b2=inv*(q@v);t0=inv*np.sum(q*ee2,1)
  ok=(b1>=-1e-7)&(b2>=-1e-7)&((b1+b2)<=1+1e-7)&(t0>.001)&(t0<.055)
  assert ok.any();r=t0[ok].max();Q.append((org+(r+bias)*v).tolist());hits.append(r);C.extend([shade]*3)
 k=len(rings);rings.append(t)
 if k:
  for j in range(steps):
   v0=(k-1)*steps+j;v1=(k-1)*steps+(j+1)%steps;v2=k*steps+j;v3=k*steps+(j+1)%steps
   I.extend([v0,v2,v1,v1,v2,v3])
spec=dict(position=np.round(Q,7).flatten().tolist(),index=I,color=C)
out.write_text(json.dumps(spec,separators=(',',':')))
print(len(Q),'vertices, radius min/max',np.min(hits),np.max(hits))
