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
  clock43:()=>[adventureMs,night,countdown.hidden], skip43:ms=>tick(lastTime+ms), floors, jump, movePlayer, keys, restart, leave, enter, workstations, togglePC,
  actors:()=>[hunter,strongman,wanderer,chef,victor,maria,eduardo,esteban,jeque,manitas],
  resetScene:()=>{scenery.reset();for(const e of actors())e.reset()},
  stand:(u,v,l=0,h=0,a=0,b=0)=>{
    setLevel(l);x=u;z=v;feet=h;vy=0;grounded=true;yaw=a;pitch=b
  },
  debris33:()=>({count:scenery.count,active:scenery.active}),
  state32:()=>({x,z,level,feet,grounded}),
  swing32:()=>combat.strike(), axe46:()=>combat,mission:()=>horde,
  step:(n=1)=>{while(n-->0)tick(lastTime+50)},
})
return game;
"""


def serve(route):
    name = route.request.url.split('?')[0].split('/')[-1] or "index.html"
    path = root / name
    if name=="rescue.js":
        code=path.read_text().replace("site=sites[last]", "site=sites[window.location49||0]")
        return route.fulfill(body=code,content_type="application/javascript")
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
   for(let i=0;i<30&&live.length<(mode.enemy==="all"?10:4);i++)spawn(player)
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
    page.on("pageerror",lambda e: print(e.stack))
    page.on("console",lambda e:print(e.text[:160]) if e.type=="error" else None)
    page.locator("nav button").nth(3).click()
    page.wait_for_function("window.mission && mission().live.length===8",timeout=60000)
    for i in range(5):
        if i: page.evaluate("location49="+str(i)+";restart()")
        result=page.evaluate("""()=>{
          step(126)
          const m=mission(),a=m.live[0],p=a.p
          const start={...p}
          for(const e of m.live.slice(1))e.health.dead=true
          stand(p.x+1,p.z,p.l);step(2);m.interact();step(2)
          const text=document.querySelector('#rescue .task').innerText
          stand(17.28,21.51);const trace=[]
          for(let t=0;t<40&&!m.over;t++){step(20);trace.push([p.x.toFixed(1),p.z.toFixed(1),p.l])}
          return [start,text,m.over,trace.filter((_,i)=>!(i%4)),document.querySelector('#rescue .finish').innerText]
        }""")
        assert result[2] and "EXTRACCIÓN COMPLETADA" in result[-1],result
        print("OK", i, result[-1].splitlines()[3])
    page.evaluate('restart()')
    combat=page.evaluate("""()=>{
      step(2)
      const m=mission(),g=m.live[2]
      stand(23.25,14,0,0,0,-.12)
      g.place({x:23.25,z:10.5,l:0},{x:23.25,z:14})
      for(let i=0;i<3;i++){m.strike();step(6)}
      const ammo=document.querySelector('#rescue .ammo')
      const first=ammo.textContent
      m.reload();step(30)
      return [g.hp,g.health.dead,first,ammo.textContent]
    }""")
    assert combat[1] and combat[-1].startswith("12 /"),combat
    page.evaluate('restart()')
    loss=page.evaluate("""()=>{
      step(2)
      const m=mission(),g=m.live[2]
      stand(23.25,14)
      g.place({x:23.25,z:12.4,l:0},{x:23.25,z:14})
      step(450)
      return [m.over,document.querySelector('#rescue .finish').innerText]
    }""")
    assert loss[0] and "FALLIDA" in loss[1],loss
    page.evaluate('location49=2;restart()')
    page.evaluate("step(2);stand(9.4,2.1);step(1)")
    page.keyboard.press('e')
    page.evaluate("step(1)")
    page.locator('#rescue .talk').click()
    page.evaluate("step(1)")
    assert "espera" in page.locator("#rescue .task").text_content().lower()
    page.keyboard.press('e')
    result=page.evaluate("""()=>{
      const m=mission()
      stand(17.28,21.51);step(3)
      if(m.over)throw Error('premature extraction')
      step(650)
      return [m.over,m.live[0].p,document.querySelector('#rescue .finish').innerText]
    }""")
    print(combat,loss,result)
    assert result[0] and "EXTRACCIÓN COMPLETADA" in result[-1],result
    assert not errors,errors
