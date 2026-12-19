"""Run from the repository with python tests/gameplay.py after installing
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
  floors, jump, movePlayer, keys, restart, leave, enter, workstations, togglePC,
  actors:()=>[hunter,strongman,wanderer,chef,victor,maria],
  resetScene:()=>{scenery.reset();for(const e of actors())e.reset()},
  stand:(u,v,l=0,h=0,a=0,b=0)=>{
    setLevel(l);x=u;z=v;feet=h;vy=0;grounded=true;yaw=a;pitch=b
  },
  debris33:()=>({count:scenery.count,active:scenery.active}),
  state32:()=>({x,z,level,feet,grounded}),
  swing32:()=>combat.strike(),
  step:(n=1)=>{while(n-->0)tick(lastTime+50)},
})
return game;
"""


def serve(route):
    name = route.request.url.split('?')[0].split('/')[-1] or "index.html"
    path = root / name
    if name not in ("office.js", "survival.js"):
        return route.fulfill(path=path)
    code = path.read_text()
    if name == "office.js":
        code = (code.replace("requestAnimationFrame(tick);", "")
                .replace("function struck(){", "function struck(){window.hits++;")
                .replace("if(post)post.draw();else renderer.render(world,eye);",
                         "return;")
                .replace("return game;", bridge))
    else:
        code = code.replace(" return mode\n", """
 Object.assign(window,{mode,roster34:()=>{
   next=100
   const player={x:17.28,z:21.51,l:0,feet:0,grounded:true}
   for(let i=0;i<30&&live.length<(mode.enemy==="all"?6:4);i++)spawn(player)
   return live.map(e=>e.enemy)
 },bodies34:()=>bodies.length,lives32:()=>lives,addZombie:(p,player)=>{
   const e=acquire(nextEnemy())
   e.place(p,player);e.hp=100;live.push(e);next=100;return e
 }})
 return mode
""")
    route.fulfill(body=code, content_type="application/javascript")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                 args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 700, "height": 430})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route(url + "**", serve)
    page.goto(url)
    page.locator("nav button").nth(1).click()
    page.locator("#intro button").click()
    page.wait_for_function("actors().every(Boolean)", timeout=60000)
    page.evaluate((root / "tests/gameplay.js").read_text())
    page.evaluate("leave();enter(false,true);mode.strike()")
    page.wait_for_function("!mode.intro||(step(2),false)", timeout=60000)
    page.evaluate("survivalTest()")
    for enemy in ["chef", "blind", "strong", "gonzalo", "victor", "maria", "all"]:
        page.evaluate("leave()")
        page.locator("nav button").nth(0).click()
        page.locator(f'#roster button[data-enemy="{enemy}"]').click()
        page.evaluate("mode.strike()")
        page.wait_for_function("!mode.intro||(step(1),false)", timeout=60000)
        page.evaluate("step(2)")
        ids = page.evaluate("roster34()")
        expected = ["blind","chef","gonzalo","maria","strong","victor"] if enemy == "all" else [enemy]*4
        assert sorted(ids) == expected, ids
        page.evaluate("step(15)")
        assert page.evaluate("mode.live.every(e=>e.p.l===0 && e.root.visible)")
        if enemy == "all":
            page.evaluate("mixedGapTest()")
        page.evaluate("restart();step(2)")
        assert page.evaluate("mode.enemy") == enemy
        if enemy in ("victor", "maria"):
            page.evaluate("duoTest()")
        if enemy != "all":
            page.evaluate("""() => {
              const player={x:17.28,z:21.51,l:0,feet:0,grounded:true}
              stand(player.x,player.z,0,0,0,-.28)
              addZombie({...player,z:20.33},player)
              step(2);swing32();step(65)
            }""")
            assert page.evaluate("bodies34()") == 1, enemy
        print("OK", enemy, ids, flush=True)
    assert not errors, errors
    print("OK - pursuit, body separation, persistent debris, destruction, navigation, falls, survival and restart")
    browser.close()
