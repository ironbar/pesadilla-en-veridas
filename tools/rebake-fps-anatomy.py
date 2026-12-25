"""Rebake the first-person meshes and motion correctives from the three original CC0 MakeHuman files and the established UV layout.
Requires NumPy and SciPy. See docs/first-person-art.md.
This tool only authors visual geometry; the game needs no Python.
"""
import argparse
from pathlib import Path
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("source",type=Path,help="Directory containing base.obj, default.mhskel and default_weights.mhw")
parser.add_argument("--out",type=Path,default=Path(__file__).resolve().parents[1],help="Game root or scratch output directory")
parser.add_argument("--reference",type=Path,help="Existing .bin whose unchanging UV layout the art maps use")
args=parser.parse_args();src=args.source;dst=args.out;dst.mkdir(parents=True,exist_ok=True)

import json,numpy as np
from collections import defaultdict
vs=[];vt=[];fs=[];grp='';
for line in open(src/'base.obj'):
 s=line.strip().split();
 if not s:continue
 if s[0]=='v':vs.append(list(map(float,s[1:4])))
 if s[0]=='vt':vt.append(list(map(float,s[1:3])))
 if s[0]=='g':grp=s[1]
 if s[0]=='f' and grp=='body':fs.append([[int(z)-1 for z in v.split('/')[:2]] for v in s[1:]])
vs=np.array(vs);vt=np.array(vt);w=json.load(open(src/'default_weights.mhw'))['weights'];s=json.load(open(src/'default.mhskel'));bones=s['bones'];joints={k:vs[i].mean(0) for k,i in s['joints'].items()};j=lambda k,tail=False:joints[bones[k+'.R']['tail' if tail else 'head']];ids=defaultdict(dict)
for b,entries in w.items():
 if b.endswith('.R') and any(v in b for v in ['finger','wrist','metacarpal','lowerarm','upperarm02']):
  for i,q in entries:ids[i][b[:-2]]=q
wrist=j('wrist');elbow=j('lowerarm01');ax=(elbow-wrist)/np.linalg.norm(elbow-wrist);t=(vs-wrist)@ax;keep={i for i in ids if sum(ids[i].values())>.98 and t[i]<2.31};faces=[f for f in fs if all(i in keep for i,uv in f)];used=sorted({i for f in faces for i,k in f});uvs=sorted({k for f in faces for i,k in f});print('poly',len(faces),'verts',len(used),'uv',vt[uvs].min(0),vt[uvs].max(0),len(vt));print('wrist',wrist,'elbow',elbow)

# Surface photography and the scan are independent of pose authoring. Keep
# the first (control-cage) UVs of the established rendering atlas, including its seams.
import struct
reference=(args.reference or (dst/'fps-anatomy.bin')).read_bytes();nv,ni=struct.unpack_from('<II',reference)
refuv=np.frombuffer(reference,'<u2',offset=8+2*ni,count=nv*2).reshape(-1,2)
seen={};uvMap={}
for face in faces:
 for i,k in face:
  key=(i,k)
  if key not in seen:seen[key]=len(seen);uvMap[k]=refuv[seen[key]]/65535.
import struct
from scipy.spatial.transform import Rotation

def norm(v):return v/max(1e-10,np.linalg.norm(v))
def basis(F,U,side):
 f=norm(np.array(F,dtype=float));u=norm(np.array(U)-f*np.dot(f,U));return np.column_stack((f,u,np.cross(f,u)*side))
mcp=np.array([j(f'finger{n}-1') for n in range(2,6)]);center=mcp.mean(0);source=basis(center-wrist,mcp[0]-mcp[-1],1)
def shortest(a,b):
 a=norm(a);b=norm(b);k=np.cross(a,b);n=np.linalg.norm(k);d=a@b
 if n<1e-8:return np.eye(3) if d>0 else Rotation.from_rotvec(norm(np.cross(a,[1,0,0]))*np.pi).as_matrix()
 return Rotation.from_rotvec(k/n*np.arctan2(n,d)).as_matrix()
