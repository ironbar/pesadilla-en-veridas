from pathlib import Path
from collections import defaultdict
import numpy as np,struct,json
from scipy import ndimage as nd
from PIL import Image,ImageDraw
"""Bake the v70 hand materials offline from directly downloadable licensed sources.
See docs/hand-skin-sources.md for input names, licenses and SHA256 hashes.
Outputs sRGB albedo, linear R: height / G: roughness / B: nail mask, and an
optional linear OpenGL tangent-space normal map. Requires numpy/scipy/Pillow.
Only skin art is produced. No audio, simulation, game rules or network calls.
"""
import argparse,tempfile
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument("--sources",type=Path,required=True);ap.add_argument("--v69",type=Path,required=True,help="v69 checkout/input folder containing fps-anatomy.bin and the v69 fps-dermis*.webp");ap.add_argument("--out",type=Path,required=True);args=ap.parse_args()
src=s=args.sources;repo=args.v69;tmp=tempfile.TemporaryDirectory();dst=o=Path(tmp.name);out=args.out;out.mkdir(parents=True,exist_ok=True)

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

pairs={}; rows=[]; facesT=[]
for face in faces:
 xs=[]
 for row in face:
  k=tuple(row)
  if k not in pairs:pairs[k]=len(rows);rows.append(k)
  xs.append(pairs[k])
 for i in range(1,len(xs)-1):facesT.append((xs[0],xs[i],xs[i+1]))
data=(repo/'fps-anatomy.bin').read_bytes();nv,ni=struct.unpack('<II',data[:8]); uv=np.frombuffer(data,'<u2',len(rows)*2,offset=8+2*ni).reshape(-1,2)/65535
V=vs[[k[0] for k in rows]]; T=np.array(facesT)
def norm(x):return x/np.linalg.norm(x)
J=np.array([[j(f'finger{n}-{k}') for k in (1,2,3)]+[j(f'finger{n}-3',True)] for n in range(1,6)])
F=norm(J[1:,0].mean(0)-wrist);L=norm(J[1,0]-J[4,0]);L=norm(L-F*np.dot(F,L));N=np.cross(F,L);basis=np.stack([L,F,N]);Vmm=(V-wrist)@basis.T*100;Jmm=(J-wrist)@basis.T*100
print('n,uv',nv,ni,'Jmm',np.round(Jmm));print('range',Vmm.min(0),Vmm.max(0))
np.savez(dst/'rest.npz',p=Vmm,j=Jmm,uv=uv,tri=T)
scan=src/'Hand.ply'
raw=scan.read_bytes(); idx=raw.index(b'end_header')+len(b'end_header');idx+=2 if raw[idx:idx+2]==b'\r\n' else 1
q=np.frombuffer(raw,'<f4',400002*3,idx).reshape(-1,3)
sidx=np.linalg.eigh(np.cov(q.T))[1][:,::-1]
# Eigensolver vectors are sign-ambiguous across LAPACK backends. Fix anatomical
# axes in the original scanner coordinate frame so left/palmar are reproducible.
sidx*=np.sign([-sidx[1,0],-sidx[0,1],sidx[2,2]])
P=(q-q.mean(0))@sidx
print('scan',P.min(0),P.max(0),sidx)
np.savez(dst/'scan-frame.npz',v=P,bas=sidx)
def plot(v,path,N=3,scale=3,extra=None):
 mins=v[:,:2].min(0);maxs=v[:,:2].max(0);wh=(np.ceil((maxs-mins)*scale).astype(int)+20).tolist(); sheet=Image.new('RGB',(wh[0]*2,wh[1]));pr=[]
 for s in (-1,1):
  xy=np.rint((v[:,:2]-mins)*scale+10).astype(int); xy[:,1]=wh[1]-1-xy[:,1];xx,yy=xy.T
  h=np.ones((wh[1],wh[0]))*-1e4;np.maximum.at(h,(yy,xx),v[:,2]*s)
  m=h>-1e4;h=nd.maximum_filter(h,3);m=h>-1e4;ind=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);h=h[tuple(ind)];h=nd.gaussian_filter(h,1.)
  dy,dx=np.gradient(h);nrm=np.stack([-dx*scale,-dy*scale, np.ones_like(h)],-1);nrm/=np.linalg.norm(nrm,axis=2,keepdims=True)
  c=np.clip((.46+.47*(nrm@np.array([-.45,-.5,.75])))*m+.15*(~m),0,1);im=Image.fromarray(np.uint8(c*255)).convert('RGB');dr=ImageDraw.Draw(im)
  if extra is not None:
   for n,f in enumerate(extra):
    for k,jc in enumerate(f):
     x,y=(jc[:2]-mins)*scale+10;y=wh[1]-1-y;dr.ellipse((x-2,y-2,x+2,y+2),fill='red');dr.text((x+1,y),f'{n+1}.{k}',fill='cyan')
  sheet.paste(im,(0 if s<0 else wh[0],0));pr.append((h,m))
 sheet.save(path);return mins,wh,pr
