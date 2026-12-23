(()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)}
 const cut={effects:{leg:'cut',arm:'cut'},stun:.3}
 const player={x:23.25,z:14,l:0,feet:0,grounded:true}
 const all=actors()
 for(const e of all)e.reset()
 for(const [i,e] of all.entries()){
  const target=i===3?{...player,x:20,z:19.7,l:-1}:player
  const at=i===3?{...target,x:21.3}:{...target,z:11}
  const tick=(n=1)=>{while(n--)e.tick(.05,target,false,2)}
  e.place(at,target);tick()
  const region=(type,side)=>e.anatomy.find(r=>r.type===type&&r.side===side)
  const hit=(r,weapon=cut)=>e.hit({region:r,object:r.surface,uv:{y:.63}},weapon,target)
  const arm=region('arm',-1),item=arm.weapon,home=item.parent
  hit(arm)
  check(e.health.disarmed&&e.parts.some(p=>p.weapon),'drop '+i)
  tick(36)
  check(item.visible&&e.health.left&&!e.health.disarmed&&item.parent!==home&&!e.parts.some(p=>p.weapon),'pickup '+i)
  hit(region('arm',1));tick(36)
  check(e.health.disarmed&&!item.visible,'both arms '+i)
  e.place(at,target);tick()
  check(item.parent===home&&item.visible,'weapon reset '+i)
  hit(region('leg',-1))
  check(e.health.legs===1&&e.parts.length===1,'leg '+i)
  let peak=0
  for(let n=0;n<21;n++){tick();peak=Math.max(peak,e.root.position.y)}
  if(i===0)check(peak>.1,'no hop')
  hit(region('leg',1));tick(20)
  check(e.health.legs===3&&e.root.rotation.x>1.3&&e.parts.length===2,'crawl '+i)
  check(Number.isFinite(e.backGap()),'bad pose '+i)
  if(i===0){
   const trail=floors[0].building.getObjectByName('Reguero')
   check(trail?.count>3,'no trail')
  }
  e.reset()
  check(!e.health.legs&&!e.health.arms&&!e.parts.length,'reset '+i)
 }
 resetScene()
 check(!floors[0].building.getObjectByName('Reguero').count,'stains')
 // Aim a real axe strike at the weapon arm and wait for a counterattack.
 const enemy=all[0],axe=axe46(),camera=new THREE.PerspectiveCamera(60,1,.01,10)
 const strike=(x,y)=>{
  enemy.place({...player,z:12.94},player)
  enemy.tick(.016,player,false,2)
  camera.position.set(player.x,1.6,player.z)
  camera.lookAt(player.x+x,y,12.94)
  const frame=()=>axe.tick(.05,camera,[enemy],player,2,false,false,false,0)
  axe.reset();frame();axe.strike()
  for(let n=0;n<5;n++)frame()
 }
 strike(-.12,.54)
 check(enemy.health.legs===1,'aimed axe leg')
 strike(-.235,1.19)
 check(enemy.health.disarmed,'aimed axe arm')
 window.hits=0
 for(let n=0;n<60;n++)enemy.tick(.05,player,false,2)
 check(enemy.health.left&&hits>0,'left handed counterattack')
 enemy.reset()
})()
