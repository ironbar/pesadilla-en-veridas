"""Bake the actor hand silhouettes from MakeHuman HM08 (CC0, see actor-material-sources.md).
Usage: python tools/bake-actor-hands.py SOURCES --root PATH; sources are base.obj, default.mhskel, default_weights.mhw.
The hand and forearm are a single continuous mesh. Only one shared topology is stored.
"""
import argparse,json,struct,base64
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
from collections import defaultdict
ap=argparse.ArgumentParser();ap.add_argument('source',type=Path);ap.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]);arg=ap.parse_args();src=arg.source;root=arg.root
vs=[];vt=[];fs=[];grp=''
for line in open(src/'base.obj'):
 s=line.strip().split()
 if not s:continue
 if s[0]=='v':vs.append([float(x) for x in s[1:4]])
 if s[0]=='vt':vt.append([float(x) for x in s[1:3]])
 if s[0]=='g':grp=s[1]
 if s[0]=='f' and grp=='body':fs.append([[int(z)-1 for z in v.split('/')[:2]] for v in s[1:]])
vs=np.array(vs);vt=np.array(vt);w=json.load(open(src/'default_weights.mhw'))['weights'];s=json.load(open(src/'default.mhskel'));bones=s['bones'];js={k:vs[i].mean(0) for k,i in s['joints'].items()};j=lambda k,tail=False:js[bones[k+'.R']['tail' if tail else 'head']];ids=defaultdict(dict)
for b,entries in w.items():
 if b.endswith('.R') and any(v in b for v in ['finger','wrist','metacarpal','lowerarm','upperarm02']):
  for i,q in entries:ids[i][b[:-2]]=q
unit=lambda v: np.asarray(v)/max(1e-10,np.linalg.norm(v))
def basis(f,u):
 f=unit(f);u=unit(np.array(u)-np.dot(f,u)*f);return np.column_stack((f,u,np.cross(f,u)))
wrist=j('wrist');el=j('lowerarm01');ax=unit(el-wrist);t=(vs-wrist)@ax;keep={i for i in ids if sum(ids[i].values())>.98 and t[i]<2.31};faces=[f for f in fs if all(i in keep for i,k in f)]
pairs={};rows=[];tri=[]
for face in faces:
 xs=[]
 for v in face:
  k=tuple(v)
  if k not in pairs:pairs[k]=len(rows);rows.append(k)
  xs.append(pairs[k])
 for ix in range(1,len(xs)-1):tri.extend([xs[0],xs[ix],xs[ix+1]])
# Compatible with the original atlas. The first face-varying controls retain their original UVs after subdivision.
v69=root/'tools'/'actor-hand-uv.npz'
if v69.exists():uv=np.load(v69)['uv']
else:
 buf=(root/'fps-anatomy.bin').read_bytes();n,m=struct.unpack_from('<II',buf);uv=np.frombuffer(buf,'<u2',len(rows)*2,8+2*m).reshape(-1,2).copy()
 # Save the compact layout once, so a change to the separately-authored FPS mesh cannot affect a rebake.
 np.savez_compressed(v69,uv=uv)
mc=np.array([j(f'finger{n}-1') for n in range(2,6)]);C=mc.mean(0);source=basis(C-wrist,mc[0]-mc[-1]);lens=np.linalg.norm(el-wrist)*100
def short(a,b):
 a=unit(a);b=unit(b);c=np.cross(a,b);n=np.linalg.norm(c);d=a@b
 return np.eye(3) if n<1e-8 else Rotation.from_rotvec(c/n*np.arctan2(n,d)).as_matrix()
