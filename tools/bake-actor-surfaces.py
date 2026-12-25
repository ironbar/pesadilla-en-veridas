"""Bake neutral, re-tintable material maps from the game's prior approved artwork.
No external source images. Run from the repository root with Pillow + NumPy.
These are material signals; the sources stay unchanged and lighting stays live.
"""
from pathlib import Path
import base64, json, io
import numpy as np
from PIL import Image,ImageFilter
OUT=Path('assets/actors');OUT.mkdir(parents=True,exist_ok=True)
def source(name,i):
 return Image.open(io.BytesIO(base64.b64decode(json.loads(Path(name+'.json').read_text())[i].split(',',1)[1]))).convert('RGB')
def smooth(a,r): return np.asarray(Image.fromarray(np.uint8(np.clip(a,0,255))).filter(ImageFilter.GaussianBlur(r)),float)
def bake(name,im,box,shape,contrast=1.,normalStrength=1.,face=False):
 im=im.crop(tuple(round(b*d) for b,d in zip(box,[im.width,im.height]*2))).resize(shape,Image.Resampling.LANCZOS).convert('L');a=np.asarray(im,float)
 # Fold-scale and fibre-scale detail retained independently. A mild horizontal
 # seam blend prevents a glaring discontinuity when the mesh wraps at its back.
 low=smooth(a,shape[0]*.032);mid=smooth(a,1.3);broad=(low-np.median(low));fine=a-mid
 d=np.clip(216+contrast*(.67*broad+1.05*(mid-low)+.72*fine),93,254);edge=max(4,round(shape[0]*.025))
 if not face:
  for i in range(edge):
   t=(i+.5)/edge;v=.5*(d[:,i]+d[:,-1-i]);d[:,i]=t*d[:,i]+(1-t)*v;d[:,-1-i]=t*d[:,-1-i]+(1-t)*v
 Image.fromarray(d.astype('uint8'),'L').save(OUT/(name+'.webp'),quality=88,method=6)
 # Unit tangent normals encode knit/denim/leather relief but never carry their baked illumination.
 h=.45*(smooth(d,1.0)-smooth(d,6))+.34*(d-smooth(d,1.0));dy,dx=np.gradient(h);n=np.stack([-dx*normalStrength/13,dy*normalStrength/13,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=2,keepdims=True)
 Image.fromarray(np.uint8((n*.5+.5)*255)).save(OUT/(name+'-n.webp'),quality=91,method=6)
# Select cloth-only regions avoiding collars, belts, hands and existing hard shadows.
bake('jersey',source('gonzalo-maps',5),(.035,.31,.965,.91),(640,384),1.0,1.55)
bake('sleeve',source('gonzalo-maps',10),(.04,.04,.96,.96),(256,448),.80,1.20)
bake('trouser',source('gonzalo-maps',9),(.02,.04,.98,.98),(256,448),1.7,1.4)
bake('skin',source('gonzalo-maps',4),(.02,.06,.98,.95),(448,192),.50,.36,True)
bake('leather',Image.open('victor-sleeve.webp'),(.06,.11,.44,.82),(384,384),.98,1.1)
bake('hair',source('gonzalo-maps',3),(.06,.12,.94,.92),(512,256),2.1,1.5)
