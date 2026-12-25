"""Use unaltered shaders/renderer and poses at the game's actual entry point.
Only expose the normal explorer camera and manual frame so sky/lightning simulation
doesn't change independently between the paired images. Synthetic dt is NOT FPS."""
from pathlib import Path
import json,time,sys,os
from playwright.sync_api import sync_playwright
if len(sys.argv)<2: raise SystemExit('Usage: python tests/capture_lighting.py OUTPUT_DIRECTORY [high|stable]')
r=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve();out.mkdir(exist_ok=True,parents=True)
mode=sys.argv[2] if len(sys.argv)>2 else 'high';url='http://127.0.0.1:8082/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']);p=b.new_page(viewport={'width':780,'height':360} if mode=='stable' else {'width':960,'height':540},device_scale_factor=2 if mode=='stable' else 1,is_mobile=mode=='stable',has_touch=mode=='stable')
 p.add_init_script(f"localStorage.setItem('pesadilla.visualQuality','{mode}');");err=[];logs=[]
 p.on('pageerror',lambda e:(err.append(str(e)),print('PAGEERROR',str(e),flush=True)));p.on('console',lambda msg:(logs.append(msg.text),print('CONSOLE',msg.text[:1000],flush=True)) if msg.type=='error' else None)
 def serve(req):
  path=r/(req.request.url[len(url):].split('?')[0] or 'index.html')
  if path.name=='office.js':
   code=path.read_text().replace('requestAnimationFrame(tick);','').replace('return game;', 'window.__actorFixture=async()=>{const im=await gonzaloImages(),a=makeGonzalo(im); a.root.position.set(23.41,0,15.1);a.root.rotation.y=.035;lightActor(a.root);world.add(a.root);};window.__oneFrame=()=>{lastView="";tick(lastTime+16)};window.__view=(x)=>flyTo(x);window.__state=()=>({level,x,z,night,torch,profile:visualMode,ratio:renderer.getPixelRatio(),width:screen.width,height:screen.height,torchTex:torchTarget?.width,boardPass:photometry.board.boardSide.value,boardTex:photometry.board.boardMap.value.image.width,objects:renderer.info.memory.geometries,textures:renderer.info.memory.textures});return game;')
   return req.fulfill(body=code,content_type='application/javascript')
  req.fulfill(path=path)
 p.route(url+'**',serve);p.goto(url,timeout=120000);p.locator('[data-action=developer]').click(timeout=120000);p.locator('[data-action=explore]').click(timeout=120000);p.wait_for_function('office.active',timeout=120000)
 p.evaluate("let s=document.createElement('style');s.textContent='#floor > :not(canvas){display:none!important}';document.head.append(s)")
 p.wait_for_load_state('networkidle');print('entered',mode,flush=True)
 shots=[('office',[23.25,1.58,17.45,-.117,-.12,72,0,0,1]),('office-repeat',[23.25,1.58,17.45,-.117,-.12,72,0,0,1]),('office-move',[23.28,1.58,17.40,-.12,-.12,72,0,0,1]),('reception',[16.39,1.57,19.36,-.77,-.06,72,0,0,1]),('dining',[26.65,-1.79,19.66,1.57,-.07,72,0,0,1]),('board',[23.28,1.59,11.42,1.57,-.04,72,0,0,1]),('board-move',[23.35,1.59,11.65,1.50,-.04,72,0,0,1]),('torch',[23.25,1.58,17.45,-.117,-.12,72,1,1,1]),('kitchen',[16.29,-1.79,18.26,2.38,-.16,72,0,0,1])]
 shots += [('torch-off-near',[16.39,1.57,19.36,-.79,-.08,72,1,0,1]),('torch-on-near',[16.39,1.57,19.36,-.79,-.08,72,1,1,1])]
 if mode=='high':shots += [('actor-unlit',[23.25,1.56,17.45,-.05,-.10,72,1,0,1]),('actor-lit',[23.25,1.56,17.45,-.05,-.10,72,1,1,1])]
 if mode=='stable':shots=[i for i in shots if i[0] in ('board','torch','office','office-repeat','office-move')]
 if os.getenv('LIGHTING_SHOTS'):
  selection=os.getenv('LIGHTING_SHOTS').split(',');shots=[s for s in shots if s[0] in selection]
 states={}
 for name,pose in shots:
  if name=='actor-unlit':p.evaluate('__actorFixture()')
  p.evaluate('__view',pose);p.evaluate('__oneFrame()');p.wait_for_timeout(120);p.screenshot(path=str(out/f'{name}.png'),timeout=120000);states[name]=p.evaluate('__state()');print(name,states[name],flush=True)
  if name=='board':
   p.keyboard.press('e');p.locator('#whiteInk[open]').wait_for(timeout=10000)
   area=p.locator('#whiteInk canvas').bounding_box();cx=area['x']+area['width']*.52;cy=area['y']+area['height']*.51
   p.mouse.move(cx-30,cy);p.mouse.down();p.mouse.move(cx,cy-15,steps=6);p.mouse.move(cx+28,cy+10,steps=6);p.mouse.up()
   p.locator('#whiteInk button',has_text='Terminar').click();p.evaluate('__oneFrame()')
   p.screenshot(path=str(out/'board-after-marker.png'),timeout=120000)
   p.keyboard.press('e');p.locator('#whiteInk button',has_text='Deshacer').click();p.locator('#whiteInk button',has_text='Terminar').click()
   print('Board marker: real E, pointer stroke, close, reopen and undo passed',flush=True)
  if logs or err:raise RuntimeError('WebGL/JS errors: '+str(err+logs)[:1000])
 if 'board' in states:assert states['board']['boardPass']==1
 if 'torch' in states:assert states['torch']['torchTex']==(256 if mode=='stable' else 512)
 (out/'stats.json').write_text(json.dumps({'states':states,'pageErrors':err,'consoleErrors':logs},indent=2));b.close()
