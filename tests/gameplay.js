(()=>{
 const check=(test,msg)=>{if(!test)throw Error(msg)}
 const lengths=()=>[-1,0,1].map(l=>[floors[l].walls.length,floors[l].supports.length,
  floors[l].opaque.length,floors[l].building.children.filter(m=>m.visible&&!(m.rubble&&m.count===0)).length]).join()
 const initial=lengths()
 function chop(x,z,yaw,pitch,l=0,h=0,onImpact){
  stand(x,z,l,h,yaw,pitch);step();swing32();step(5)
  if(onImpact)onImpact()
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
 let monitor
 check(chop(16.8,5.08,0,-.415,0,0,()=>{monitor=debris33()}).includes('Ordenador'),'monitor')
 check(!togglePC(),'dead monitor')
 check(monitor.count>=5&&monitor.active>0,'monitor did not fragment '+JSON.stringify(monitor))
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
 // Accounting has one corridor entrance and a continuous lounge wall.
 for(let z=17.2;z<22.5;z+=.05){
  check(floors[1].walls.some(w=>w.owner?.kind==='Tabique'&&w[0]<14.7&&w[1]>14.7&&z>=w[2]&&z<=w[3]),'accounting wall '+z)
 }
 const access=hunter.path({x:16.5,z:19.2,l:1},{x:12.61,z:18.55,l:1})
 check(access.length&&access.some(q=>q.z<17.15&&Math.abs(q.x-12.61)<.59),'accounting corridor access')
 // The office board and main hall board have separate canvases and history.
 const nook=hunter.path({x:6.48,z:17.55,l:0},{x:1.55,z:19.4,l:0})
 check(nook.length&&nook.at(-1).z>19,'blocked access to office seating')
 const editor=document.querySelector('#whiteInk')
 const openBoard=(x,z,a)=>{
  stand(x,z,0,0,a,0);step(2)
  check(togglePC()&&editor.open,'cannot edit board at '+x)
  return editor.querySelector('canvas')
 }
 const office=openBoard(3.24,18.43,0)
 const ctx=office.getContext('2d')
 ctx.fillRect(10,10,5,5)
 editor.close()
 const hall=openBoard(23.23,11.424,Math.PI/2)
 check(hall!==office,'shared writing canvas')
 editor.querySelectorAll('button')[1].click();editor.close()
 check(openBoard(3.24,18.43,0)===office&&ctx.getImageData(11,11,1,1).data[3]===255,'office ink lost')
 editor.querySelectorAll('button')[1].click();editor.close()
 for(let n=0;n<2;n++)check(chop(3.24,18.43,0,0).includes('Pizarra'),'office board strike')
 check(!togglePC(),'broken board opens')
 resetScene()
 for(const [x,z,a,l] of [[7.56,20.68,-Math.PI/2,0],[9.81,20.68,Math.PI/2,0],
   [33.23,.65,0,0],[33.23,4.0,0,0],[33.23,7.19,0,0],[33.23,11.02,0,0],[33.23,17.04,0,0],[32.32,20.55,0,0],[18.07,2.42,Math.PI/2,1],[22.68,10.65,Math.PI/2,1]]){
  const count=debris33().count
  const label=chop(x,z,a,0,l)
  check(label.includes('Televisor')&&debris33().count>count,'TV '+x+' '+z+' '+label+' '+JSON.stringify(state32()))
 }
 resetScene()
 for(const [l,x,z,kind] of [[-1,15.74,6.99,'Estantería'],[-1,15.864,17.893,'Mueble'],
    [1,14.07,8.23,'Servidor'],[0,14.22,16.65,'Tabique'],[0,21.54,18.43,'Mueble']]){
  const w=floors[l].walls.find(w=>w.owner?.kind===kind&&x>w[0]&&x<w[1]&&z>w[2]&&z<w[3])
  check(w,'missing '+kind)
  floors.hit({owner:w.owner,point:{x,y:l*3.4+1,z}},4)
  check(!floors[l].walls.includes(w)&&w.owner.pieces.every(([m,i])=>m.removed.has(i)),'incomplete destruction '+kind)
 }
 resetScene()
 const garage=floors[-1]
 const cars=garage.walls.map(w=>w.owner).filter(o=>o?.vehicle)
 check(cars.length===3,'garage vehicles')
 for(const car of cars){
  const {z,windows}=car.vehicle
  const wall=car.colliders[0]
  const before=debris33().count
  const stroke=()=>chop(6.14,z,Math.PI/2,-.77,-1)
  const label=stroke()
  check(label.includes('Coche')&&!windows.visible&&garage.walls.includes(wall),'hood '+z+' '+label)
  for(let i=0;i<3;i++)stroke()
  check(car.broken&&!garage.walls.includes(wall)&&debris33().count>before+30,'wreck '+z)
  for(let i=0;i<55;i++)movePlayer(-.05,0,.025)
  check(state32().x<4,'garage passage')
 }
 resetScene()
 check(cars.every(c=>c.hp===4&&c.vehicle.windows.visible&&garage.walls.includes(c.colliders[0])),'garage reset')
 check(lengths()===initial&&debris33().count===0,'wreck cleanup')
 const below=chop(15.43,4.63,0,-1.43)
 check(below.includes('Pared debajo')&&!floors.holes.length,'wall below '+below)
 check(chop(12.5,2.2,0,-1.43,-1).includes('Cimientos'),'basement feedback')
 resetScene()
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
  const blind=actors()[2]
  const direct=blind.path({x,z:1,l},{x,z:4,l})
  check(direct.some(q=>floors.holeAt(l,q.x,q.z,-.19)),'blind anticipates gap')
  if(l===1){
   blind.place({x,z:1,l},player)
   for(let i=0;i<120&&blind.p.l===l;i++)blind.tick(.05,player,true,2)
   check(blind.p.l===0&&floors.holeAt(l,blind.p.x,blind.p.z),'blind patrol did not fall')
   for(let i=0;i<15;i++)blind.tick(.05,player,true,2)
   check(blind.root.position.y===0,'blind landing')
  }
  blind.place({x:h.x,z:h.z,l},player)
  for(let i=0;i<15;i++)blind.tick(.05,player,true,2)
  check(blind.p.l===l-1,'blind fall')
  blind.reset()
  hunter.place({x:h.x,z:h.z,l},player)
  for(let i=0;i<15;i++)hunter.tick(.05,player,true,0)
  check(hunter.p.l===l-1,'enemy fall')
  const route=hunter.path({x,z:1,l},{x,z:4,l})
  check(route.length&&!route.some(q=>floors.holeAt(q.l,q.x,q.z,.23)),'route over hole '+l)
  resetScene()
  check(!floors.holes.length&&lengths()===initial,'floor reset')
 }
 // At two metres only the whip can land a hit without closing the gap.
 window.duoTest=()=>{
  const target={x:12.5,z:4,l:0,feet:0,grounded:true}
  const e=addZombie({...target,z:2},target)
  for(let i=0;i<14;i++){
   e.p.z=2
   e.tick(.05,target,false,2)
  }
  check(lives32()===(mode.enemy==='victor'?2:3),'weapon range '+mode.enemy)
  restart()
 }
 window.mixedGapTest=()=>{
  const start={x:12.5,z:1,l:0},target={...start,z:4,feet:0,grounded:true}
  const tile={l:0,plane:0,y:0}
  check(floors.hit({tile,point:new THREE.Vector3(start.x,0,2.4)})==='Boquete','mixed gap')
  for(const e of mode.live){
   const route=e.path(start,target)
   check(route.length&&route.some(q=>floors.holeAt(0,q.x,q.z))===(e.enemy==='blind'),'mixed route '+e.enemy)
   check(!e.canSpawn(62,12,0),'spawn over hole')
  }
  const blind=mode.live.find(e=>e.enemy==='blind')
  blind.place(start,target)
  for(let i=0;i<45;i++)blind.tick(.05,target,false,2)
  check(blind.p.l===-1,'blind pursuit did not fall')
 }
 window.survivalTest=()=>{
  restart()
  const shooter={x:23.25,z:14,l:0,feet:0,grounded:true}
  stand(23.12,14,0,0,0,-.54)
  const injured=addZombie({...shooter,z:12},shooter)
  step();swing32();step()
  check(injured.health.legs===1&&!injured.health.dead,'shotgun leg '+injured.health.legs)
  restart()
  stand(3,12,-1,0,0,-.45);step(2)
  swing32();step(22)
  check(cars[1].hp===2&&!cars[1].vehicle.windows.visible,'shotgun car damage')
  swing32();step(22)
  check(cars[1].broken,'shotgun car destruction')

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
