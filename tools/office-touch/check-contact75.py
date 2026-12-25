#!/usr/bin/env python3
"""Geometric regression of the unarmed wrist-light in the actual packaged stage (no game or controls loaded).
Usage: OPENBLAS_NUM_THREADS=1 python check-contact75.py /path/to/checkout
Requires node, numpy, scipy. Prints sample counts and min sampled skin gaps. World units: metres."""
from pathlib import Path
import numpy as np,subprocess,sys,struct,json
from scipy.spatial import cKDTree
root=Path(sys.argv[1]).resolve();art=root/'assets/office-touch';avatar=root/'assets/exploration-avatar'
s=(avatar/'neutral-layout.bin').read_bytes();nv,m=struct.unpack_from('<II',s);IX=np.frombuffer(s,'<u2',count=m,offset=8).reshape(-1,3)
length=np.frombuffer(s,'u1',count=nv,offset=8+m*2+nv*5)/255
# Skin beyond this is invisible under a connected sleeve, matching the runtime fragment threshold .26.
I=IX[np.max(length[IX],axis=1)<.27]
def points(p):return np.fromfile(p,'<f4',count=nv*3).reshape(-1,3)
L=points(avatar/'hang74.bin');A,B,C=[points(art/(q+'75.bin')) for q in ['approach','tap','withdraw']]
def transform(p,m):
 m=np.array(m).reshape(4,4).T
 return p@m[:3,:3].T+m[:3,3]
def centers(ts):
 c=ts.mean(1);return c,np.linalg.norm(ts-c[:,None],axis=-1).max(1)
def seg(v,w,b):
 d=w-v;ab=b[:,1]-b[:,0];ac=b[:,2]-b[:,0];p=np.cross(d,ac);det=(ab*p).sum(1)
 iv=1/np.where(np.abs(det)<1e-14,np.inf,det);tt=v-b[:,0];u=(tt*p).sum(1)*iv;q=np.cross(tt,ab);mu=(d*q).sum(1)*iv;t=(ac*q).sum(1)*iv;e=1e-6
 return (u>-e)&(mu>-e)&(u+mu<1+e)&(t>e)&(t<1-e)
def crosses(left,right):
 c1,r1=centers(left);c2,r2=centers(right);tree=cKDTree(c2);hd=tree.query_ball_point(c1,r1+r2.max())
 ri=np.repeat(np.arange(len(hd)),list(map(len,hd)))
 if not len(ri):return 0
 ci=np.concatenate([h for h in hd if h]);mask=np.linalg.norm(c1[ri]-c2[ci],axis=1)<=r1[ri]+r2[ci];ri=ri[mask];ci=ci[mask]
 left=left[ri];right=right[ci];hit=np.zeros(len(left),bool)
 for i in range(3):hit|=seg(left[:,i],left[:,(i+1)%3],right)|seg(right[:,i],right[:,(i+1)%3],left)
 return int(np.sum(hit))
# Query the actual stage, hierarchy, bracelet geometry, world transforms and morph weights. Do not copy stage coordinates into this test.
js=r"""
const fs=require('fs'),p=require('path'),vm=require('vm'),root=process.argv[1],T=require(p.join(root,'three.min.js'));global.window=global;
const read=n=>fs.readFileSync(p.join(root,n)),json=n=>JSON.parse(read(n));for(const n of ['assets/office-touch/wrist-band.js','assets/office-touch/stage.js'])vm.runInThisContext(read(n).toString());
const L=new T.Group(),R=new T.Group(),layout=new T.Group(),skin={morphTargetInfluences:[0,0]},leftSkin={},b=read('assets/exploration-avatar/hang74.bin'),v=new T.Vector3(...[12,8,4].map(i=>b.readFloatLE(b.length-i)));
const stage=makeOfficeTouchStage(T,{layout,left:L,right:R,skin,leftSkin,leftSpec:{elbow:v},materials:[],bandData:json('assets/office-touch/bracelet75.json')});
const q=[],meta=[];const mesh=[];L.traverse(o=>{if(o.isMesh){mesh.push(o);meta.push({n:o.name,v:Array.from(o.geometry.attributes.position.array),idx:Array.from(o.geometry.index.array)})}});
for(let stageNo=0;stageNo<2;stageNo++)for(let k=0;k<7;k++){
 let t=k/6,reach=stageNo?1-t:t,retire=stageNo?t:0;
 stage.update({camera:new T.PerspectiveCamera(53,16/9,.014,4),aspect:16/9,phase:stageNo?.58+t*.21:.19+t*.27,reach,retire,on:true,arrive:1});layout.updateMatrixWorld(true);
 q.push({l:L.matrixWorld.toArray(),r:R.matrixWorld.toArray(),s:skin.morphTargetInfluences.slice(),parts:mesh.map(o=>o.matrixWorld.toArray())})}
console.log(JSON.stringify({q,meta}));
"""
data=json.loads(subprocess.check_output(['node','-e',js,str(root)]));M=data['meta'];D=data['q']
assert len(D)==14 and len(M)>=2
minG=999;mxSkin=0;mxParts=[0]*len(M);axTap=[];axAll=[]
for dr in D:
 lp=transform(L,dr['l']);f,g=dr['s'];rp=transform(A+(B-A)*f+(C-A)*g,dr['r']);LT,RT=lp[I],rp[I]
 mxSkin=max(mxSkin,crosses(LT,RT));dist,_=cKDTree(lp).query(rp);minG=min(minG,float(dist.min()))
 for i,(mr,wm) in enumerate(zip(M,dr['parts'])):
  vv=np.array(mr['v']).reshape(-1,3);ii=np.array(mr['idx']).reshape(-1,3)
  m=transform(vv,wm);mxParts[i]=max(mxParts[i],crosses(m[ii],RT))
  if mr['n']=='Flashlight switch face':
   # Three.CylinderGeometry has its disk normal on local +Y. Test the actual mesh's radius and top.
   wt=np.array(wm).reshape(4,4).T;loc=(rp-wt[:3,3])@np.linalg.inv(wt[:3,:3]).T
   r2=(vv[:,[0,2]]**2).sum(1).max();sel=(loc[:,[0,2]]**2).sum(1)<r2
   gap=float(np.min(loc[sel,1])-vv[:,1].max()) if sel.any() else 9.;axAll.append(gap)
   if f>.999:axTap.append(gap)
assert len(axTap)==2 and len(axAll)==14,'Incomplete face test'
# Triangle check ignores numeric endpoint tangency; check signed disk gap separately.
print('samples',len(D),'max skin triangle crossings',mxSkin,'max skin-to-device crossings',mxParts,'vertex-vertex separation mm',round(minG*1000,3),'press gap mm',np.round(np.array(axTap)*1000,4))
assert mxSkin==0 and max(mxParts)==0 and minG>.003 and max(map(abs,axTap))<.00015 and min(axAll)>-.00015
