"""Offline authoring tool for the two contact sheets. Renders the game's actual actors.
Requires Pillow, Playwright and a Chromium with WebGL. CHROMIUM may point to a local binary.
No external photographs; the defocused background is a shot of the (empty) game's Club set.
"""
import base64, os
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
url='http://127.0.0.1:8082/'
src=(ROOT/'ring.js').read_text()
def inject(old,new):
 global src
 assert src.count(old)==1,old
 src=src.replace(old,new)
inject('new T.WebGLRenderer({canvas,antialias:true})','new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})')
inject(' const cast=actors.map','''
 const studio=new T.Scene(),hem=new T.HemisphereLight(0xffead8,0x899ca1,.72);studio.add(hem);
 const keyLight=new T.DirectionalLight(0xffe6cf,2.1),fill=new T.DirectionalLight(0xbae2ff,.48),edge=new T.DirectionalLight(0xf7dfb3,1.9);
 studio.add(keyLight,fill,edge);keyLight.position.set(-2.2,2.1,2.9);fill.position.set(1.7,.45,1.3);edge.position.set(1.2,2.1,-1.7);
 renderer.setSize(512,512,false);
 function studioPlate(club){
  const cam=new T.PerspectiveCamera(club?31:26,1,.04,35);
  cam.position.set(club?2.45:-1.6,1.68,3.8);cam.lookAt(club?-2.8:1.55,1.84,-5.7);
  renderer.render(scene,cam);
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
  // Optical defocus: the scenery remains a separate focal plane; not a blur applied to the actor.
  g.filter='blur(12px)';g.drawImage(canvas,-25,-25,562,562);g.filter='none';
  g.fillStyle=club?'#70452732':'#29465257';g.fillRect(0,0,512,512);
  const v=g.createRadialGradient(224,192,60,256,256,343);v.addColorStop(0,'#0000');v.addColorStop(1,'#0c101c63');g.fillStyle=v;g.fillRect(0,0,512,512);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
 }
 await window.waitForPortraitTextures();
 const plates=[studioPlate(false),studioPlate(true)];
 const tilts=[-.12,.17,-.14,.12,-.14,.09,-.13,.14,-.095,.12,-.1];
 function portrait(a,body,i,club){
  const id=order[i],s=a.root.scale.y,span=(id==='jeque'?563:id==='maria'?492:470)*s,cy=(id==='jeque'?1616:id==='chef'?1583:1602)*s;
  const cam=new T.PerspectiveCamera(12.6,1,.05,12);
  const z=span/(2*Math.tan(T.MathUtils.degToRad(cam.fov/2)))+.085;
  const yaw=tilts[i]*(club?-1:1);
  cam.position.set(Math.sin(yaw)*z,cy+.025,Math.cos(yaw)*z);
  cam.lookAt(0,cy,.035);
  studio.background=plates[club?1:0];
  hem.intensity=club?.7:.84;fill.intensity=club?.42:.62;keyLight.intensity=club?1.84:1.95;
  edge.color.setHex(club?0xffba83:0xb6daec);edge.intensity=club?1.7:1.35;
  studio.add(body);renderer.render(studio,cam);const url=canvas.toDataURL();studio.remove(body);return url;
 }
 const survivalPortraits={};
 for(let i=0;i<actors.length;i++){const a=actors[i];a.pose(.42+i*.18,i*.19,0,0,0,3,0);a.root.rotation.set(0,0,0);survivalPortraits[order[i]]=portrait(a,a.root,i,false)}
 const cast=actors.map''')
inject(' return {draw,arrange}', '''
 const clubPortraits={};
 for(let i=0;i<cast.length;i++){
  const o=cast[i];o.root.position.set(0,0,0);o.root.rotation.set(.018,0,0);
  o.body.position.set(0,0,0);o.body.rotation.set(0,(i%2?1:-1)*.075,0);o.pose(.23+i*.11,0,0,0,0,3,0);
  // Asymmetric guard: held below the eyes so facial structure and identity stay legible.
  o.arms.forEach((arm,j)=>arm(159+(i%3)*3,j?1370:1455,j?274:225,2));
  clubPortraits[o.id]=portrait(o,o.body,i,true);
 }
 return {clubPortraits,survivalPortraits,order}''')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'])
 tab=b.new_page(viewport={'width':700,'height':520},reduced_motion='reduce')
 errors=[];tab.on('pageerror',lambda e:errors.append(str(e)))
 def serve(r):
  f=r.request.url[len(url):].split('?')[0] or 'index.html'
  return r.fulfill(body=src,content_type='application/javascript') if f=='ring.js' else r.fulfill(path=ROOT/f)
 tab.route(url+'**',serve);tab.goto(url)
 assert not errors,errors
 result=tab.evaluate("""async()=>{const m=THREE.DefaultLoadingManager;let pending=0;const start=m.itemStart,end=m.itemEnd;
 m.itemStart=(...a)=>{pending++;return start.apply(m,a)};m.itemEnd=(...a)=>{try{return end.apply(m,a)}finally{pending--}};
 window.waitForPortraitTextures=async()=>{for(let i=0;i<1600&&pending;i++)await new Promise(r=>setTimeout(r,25));if(pending)throw Error('Cast texture timeout')};
 const canvas=document.createElement('canvas');const {clubPortraits,survivalPortraits,order}=await makeRing(canvas);return {clubPortraits,survivalPortraits,order}}""")
 assert not errors,errors
 order=['gonzalo','strong','blind','chef','victor','maria','eduardo','esteban','jeque','manitas','paco']
 assert set(result['order'])==set(order)
 for mode in ('club','survival'):
  atlas=Image.new('RGB',(384*len(order),384))
  for i,key in enumerate(order):
   im=Image.open(BytesIO(base64.b64decode(result[mode+'Portraits'][key].split(',',1)[1]))).convert('RGB')
   atlas.paste(im.resize((384,384),Image.Resampling.LANCZOS),(i*384,0))
  atlas.save(ROOT/('roster-'+mode+'.webp'),quality=92,method=6)
 print('OK 22 cast portraits; role-specific guard, set plate and light',flush=True)
 b.close()
