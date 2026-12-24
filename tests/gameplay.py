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
  gloveAudio:()=>gloveBuffer?.duration,
  clock43:()=>[adventureMs,night,countdown.hidden], skip43:ms=>tick(lastTime+ms), floors, jump, movePlayer, keys, restart, leave, enter, workstations, togglePC,
  actors:()=>[hunter,strongman,wanderer,chef,victor,maria,eduardo,esteban,jeque,manitas,paco],
  resetScene:()=>{scenery.reset();for(const e of actors())e.reset()},
  stand:(u,v,l=0,h=0,a=0,b=0)=>{
    setLevel(l);x=u;z=v;feet=h;vy=0;grounded=true;yaw=a;pitch=b
  },
  debris33:()=>({count:scenery.count,active:scenery.active}),
  state32:()=>({x,z,level,feet,grounded}),
  swing32:()=>combat.strike(), axe46:()=>combat,
  step:(n=1)=>{while(n-->0)tick(lastTime+50)},
})
return game;
"""


def serve(route):
    name = route.request.url.split('?')[0].split('/')[-1] or "index.html"
    path = root / name
    if name=="hunt.js":
        code=path.read_text().replace("return {tick,reset,sync,p,root","return {anatomy:actor.anatomy,backGap:()=>damage.lowest(root,true)-height(p),tick,reset,sync,p,root")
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
        code = code.replace('function archive(e){', 'function archive(e){if(!(Math.abs(e.backGap())<.005))throw Error("floating "+e.enemy)').replace(" return mode\n", """
 Object.assign(window,{mode,roster34:()=>{
   next=100
   const player={x:17.28,z:21.51,l:0,feet:0,grounded:true}
   for(let i=0;i<30&&live.length<(mode.enemy==="all"?11:4);i++)spawn(player)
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
    page.get_by_role("button", name="Desarrollador", exact=True).click()
    page.get_by_role("button", name="Aventura", exact=True).click()
    page.wait_for_function("office.active", timeout=60000)
    assert page.evaluate("document.pointerLockElement===document.querySelector('#floor canvas')")
    page.wait_for_function("actors().every(Boolean)", timeout=60000)
    page.evaluate('step()')
    page.keyboard.press('q')
    assert "Cambiar a guantelete" in page.locator('#swapWeapon').text_content()
    print(page.evaluate((root / "tests/bat.js").read_text()))
    page.evaluate('document.exitPointerLock();step(17)')
    page.wait_for_function('!document.pointerLockElement')
    page.locator('#swapWeapon').click()
    assert "Cambiar a hacha" in page.locator('#swapWeapon').text_content()
    page.wait_for_function("gloveAudio()>6.5", timeout=15000)
    print("OK gauntlet",page.evaluate((root / "tests/gauntlet.js").read_text()))
    page.evaluate("step(17)")
    page.locator('#swapWeapon').click()
    assert "Cambiar a bate" in page.locator('#swapWeapon').text_content()
    page.evaluate("leave();enter()")
    page.evaluate("""() => {
      const axe=axe46(),camera=new THREE.PerspectiveCamera(60,1,.01,10)
      for(const [i,e] of actors().entries()){
        const player=i===3?{x:20,z:19.7,l:-1}:{x:23.25,z:14,l:0}
        const at=i===3?{...player,x:player.x+1.15}:{...player,z:player.z-1.15}
        e.place(at,player)
        e.tick(.016,player,true,2,true,true)
        const y=e.root.position.y
        camera.position.set(player.x,y+1.6,player.z)
        const tick=()=>axe.tick(.05,camera,[e],player,2,false,false,false,0)
        axe.reset()
        camera.lookAt(at.x,y+e.root.scale.y*1468,at.z)
        tick()
        const label=axe.ui.querySelector('output').textContent
        if(label!=='Cuello')throw Error('neck '+i+' '+label)
        axe.strike()
        for(let k=0;k<5;k++)tick()
        for(let k=0;k<25;k++)e.tick(.05,player,true,2)
        if(!(Math.abs(e.backGap())<.005))throw Error('floating body '+i+' '+e.backGap())
        if(!e.health.dead||!e.parts.length)throw Error('axe '+i+' '+axe.ui.querySelector('output').textContent)
        e.reset()
        if(e.health.dead||e.parts.length)throw Error('reset '+i)
      }
      leave();enter()
    }""")
    print("OK necks",flush=True)
    page.evaluate((root / "tests/injuries.js").read_text())
    print("OK injuries")
    page.evaluate("""() => {
      const group=actors(), [,strong,,,,,eduardo]=group
      const anchors=group.map(e=>({...e.p,t:0}))
      window.hits=0
      for(let frame=1;frame<1200;frame++){
        step()
        if(frame===120 && !(strong.p.z>16 && eduardo.p.z<12))
          throw Error('head-on patrol blocked in ground floor office')
        const bodies=group.map(e=>e.body())
        for(const [i,b] of bodies.entries()){
          const a=anchors[i]
          if(Math.hypot(b.x-a.x,b.z-a.z)>.85)anchors[i]={...b,t:frame}
          else if(frame-a.t>200)throw Error('patrol stalled '+i+' at '+frame)
          for(const c of bodies.slice(i+1)){
            if(Math.abs(b.y-c.y)<1.35 && Math.hypot(b.x-c.x,b.z-c.z)<b.r+c.r-.001)
              throw Error('patrol overlap '+i+' at '+frame)
          }
        }
      }
      if(hits)throw Error('patrol attacked before blackout')
      leave();enter()
    }""")
    print("OK patrol",flush=True)
    page.evaluate("""() => {
      const check=(test,msg)=>{if(!test)throw Error(msg)}
      const [hunter,,,,,,eduardo,esteban]=actors()
      const paco=actors()[10]
      check(paco.root.getObjectByName("Gafas")&&paco.root.getObjectByName("Plátano")&&paco.canSpawn(Math.floor(paco.p.x*5),Math.floor(paco.p.z*5),1),"paco spawn")
      const handyman=actors()[9]
      check(handyman.root.getObjectByName('Termofusible')&&handyman.canSpawn(Math.floor(handyman.p.x*5),Math.floor(handyman.p.z*5),0),'handyman spawn')
      const sheikh=actors()[8]
      check(sheikh.root.getObjectByName("Bastón")&&sheikh.canSpawn(Math.floor(sheikh.p.x*5),Math.floor(sheikh.p.z*5),sheikh.p.l),"sheikh spawn")
      check(eduardo.root.scale.x<esteban.root.scale.x,'height')
      for(const actor of [eduardo,esteban]){
        check(actor.root.getObjectByName('Rotor').children.filter(o=>o.name==='Pala').length===3,'blades')
        check(actor.canSpawn(Math.floor(actor.p.x*5),Math.floor(actor.p.z*5),actor.p.l),'spawn '+actor.root.name)
      }
      window.hits=0
      const victim={x:17.28,z:21.51,l:0}
      hunter.place({...victim,z:20.52},victim)
      step(100)
      check(!hits&&!clock43()[1],'peaceful')
      const at=(t,dark)=>{
        skip43(t-clock43()[0])
        check(clock43()[1]===dark&&!hits,'truce lighting '+t)
      }
      for(const t of [17000,35000,49000,56000]){
        at(t-391,false);at(t-390,true);at(t-220,false)
        at(t,true);at(t+999,true);at(t+1000,false)
        at(t+1160,true);at(t+1410,false)
      }
      at(58900,true);at(59100,false);at(59400,true);at(59700,false)
      at(59999,false)
      skip43(1)
      check(clock43()[1],'blackout')
      hunter.place({...victim,z:20.52},victim)
      step(115)
      check(hits>0&&clock43()[1],'attack after blackout')
      leave();enter()
      const option=document.querySelector('#light')
      window.hits=0;option.checked=false
      at(16620,false);at(17001,false);at(18200,false);at(59500,false)
      at(60000,true)
      option.checked=true
      leave();enter()
      check(clock43()[0]===0&&!clock43()[1],'adventure reset')
    }""")
    print("OK Adventure",flush=True)
    page.evaluate((root / "tests/gameplay.js").read_text())
    page.evaluate("leave();enter(false,true);mode.strike()")
    page.wait_for_function("!mode.intro||(step(2),false)", timeout=60000)
    page.evaluate("survivalTest()")
    for enemy in ["chef", "blind", "strong", "gonzalo", "victor", "maria", "eduardo", "esteban", "jeque", "manitas", "paco", "all"]:
        page.evaluate("leave()")
        if page.locator('#developer').is_visible():
            page.keyboard.press("Escape")
        page.get_by_role("button", name="Supervivencia", exact=True).click()
        page.locator(f'#roster button[data-enemy="{enemy}"]').click()
        page.evaluate("mode.strike()")
        page.wait_for_function("!mode.intro||(step(1),false)", timeout=60000)
        page.evaluate("step(2)")
        ids = page.evaluate("roster34()")
        expected = ["blind","chef","eduardo","esteban","gonzalo","jeque","manitas","maria","paco","strong","victor"] if enemy == "all" else [enemy]*4
        assert sorted(ids) == expected, ids
        page.evaluate("step(15)")
        assert page.evaluate("mode.live.every(e=>e.p.l===0 && e.root.visible)")
        if enemy == "all":
            page.evaluate("mixedGapTest()")
        page.evaluate("restart();step(2)")
        assert page.evaluate("mode.enemy") == enemy
        if enemy in ("victor", "maria", "eduardo", "esteban", "jeque", "manitas", "paco"):
            page.evaluate("duoTest()")
        if enemy == "victor":
            page.evaluate("""()=>{
              const player={x:15.85,z:21.45,l:0,feet:0,grounded:true}
              stand(player.x,player.z,0,0,0,.01)
              const g=addZombie({...player,z:18.55},player)
              const panes=()=>floors[0].walls.filter(w=>w.owner?.kind==='Cristal').length
              const before=panes()
              step();swing32();step(2)
              if(panes()>=before||!g.health.dead)throw Error('shotgun through glass')
              restart();step(2)
            }""")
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
