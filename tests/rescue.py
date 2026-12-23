"""Run from the repository with python tests/rescue.py after installing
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
  aim58:()=>yaw, clock43:()=>[adventureMs,night,countdown.hidden], skip43:ms=>tick(lastTime+ms), floors, jump, movePlayer, keys, restart, leave, enter, workstations, togglePC,
  actors:()=>[hunter,strongman,wanderer,chef,victor,maria,eduardo,esteban,jeque,manitas],
  resetScene:()=>{scenery.reset();for(const e of actors())e.reset()},
  stand:(u,v,l=0,h=0,a=0,b=0)=>{
    setLevel(l);x=u;z=v;feet=h;vy=0;grounded=true;yaw=a;pitch=b
  },
  debris33:()=>({count:scenery.count,active:scenery.active}),
  state32:()=>({x,z,level,feet,grounded,view:eye.position.y,crouch}),
  swing32:()=>combat.strike(), axe46:()=>combat,mission:()=>horde,fx,sounds,
  step:(n=1)=>{while(n-->0)tick(lastTime+50)},
})
return game;
"""


def serve(route):
    name = route.request.url.split('?')[0].split('/')[-1] or "index.html"
    path = root / name
    if name=="hunt.js":
        code=path.read_text().replace("return {tick,reset,sync,p,root","return {patrol,backGap:()=>damage.lowest(root,true)-height(p),tick,reset,sync,p,root")
        return route.fulfill(body=code,content_type="application/javascript")
    if name=="rescue.js":
        code=path.read_text().replace("site=sites[last]", "site=sites[window.location49||0]")
        return route.fulfill(body=code,content_type="application/javascript")
    if name not in ("office.js", "survival.js"):
        return route.fulfill(path=path)
    code = path.read_text()
    if name == "office.js":
        code = (code.replace("requestAnimationFrame(tick);", "")
                .replace("source.start()", "window.samples.push([kind,gain,pan]);source.start()")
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
    assert page.locator("nav button.active").inner_text().lower()=="rescate de rehenes"
    page.locator("nav button").first.click()
    page.wait_for_function("window.mission && mission().live.length===41",timeout=60000)
    page.wait_for_function("audio?.state==='running'")
    page.wait_for_function("document.pointerLockElement===document.querySelector('#floor canvas')",timeout=5000)
    page.evaluate("window.samples=[];step(145)")
    # Headless Chromium recentres the mouse after a move, so sample each event.
    page.evaluate("""()=>{
      const initial=aim58()
      window.turned=false
      document.addEventListener('mousemove',()=>{if(aim58()!==initial)window.turned=true})
    }""")
    page.mouse.move(350,175)
    page.mouse.move(395,180)
    assert page.evaluate("turned")
    page.evaluate("document.exitPointerLock();restart()")
    page.wait_for_function("mission().live.length===41")
    print(page.evaluate("""()=>{
      const m=mission()
      window.samples=[]
      m.strike();step(2)
      const g=m.live[2]
      for(const e of m.live.slice(3))e.health.dead=true
      // Two aimed rounds break the legs, but leave the guard alive.
      const victim={x:23.25,z:14,l:0}
      g.place({...victim,z:12},victim)
      for(const x of [23.12,23.38]){
        stand(x,14,0,0,0,-.52)
        step();m.strike();step();step(5)
      }
      if(g.health.legs!==3||g.health.dead)throw Error('pistol legs '+[g.health.legs,g.hp])
      g.hp=100
      const glass=()=>floors[0].walls.filter(w=>w.owner?.kind==='Cristal').length
      const count=glass()
      const [listener,other,far]=m.live.slice(3,6)
      const place=(e,x,z,l=0,face=z-2)=>e.place({x,z,l},{x,z:face,l})
      place(listener,21,17)
      place(other,15.85,19,1)
      place(far,23.25,5)
      stand(15.85,21.45,0,0,0,.016)
      g.place({x:15.85,z:18.55,l:0},{x:15.85,z:21.45})
      step();m.strike();step()
      if(glass()!==count-1||!g.health.dead)throw Error('glass '+[count,glass(),g.hp,g.p.x,g.p.z])
      if(listener.alertState!=='shot'||other.alertState||far.alertState)throw Error('hearing '+[listener.alertState,other.alertState,far.alertState])
      step()
      if(!listener.warning?.visible)throw Error('alert cue')
      stand(12,2,1)
      for(const e of [listener,other,far])e.health.dead=true
      const witness=m.live[6]
      place(witness,15.85,16,0,14)
      witness.nextCheck=0;step()
      if(witness.alertState)throw Error('noticed body behind')
      place(witness,15.85,16,0,19)
      witness.nextCheck=0;step()
      if(witness.alertState!=='body')throw Error('ignored body')
      const startZ=witness.p.z
      step(10)
      if(witness.p.z<=startZ+.2)throw Error('not investigating')
      step(205)
      if(witness.alertState||!witness.known.has(g))throw Error('repeat alert')
      place(witness,7,6.6,0,9)
      if(witness.seesBody({x:7,z:8.55,l:0},2))throw Error('saw through wall')
      witness.health.dead=true
      const marks=()=>floors[0].building.getObjectByName('Impactos')?.count||0
      stand(7,6.6,0,0,Math.PI,0)
      g.place({x:7,z:8.55,l:0},{x:7,z:6.6});g.hp=100
      step();m.strike();step()
      if(g.hp!==100||marks()!==1)throw Error('solid wall '+[g.hp,marks()])
      stand(17,15,0,0,0,-1.34);step(6);m.strike();step()
      if(marks()!==2)throw Error('floor '+marks())
      // The central aisle allows a shot past one guard towards another.
      place(listener,24.3,7.5)
      place(far,24,2.1)
      stand(23.25,18,0,0,0,-.10)
      step(7);m.strike();step()
      if(listener.alertState!=='pass'||far.alertState!=='impact')throw Error('bullet path '+[listener.alertState,far.alertState])
      place(listener,23.25,10,0,8)
      stand(23.25,16,0,0,0,-1.34)
      step(7);m.strike();step()
      if(listener.alertState!=='shot')throw Error('missed shot behind')
      step(16)
      if(listener.alertState!=='pursuit'||listener.p.z<=10)throw Error('failed pursuit '+[listener.alertState,listener.p.z])
      restart()
      if(witness.known.size||witness.alertState||listener.warning.visible)throw Error('alert reset')
      if(marks()||glass()!==count)throw Error('reset')
      return 'OK hearing, bullet path, body sight, pursuit, glass, cover, decals and reset'
    }"""))
    print(page.evaluate("""()=>{
      window.samples=[]
      const m=mission()
      m.strike();step(2)
      const guards=m.live.slice(1)
      if(guards.length!==40)throw Error('guard count')
      for(const e of guards){
        const route=e.patrol
        route.forEach((v,i)=>{
          if(!e.path(v,route[(i+1)%route.length]).length)throw Error('unreachable '+JSON.stringify(v))
        })
      }
      const start=guards.map(g=>({...g.p}))
      step(45)
      const moved=guards.filter((g,i)=>Math.hypot(g.p.x-start[i].x,g.p.z-start[i].z)>.2)
      if(moved.length<39)throw Error('moving '+moved.length)
      samples.length=0
      fx('step',10,{x:10,z:21})
      if(samples.length)throw Error('distant guard audible')
      fx('step',2,{x:19,z:21});fx('step',6,{x:11,z:21})
      if(samples[0][1]<=samples[1][1]||samples[0][2]*samples[1][2]>=0)throw Error('guard pan')
      for(const e of guards)e.health.dead=true
      samples.length=0
      stand(23.25,14);keys.add('KeyW');step(14)
      if(samples.length)throw Error('noisy walk')
      const before=state32()
      keys.add('ShiftLeft');step(10)
      if(before.view-state32().view<.59||Math.abs(before.z-state32().z-.56)>.01||samples.length)throw Error('crouch')
      keys.delete('ShiftLeft');keys.add('KeyC');step(10);keys.clear()
      if(state32().crouch||state32().view<1.55)throw Error('stand')
      if(!samples.length)throw Error('silent run')
      m.strike();step(1)
      if(!sounds.has('suppressed'))throw Error('silent shot')
      const data=sounds.get('suppressed').getChannelData(0)
      const rms=Math.sqrt(data.reduce((s,n)=>s+n*n,0)/data.length)
      if(!(rms>.04))throw Error('low shot level')
      return {patrolling:moved.length,steps:samples.length-1,rms}
    }"""))
    for i in range(5):
        page.evaluate("location49="+str(i)+";restart()")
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
      const marks=[]
      g.root.traverse(o=>{if(o.geometry?.attributes.mark)marks.push(o.material.fragmentShader)})
      if(!marks.length||marks.some(src=>!src.includes('length(p)')))throw Error('pistol wound')
      const ammo=document.querySelector('#rescue .ammo')
      const first=ammo.textContent
      m.reload();step(30)
      if(Math.abs(g.backGap())>.005)throw Error("floating "+g.backGap())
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
    # Release desktop aim to exercise the clickable escort control as well.
    page.evaluate('document.exitPointerLock()')
    page.wait_for_function('!document.pointerLockElement')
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