# Deform the source cage and its joint pivots together. Rest-shape corrections
# recover the dorsal knuckle arc and thenar/hypothenar cushion; influence is
# smooth across the finger webs instead of adding lumps or disconnected knuckles.
oldJ={k:v.copy() for k,v in joints.items()};fsrc,usrc,nsrc=source.T
def sstep(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def shape(p):
 p=np.asarray(p);f=(p-wrist)@fsrc;u=(p-wrist)@usrc;n=(p-wrist)@nsrc
 g=lambda x,m,w:np.exp(-.5*((x-m)/w)**2)
 def o(a):return np.expand_dims(a,-1)
 # Compress the sideways fan near the root but keep the digital shafts in section.
 # The mobile ring/little metacarpals cup forward, not flat on one plane.
 cup=(.065*g(u,-.19,.15)+.102*g(u,-.33,.16))*sstep((f-.25)/.69)
 taper=.033*g(f,.62,.29)*g(u,.24,.135)*sstep((-n+.04)/.21)
 hump=(.026*g(f,.93,.12)*(g(u,.30,.080)+1.2*g(u,.071,.085)+g(u,-.112,.080)+.72*g(u,-.30,.068)))*sstep((n+.045)/.11)
 # The forearm keeps two unequal convex masses; no uniform radial noise.
 proximal=sstep((-f+.06)/.85)
 return p+o(-cup-taper+hump)*nsrc + o(-.13*u*sstep((f-.44)/.56))*usrc + o(.055*n*proximal)*nsrc
vs=shape(vs);joints={k:shape(v) for k,v in oldJ.items()};wrist=j('wrist');elbow=j('lowerarm01')
mcp=np.array([j(f'finger{n}-1') for n in range(2,6)]);center=mcp.mean(0);source=basis(center-wrist,mcp[0]-mcp[-1],1)
def qmul(a,b):
 return np.r_[a[3]*b[:3]+b[3]*a[:3]+np.cross(a[:3],b[:3]), a[3]*b[3]-np.dot(a[:3],b[:3])]
def dq_surface(transforms,M,trans):
 qs={}
 for b,(R,h,c) in transforms.items():
  rot=R@M.T;q=Rotation.from_matrix(rot).as_quat(); shift=c-rot@trans(h)
  qs[b]=(q,.5*qmul(np.r_[shift,0.],q))
 xyz={}
 for i in used:
  ws=ids[i]; ref=qs[max(ws,key=ws.get)][0];r=np.zeros(4);d=np.zeros(4)
  for b,a in ws.items():
   q,qd=qs[b];w=a*(-1 if q@ref<0 else 1);r+=w*q;d+=w*qd
  l=np.linalg.norm(r);r/=l;d/=l;d-=r*(r@d)
  xyz[i]=Rotation.from_quat(r).apply(trans(vs[i]))+2*qmul(d,np.r_[-r[:3],r[3]])[:3]
 return xyz
scale=.100
# Props use an abstract visual presentation grip. No changes to the props' simulation or controls.
def pose(kind,left):
 axisY=np.array([0,1,0]);side=-1 if left else 1
 if kind in ('axe','bat'):
  origin=np.array([.023,.047 if kind=='axe' else .044,-.010]);F=[-.32,.68,-.66];U=[-.63,.69,.55];rad=.024 if kind=='axe' else .022
 elif left and kind=='shotgun':origin=np.array([-.036,-.055,-.50]);F=[.34,.80,-.48];U=[.22,.31,.92];rad=.030
 elif left:origin=np.array([-.034,-.115,-.370]);F=[.69,.42,-.57];U=[.61,.62,.48];rad=.026
 else:origin=np.array([.028,-.094,-.090 if kind=='shotgun' else -.358]);F=[-.36,.68,-.65];U=[-.55,.74,.54];rad=.024
 M=basis(F,U,side)@source.T
 trans=lambda v: origin+scale*((v-center)@M.T)
 transforms={b:(M,j(b),trans(j(b))) for b in set(b for i in used for b in ids[i])}
 # Each finger inherits the preceding joint's orientation (including twist), and retains unscaled segment lengths.
 for fi in range(1,6):
  p=trans(j(f'finger{fi}-1')); mr=M.copy()
  if fi==1:
   if kind in ('axe','bat'):
    lift=.009 if kind=='bat' else .016
    goals=[[.033,origin[1]+.024+lift*.5,.038],[.006,origin[1]+.024+lift,.030],[-.010,origin[1]+.011+lift,.022]]
   elif left and kind=='shotgun':goals=[[-.018,-.077,-.445],[.004,-.074,-.457],[.015,-.069,-.481]]
   elif left:goals=[[-.040,-.086,-.333],[-.031,-.075,-.353],[-.020,-.080,-.379]]
   else:goals=[[.035,-.074,origin[2]+.051],[.006,-.066,origin[2]+.038],[-.016,-.075,origin[2]+.027]]
  elif left and kind=='shotgun':
   z=p[2];goals=[[-.040,-.024,z-.003],[-.021,-.003,z-.002],[.002,.000,z+.002]]
  else:
   z0=0 if kind in ('axe','bat') else origin[2]+.007
   sg=side;y=p[1];r=rad if not left else rad+.009
   if kind=='shotgun' and fi==2 and not left:
    goals=[[.030,y+.003,z0-.039],[.021,y+.003,z0-.056],[.004,y-.001,z0-.061]]
   else:goals=[[.000*sg,y+.002,z0-r-.004],[-(r-.003)*sg,y,z0-r*.72],[-(r+.001)*sg,y-.004,z0+.006]]
  # Four differently sized fingers spiral around the prop, not four
  # equal horizontal rings. Only the stored visual pose changes.
  if fi>1:
   d=fi-2;y0=p[1];goals=np.array(goals,dtype=float)
   if kind in ('axe','bat'):
    bend=np.array([[.009,.005,-.006],[.004,.003,-.003],[.001,-.002,.002],[-.002,.001,.005]])[d]
    if kind=='bat':bend=bend*np.array([.78,1.15,.85])+np.array([.001,0,-.001])*d
    goals[:,1]=y0+bend+.003*(d-1.)*np.array([.35,.8,1.])-np.array([.003,.009,.010])
    # Prominent middle joint; ring and little fingertips finish progressively
    # further around the handle. Keep contact within the grip's skin thickness.
    goals[:,0]+=np.array([[.003,-.001,-.002],[-.002,-.002,.001],[.002,.001,.002],[.004,.004,.004]])[d]
    goals[:,2]+=np.array([[-.001,.002,-.004],[-.003,0,.002],[.001,-.002,.006],[.002,.003,.008]])[d]
   elif left and kind=='shotgun':
    goals[:,1]+=np.array([[-.002,.005,.006],[.001,.002,.001],[.002,-.002,-.004],[.001,-.006,-.007]])[d]
    goals[:,2]+=np.array([-.002,0,.001])*d
   elif left or fi!=2 or kind=='pistol':
    goals[:,1]+=np.array([[.004,.003,-.003],[.002,.001,-.002],[0,-.001,.001],[-.002,.001,.004]])[d]
    goals[:,2]+=(d-1.3)*np.array([.001,-.001,.0025])
  for seg,goal in enumerate(goals,1):
   name=f'finger{fi}-{seg}';hh=j(name);tt=j(name,True);ori=mr@(tt-hh);dest=norm(np.array(goal)-p)
   mr=shortest(ori,dest)@mr;transforms[name]=(mr.copy(),hh,p.copy());p=p+dest*np.linalg.norm(tt-hh)*scale
 # Quaternion skinning keeps knuckle pads and wrist volume when bent.
 xyz=dq_surface(transforms,M,trans)
 # An art-only settle corrective: proximal links and webbing relax by a
 # few degrees while fingertips stay planted. Right and left are independent.
 relax={}
 for i,p0 in xyz.items():
  delta=np.zeros(3);ws=ids[i];total=sum(ws.values())
  for n in range(1,6):
   proximal=ws.get(f'finger{n}-1',0);middle=ws.get(f'finger{n}-2',0)
   if not (proximal or middle):continue
   R,h,c=transforms[f'finger{n}-1'];ax=norm(R@source[:,1])
   theta=[-.054,.045,.066,.059,.073][n-1]
   delta+=(proximal+.44*middle)/total*theta*np.cross(ax,p0-c)
  relax[i]=delta*min(1.,.0022/max(1e-8,np.linalg.norm(delta)))
 return xyz,trans(wrist),trans(elbow),relax

# Retain the author's topology. Split vertices only at UV seams; triangulate quads.
pairs={};rows=[];tri=[];origin_faces=[]
for face in faces:
 xs=[]
 for i,k in face:
  key=(i,k)
  if key not in pairs:pairs[key]=len(rows);rows.append(key)
  xs.append(pairs[key])
 # Face-varying duplicates keep UV seams; original mesh is sufficiently dense: ~3.6k triangles/hand.
 for j0 in range(1,len(xs)-1):tri.extend((xs[0],xs[j0],xs[j0+1]))
out=bytearray();out.extend(struct.pack('<II',len(rows),len(tri)));out.extend(np.array(tri,'<u2').tobytes());out.extend(np.array([[int(round(a*65535)) for a in uvMap[k]] for i,k in rows],'<u2').tobytes())
weights=np.array([np.clip(t[i]/.65,0,1) for i,k in rows]);weights=weights**2*(3-2*weights);out.extend(np.rint(weights*255).astype('u1').tobytes());
# Forearm fraction is independent of the displayed pose; this also provides the folded cuff placement.
fore=np.array([np.clip(t[i]/np.linalg.norm(elbow-wrist),0,1) for i,k in rows]);out.extend(np.rint(fore*255).astype('u1').tobytes());
# Soft pose-specific occlusion: integrate nearby oriented surface triangles.
# The shared photograph remains unshadowed; only tight folds and finger-to-palm contact darken.
from scipy.spatial import cKDTree
def ambient(verts,side):
 tris=np.array(tri).reshape(-1,3)
 if side:tris=tris[:,::-1]
 abc=verts[tris];cross=np.cross(abc[:,1]-abc[:,0],abc[:,2]-abc[:,0]);double=np.linalg.norm(cross,axis=1)
 faceN=cross/np.maximum(double[:,None],1e-10);nodes=abc.mean(axis=1)
 unique,iv=np.unique(np.round(verts,5),axis=0,return_inverse=True)
 normV=np.zeros_like(unique);areas=double/2
 for c in range(3):np.add.at(normV,iv[tris[:,c]],cross)
 normV/=np.maximum(np.linalg.norm(normV,axis=1)[:,None],1e-10)
 tree=cKDTree(nodes);cavity=[]
 for i,p in enumerate(unique):
  nb=tree.query_ball_point(p,.054);r=nodes[nb]-p;d=np.linalg.norm(r,axis=1)
  ray=r/np.maximum(d[:,None],1e-8)
  recv=np.maximum(0,(ray@normV[i])-.075);emit=np.maximum(0,-(ray*faceN[nb]).sum(axis=1))
  influence=recv*emit*areas[nb]*(1-(d/.054)**2)**2/(d**2+.000012)/np.pi
  cavity.append(1-np.exp(-2.*np.sum(influence)))
 return np.clip(np.round(np.array(cavity)[iv]*255),0,255).astype('u1')
correctives=[]
for kind,side in [('axe',0),('bat',0),('pistol',0),('pistol',1),('shotgun',0),('shotgun',1)]:
 coords,wr,el,motion=pose(kind,side);correctives.append(np.array([motion[i] for i,k in rows]));val=np.array([coords[i] for i,k in rows]);out.extend(np.array([wr,el],'<f4').tobytes());out.extend(np.rint(val*10000).astype('<i2').tobytes());occ=ambient(val,side);out.extend(occ.tobytes());print('ao',np.quantile(occ,[0,.3,.7,.95,1]));print(kind,side,'wrist',wr.round(3),'elbow',el.round(3),'range',val.min(0).round(2),val.max(0).round(2))
# Loop subdivision of the actual surface. Welded control vertices share geometric
# neighbors even when the UV has seams; only face-varying UVs are linearly split.
def subdivide(packed):
 from scipy.sparse import lil_matrix
 from collections import defaultdict
 unique=sorted(set(i for i,k in rows));wid={i:k for k,i in enumerate(unique)};geom_map=[wid[i] for i,k in rows]
 n=len(rows);m=len(tri);tris=np.array(tri).reshape(-1,3)
 neigh=[set() for i in unique];opposite=defaultdict(set)
 edge=lambda a,b:(a,b) if a<b else (b,a)
 for ai,bi,ci in tris:
  a,b,c=geom_map[ai],geom_map[bi],geom_map[ci]
  for x,y,z in [(a,b,c),(b,c,a),(c,a,b)]:
   neigh[x].add(y);neigh[y].add(x);opposite[edge(x,y)].add(z)
 ends=list(opposite);edges={e:len(unique)+i for i,e in enumerate(ends)}
 sm=lil_matrix((len(unique)+len(ends),len(unique)));bd=[[] for i in unique]
 for (a,b),jj in edges.items():
  op=list(opposite[(a,b)])
  if len(op)==2:
   sm[jj,a]=sm[jj,b]=.375;sm[jj,op[0]]=sm[jj,op[1]]=.125
  else:
   sm[jj,a]=sm[jj,b]=.5;bd[a].append(b);bd[b].append(a)
 for i,nn in enumerate(neigh):
  if len(bd[i])==2:
   sm[i,i]=.75
   for j in bd[i]:sm[i,j]=.125
  else:
   beta=.1875 if len(nn)==3 else 3/(8*len(nn));sm[i,i]=1-beta*len(nn)
   for j in nn:sm[i,j]=beta
 sm=sm.tocsr();first=np.zeros(len(unique),dtype=int)
 for i,gi in enumerate(geom_map):first[gi]=i
 render_edges={};rx=[];allgeom=geom_map[:];outidx=[]
 def mid(a,b):
  k=edge(a,b)
  if k not in render_edges:
   render_edges[k]=len(allgeom);allgeom.append(edges[edge(geom_map[a],geom_map[b])]);rx.append(k)
  return render_edges[k]
 for a,b,c in tris:
  ab,bc,ca=mid(a,b),mid(b,c),mid(c,a);outidx.extend([a,ab,ca,b,bc,ab,c,ca,bc,ab,bc,ca])
 allgeom=np.array(allgeom);rx=np.array(rx)
 def smooth(values):return (sm@values[first])[allgeom]
 cursor=8+2*m
 uv=np.frombuffer(packed,'<u2',n*2,cursor).reshape(-1,2).astype(float);cursor+=n*4
 uv=np.concatenate((uv,uv[rx].mean(axis=1)))
 result=bytearray(struct.pack('<II',len(allgeom),len(outidx))+np.array(outidx,'<u2').tobytes()+np.rint(uv).astype('<u2').tobytes())
 for k in range(2):
  result.extend(np.rint(smooth(np.frombuffer(packed,'u1',n,cursor))).astype('u1').tobytes());cursor+=n
 for k in range(6):
  result.extend(packed[cursor:cursor+24]);cursor+=24
  pos=np.frombuffer(packed,'<i2',n*3,cursor).reshape(-1,3);cursor+=6*n
  result.extend(np.rint(smooth(pos)).astype('<i2').tobytes())
  result.extend(np.rint(smooth(np.frombuffer(packed,'u1',n,cursor))).astype('u1').tobytes());cursor+=n
 asset=b''.join(np.clip(np.rint(smooth(field)/.000025),-127,127).astype('i1').tobytes() for field in correctives)
 (dst/'fps-hand-settle.bin').write_bytes(asset)
 assert cursor==len(packed);print('subdivided',len(allgeom),len(outidx)//3,len(result));return result
out=subdivide(out)
open(dst/'fps-anatomy.bin','wb').write(out); print('wrote',len(rows),len(tri)//3,len(out))