plot(Vmm,dst/'rest.jpg',extra=Jmm)
sm,wh,projs=plot(P,dst/'scan.jpg',scale=3)
np.savez(dst/'scan-depth.npz',mn=sm,wh=wh,hn=projs[0][0],hp=projs[1][0],mnmask=projs[0][1],mpmask=projs[1][1])

from PIL import Image,ImageOps,ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import Delaunay

s=src
d=np.load(o/'rest.npz');V,J,uv,T=[d[k] for k in ('p','j','uv','tri')]
# Original matrix has negative det, so cross in this coordinate frame needs reversal.
nr=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);norms=np.zeros_like(V)
for i in range(3):np.add.at(norms,T[:,i],-nr)
# Weld normals across UV seams.
uq,iv=np.unique(np.round(V,4),axis=0,return_inverse=True);wn=np.zeros_like(uq);np.add.at(wn,iv,norms);norms=wn[iv];norms/=np.maximum(1e-8,np.linalg.norm(norms,axis=1)[:,None])
def raster(xy,values,w,h):
 dest=np.full((h,w,values.shape[-1]),np.nan,np.float32)
 for A,B,C in T:
  X,Y,Z=xy[[A,B,C]];lo=np.maximum(0,np.ceil(np.minimum.reduce([X,Y,Z])).astype(int));hi=np.minimum([w-1,h-1],np.floor(np.maximum.reduce([X,Y,Z])).astype(int))
  if (hi<lo).any():continue
  t1=Y-X;t2=Z-X;de=t1[0]*t2[1]-t1[1]*t2[0]
  if abs(de)<1.e-7:continue
  yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];dx=xx-X[0];dy=yy-X[1];b=(dx*t2[1]-dy*t2[0])/de;c=(dy*t1[0]-dx*t1[1])/de;a=1-b-c;test=(a>=-1.e-7)&(b>=-1.e-7)&(c>=-1.e-7)
  dest[yy[test],xx[test]]=a[test,None]*values[A]+b[test,None]*values[B]+c[test,None]*values[C]
 return dest
W,H=1536,1024
uvp=uv*[W,-H]+[-.5,H-.5];a=raster(uvp,np.concatenate((V,norms),1),W,H); inside=np.isfinite(a[...,0]);XYZ=a[inside,:3];NI=a[inside,3:];NI/=np.maximum(1e-8,np.linalg.norm(NI,axis=1)[:,None]);x,y,z=XYZ.T
def sstep(lo,hi,t):
 q=np.clip((t-lo)/(hi-lo),0,1);return q*q*(3-2*q)
def output(A,fill=0):
 dest=np.full((H,W)+A.shape[1:],fill,dtype=A.dtype);dest[inside]=A;return dest
