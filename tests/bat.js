(()=>{
 const check=(v,msg)=>{if(!v)throw Error(msg)}
 const all=actors(),e=all[0],tool=axe46(),camera=new THREE.PerspectiveCamera(60,1,.01,10)
 const player={x:23.25,z:15,l:0,feet:0,grounded:true}
 const location={...player,z:13.8}
 const frame=()=>tool.tick(.05,camera,[e],player,2,false,false,false,0)
 const advance=(enemy,n)=>{while(n--)enemy.tick(.05,player,true,2,true,true)}
 resetScene()
 function launch(x,y){
  e.place(location,player);advance(e,1)
  camera.position.set(player.x,1.6,player.z)
  camera.lookAt(location.x+x,y,location.z)
  for(let i=0;i<17;i++)frame()
  const label=tool.ui.querySelector('output').textContent
  tool.strike();tool.toggle()
  for(let n=0;n<5;n++)frame()
  let high=0
  for(let n=0;n<15;n++){advance(e,1);high=Math.max(high,e.body().y)}
  const out=[label,high,location.z-e.p.z,e.p.x-location.x,e.root.rotation.y]
  check(!e.health.legs&&!e.health.arms&&!e.health.dead&&!e.parts.length,'cut with bat')
  check(high>.35,'missed '+out)
  advance(e,29)
  check(e.body().y===0&&Math.abs(e.root.rotation.x)<.01,'recovery '+out)
  return out
 }
 const head=launch(0,1.65),torso=launch(0,1.23),leg=launch(-.12,.54),arm=launch(-.235,1.19)
 check(head[1]>torso[1]&&torso[2]>leg[2]&&Math.abs(arm[4])>4,'impulses '+[head,torso,leg,arm])
 const weapon={impulses:{torso:{speed:10.8,up:5.8,deflect:0,spin:0,tilt:-1.4,rest:.85}}}
 const push=(at,from)=>{
  e.place(at,from)
  e.hit({region:{type:'torso'}},weapon,from)
  advance(e,16)
 }
 push({x:7,z:6.5,l:0},{x:7,z:5,l:0})
 check(e.p.z<7.5,'passed through wall '+e.p.z)
 const tile={l:0,plane:0,y:0}
 check(floors.hit({tile,point:new THREE.Vector3(23.25,0,6.5)})==='Boquete','hole')
 push({x:23.25,z:13.8,l:0},{x:23.25,z:15,l:0})
 check(e.p.l===-1,'fall '+JSON.stringify(e.p))
 resetScene()
 return [head,torso,leg,arm]
})()
