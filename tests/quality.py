"""Exercise the local performance report from the user menu. WebGL draws are
real; manual scheduling keeps software-rendered CI bounded. Timing values
are not hardware benchmarks. Run with Playwright and optional CHROMIUM.
"""
import os
from pathlib import Path
import json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; url='http://127.0.0.1:8082/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'])
 for w,h in [(360,740),(740,360)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=True,reduced_motion='reduce',accept_downloads=True)
  errs=[]; p.on('pageerror',lambda e: errs.append(str(e))); p.context.grant_permissions(['clipboard-read','clipboard-write'],origin=url.rstrip('/'))
  def serve(r):
   name=r.request.url[len(url):].split('?')[0] or 'index.html';path=root/name
   if name=='office.js':
    code=path.read_text().replace('requestAnimationFrame(tick);','').replace('return game;', 'window.__oneFrame=()=>tick(lastTime+16);return game;')
    return r.fulfill(body=code,content_type='application/javascript')
   if name=='club.js':
    code=path.read_text().replace('requestAnimationFrame(frame)','0').replace(' return api',' window.__clubFrame=()=>frame((stamp||performance.now())+16);window.__clubPhase=()=>phase; return api')
    return r.fulfill(body=code,content_type='application/javascript')
   return r.fulfill(path=path)
  p.route(url+'**',serve);p.goto(url)
  def click(sel):p.locator(sel).click(timeout=60000)
  click('[data-action=developer]');click('[data-action=options]');p.locator('#visual-quality').select_option('stable');click('#quality-diagnostic summary');p.wait_for_function("document.querySelector('#quality-reading').textContent.includes('Sin una escena medida')")
  assert p.locator('#back').evaluate('el=>el.getBoundingClientRect().bottom<=innerHeight')
  assert p.locator('#quality-diagnostic').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
  # Browser memory support is optional and fallback must stay truthful.
  p.evaluate('window._diagStats=visualQuality.stats; visualQuality.stats=()=>({..._diagStats(),jsHeapBytes:null})')
  click('#quality-refresh');assert 'No disponible en este navegador' in p.locator('#quality-reading').inner_text()
  p.evaluate('visualQuality.stats=_diagStats')
  click('#quality-copy');p.wait_for_function("document.querySelector('#quality-notice').textContent==='Informe copiado.'");assert json.loads(p.evaluate('navigator.clipboard.readText()'))['measurement'] is None
  with p.expect_download() as ev: click('#quality-save')
  assert json.loads(Path(ev.value.path()).read_text())['mode']=='stable'
  click('#back'); print('initial UI and export OK',w,h,flush=True)
  click('[data-action=explore]');p.wait_for_function('office.active',timeout=120000);print('Explorer started',w,h,flush=True)
  p.evaluate('__oneFrame()')
  s=p.evaluate('visualQuality.stats()');print('Explorer actual WebGL sample',w,h,json.dumps(s,ensure_ascii=False),flush=True)
  assert s['measurement']['profile']=='stable' and s['measurement']['scene']=='explore' and s['measurement']['geometryCount']>0 and s['cpuSubmitMs']['samples']>=1
  p.keyboard.press('m');p.wait_for_function('!office.active',timeout=120000);click('[data-action=options]')
  p.locator('#visual-quality').select_option('high');click('#quality-refresh');reading=p.locator('#quality-reading').inner_text();assert 'Alta' in reading and 'Explorador · Estable' in reading
  click('#back');click('[data-action=back]');click('[data-action=fight]');click('[data-enemy=strong]')
  p.wait_for_function("window.__clubPhase?.()==='intro'",timeout=120000);print('Club started',w,h,flush=True)
  p.evaluate('__clubFrame()')
  s=p.evaluate('visualQuality.stats()');print('Club actual WebGL sample',w,h,json.dumps(s,ensure_ascii=False),flush=True)
  assert s['measurement']['profile']=='high' and s['measurement']['scene']=='fight' and s['measurement']['scale']==1 and s['measurement']['geometryCount']>0 and s['cpuSubmitMs']['samples']==1
  assert s['geometryCount']==s['measurement']['geometryCount'] and s['textureCount']==s['measurement']['textureCount'] and s['canvas']==[s['measurement']['width'],s['measurement']['height']]
  p.keyboard.press('Escape');p.wait_for_function('!club.active');click('[data-action=developer]');click('[data-action=options]');click('#quality-refresh');assert 'Club de la lucha · Alta' in p.locator('#quality-reading').inner_text()
  assert not errs,errs;print('PASS',w,h,flush=True);p.close()
 b.close()