# Anatomical correspondence, not view-frame or shader decals: vertices sample once in rest coordinates.
# Thumb; index; middle; ring; little. Each has MCP, PIP, DIP, tip, or CMC, MCP, IP, tip for thumb.
DOR=np.array([[[179,382],[243,366],[302,335],[347,309]],[[233,289],[270,222],[288,169],[306,121]],[[169,291],[195,191],[211,119],[220,52]],[[113,293],[134,201],[145,128],[150,59]],[[73,301],[60,226],[48,171],[47,122]]],float)
PAL=np.array([[[212,385],[277,316],[294,263],[312,211]],[[211,245],[211,176],[212,113],[210,59]],[[163,245],[148,177],[141,104],[134,47]],[[116,255],[107,190],[101,147],[91,89]],[[75,280],[58,235],[43,194],[32,157]]],float)
# Second dorsal, less mature hand and longer visible forearm. These photographs are two distinct subjects (both CC0).
DOR2=np.array([[[205,413],[304,381],[342,346],[375,299]],[[233,313],[257,207],[273,160],[287,95]],[[176,308],[195,194],[205,132],[216,62]],[[124,311],[149,195],[157,142],[165,79]],[[83,313],[95,233],[97,181],[98,125]]],float)
dex2=np.array([[131,441],[71,409],[191,456],[75,369],[200,389],[80,328],[234,338],[147,366],[102,477],[39,449],[165,489],[-64,730],[-115,688],[9,774]],float)
d2sil=[(0,511),(0,489),(57,427),(72,409),(69,374),(76,267),(80,204),(86,160),(89,132),(94,127),(103,126),(111,135),(115,171),(114,208),(118,245),(124,245),(137,169),(149,99),(151,86),(159,79),(168,78),(175,82),(179,96),(168,236),(177,212),(187,135),(199,78),(202,66),(211,60),(218,60),(226,67),(229,79),(217,240),(223,240),(243,177),(268,108),(277,94),(287,91),(298,96),(300,112),(273,236),(265,275),(262,311),(269,340),(281,361),(300,353),(328,319),(351,298),(367,293),(378,294),(376,305),(370,322),(367,340),(364,358),(353,374),(327,399),(310,418),(290,429),(263,439),(226,465),(210,484),(203,512)]
# Scan raw projected pixel coordinates on the 569x461 sheet half shown in scan.jpg.
SCA=np.array([[[479,278],[413,176],[374,90],[355,22]],[[315,226],[191,197],[120,178],[61,169]],[[298,285],[152,266],[78,253],[21,249]],[[297,344],[168,345],[98,342],[45,340]],[[302,402],[214,418],[160,428],[114,433]]],float)
extras=np.array([[0,0],[-24,0],[24,0],[-27,34],[26,33],[-36,64],[37,68],[0,45],[0,-30],[-31,-30],[27,-30],[0,-210],[-45,-210],[45,-210]],float)
dextra=np.array([[128,423],[63,407],[179,438],[74,366],[194,385],[72,319],[224,324],[144,355],[96,468],[41,438],[149,472],[-54,665],[-120,620],[20,730]],float)
pextra=np.array([[184,425],[134,423],[229,417],[102,366],[239,365],[76,310],[236,314],[165,341],[185,470],[128,467],[232,470],[185,715],[100,715],[272,715]],float)
sextra=np.array([[514,335],[509,405],[516,265],[421,402],[430,265],[332,400],[349,216],[409,326],[585,340],[584,415],[593,254],[1140,347],[1130,496],[1150,195]],float)
def lms(desttab,dextra):
 # Lateral constraints avoid mapping a bent pinkie onto the neighboring finger.
 # Working widths intentionally project the central visible ~75% of each phalanx to avoid mattes on grazing side walls.
 AA=[];BB=[]
 for f in range(5):
  for k in range(4):
   a=J[f,k,:2];b=desttab[f,k];AA.append(a);BB.append(b)
   if k==3:continue
   j0=J[f,min(k+1,3),:2]-J[f,max(k-1,0),:2];p=desttab[f,min(k+1,3)]-desttab[f,max(k-1,0)]
   sgn=np.sign(np.linalg.det(np.stack([J[4,0,:2]-J[1,0,:2],J[2,3,:2]-J[2,0,:2]]))/np.linalg.det(np.stack([desttab[4,0]-desttab[1,0],desttab[2,3]-desttab[2,0]])))
   o1=np.array([-j0[1],j0[0]])/np.linalg.norm(j0);o2=np.array([-p[1],p[0]])/np.linalg.norm(p)*sgn
   rad=([11,10,8.5],[10.5,8,7.5],[10,9,7.3],[9.2,8,7.1],[8.2,6.8,6.2])[f][k]
   # Mouse-marked joint consistency, exact centroids and lateral interior sampling
   scale=1.98 if desttab is SCA else 1.53
   for sign in (-1,1):
    AA.append(a+o1*rad*sign);BB.append(b+o2*rad*scale*sign)
 A=np.vstack([AA,extras]);B=np.vstack([BB,dextra]);tri=Delaunay(A);interp=LinearNDInterpolator(tri,B)
 # Reference-to-rig correspondence is gently C1-smoothed on the physical hand; this avoids triangular kinks in photographed wrinkles.
 gy,gx=np.mgrid[-235:180.6:.6,-52:80.6:.6];gr=interp(np.stack([gx,gy],axis=-1));gm=np.isfinite(gr[:,:,0]);nearest=nd.distance_transform_edt(~gm,return_distances=False,return_indices=True)
 gridxy=[(XYZ[:,1]+235)/.6,(XYZ[:,0]+52)/.6]
 out=np.stack([nd.map_coordinates(nd.gaussian_filter(gr[tuple(nearest)][:,:,i],2.65),gridxy,order=1,mode='nearest') for i in range(2)],1)
 inv=nd.map_coordinates(gm.astype(float),gridxy,order=1,mode='nearest')<.10
 return out,(~inv).astype(float)
