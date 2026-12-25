"""Rebake the first-person meshes + skin from the four original CC0 MakeHuman files.
Requires numpy, scipy and Pillow with WebP support. See docs/first-person-art.md.
This tool only authors static visual geometry and textures; the game needs no Python.
"""
import argparse
from pathlib import Path
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("source",type=Path,help="Directory containing base.obj, default.mhskel, default_weights.mhw and young_lightskinned_male_diffuse.png")
parser.add_argument("--out",type=Path,default=Path(__file__).resolve().parents[1],help="Game root or scratch output directory")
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

from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import label,find_objects,binary_dilation,distance_transform_edt,gaussian_filter
im=Image.open(src/'young_lightskinned_male_diffuse.png').convert('RGB'); n=im.width; m=Image.new('1',im.size);d=ImageDraw.Draw(m)
for face in faces:d.polygon([(vt[k,0]*n,(1-vt[k,1])*n) for _,k in face],fill=1)
inside=np.array(m);labels,ct=label(binary_dilation(inside,iterations=6));boxes=find_objects(labels)
atlas=Image.new('RGB',(768,512),(164,116,94));uvMap={};xoff=0
for i,b in enumerate(boxes):
 y0,y1=b[0].start,b[0].stop;x0,x1=b[1].start,b[1].stop; length=x1-x0;mask=inside[b] & (labels[b]==i+1)
 # Copy only the employed arm UV island, with a colour-padded border for mipmaps.
 yy,xx=distance_transform_edt(~mask,return_distances=False,return_indices=True);pixels=np.array(im)[b][yy,xx];atlas.paste(Image.fromarray(pixels),(xoff,0));
 for k in uvs:
  x,y=vt[k,0]*n,(1-vt[k,1])*n
  if x0<=x<x1 and y0<=y<y1:uvMap[k]=((xoff+x-x0)/768,1-(y-y0)/512)
 xoff+=length+12
