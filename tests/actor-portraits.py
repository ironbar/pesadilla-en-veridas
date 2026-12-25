"""Render an 11 actor × 4 view QA sheet through the game's actual Club entry.
Run: CHROMIUM=/path/to/chromium python tests/actor-portraits.py OUTPUT_DIRECTORY
Requires Python Playwright, Pillow and an installed Chromium. The camera bridge
is injected by the test only; the user-facing game carries no QA controls.
Frames use original game materials and meshes in the Club scene. The sheet
uses a fixed close camera for diagnosis, not a reconstruction of photographs.
"""
import base64,io,os
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
import sys
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
url='http://127.0.0.1:8082/'
probe='''
 window.facePortrait=(i,angle,expression)=>{
  const o=cast[i],a=actors[i];for(const k of cast){k.body.visible=k===o;k.shadeMesh.visible=false}
  o.body.position.set(0,0,0);o.body.rotation.set(0,0,0);o.root.position.set(0,0,0);o.root.rotation.set(0,0,0);
  o.pose(.9,0,0,0,0,1.1,0);a.facePose?.(1.0,{effort:expression?.72:0,alarm:expression?.81:0,look:expression?-.4:0,direct:true});
  const head=o.root.getObjectByName('Cabeza');o.root.updateMatrixWorld(true);
  const at=head.localToWorld(new T.Vector3(0,123,40));
  camera.position.copy(at).add(new T.Vector3(Math.sin(angle)*.55,.025,Math.cos(angle)*.55));camera.lookAt(at);camera.fov=38;camera.aspect=1;camera.updateProjectionMatrix();
  renderer.setSize(260,260,false);key.position.copy(camera.position).add(new T.Vector3(0,.35,0));renderer.render(scene,camera);
  return {id:o.id,data:canvas.toDataURL('image/png')};
 }
'''
def route(r):
 name=r.request.url[len(url):].split('?')[0] or 'index.html';p=root/name
 if name=='club.js':
  r.fulfill(body=p.read_text().replace('requestAnimationFrame(frame)','0'),content_type='application/javascript')
 elif name=='ring.js':
  r.fulfill(body=p.read_text().replace(' return {draw,arrange}',probe+' return {draw,arrange}'),content_type='application/javascript')
 else:r.fulfill(path=p)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'])
 p=browser.new_page(viewport={'width':700,'height':430});errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)));p.on('console',lambda e:(errors.append(e.text[:1400]),print(e.text[:1400],flush=True)) if e.type=='error' else None);p.route(url+'**',route)
 p.add_init_script('let rs=18431;Math.random=()=>((rs=Math.imul(rs,1664525)+1013904223>>>0)/4294967296)');p.goto(url);p.get_by_role('button',name='El club de la lucha',exact=True).click();p.locator('[data-enemy=strong]').click();p.wait_for_function("typeof facePortrait==='function'",timeout=90000)
 p.wait_for_load_state('networkidle');sheet=Image.new('RGB',(1040,280*11),(9,12,16));d=ImageDraw.Draw(sheet)
 for i in range(11):
  for j,(a,e) in enumerate([(0,False),(1.57,False),(.7,False),(.20,True)]):
   x=p.evaluate('([i,a,e])=>facePortrait(i,a,e)',[i,a,e]);im=Image.open(io.BytesIO(base64.b64decode(x['data'].split(',')[1]))).convert('RGB');sheet.paste(im,(260*j,280*i+20));d.text((260*j+4,280*i+2),x['id']+' '+['frente','perfil','3/4','esfuerzo'][j],fill='white')
  print('verified',x['id'],flush=True)
  sheet.save(out/'portraits.jpg',quality=84)
 print('errors',errors,flush=True);browser.close();assert not errors,errors