def pose(kind):
 rad,cz,cx={'rod':(13,0,0),'wide':(28,0,0),'fruit':(16,0,0),'bar':(37,-38,-6),'strap':(10,0,0),'cane':(15,0,0),'chef':(16,0,0),'loose':(0,0,0),'flex':(0,0,0),'clap':(0,0,0)}[kind]
 if kind in ('loose','flex','clap'):
  # Right, relaxed hand; the distal arc is not a row of parallel fingers.
  F=[.07,-.976,.19];U=[.12,.08,1.0];origin=np.array([-2.,-39.,4.]);scale=100.
 elif kind=='strap':
  F=[.06,-.88,.47];U=[1,.085,.09];origin=np.array([0.,-13.,26.]);scale=95.
 elif kind=='chef': # Crosswise handle in the already-authored local frame
  F=[.23,-.96,-.12];U=[-.03,-.15,1];origin=np.array([-23.,-2.,-1.]);scale=104.
 elif kind=='cane':
  F=[-.25,-.68,.69];U=[.015,1.,.04];origin=np.array([-26.,-3.,3.]);scale=100.
 else:
  F=[-.37,-.53,.76] if kind!='bar' else [-.10,-.58,.81];U=[.03,1,.04];origin=np.array([cx-rad-10.,-3.,cz+2.]);scale=100.
 M=basis(F,U)@source.T
 trans=lambda v:origin+M@(v-C)*scale
 Ts={b:(M,j(b),trans(j(b))) for i,k in rows for b in ids[i]};wr=trans(wrist);upper=M@ax
 for fi in range(1,6):
  first=j(f'finger{fi}-1');p=trans(first);mr=M.copy()
  if kind in ('loose','flex','clap'):
   if fi==1:
    # Neutral thumb abducts at its base and opposes gently, not a spike at right angles to the palm.
    dirs=([.32,-.78,.51],[.38,-.84,.28],[.29,-.92,.17]) if kind!='clap' else ([.39,-.55,.70],[.30,-.71,.59],[.23,-.80,.46])
   else:
    k=fi-2;curl=([11,18,24,29] if kind=='loose' else [24,31,37,44] if kind=='flex' else [-1,3,7,9])[k]
    spread=([.114,.035,-.035,-.12] if kind!='clap' else [.21,.04,-.085,-.24])[k]
    angles=[curl-17,curl+5,curl+24] if kind!='clap' else [curl,curl+3,curl+8]
    dirs=[[np.sin(np.deg2rad(th)),-np.cos(np.deg2rad(th)),spread] for th in angles]
  else:
   if kind=='strap': # handles run across the palm; four fingers support from below
    k=fi-2;x=p[0]
    goals=([[44.,26.,2.],[41.,11.,-12.],[23.,4.,-17.]] if fi==1 else [[x,-27.+2*k,8.],[x-1,-23.+k,-12.],[x-2,-7.+k,-20.]])
   elif kind=='chef': # the object's shaft runs along the actor's local Z axis
    z=p[2]
    goals=([[-9,24,22],[14,15,23],[21,-2,16]] if fi==1 else [[-8,-24,z+1],[14,-20,z],[20,-3,z-1]])
   elif kind=='cane':
    # The walking-stick handle pivots inside a compact, partially closed hand.
    y=p[1];goals=([[-13.,33.,-19.],[10.,21.,-15.],[20.,7.,3.]] if fi==1 else [[-9.,y+1.,23.],[12.,y-1.,17.],[21.,y-3.,0.]])
   else:
    k=fi-2;idx=min(3,max(0,k));y=p[1];a=rad+7.7;z=cz
    if fi==1:goals=[[cx+rad*.08,33.,z-rad-7.],[cx+rad+6.,24.,z-rad*.56],[cx+rad+7.,10.,z+rad*.50]]
    else:goals=[[cx-rad*.52,y+[2,1,-1,-3][idx],z+a],[cx+rad*.65,y+[2,-1,-2,-4][idx],z+a*.81],[cx+a,y-4.,z+a*[-.08,-.28,-.48,-.13][idx]]]
   dirs=None
  for seg in range(1,4):
   name=f'finger{fi}-{seg}';hh=j(name);tt=j(name,True);dest=unit(dirs[seg-1] if dirs is not None else np.array(goals[seg-1])-p)
   mr=short(mr@(tt-hh),dest)@mr
   Ts[name]=(mr.copy(),hh,p.copy());p=p+dest*np.linalg.norm(tt-hh)*scale
 xyz={}
 for i,k in rows:
  if i in xyz:continue
  total=sum(ids[i].values());v=np.zeros(3)
  for b,a in ids[i].items():
   R,h,c=Ts[b];v+=a/total*(c+R@(vs[i]-h)*scale)
  xyz[i]=v
 # Topology is shared across poses; preserve per-vertex smooth normals across split UVs.
 verts=np.array([xyz[i] for i,k in rows]);return wr,upper,verts
# The UVs cover the same original 3D surface as the game-owned FPS hand atlas.
# Shared compact normals are also needed at source UV seams.
used=sorted(set(i for i,k in rows));wid={v:i for i,v in enumerate(used)}
out=bytearray(struct.pack('<HH',len(rows),len(tri)));out+=np.array(tri,'<u2').tobytes()+uv.astype('<u2').tobytes()+np.array([wid[v] for v,k in rows],'<u2').tobytes()+np.rint(np.array([t[i]*100 for i,k in rows])*32).astype('<i2').tobytes()
kinds=['loose','flex','clap','rod','wide','fruit','bar','strap','cane','chef']
for kind in kinds:
 wr,upper,v=pose(kind)
 out+=np.array([*wr,*upper],'<f4').tobytes()+np.rint(v*32).astype('<i2').tobytes()
(root/'assets/actors/hand-poses.js').write_text("// MakeHuman HM08 hand poses, CC0; generated by tools/bake-actor-hands.py.\nwindow.actorHandPoseBytes='"+base64.b64encode(out).decode()+"';\n")
print(len(rows),len(tri)//3,'triangles per hand, bytes packed:',len(out))
