"""Render the existing actor heads in a separate, neutral portrait scene.
No gameplay state, narrative scene or audio is loaded. Neutral, closed-eye,
listening and silent-speaking frames are diagnostic close-ups of the real
materials, not portraits retouched after rendering.

Run: CHROMIUM=/path/to/chromium python tests/face-portraits.py /tmp/portraits
Optional: ACTORS=maria,eduardo,esteban,...; GAME can point to an older checkout
for a like-for-like visual comparison. Requires Playwright and Pillow.
"""
import os,sys,json,base64,io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
root=Path(os.environ.get('GAME',Path(__file__).resolve().parents[1])); out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
url='http://portrait.test/'
srcs=['three.min.js','assets/actors/anatomical-bust.js','assets/actors/hand-poses.js','actor-hands.js','face-performance.js','gonzalo.js','duo.js','wind.js','forzudo.js','chef.js','ciego.js','jeque.js','manitas.js','paco.js']
home='<!doctype html><meta charset="utf-8"><title>Banco de retrato neutro</title><canvas></canvas>'+''.join(f'<script src="{s}"></script>' for s in srcs)
setup="""async id=>{
 const T=THREE;
 const read=async names=>Promise.all((await Promise.all(names.map(n=>fetch(n+'.json').then(r=>r.json())))).flat().map(async u=>{const im=new Image();im.src=u;await im.decode();return im}));
 let actor;
 if(id==='gonzalo')actor=makeGonzalo(await read(['gonzalo-maps']),new Map());
 else if(id==='strong')actor=await loadForzudo();
 else if(id==='chef')actor=makeChef(await read(['chef']));
 else if(id==='blind')actor=makeCiego(await read(['ciego','jersey','sleeves','limbs']));
 else if(id==='jeque')actor=(await loadSheikh())();
 else if(id==='manitas')actor=(await loadHandyman())();
 else if(id==='paco')actor=(await loadPaco())();
 else actor=(await (id==='maria'||id==='victor'?loadDuo(id):loadWind(id)))();
 const head=actor.root.getObjectByName('Cabeza'),shell=head.getObjectByName('Superficie continua de la cara y el cuello')||head.children.find(o=>o.isMesh&&o.material.map);
 const scene=new T.Scene();scene.background=new T.Color(0x303a42);const group=new T.Group();scene.add(group);group.scale.setScalar(.001);group.add(head);head.position.set(0,0,0);head.rotation.set(0,0,0);
 const dt=new T.DirectionalLight(0xffeedf,1.9);dt.position.set(-1.5,2.4,3.8);scene.add(dt,new T.HemisphereLight(0xfaf5e9,0x768ca3,.82));const fill=new T.DirectionalLight(0xc9dfff,.62);fill.position.set(1,.7,.5);scene.add(fill);
 let renderer=window.R||(window.R=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,preserveDrawingBuffer:true}));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
 const n=384;renderer.setSize(n,n,false);const cam=new T.PerspectiveCamera(26,1,.04,5);const focus=new T.Vector3(0,.122,.040);
 const move=a=>{cam.position.copy(focus).add(new T.Vector3(.69*Math.sin(a),.012,.69*Math.cos(a)));cam.lookAt(focus);cam.updateProjectionMatrix()};move(.08);
 await new Promise(r=>setTimeout(r,350));
 const sh={uniforms:{},vertexShader:'',fragmentShader:''};shell.material.onBeforeCompile(sh);
 function val(){const f=sh.uniforms.faceFx.value;return {blink:f.x,closures:sh.uniforms.faceClosure?.value.toArray(),gazeY:sh.uniforms.faceLookY?.value,gentle:sh.uniforms.faceGentle?.value.toArray(),gaze:sh.uniforms.faceLook.value,effort:f.y,alarm:f.z,mouth:f.w,target:shell.morphTargetInfluences.slice(),eye:sh.uniforms.faceEye.value.toArray()}}
 window.sample=(t,s)=>{actor.facePose(t,{...s,direct:true});return val()};
 window.shot=(t,s,a=.08)=>{const pose=sample(t,s);move(a);renderer.render(scene,cam);return {pose,data:renderer.domElement.toDataURL('image/png')}};
 window.trace=()=>{const peaks=[],jumps=[],lasts=[0,0];let prev=null,lastT=0;
 const tmax=240,hz=120;for(let i=0;i<tmax*hz;i++){const t=i/hz,x=sample(t,{});if(i>1&&lasts[1]>.8&&lasts[1]>=lasts[0]&&lasts[1]>x.blink)peaks.push([lastT,lasts[1]]);
 if(i>1&&Math.abs(lasts[1]-x.blink)>.40)jumps.push([t,lasts[1],x.blink]);lasts.shift();lasts.push(x.blink);lastT=t}
 return {peaks,jumps}};
 return {id,shell:shell.geometry.attributes.position.count}
}"""
def route(r):
 name=r.request.url[len(url):].split('?')[0];p=root/name
 if not name:r.fulfill(body=home,content_type='text/html');return
 if p.is_file():r.fulfill(path=p);return
 r.fulfill(status=404,body='')
def img(data):return Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGB')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'])
 tab=b.new_page(viewport={'width':520,'height':520});err=[];tab.on('pageerror',lambda e:err.append(str(e)));tab.on('console',lambda m:err.append(m.text[:600]) if m.type=='error' else None);tab.route(url+'**',route);tab.goto(url)
 meta={}
 for id in os.environ.get('ACTORS','maria,eduardo').split(','):
  entry=tab.evaluate(setup,id);tab.wait_for_load_state('networkidle');trace=tab.evaluate('trace()')
  peaks=trace['peaks'];tp=next(v[0] for v in peaks if v[0]>.25 and v[1]>.99);print(id,'blink',tp,'jumpcount',len(trace['jumps']),flush=True)
  shot=lambda t,s,a=.08:tab.evaluate('([t,s,a])=>shot(t,s,a)',[t,s,a])
  moments=[('open',tp-.145,{}),('down',tp-.05,{}),('shut',tp,{}),('up',tp+.05,{}),('reset',tp+.145,{}),('lookL',tp+.18,{'look':-1}),('lookR',tp+.18,{'look':1}),('brows',tp+.18,{'alarm':.8}),('speech1',tp+.18,{'speech':1}),('speech2',tp+.28,{'speech':1}),('speech3',tp+.38,{'speech':1})]
  speechTimes=tab.evaluate("""t=>{const x=[];for(let i=0;i<200;i++){const u=t+i/200,xp=sample(u,{speech:1});x.push([u,xp.mouth,xp.blink])}return x.filter(x=>x[2]<.01).sort((a,b)=>a[1]-b[1])}""",tp+.18)
  moments.extend([('speak-max',speechTimes[-1][0],{'speech':1}),('speak-closed',speechTimes[0][0],{'speech':1}),('interest',tp+.22,{'listen':.85,'smile':.35,'lookY':.4}),('look-up',tp+.18,{'lookY':1}),('look-down',tp+.18,{'lookY':-1})])
  moments=[m for m in moments if m[0] in ('open','shut','speak-max','interest')]
  entry.update(trace=trace,frames={})
  for name,t,s in moments:
   res=shot(t,s);entry['frames'][name]={'t':t,'pose':res['pose']};img(res['data']).save(out/f'{id}-{name}.png')
   if name in ('open','shut','speak-max','interest') and id in ('maria','eduardo'):
    res=shot(t,s,.72);img(res['data']).save(out/f'{id}-{name}-34.png')
  meta[id]=entry
 print('errors',err,flush=True);b.close();assert not err,err
(out/'results.json').write_text(json.dumps(meta))
