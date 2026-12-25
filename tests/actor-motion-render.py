"""Neutral real-rig render audit. No game session or hostile actions are run.
CHROMIUM=/path/to/chromium OUT=/tmp/actor-audit python tests/actor-motion-render.py
GAME may point at a baseline checkout; BASELINE at its captured JSON folder.
Set TRANSITIONS=1 to replay 30/60 Hz and GIF=1 to collect additional stills.
Requires Playwright and Pillow. Local routes serve the existing game assets.
"""
import os,sys,math,base64,io,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from playwright.sync_api import sync_playwright
d=Path(__file__).parent; root=Path(os.environ.get("GAME",str(d.parent)));out=Path(os.environ.get("OUT","/tmp/actor-motion-audit"));out.mkdir(exist_ok=True,parents=True);url='http://127.0.0.1:8082/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'])
 err=[]
 for id in os.environ.get('ACTORS','gonzalo,blind,chef').split(','):
  p=b.new_page(viewport={'width':960,'height':650});p.on('pageerror',lambda e:err.append(str(e)));p.on('console',lambda e:err.append(e.text[:900]) if e.type=='error' and 'Shader Error' in e.text else None)
  def route(r):
   f=root/(r.request.url[len(url):].split('?')[0] or 'index.html')
   if f.is_file():r.fulfill(path=f)
   else:r.fulfill(status=404,body='')
  p.route(url+'**',route);p.goto(url);p.get_by_role('button',name='Desarrollador',exact=True).click(); assert p.locator('#game-version').is_visible();p.evaluate('requestAnimationFrame=()=>0');p.evaluate((d/'actor-motion-render.js').read_text(),id)
  s=[]
  for mode,move,run in [('idle',0,0),('menu',.78,0),('walk',1,0),('run',1,1)]:
   for j in range(32 if move else 1):
    phase=j*math.tau/32;photo=(j in range(0,32,2 if os.getenv('GIF') else 8) and mode=='walk') or mode=='idle'
    res=p.evaluate('(a)=>sampleMotion(...a)',[phase,move,run,photo])
    if photo:
     im=Image.open(io.BytesIO(base64.b64decode(res['pic'].split(',')[1]))).convert('RGB');im.save(out/(id+'-'+mode+str(j)+'.jpg'),quality=92)
    del res['pic'];res.update(j=j,mode=mode);s.append(res)
  if os.getenv('TRANSITIONS'):
   poses=[]
   for hz in [30,60]:
    seq=[]
    for i in range(0,4*hz+1):
     t=i/hz;move=min(1,t,4-t);run=max(0,math.sin((t-1)*math.pi/2))*.65
     res=p.evaluate('(a)=>sampleMotion(...a)',[t*math.tau,move,run,False,t]);del res['pic'];
     if i%int(hz/30)==0:seq.append(res)
    poses.append(seq)
   for j,(a0,b0) in enumerate(zip(*poses)):
    # The same time need not have identical floating-point roundoff of an
    # intermediate ordinary simulation rig; the measured render foot path must.
    for key in ['feet','logicFeet']:
     for f1,f2 in zip(a0[key],b0[key]):
      for field in ('min','legY'):
       assert abs(f1[field]-f2[field])<1e-8,(id,j,key,field,f1,f2)
      for field in ('pivot','contact'):
       assert max(abs(u-v) for u,v in zip(f1[field],f2[field]))<1e-8,(id,j,key,field,f1,f2)
   assert all(math.isfinite(foot['min']) for row in poses[0] for foot in row['feet'])
   print('actual transitions equivalent',id,flush=True)
  if os.getenv('BASELINE'):
   prior=json.loads((Path(os.environ['BASELINE'])/(id+'.json')).read_text())
   assert len(prior)==len(s)
   for a0,b0 in zip(prior,s):
    for f1,f2 in zip(a0['feet'],b0['logicFeet']):
     for field in ('min','legY'):
      assert abs(f1[field]-f2[field])<1e-8,(id,a0['mode'],a0['j'],field)
     assert max(abs(u-v) for u,v in zip(f1['pivot'],f2['pivot']))<1e-8,(id,a0['mode'],a0['j'],'pivot')
  (out/(id+'.json')).write_text(json.dumps(s));p.close();print('captured',id,flush=True)
 b.close();print("pageerrors:",err);assert not err,err