assert len(uvMap)==len(uvs)
# Recover restrained high-frequency skin and nail relief. The map contains no invented pores.
rgb=np.asarray(atlas,dtype=float);lum=rgb@np.array([.299,.587,.114])
high=lum-gaussian_filter(lum,1.3);broad=lum-gaussian_filter(lum,5.)
enhanced=np.clip(rgb+(.75*high+.18*broad)[...,None],0,255).astype('u1')
Image.fromarray(enhanced).save(dst/'fps-dermis.webp',quality=93,method=6)
h=np.clip(127.5+3.*high+1.5*broad,0,255).astype('u1')
# The lighter, less saturated nail islands in the authored albedo receive
# less surface roughness than warm skin. Red is relief, green is roughness.
pale=np.clip((rgb[:,:,0]-205)/32,0,1)*np.clip((77-(rgb[:,:,0]-rgb[:,:,2]))/35,0,1)
rough=np.clip(225-78*pale+1.5*high,136,246).astype('u1')
Image.fromarray(np.stack((h,rough,h),axis=-1)).save(dst/'fps-dermis-relief.webp',quality=92,method=6)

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
scale=.100
# Props use an abstract visual presentation grip. No changes to the props' simulation or controls.
def pose(kind,left):
 axisY=np.array([0,1,0]);side=-1 if left else 1
 if kind in ('axe','bat'):
  origin=np.array([.026,.061 if kind=='axe' else .052,-.007]);F=[-.42,.08,-.92];U=axisY;rad=.023 if kind=='axe' else .021
 elif left and kind=='shotgun':origin=np.array([-.031,-.055,-.510]);F=[.31,.92,-.18];U=[0,0,-1];rad=.030
 elif left:origin=np.array([-.033,-.107,-.396]);F=[.37,.07,-.94];U=axisY;rad=.026
 else:origin=np.array([.024,-.105,-.099 if kind=='shotgun' else -.375]);F=[-.33,.26,-.92];U=axisY;rad=.022
 M=basis(F,U,side)@source.T
 trans=lambda v: origin+scale*((v-center)@M.T)
 transforms={b:(M,j(b),trans(j(b))) for b in set(b for i in used for b in ids[i])}
 # Each finger inherits the preceding joint's orientation (including twist), and retains unscaled segment lengths.
 for fi in range(1,6):
  p=trans(j(f'finger{fi}-1')); mr=M.copy()
  if fi==1:
   if kind in ('axe','bat'):
    lift=.009 if kind=='bat' else .016
    goals=[[.033,origin[1]+.024+lift*.5,.038],[.006,origin[1]+.024+lift,.030],[-.015,origin[1]+.012+lift,.024]]
   elif left and kind=='shotgun':goals=[[-.013,-.086,-.469],[.009,-.076,-.484],[.024,-.062,-.494]]
   elif left:goals=[[-.047,-.075,-.342],[-.049,-.065,-.377],[-.035,-.068,-.395]]
   else:goals=[[.035,-.074,origin[2]+.051],[.006,-.066,origin[2]+.038],[-.016,-.075,origin[2]+.027]]
  elif left and kind=='shotgun':
   z=p[2];goals=[[-.034,-.024,z-.003],[-.019,-.009,z-.002],[-.001,-.012,z+.002]]
  else:
   z0=0 if kind in ('axe','bat') else origin[2]+.007
   sg=side;y=p[1];r=rad if not left else rad+.009
   if kind not in ('axe','bat') and fi==2 and not left:
    goals=[[.030,y+.003,z0-.039],[.021,y+.003,z0-.056],[.004,y-.001,z0-.061]]
   else:goals=[[.000*sg,y+.002,z0-r-.004],[-(r-.003)*sg,y,z0-r*.72],[-(r+.001)*sg,y-.004,z0+.006]]
  # Four differently sized fingers spiral around the prop, not four
  # equal horizontal rings. Only the stored visual pose changes.
  if fi>1:
   d=fi-2;y0=p[1];goals=np.array(goals,dtype=float)
   if kind in ('axe','bat'):
    bend=np.array([[.009,.005,-.006],[.004,.003,-.003],[.001,-.002,.002],[-.002,.001,.005]])[d]
    if kind=='bat':bend=bend*np.array([.78,1.15,.85])+np.array([.001,0,-.001])*d
    goals[:,1]=y0+bend
    # Prominent middle joint; ring and little fingertips finish progressively
    # further around the handle. Keep contact within the grip's skin thickness.
    goals[:,0]+=np.array([[.003,-.001,-.002],[-.002,-.002,.001],[.002,.001,.002],[.004,.004,.004]])[d]
    goals[:,2]+=np.array([[-.001,.002,-.004],[-.003,0,.002],[.001,-.002,.006],[.002,.003,.008]])[d]
   elif left and kind=='shotgun':
    goals[:,1]+=np.array([[-.002,.005,.006],[.001,.002,.001],[.002,-.002,-.004],[.001,-.006,-.007]])[d]
    goals[:,2]+=np.array([-.002,0,.001])*d
   elif left or fi!=2:
    goals[:,1]+=np.array([[.004,.003,-.003],[.002,.001,-.002],[0,-.001,.001],[-.002,.001,.004]])[d]
    goals[:,2]+=(d-1.3)*np.array([.001,-.001,.0025])
  for seg,goal in enumerate(goals,1):
   name=f'finger{fi}-{seg}';hh=j(name);tt=j(name,True);ori=mr@(tt-hh);dest=norm(np.array(goal)-p)
   mr=shortest(ori,dest)@mr;transforms[name]=(mr.copy(),hh,p.copy());p=p+dest*np.linalg.norm(tt-hh)*scale
 # Linear blend skinning in the author's anatomical weights.
 xyz={}
 for i in used:
  res=np.zeros(3);ws=ids[i];tot=sum(ws.values());
  for b,a in ws.items():
   R,h,c=transforms[b];res+=a*(c+(R@(vs[i]-h))*scale)/tot
  xyz[i]=res
 return xyz,trans(wrist),trans(elbow)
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
for kind,side in [('axe',0),('bat',0),('pistol',0),('pistol',1),('shotgun',0),('shotgun',1)]:
 coords,wr,el=pose(kind,side);val=np.array([coords[i] for i,k in rows]);out.extend(np.array([wr,el],'<f4').tobytes());out.extend(np.rint(val*10000).astype('<i2').tobytes());occ=ambient(val,side);out.extend(occ.tobytes());print('ao',np.quantile(occ,[0,.3,.7,.95,1]));print(kind,side,'wrist',wr.round(3),'elbow',el.round(3),'range',val.min(0).round(2),val.max(0).round(2))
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
 assert cursor==len(packed);print('subdivided',len(allgeom),len(outidx)//3,len(result));return result
out=subdivide(out)
open(dst/'fps-anatomy.bin','wb').write(out); print('wrote',len(rows),len(tri)//3,len(out))
