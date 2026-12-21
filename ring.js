'use strict'
window.makeRing=async function(canvas){
 const T=THREE,{sin,cos,PI}=Math,{order,clamp,distance}=duelRules
 const actors=await Promise.all(order.map(async id=>{
  switch(id){
   case 'gonzalo':return makeGonzalo(await gonzaloImages(),new Map())
   case 'blind':return makeCiego(await office.loadCiego())
   case 'chef':return makeChef(await office.loadChef())
   case 'strong':return loadForzudo()
   case 'jeque':return (await loadSheikh())()
   case 'manitas':return (await loadHandyman())()
   case 'paco':return (await loadPaco())()
   case 'eduardo':case 'esteban':return (await loadWind(id))()
   default:return (await loadDuo(id))()
  }
 }))
 const renderer=new T.WebGLRenderer({canvas,antialias:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.04,35)
 scene.background=new T.Color(0x101419);scene.fog=new T.FogExp2(0x11151c,.072)
 const vec=(...a)=>new T.Vector3(...a),mat=color=>new T.MeshStandardMaterial({color,roughness:.78})
 const flat=color=>new T.MeshBasicMaterial({color})
 function add(parent,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o
 }
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,16,12)
 function box(m,x,y,z,w,h,d){const o=add(scene,cube,m,x,y,z);o.scale.set(w,h,d);return o}
 function texture(n,paint){
  const c=document.createElement('canvas');c.width=c.height=n;paint(c.getContext('2d'),n)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
 }
 const floor=texture(2048,(g,n)=>{
  g.fillStyle='#484846';g.fillRect(0,0,n,n)
  for(let i=0;i<42000;i++){
   const k=i%4?3:25
   g.fillStyle=i%3?'#13151113':'#ffffff09'
   g.fillRect(Math.random()*n,Math.random()*n,Math.random()*k,Math.random()*k)
  }
  g.translate(n/2,n/2)
  for(let i=-5;i<=5;i++){
   g.fillStyle='#292a27';g.fillRect(-1024,256*i,2048,2);g.fillRect(256*i,-1024,2,2048)
   g.fillStyle='#bb9b54';g.fillRect(i*384,426,8,512);g.fillRect(i*384,-938,8,512)
  }
  g.fillStyle='#26292b';g.beginPath();g.arc(0,0,345,0,2*PI);g.fill()
  for(const [radius,color,width] of [[342,'#b52f22',19],[320,'#d7cbb4',4],[96,'#918574',2]]){
   g.beginPath();g.arc(0,0,radius,0,2*PI);g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  for(let i=0;i<72;i++){g.rotate(PI/36);g.fillStyle='#bbb099';g.fillRect(-1,296,2,i%3?7:17)}
  g.font='110px Bebas';g.fillStyle='#938979';g.textAlign='center';g.fillText('V',0,37)
  for(let i=0;i<43000;i++) {
   g.fillStyle=i%2?'#161c1d48':'#f1e9e013';g.fillRect(Math.random()*800-400,Math.random()*800-400,Math.random()*7,Math.random()*3)
  }
 })
 const ground=add(scene,new T.PlaneGeometry(16,16),new T.MeshStandardMaterial({map:floor,roughness:.73}));ground.rotation.x=-PI/2
 const steel=mat(0x282c30),cement=mat(0x64615c),red=mat(0x972d21),lightBar=flat(0xffe6bc)
 const sign=texture(512,(g,n)=>{
  g.fillStyle='#343638';g.fillRect(0,0,n,n)
  g.fillStyle='#cb3925';g.fillRect(0,350,n,38)
  g.font='180px Bebas';g.textAlign='center';g.fillStyle='#dfd5ba';g.fillText('−01',256,300)
  g.font='51px Bebas';g.fillText('TAJONAR',256,114)
 })
 const plate=new T.MeshBasicMaterial({map:sign})
 for(let i=0;i<4;i++){
  const a=i*PI/2,x=sin(a),z=cos(a)
  for(const [m,y,d,w,h] of [[cement,1.8,7.9,16,4],[red,1.22,7.78,16,.22],[steel,1.26,7.68,5,2.52],[lightBar,2.7,7.6,3,.04]]){
   box(m,d*x,y,d*z,w,h,.14).rotation.y=a
  }
  for(let j=0;j<12;j++)box(steel,7.57*x,.12+.2*j,7.57*z,5,.034,.05).rotation.y=a
  for(const side of [-1,1]){
   const X=5*x+side*2.7*z,Z=5*z-side*2.7*x
   box(cement,X,1.7,Z,.58,3.4,.58)
   box(red,X,1.15,Z,.59,.22,.59)
   add(scene,new T.PlaneGeometry(.57,.57),plate,X-.3*x,1.65,Z-.3*z).rotation.y=a+PI
  }
  box(steel,2.5*x,3.1,2.5*z,4,.09,.24).rotation.y=a
  box(lightBar,2.5*x,3.04,2.5*z,3.9,.05,.18).rotation.y=a
 }
 box(steel,0,3.58,0,16,.2,16)
 scene.add(new T.HemisphereLight(0xfff4e3,0x75849b,1.04))
 function lamp(x,y,z,color,intensity,r){
  const o=new T.PointLight(color,intensity,r,1.6);o.position.set(x,y,z);scene.add(o);return o
 }
 lamp(0,3.26,0,0xffddb4,14,7)
 lamp(-3,2.4,-3,0xff4924,12,6);lamp(3,2.4,3,0x4bd5ff,11,6)
 const key=new T.DirectionalLight(0xfff3e7,1.4);scene.add(key)
 const shade=texture(128,g=>{
  const grad=g.createRadialGradient(64,64,1,64,64,64)
  grad.addColorStop(0,'#000e');grad.addColorStop(1,'#0000');g.fillStyle=grad;g.fillRect(0,0,128,128)
 })
 const sleeve=[0x2353ad,0x1d1e23,0x535160,0x52603c,0x581d34,0x272324,0xf1dfd5,0x342923,0x262326,0x44332b,0xd7d7e9]
 const leather=[mat(0x008fa8),mat(0xe83e21),mat(0xac7150)],wrap=mat(0xeee4ce)
 // Solve elbows from shoulder and fist positions so both hands can strike independently.
 function arm(root,s,m,wide){
  const shoulder=vec(s*(wide?227:177),1365,0),elbow=vec(),hand=vec()
  const upper=add(root,new T.CylinderGeometry(wide?86:69,wide?72:54,1,12),m)
  const lower=add(root,new T.CylinderGeometry(56,40,1,12),m)
  const joint=add(root,sphere,m),cap=add(root,sphere,m)
  cap.position.copy(shoulder);cap.scale.setScalar(wide?86:69);joint.scale.setScalar(wide?69:56)
  const fist=add(root,sphere,leather[2]),thumb=add(root,sphere,leather[2])
  const fingers=Array.from({length:4},()=>add(root,sphere,leather[2]))
  const tape=add(root,new T.CylinderGeometry(57,53,1,12),wrap)
  const axis=vec(0,1,0),dir=vec(),bend=vec()
  function segment(o,a,b){
   o.position.lerpVectors(a,b,.5);dir.subVectors(a,b);o.scale.y=dir.length()+12
   o.quaternion.setFromUnitVectors(axis,dir.normalize())
  }
  return (x,y,z,role)=>{
   hand.set(x*s,y,z)
   dir.subVectors(hand,shoulder)
   const len=dir.length();dir.normalize()
   bend.set(.42*s,-1,-.28);bend.addScaledVector(dir,-bend.dot(dir)).normalize()
   elbow.lerpVectors(shoulder,hand,.47).addScaledVector(bend,Math.sqrt(Math.max(0,305**2-(len*.5)**2)))
   segment(upper,shoulder,elbow);segment(lower,elbow,hand)
   segment(tape,hand.clone().lerp(elbow,.18),hand.clone().lerp(elbow,.4))
   joint.position.copy(elbow);fist.position.copy(hand);thumb.position.set(hand.x-59*s,y-27,z-4)
   const bare=role===2
   fist.material=thumb.material=leather[role]
   if(bare){
    fist.scale.set(47,54,46);thumb.scale.set(22,34,25)
    thumb.position.set(hand.x-33*s,y+4,z+29)
   }else{fist.scale.set(76,84,86);thumb.scale.set(35,52,47)}
   fingers.forEach((finger,i)=>{
    finger.visible=bare
    if(bare){finger.position.set(hand.x+(i-1.5)*21,y+15,z+33);finger.scale.set(12,30,17)}
   })
  }
 }
 const cast=actors.map(({root,pose,anatomy},i)=>{
  const legs=[]
  for(const a of anatomy){
   if(a.type==='arm')a.node.visible=false
   if(a.type==='leg'){
    // Legacy legs animate relative to a hip pivot supplied by the game mode.
    const legacy=['blind','chef'].includes(order[i])
    const joint=legacy?a.node:a.node.parent
    const pivot=new T.Group();pivot.position.copy(joint.position)
    joint.parent.add(pivot);joint.position.set(0,0,0);pivot.add(joint)
    legs.push(pivot)
   }
  }
  const shadeMesh=add(scene,new T.PlaneGeometry(1.45,.89),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
  shadeMesh.rotation.x=-PI/2
  const body=new T.Group();body.add(root);scene.add(body)
  const fabric=mat(sleeve[i]),arms=[-1,1].map(s=>arm(root,s,fabric,["chef","strong"].includes(order[i])))
  return {id:order[i],body,root,pose,shadeMesh,arms,legs}
 })
 function place(o,x,z,yaw){
  o.body.position.set(x,0,z);o.body.rotation.y=yaw
  o.shadeMesh.position.set(x,.009,z)
 }
 let crowd,duo,quality=1,slow=0,fast=0
 function arrange({p,b}){
  duo=[p,b].map(f=>cast.find(o=>o.id===f.id))
  crowd=cast.filter(o=>!duo.includes(o))
  for(const o of cast){
   o.body.visible=o.shadeMesh.visible=true;o.root.position.set(0,0,0);o.root.rotation.set(0,0,0);o.pose(0,0,0,0,0,3,0)
  }
  crowd.forEach((o,i)=>{
   o.legs.forEach(l=>l.rotation.set(0,0,0))
   const a=2*PI*(i+.48)/crowd.length
   place(o,3*sin(a),3*cos(a),a+PI)
  })
 }
 function draw(match,time,intro,fall,shake,ms){
  slow=ms>38?slow+1:0;fast=ms>0&&ms<22?fast+1:0
  if(slow>=6){quality=Math.max(.65,quality-.175);slow=0}
  if(fast>=120){quality=Math.min(1,quality+.175);fast=0}
  const {p,b}=match,aspect=canvas.clientWidth/canvas.clientHeight
  const w=Math.min(canvas.clientWidth*devicePixelRatio,1280,920*aspect)*quality
  if(canvas.width!==Math.floor(w)||canvas.height!==Math.floor(w/aspect))renderer.setSize(w,w/aspect,false)
  const cx=(p.x+b.x)/2,cz=(p.z+b.z)/2
  const face=Math.atan2(p.x-b.x,p.z-b.z)
  const angle=p.angle-PI/2
  const k=reduce.checked?0:intro,zoom=clamp((1.1-aspect)*1.5)
  const required=Math.max(3.62,(distance(p,b)/2+.58)/(.35*aspect))
  const radius=Math.min(5.3,required)
  camera.fov=2*Math.atan(Math.tan(.375)*(1+(1-k)*(required/radius-1)))*180/PI;camera.aspect=aspect;camera.updateProjectionMatrix()
  const X=cx+sin(angle+.26)*radius,Z=cz+cos(angle+.26)*radius
  const close=1.12+1.11*zoom
  camera.position.set(X+(b.x+sin(face+.28)*close-X)*k,1.55+zoom*.4+shake,Z+(b.z+cos(face+.28)*close-Z)*k)
  camera.lookAt(cx+(b.x-cx)*k,.96+zoom*.08+k*(duo[1].root.scale.y*1410-.96-zoom*.08),cz+(b.z-cz)*k)
  key.position.copy(camera.position);key.position.y=3.1
  duo.forEach((o,i)=>{
   const f=i?b:p,h=f.attack
   const down=f.hp===0?fall:0,lean=f.hurt*2
   place(o,f.x,f.z,f.angle)
   o.root.rotation.x=-1.52*down-lean*.26+.045+.045*sin(4*time)+.06*(f.blocking?1:0)
   o.root.position.y=.13*down+.012
   o.pose(time,f.walk,f.pace,0,0,2,0)
   const t=h?h.time/h.wind:0
   const ext=h?Math.sin(PI*.5*clamp((t-.52)/.48))*clamp(1-(h.time-h.wind)/.22):0
   const wind=h?Math.sin(PI*clamp(t/.82)):0
   const twist=h?(h.hand==='left'?-1:1)*(.21*ext-.21*wind):0
   o.root.rotation.y=twist
   o.legs.forEach((l,j)=>l.rotation.set((j?-.18:.18)*(1-f.pace),0,j?.081:-.081))
   const targetY=duo[1-i].root.scale.y*1570/o.root.scale.y
   const reach=clamp((distance(p,b)-.21)/o.root.scale.y,780)
   o.arms.forEach((arm,j)=>{
    const hit=h&&j===(h.power?0:1),g=f.blocking
    if(down)arm(320,1010,100,i)
    else if(hit)arm(184-42*ext+43*wind,1450+(targetY-1450)*ext-90*wind,255+(reach-255)*ext-115*wind,i)
    else arm(g?82:158,g?1580:1440+25*sin(5*time+j),g?235:241+j*48,i)
   })
  })
  crowd.forEach((o,i)=>{
   const a=o.body.position
   const dx=camera.position.x-cx,dz=camera.position.z-cz
   // Cut away just the spectators between the lens and the fighters.
   const near=((a.x-cx)*dx+(a.z-cz)*dz)/(dx*dx+dz*dz)
   const across=Math.abs((a.x-cx)*dz-(a.z-cz)*dx)/Math.hypot(dx,dz)
   o.body.visible=o.shadeMesh.visible=!(near>0&&near<1.17&&across<1.75)
   if(!o.body.visible)return
   o.body.rotation.y=Math.atan2(cx-a.x,cz-a.z)
   const wave=Math.sin((3+i*.16)*time+i*2)
   o.root.position.y=Math.max(0,wave)*(.034+fall*.09)
   o.root.rotation.z=.04*wave
   o.arms.forEach((arm,j)=>{
    const lift=.5+.5*sin(time*(4+i*.13)+i+j*2)
    if((i+j)%3===0&&!fall)arm(170,1170+lift*168,370,2)
    else arm(255,1540+lift*345,242,2)
   })
  })
  renderer.render(scene,camera)
 }
 return {draw,arrange}
}