dr,db=lms(DOR,dextra);d2,d2b=lms(DOR2,dex2);pa,pb=lms(PAL,pextra);sc,sb=lms(SCA,sextra)
# Polygonal crop from reference photograph; avoids both colored background and luminous fringes at webbing.
dsil=[(14,490),(22,461),(51,412),(55,317),(59,278),(38,177),(31,129),(41,120),(54,121),(61,142),(88,240),(96,258),(110,243),(130,85),(137,62),(150,57),(162,62),(169,81),(155,231),(163,224),(193,85),(204,57),(217,49),(231,55),(241,72),(212,258),(224,239),(284,133),(297,120),(310,119),(321,134),(313,154),(249,313),(244,351),(261,348),(302,315),(332,304),(347,306),(349,314),(331,330),(297,368),(272,395),(239,416),(173,461),(135,494),(118,512),(0,512)]
psil=[(116,511),(120,444),(96,400),(68,316),(43,253),(17,190),(17,163),(29,148),(39,152),(53,181),(84,234),(104,254),(106,236),(78,111),(79,91),(91,80),(102,83),(110,97),(133,201),(143,220),(133,146),(118,61),(118,45),(128,35),(140,34),(150,44),(157,73),(177,207),(189,215),(193,209),(193,81),(196,56),(207,49),(222,53),(226,67),(226,216),(242,266),(260,282),(277,272),(290,230),(296,211),(310,201),(321,200),(328,212),(326,235),(314,285),(311,323),(298,347),(274,377),(243,408),(237,446),(245,511)]
def sample(im,xy,order=1):
 return (nd.map_coordinates(im,[xy[:,1],xy[:,0]],order=order,mode='nearest') if im.ndim==2 else np.stack([nd.map_coordinates(im[:,:,c],[xy[:,1],xy[:,0]],order=order,mode='nearest') for c in range(im.shape[-1])],1))
def photographic(who,xy,poly):
 im=ImageOps.exif_transpose(Image.open(s/who)).convert('RGB');im=im.resize((1152,1536),Image.Resampling.LANCZOS);img=np.array(im,dtype='float32')
 m=Image.new('L',im.size);dd=ImageDraw.Draw(m);dd.polygon([tuple(np.array(p)*3) for p in poly],fill=255);ms=np.asarray(m)>0
 # Uniform white balance then remove only very broad lighting (not palmar/knuckle color). Preserve photo chroma and anatomical variation.
 mser=nd.binary_erosion(ms,iterations=12);idx=nd.distance_transform_edt(~mser,return_distances=False,return_indices=True);img=img[tuple(idx)]
 lum=img@np.array([.299,.587,.114]);small=Image.fromarray(np.float32(lum)).resize((144,192),Image.Resampling.BOX);br=nd.gaussian_filter(np.asarray(small),4.);broad=np.array(Image.fromarray(br).resize(im.size,Image.Resampling.BILINEAR))
 return sample(img,xy*3),sample(broad,xy*3),sample(nd.distance_transform_edt(ms).astype('f4'),xy*3)/3
