(()=>{
 const check=(test,msg)=>{if(!test)throw Error(msg)}
 const lengths=()=>[-1,0,1].map(l=>[floors[l].walls.length,floors[l].supports.length,
  floors[l].opaque.length,floors[l].building.children.filter(m=>m.visible).length]).join()
 const initial=lengths()
 function chop(x,z,yaw,pitch,l=0,h=0){
  stand(x,z,l,h,yaw,pitch);step();swing32();step(5)
  const text=document.querySelector('#aim output').textContent
  step(12)
  return text
 }
 const player={x:2.91,z:3.77,l:0,feet:.77,grounded:true}
 for(const [i,e] of actors().entries()){
  const kitchen=i===3,l=kitchen?-1:0
  const victim=kitchen?{x:19.33,z:18.52,l,feet:.812,grounded:true}:player
  const start={x:victim.x,z:victim.z+1.4,l}
  e.place(start,victim)
  window.hits=0
  for(let n=0;n<82;n++){
   e.tick(.05,{...victim,feet:0},false,2)
   check(e.root.position.y===l*3.4,'jumped on flat ground')
  }
  Object.assign(e.p,start)
  let jumps=0,above=false
  window.hits=0
  for(let n=0;n<112;n++){
   e.tick(.05,victim,false,2)
   const high=e.root.position.y>l*3.4+.1
   if(high&&!above)jumps++
   above=high
  }
  check(jumps===1&&above,e.root.name+' jumps '+jumps)
  if(i!==2)check(window.hits>0,e.root.name+' could not attack')
  for(let n=0;n<32;n++)e.tick(.05,{...victim,x:victim.x+2,z:victim.z+2,feet:0},false,2)
  check(e.root.position.y===l*3.4,e.root.name+' did not descend')
  e.reset()
 }
 // The same pursuit space is shared by different characters, including landings.
 const pair=actors().slice(0,2)
 const separate=()=>{
  const [a,b]=pair.map(e=>e.body())
  check(Math.abs(a.y-b.y)>1.35||Math.hypot(a.x-b.x,a.z-b.z)>=a.r+b.r-.005,'merged enemy bodies')
 }
 pair[0].place({x:player.x-.34,z:player.z+1.4,l:0},player)
 pair[1].place({x:player.x+.34,z:player.z+1.4,l:0},player)
 for(let n=0;n<150;n++){
  for(const e of pair)e.tick(.05,player,false,2)
  separate()
 }
 for(let n=0;n<100;n++){
  for(const e of pair)e.tick(.05,{...player,feet:0,x:player.x+2,z:player.z+2},false,2)
  separate()
 }
 pair.forEach(e=>e.reset())
 const hunter=actors()[0]
 // A desk with a monitor still attached. Approach along the aisle.
 const raised={x:17.1,z:4.19,l:0,feet:.77,grounded:true}
 hunter.place({x:17.1,z:6.14,l:0},raised)
 for(let n=0;n<80;n++)hunter.tick(.05,raised,true,2)
 hunter.p.x=17.1;hunter.p.z=6.14
 window.hits=0
 for(let n=0;n<70;n++)hunter.tick(.05,raised,false,2)
 check(hunter.root.position.y===.77&&window.hits>0,'desk with monitor '+JSON.stringify(hunter.p))
 hunter.reset()
 stand(16.8,5.08,0,0,0,-.415);step()
 check(togglePC(),'power on')
 check(chop(16.8,5.08,0,-.415).includes('Ordenador'),'monitor')
 check(!togglePC(),'dead monitor')
 const monitor=debris33()
 check(monitor.count>=5&&monitor.active>0,'monitor did not fragment')
 step(72)
 check(debris33().count===monitor.count&&debris33().active===0,'monitor debris disappeared or never settled')
 check(chop(16.8,5.08,0,-1.11).includes('Silla'),'chair');check(debris33().count>monitor.count,'chair debris')
 check(chop(14.93,2.1,Math.PI/2,0).includes('Cristal'),'glass')
 const through=()=>hunter.path({x:5.2,z:15.1,l:0},{x:5.2,z:16.9,l:0}).length
 const before=through()
 for(let n=0;n<3;n++)check(chop(5.2,15.2,Math.PI,0).includes('Tabique'),'partition')
 check(through()>0&&through()<before,'path through breach '+before+' -> '+through())
 for(let i=0;i<34;i++)movePlayer(0,.05,.025)
 check(state32().z>16.6,'invisible wall')
 check(chop(16.8,1,0,0).includes('Estor'),'blind')
 for(let n=0;n<2;n++)check(chop(2.9,3.71,0,-1.42,0,.77).includes('Mesa'),'table')
 check(state32().feet===0,'player still on broken table');check(debris33().count>monitor.count+15,'table debris')
 resetScene()
 check(through()===before&&lengths()===initial&&debris33().count===0&&debris33().active===0,'reset geometry')
 // v35: destruction contacts against the new destructible props.
 for(const [kind,x,z] of [['Maceta',22.55,6.81],['Mostrador',20.18,17.04],['Escultura',10,12.05]]){
  const found=new Set()
  for(const m of floors[0].building.children)for(const obj of m.owners||[])if(obj?.kind===kind)found.add(obj)
  const obj=[...found].find(o=>o.colliders.some(w=>Array.isArray(w)&&x>=w[0]&&x<=w[1]&&z>=w[2]&&z<=w[3]))
  check(obj&&obj.hp>0,kind+' not registered')
  const count=debris33().count,wall=obj.colliders[0]
  for(let n=0;n<3&&!obj.broken;n++)floors.hit({owner:obj,point:{x,y:.7,z}})
  check(obj.broken&&!floors[0].walls.includes(wall)&&debris33().count>count,kind+' destruction')
 }
 resetScene()
 check(lengths()===initial&&debris33().count===0,'new props reset')
 for(const [l,x] of [[1,15],[0,12.5]]){
  check(chop(x,2.2,0,-1.43,l).includes('Boquete'),'floor '+l)
  check(state32().level===l-1&&state32().grounded,'player fall')
  const h=floors.holes[0]
  hunter.place({x:h.x,z:h.z,l},player)
  for(let i=0;i<15;i++)hunter.tick(.05,player,true,0)
  check(hunter.p.l===l-1,'enemy fall')
  const route=hunter.path({x,z:1,l},{x,z:4,l})
  check(route.length&&!route.some(q=>floors.holeAt(q.l,q.x,q.z,.23)),'route over hole '+l)
  resetScene()
  check(!floors.holes.length&&lengths()===initial,'floor reset')
 }
 window.survivalTest=()=>{
  restart()
  stand(player.x,player.z,0,.77,0,-1.43)
  const e=addZombie({x:player.x,z:5.2,l:0},player)
  step(35)
  check(lives32()===2&&e.root.position.y===.77,'zombie attack')
  swing32();step(15)
  check(!e.health.dead&&e.root.position.y===0&&state32().feet===0&&debris33().count>0,'occupied table')
  restart()
  check(!floors.changeLog.length&&lives32()===3&&lengths()===initial,'survival retry')
 }
})()
