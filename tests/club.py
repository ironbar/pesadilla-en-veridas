"""Run with Playwright and CHROMIUM. Simulate the referee at 60 Hz between WebGL frames."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = "http://127.0.0.1:8082/"
bridge = """
window.testClub={
 game:()=>game, phase:()=>phase,
 run(n,render=true){
  for(let i=0;i<n&&phase!=='result';i++) advance(1/60)
  if(render){stamp=0;frame(1)}
 },
 fight(){
  // Play the entire duel through the same key handlers as a keyboard user.
  const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code}))
  const {p,b}=game
  for(let n=0;n<3600&&phase==='fight';n++){
   const d=duelRules.distance(p,b)
   const guard=b.attack&&!b.attack.done&&b.attack.wind-b.attack.time<.14
   key('KeyW',d>.79);key('Space',guard)
   if(!guard&&d<1.01&&!b.blocking){
    const punch=p.last==='right'?'KeyJ':'KeyK'
    if(!p.attack&&!p.stun){key(punch,true);key(punch,false)}
   }
   advance(1/60)
   if(d<.72||d>4.27)throw Error('fighter separation')
  }
  if(phase!=='ko')throw Error('no knockout')
  this.run(120,false)
  return [b.id,b.hp,p.hp]
 }
}
"""

def serve(route):
    name = route.request.url.split('?')[0].split('/')[-1] or "index.html"
    if name != "club.js":
        return route.fulfill(path=root/name)
    source = (root/name).read_text().replace('requestAnimationFrame(frame)', '0')
    source = source.replace(" return api", bridge+" return api")
    route.fulfill(body=source,content_type='text/javascript')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={"width":850,"height":520},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route(url+"**",serve)
    page.goto(url)
    page.get_by_role("button", name="El club de la lucha", exact=True).click()
    assert not page.locator('[data-enemy=all]').is_visible()
    page.locator('[data-enemy=strong]').click()
    page.wait_for_function("window.testClub && testClub.phase()==='intro'",timeout=60000)
    page.evaluate("testClub.run(30)")
    page.evaluate("testClub.run(130)")
    assert page.evaluate("testClub.phase()")== "fight"
    page.set_viewport_size({"width":390,"height":844})
    page.evaluate("testClub.run(2)")
    client=page.context.new_cdp_session(page)
    def point(selector,id,y=0.5):
        b=page.locator('#club '+selector).bounding_box()
        return dict(x=b['x']+b['width']/2,y=b['y']+b['height']*y,id=id)
    def touch(kind,points):
        client.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
    stick=point('.stick',1,.15)
    touch('Start',[stick])
    touch('Start',[stick,point('[data-hand=guard]',2)])
    page.evaluate("testClub.run(15,false)")
    assert page.evaluate("testClub.game().p.blocking&&testClub.game().p.x>-.98")
    touch('End',[])
    page.evaluate("testClub.run(4,false)")
    for hand in ('left','right'):
        touch('Start',[point('[data-hand='+hand+']',1)])
        touch('End',[])
        assert page.evaluate('testClub.game().p.attack.hand')==hand
        page.evaluate("testClub.run(28,false)")
    page.evaluate("testClub.run(3600,false)")
    assert page.locator('#club .go').inner_text().lower()=='repetir asalto'
    page.locator('#club .go').click()
    page.set_viewport_size({"width":850,"height":520})
    defeated=[]
    for attempt in range(35):
        page.evaluate("testClub.run(160,false)")
        rival,hp,player=page.evaluate("testClub.fight()")
        print(rival,hp,player,flush=True)
        if not hp:
            assert rival not in defeated
            defeated.append(rival)
        if len(defeated)==10:
            break
        page.locator('#club .go').click()
    assert len(defeated)==10 and 'strong' not in defeated and 'paco' in defeated
    assert 'ganado' in page.locator('#club .result h2').inner_text().lower()
    page.locator('#club .go').click()
    assert page.evaluate('testClub.game().b.id')==defeated[0]
    page.keyboard.press('Escape')
    assert not page.locator('#club').is_visible()
    page.get_by_role("button", name="Supervivencia", exact=True).click()
    assert page.locator('[data-enemy=all]').is_visible()
    assert not errors,errors
    print("OK touch, guard, punches, defeat, retry, ten opponents, championship, restart, exit")
    browser.close()