ci,cl,cm=photographic('dorsal-main.jpg',dr,dsil);c2,c2l,c2m=photographic('dorsal-forearm.jpg',d2,d2sil);pi,pl,pm=photographic('palm.jpg',pa,psil)
base0=Image.open(repo/'fps-dermis.webp').convert('RGB').resize((W,H),Image.Resampling.BICUBIC);base=np.array(base0,dtype='float32')[inside];rel0=np.array(Image.open(repo/'fps-dermis-relief.webp').convert('RGB').resize((W,H),Image.Resampling.BICUBIC),dtype='float32')[inside]
def photo_color(col,broad,anchor,target):
 ref=np.array(anchor);sd=.82;adjusted=col - (broad-np.dot(ref,[.299,.587,.114]))[:,None]*sd
 return np.clip(adjusted+(np.array(target)-ref),25,250)
# Actual colors remain local; center-photo white balance is neutralized to share skin tone across both photographs.
skin_d=photo_color(ci,cl,[183,142,121],[191,143,122]);skin_p=photo_color(pi,pl,[142,112,89],[205,155,134])
fd=sstep(-.30,.78,NI[:,2])*sstep(0,4.0,cm)*db*sstep(-82,-18,y)
# Split fingers on all three source hands are not equally splayed. In the web spaces alone,
# fade toward the registered rest albedo rather than stretching contact shadows from neighboring digits onto the web.
webU=np.exp(-.5*((x+23+.115*(y-100))/6.)**2-.5*((y-100)/19.)**2)
webR=np.exp(-.5*((x+4+.10*(y-100))/5.)**2-.5*((y-96)/16.)**2)
webThumb=np.exp(-.5*((x-48)/9.)**2-.5*((y-53)/16.)**2)
fd*=1-.61*np.maximum(webU,.74*webThumb)
f2=sstep(-.30,.78,NI[:,2])*sstep(0,4,c2m)*d2b*sstep(-115,-22,y)
# Direction-dependent local texture, not prebaked lighting. The lighter second dorsal crossfades into the naked forearm.
col2=photo_color(c2,c2l,[208,187,172],[192,145,124]); f2*=.65-.38*sstep(-20,75,y)
fp=sstep(-.30,.78,-NI[:,2])*sstep(0,4.0,pm)*pb*sstep(-58,-12,y)
fp*=1-.92*np.maximum(webU,.59*webR)
# Avoid anatomical wrong-side ghosting; grazing surfaces retain baseline color, especially nail sidewalls.
A=base*(1-(fd+fp)[:,None])+skin_d*fd[:,None]+skin_p*fp[:,None];A=A*(1-f2[:,None])+col2*f2[:,None]
# Relief in *millimetres* from depth departures around 0.9–4.2 mm and 4.2–12 mm: scan geometry, never color-as-normal.
scan=np.load(o/'scan-depth.npz');hp=scan['hp'];hn=scan['hn'];dist=nd.distance_transform_edt(scan['mpmask']);margin=sstep(0,10,sample(dist,sc))*sb*sstep(-3,12,y)
def filtered(depth):
 return nd.gaussian_filter(depth,.7)-nd.gaussian_filter(depth,6), nd.gaussian_filter(depth,6)-nd.gaussian_filter(depth,19)
dn,dm=filtered(hn);pn,pmid=filtered(hp)
# scan colorless: use its morphological features; photo provides color locally, not invented scan albedo.
sgd=sstep(-.2,.65,NI[:,2])*margin;sgp=sstep(-.2,.65,-NI[:,2])*margin
hi=sgd*(sample(dn,sc)*.9+sample(dm,sc)*.36)+sgp*(sample(pn,sc)*.9+sample(pmid,sc)*.36)
# Existing micro relief preserved outside hand; green roughness varies with nail bed, hairs & keratin in albedo.
photoLum=A@np.array([.299,.587,.114]); rough=np.clip(216+.14*(162-photoLum),178,239)
# nail regions from carefully registered photo: glossy only on explicitly located nail plates; hand ridges are not glossy.
nails=np.array([[332,313,10,5],[303,132,11,8],[220,66,13,9],[151,79,13,9],[46,137,9,7]],float)
nsel=0*hi
for xx,yy,rx,ry in nails:nsel=np.maximum(nsel,np.clip((1-((dr[:,0]-xx)/rx)**2-((dr[:,1]-yy)/ry)**2)*1.8,0,1))
rough-=58*nsel*fd
 # Highpass from the actual second forearm photograph beyond the short edge of either source image.
 # Reuse one ~24 x 32 mm interior patch, excluding clothing/background; rotated mirrored boundaries give gradual transitions instead of a stamped decal.
