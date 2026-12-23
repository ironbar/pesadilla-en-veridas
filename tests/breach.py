"""Run from the repository with python tests/breach.py after installing
Playwright and Chromium. Set CHROMIUM to override the executable.
The route serves local files and exposes the real game loop only in this test.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = "http://127.0.0.1:8011/"
bridge = """
Object.assign(window, {
  getBreach:()=>breach,free,floors,keys,leave,enter,
  actors:()=>[hunter,strongman,wanderer,chef,victor,maria,eduardo,esteban,jeque,manitas],
  stand:(u,v,l=0)=>{setLevel(l);x=u;z=v;feet=vy=yaw=pitch=0;grounded=true},
  state32:()=>({x,z,level,feet,grounded}),
  step:(n=1)=>{while(n-->0)tick(lastTime+50)},
})
return game;
"""


def serve(route):
    name = route.request.url.split('?')[0].split('/')[-1] or "index.html"
    path = root / name
    if name != "office.js":
        return route.fulfill(path=path)
    code = (path.read_text().replace("requestAnimationFrame(tick);", "")
            .replace("if(post)post.draw();else renderer.render(world,eye);", "return;")
            .replace("return game;", bridge))
    route.fulfill(body=code, content_type="application/javascript")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 700, "height": 430})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route(url + "**", serve)
    page.goto(url)
    page.get_by_role("button", name="Desarrollador", exact=True).click()
    page.get_by_role("button", name="Aventura", exact=True).click()
    page.wait_for_function("!!document.pointerLockElement")
    page.mouse.click(220,180)
    page.wait_for_function("actors().every(Boolean)", timeout=60000)
    page.evaluate("stand(1.65,18.75,1);step()")
    page.keyboard.press('e')
    print(page.evaluate("""()=>{
     const before=floors[1].walls.length
     step(199)
     if(!getBreach().active||getBreach().open)throw Error('early')
     step(2)
     if(!getBreach().open||!floors.holeAt(1,1.65,18.75))throw Error('no hole')
     step(25)
     if(state32().level!==0)throw Error('no fall')
     keys.add('KeyS');step(52);keys.clear()
     if(state32().z<23)throw Error('no exit '+JSON.stringify(state32()))
     const out=state32()
     if(free(4.4,27.92)||free(2.7,25.8)||!free(1,30))throw Error('street collision')
     keys.add('KeyW');step(46);keys.clear()
     if(state32().z>22)throw Error('no reentry')
     stand(1.5,18.5);keys.add('KeyA');step(30);keys.clear()
     if(state32().x>=0)throw Error('side exit')
     leave();enter()
     if(getBreach().open||floors.holes.length||before!==floors[1].walls.length||free(1.5,22.5))throw Error('reset')
     return out
    }"""))
    assert not errors,errors
