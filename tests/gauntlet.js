(()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)}
 const tool=axe46(),e=actors()[0],camera=new THREE.PerspectiveCamera(60,1,.01,10)
 const player={x:23.25,z:15,l:0,feet:0,grounded:true}
 const location={...player,z:13.8}
 const frame=()=>tool.tick(.05,camera,[e],player,2,false,false,false,0)
 const meter=tool.ui.querySelector('#gemCharge')
 camera.position.set(player.x,1.6,player.z)
 camera.lookAt(location.x,1.23,location.z)
 resetScene()
 check(!meter.hidden&&meter.textContent.endsWith('0/6'),'initial charge')
 // A missed swing must not charge the glove.
 e.reset();frame();tool.strike();for(let i=0;i<17;i++)frame()
 check(meter.textContent.endsWith('0/6'),'miss charges')
 const distances=[]
 for(let i=0;i<7;i++){
  e.place(location,player);e.tick(.05,player,true,2,true,true)
  for(let n=0;n<17;n++)frame()
  check(tool.ui.querySelector('#aim output').textContent==='Torso','target')
  tool.strike();for(let n=0;n<5;n++)frame()
  check(meter.textContent.endsWith(((i+1)%7)+'/6'),'charge '+i+' '+meter.textContent)
  let high=0,distance=0
  for(let n=0;n<16;n++){e.tick(.05,player,true,2,true,true);high=Math.max(high,e.body().y);distance=Math.max(distance,location.z-e.p.z)}
  check(high>.35&&!e.health.dead&&!e.health.arms&&!e.health.legs&&!e.parts.length,'not a blunt hit')
  distances.push(distance)
 }
 check(distances[6]>distances[0]+1,'no power increase '+distances)
 // Retain charge when holstered; reset only on new game.
 e.place(location,player);e.tick(.05,player,true,2,true,true)
 for(let n=0;n<17;n++)frame();tool.strike();for(let n=0;n<17;n++)frame()
 check(meter.textContent.endsWith('1/6'),'recharge')
 tool.toggle();check(meter.hidden,'axe')
 tool.toggle();check(meter.hidden,'bat')
 tool.toggle();check(!meter.hidden&&meter.textContent.endsWith('1/6'),'charge lost')
 tool.reset();frame();tool.toggle();tool.toggle()
 check(meter.textContent.endsWith('0/6'),'reset')
 resetScene()
 return distances
})()