arm=ImageOps.exif_transpose(Image.open(s/'dorsal-forearm.jpg')).convert('RGB');arm=np.asarray(arm.resize((1152,1536),Image.Resampling.LANCZOS),float)[1371:1503,285:411];llum=arm@np.array([.299,.587,.114]);armDetail=nd.gaussian_filter(llum,.55)-nd.gaussian_filter(llum,9)
triplanar=np.column_stack([x*2.85+.22*z,y*3.15+.31*z])
def mirror(v,m):
 return (m-1)-np.abs((v%(2*(m-1)))-(m-1))
tile=sample(armDetail,np.stack([mirror(triplanar[:,0],arm.shape[1]),mirror(triplanar[:,1],arm.shape[0])],axis=1));armWeight=(1-sstep(-86,-15,y))*(.50+.33*sstep(-.5,.7,NI[:,2]));A+=tile[:,None]*armWeight[:,None]*.72
# Taper correction from warm reference wrist to the previous unedited farther forearm.
A=np.clip(A,0,255)
gr=np.clip(127.5+hi*78+(.20*(rel0[:,0]-127.5)),5,250)
A=np.uint8(np.clip(A,0,255));B=np.uint8(np.clip(np.stack([gr,rough,255*nsel*fd],axis=-1),0,255))
# Nearest UV dilation is bounded; never let islands grow across black atlas separations.
dist,idx=nd.distance_transform_edt(~inside,return_indices=True); ID=tuple(idx)
def save(at,name,base,gray=False):
 im=output(at)[ID];orig=np.array(base);m=dist<15
 if im.ndim==3:fin=np.where(m[...,None],im,orig)
 else:fin=np.where(m,im,orig)
 Image.fromarray(fin).save(out/name,quality=92,method=6)
save(A,'fps-dermis.webp',base0)
save(B,'fps-dermis-relief.webp',Image.new('RGB',(W,H),(128,220,0)))
# Convert the metric registered height field to tangent-space OpenGL (+V up), accounting for nonuniform UV island scale and shear.
# Do not differentiate across island boundaries. Base UV seam dilation is applied only after derivatives.
from scipy.ndimage import distance_transform_edt
pos=output(XYZ.astype('f4'))[ID];hh=output(hi.astype('f4'))[ID]
hu=np.gradient(hh,axis=1);hv=-np.gradient(hh,axis=0);pu=np.gradient(pos,axis=1);pv=-np.gradient(pos,axis=0)
length=lambda v: np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1.e-7)
tg=pu/length(pu);pvAlong=(pv*tg).sum(-1);pvOrtho=pv-tg*pvAlong[...,None];a=hu/length(pu)[...,0];b=(hv-pvAlong*a)/length(pvOrtho)[...,0]
guard=nd.distance_transform_edt(inside);valid=sstep(.9,4,guard)*(length(pu)[...,0]<2)*(length(pv)[...,0]<2)
normal=np.stack([-np.clip(a,-.52,.52)*valid,-np.clip(b,-.52,.52)*valid,np.ones_like(hh)],axis=2);normal/=length(normal);rgb=np.uint8(np.clip(np.round(normal*127.5+127.5),0,255))
save(rgb[inside],'fps-hand-normal.webp',Image.new('RGB',(W,H),(128,128,255)))
np.savez(o/'audit.npz',norm=NI[::30],sample_scan_fraction=np.mean((sgd+sgp)[y>20]>.4),sample_photo_fraction=np.mean((fd+fp)[y>20]>.4))
print('baked',inside.sum(),'texels. sample fractions',np.mean((sgd+sgp)[y>20]>.4),np.mean((fd+fp)[y>20]>.4),'luminance',np.percentile(A.mean(1),[1,25,50,75,99]),'scan signed residual mm',np.percentile(hi[margin>.5],[1,25,50,75,99]))
