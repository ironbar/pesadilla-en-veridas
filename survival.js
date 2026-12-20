'use strict';
window.makeSurvival=function({loadCiego,loadChef,T,world,root,eye,floors,rise,fx,struck,lightActor,restart,leave,reduce,uniforms}){
 const ui=document.createElement('div')
 ui.id='survival';ui.hidden=true
 ui.innerHTML=`<style>
 #floor.opening :is(header,aside,.stats,#shells,.reticle,#shoot,footer){display:none}
 #floor #skipOrbit{display:none;position:absolute;bottom:6%;right:4%}
 #floor.opening #skipOrbit{display:block}
 #floor.opening #survival output{top:78%}
 #floor.horde footer{bottom:19%;pointer-events:none}#floor.horde small{font-size:13px}
 #survival{font:20px Bebas;letter-spacing:.07em;color:#fff4df;pointer-events:none;position:absolute;inset:0}
 #survival .stats,#floor #shells{position:absolute;background:linear-gradient(100deg,#0c1016f5,#0d131bba);border-left:3px solid #d3513a;border-radius:2px;display:flex;align-items:center;gap:14px;padding:8px 14px;left:3%;bottom:4%;font:21px Bebas;letter-spacing:.07em}
 #survival .hearts{color:#ff634d;font:22px system-ui;letter-spacing:3px}
 #survival time{color:#e4c9a8;border-left:1px solid #fff4;padding-left:13px;font-variant-numeric:tabular-nums}
 #floor #shells{right:3%;left:auto;border-left:0;border-right:3px solid #f3bf73;min-height:44px}
 #shells span{display:flex;gap:4px}#shells em{width:7px;height:18px;border-radius:2px;background:#d74930;border-bottom:4px solid #ffcf82;box-shadow:inset 2px 0 #ffffff35}
 #survival .reticle{position:absolute;left:50%;top:50%;width:4px;height:4px;border-radius:50%;background:white;transform:translate(-50%,-50%);box-shadow:0 0 4px black}
 #survival .reticle:before{content:'';position:absolute;inset:-1.7vh;border:1.5px solid #fffC;border-radius:100%;box-shadow:0 0 3px #0006}
 #survival .hit:after{content:'×';position:absolute;left:50%;top:50%;transform:translate(-50%,-52%);font:32px system-ui;color:#ff6446}
 #survival output{position:absolute;left:50%;top:56%;transform:translateX(-50%);color:#ffda99;text-shadow:0 1px 5px #000,0 1px 5px #000;white-space:nowrap}
 #floor #shoot{display:none;position:absolute;right:6%;bottom:17%;width:88px;height:88px;border-radius:50%;border:1px solid #fff8;background:#792b24bd}
 #survival .end{position:absolute;inset:0;background:radial-gradient(ellipse,#0c1017c9,#06080bf7);text-align:center;pointer-events:auto}
 #survival .end:not([hidden]){display:flex;flex-direction:column;align-items:center;justify-content:center;gap:15px}
 #survival .end h2{font-size:clamp(38px,8vw,95px);color:#f3e8d4;letter-spacing:.035em}
 #survival .end strong{color:#fc7258;letter-spacing:.25em;font-weight:400}
 #floor .end button{padding:12px 23px;background:#ffffff16;margin:5px}
 #floor .end button:first-child{background:#9e342b}
 #floor .end button:hover{background:#c45139}
 @media(pointer:coarse){#floor #shoot{display:block}#survival .stats{top:calc(3% + 50px);bottom:auto}}
 @media(max-width:720px){#floor #shells,#survival .stats{font-size:16px;gap:7px;padding:6px 8px}#survival .hearts{font-size:17px}#shells em{height:13px;width:5px}}
 </style>
 <button id="skipOrbit">Saltar</button><div class="stats"><span class="hearts"></span><span class="kills"></span><time></time></div>
 <button id="shells" aria-label="Recargar"><span>${'<em></em>'.repeat(6)}</span><div></div></button>
 <div class="reticle"></div><output></output><button id="shoot">Disparar</button>
 <div class="end" hidden><strong>Supervivencia</strong><h2>Fin de la partida</h2><div class="score"></div><div><button>Reintentar</button><button>Menú</button></div></div>`
 root.append(ui)
 const el=q=>ui.querySelector(q),end=el('.end'),message=el('output'),cross=el('.reticle')
 el('#skipOrbit').onclick=()=>{skip=true}
 el('#shoot').onpointerdown=e=>{e.preventDefault();strike()}
 el('#shells').onclick=reload
 el('.end button').onclick=restart;el('.end button:last-child').onclick=leave
 const gun=shotgun(T),ray=new T.Raycaster(),frustum=new T.Frustum(),matrix=new T.Matrix4()
 const live=[],bench=[],models=new Map(),bodies=[],templates=new Map()
 const mode={live,reset,stop,tick,draw(renderer){if(!mode.intro||progress>0)gun.draw(renderer)},strike,reload,over:false,flash:0,speed:2}
 let lives,kills,time,immune,ammo,cool,load,wantsReload,queued,notice,next,images,active,painted
 const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
 function say(s,d=.9){message.textContent=s;notice=d}
 function hud(){
  const stamp=[lives,kills,Math.floor(time),ammo,load>0].join('/')
  if(stamp===painted)return
  painted=stamp
  el('.hearts').textContent='♥'.repeat(lives)+'♡'.repeat(3-lives)
  el('.kills').textContent=kills+(kills===1?' baja':' bajas')
  el('time').textContent=clock(time)
  el('#shells div').textContent=load?'Recargando':ammo+' / 6'
  ui.querySelectorAll('em').forEach((o,i)=>o.style.opacity=i<ammo?1:.19)
 }
 function hurt(){
  if(immune>0||mode.over)return
  immune=1.65;struck();lives--
  if(lives){say('−1 vida');return}
  mode.over=true
  if(document.pointerLockElement)document.exitPointerLock()
  let record=0
  try{
   record=Math.max(time,Number(localStorage.getItem('pesadilla.zombi'))||0)
   localStorage.setItem('pesadilla.zombi',record)
  }catch{}
  el('.score').textContent=clock(time)+'   ·   '+kills+' bajas'+(record?'   ·   Récord '+clock(record):'')
  end.hidden=false
 }
 function recycle(e){
  e.reset();e.bodyMask=0;bench.push(e)
 }
 let dressed=false,progress=0,skip=false,dressing
 function stop(){
  clearSpray();mode.intro=false;mode.ready=null;root.classList.remove('opening')
  eye.fov=72;eye.updateProjectionMatrix()

  root.classList.remove('horde');active=false;ui.hidden=true
  live.splice(0).forEach(recycle)
  for(const ref of batches)ref.batch.visible=false
  for(const body of bodies.splice(0)){
   body.group.removeFromParent()
   for(const g of body.marks)g.dispose()
  }
 }
 function reset(retry=false){
  stop();root.classList.add('horde');active=true;ui.hidden=false;end.hidden=true
  skip=retry||reduce.checked;progress=0;mode.intro=!skip||!dressed
  root.classList.toggle('opening',mode.intro)
  if(!mode.intro)gun.orbit(1,eye)
  if(!dressing)dressing=loadCiego().then(images=>{gun.dress(images);dressed=true}).catch(err=>{
   console.error(err);dressing=null;dressed=true;skip=true
  })
  mode.over=wantsReload=queued=false;lives=3;ammo=6;next=.35
  kills=time=immune=cool=load=mode.flash=0;painted='';cross.classList.remove('hit')
  const ticket=++generation
  deck.length=0
  const ids=mode.enemy==='all'?Object.keys(loaders):[mode.enemy]
  images=ids.every(id=>factories.has(id))
  hud();say(images?'':'Preparando la horda…',Infinity)
  if(!images){
   mode.intro=true;root.classList.add('opening')
   Promise.all(ids.map(async id=>{
    if(!factories.has(id))factories.set(id,await loaders[id]())
   })).then(()=>{
    if(active&&ticket===generation){images=true;say('')}
   }).catch(err=>{
    console.error(err)
    if(active&&ticket===generation){mode.intro=false;root.classList.remove('opening');say('Error al cargar · Vuelve al menú',Infinity)}
   })
  }
 }
 const factories=new Map(),deck=[],maps=new WeakMap()
 let generation=0
 const loaders={
  gonzalo:async()=>{const data=await gonzaloImages();return ()=>makeGonzalo(data,models)},
  strong:loadForzudoFactory,
  victor:()=>loadDuo('victor'),
  maria:()=>loadDuo('maria'),
  eduardo:()=>loadWind('eduardo'),
  esteban:()=>loadWind('esteban'),
  jeque:loadSheikh,manitas:loadHandyman,
  chef:async()=>{const data=await loadChef();return ()=>makeChef(data)},
  blind:async()=>{const data=await loadCiego();return ()=>makeCiego(data)}
 }
 // Shuffle one of each. Consume a choice only after a successful spawn.
 function nextEnemy(){
  if(mode.enemy!=='all')return mode.enemy
  if(!deck.length){
   deck.push(...Object.keys(loaders))
   for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
   }
  }
  return deck[deck.length-1]
 }
 function recruit(id=nextEnemy()){
  const actor=factories.get(id)()
  actor.root.traverse(o=>{
   const map=o.material?.map
   if(!map?.image)return
   if(maps.has(map.image))o.material.map=maps.get(map.image)
   else maps.set(map.image,map)
  })
  const e=makeHunt(T,world,floors,rise,actor,hurt,fx,lightActor,mode)
  e.enemy=id;return e
 }
 function acquire(id){
  const i=bench.findIndex(e=>e.enemy===id)
  return i<0?recruit(id):bench.splice(i,1)[0]
 }
 // A full-height solid partition must cover the entire width of the spawn.
 function concealed(player,p){
  if(floors.onStairs(player.x,player.z,player.l))return false
  return floors[p.l].opaque.some(({vertical,fixed,lo,hi})=>{
   const u=vertical?'x':'z',v=vertical?'z':'x'
   for(const dx of [-.85,.85])for(const dz of [-.85,.85]){
    const t=(fixed-player[u])/(p[u]+dx-player[u])
    const z=player[v]+t*(p[v]+dz-player[v])
    if(!(t>0&&t<1&&z>lo&&z<hi))return false
   }
   return true
  })
 }
 // Otherwise require the entire spawn sphere to be outside the camera frustum.
 function spawn(player){
  const e=acquire(nextEnemy())
  e.sync()
  let best,score=Infinity
  const sphere=new T.Sphere(new T.Vector3(),1.42)
  for(let i=0;i<100;i++){
   const a=Math.random()*Math.PI*2,r=6+Math.random()*9
   const x=Math.floor((player.x+r*Math.sin(a))*5),z=Math.floor((player.z+r*Math.cos(a))*5)
   if(x<2||x>=173||z<2||z>=110||!e.canSpawn(x,z,player.l))continue
   const p={x:(x+.5)/5,z:(z+.5)/5,l:player.l}
   if(floors.onStairs(p.x,p.z,p.l)||live.some(o=>o.p.l===p.l&&Math.hypot(p.x-o.p.x,p.z-o.p.z)<2))continue
   sphere.center.set(p.x,p.l*rise+.9,p.z)
   if(frustum.intersectsSphere(sphere)&&!concealed(player,p))continue
   const route=e.path(p,player)
   if(!route.length)continue
   const cost=route.length+Math.random()*24
   if(cost<score){score=cost;best=p}
   if(i>18||score<49)break
  }
  if(!best){bench.push(e);return false}
  if(mode.enemy==='all')deck.pop()
  e.place(best,player);e.hp=100;e.bodyMask=0;live.push(e)
  return true
 }
 // The last frame of the fall has fixed joint angles. Share its geometry across
 // bodies, keeping individual world transforms, pellet marks and loose parts.
 // Use a lower density triangle grid only at distance. Keep the texture,
 // silhouette, resting transform and separated parts, with no expiry timer.
 function frozen(o,far){
  const g=o.geometry.clone(),rings=o.userData.rings
  if(far&&rings&&!o.geometry.drawRange.start&&!Number.isFinite(o.geometry.drawRange.count)){
   const {columns:w,rows:h}=rings,indices=[],step=w>80?5:3
   for(let j=0;j<h;j+=step)for(let i=0;i<w;i+=step){
    const a=j*(w+1)+i,b=Math.min(j+step,h)*(w+1)+i,n=Math.min(step,w-i)
    indices.push(a,a+n,b,b,a+n,b+n)
   }
   g.setIndex(indices)
  }
  return g
 }
 function archive(e){
  const group=new T.Group(),marks=[],pieces=[]
  world.add(group)
  const kind=e.enemy+'/'+(e.bodyMask||0)
  for(const [i,node] of [e.root,e.shadow,...e.parts.map(p=>p.group)].entries()){
   node.visible=true
   node.updateWorldMatrix(true,true)
   let j=0
   node.traverseVisible(o=>{
    if(!o.isMesh)return
    if(o.geometry.attributes.mark){
     if(!templates.has('mark'))templates.set('mark',{material:o.material.clone()})
     const m=new T.Mesh(o.geometry.clone(),templates.get('mark').material)
     marks.push(m.geometry);m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);group.add(m)
     return
    }
    // Individual hair strands are already represented by the textured scalp.
    if(o.userData.decoration&&o.geometry.attributes.position.count>10000)return
    // Shotgun tears vary per arm and per hit. Archive their actual cut rings.
    if(o.userData.temporary||Number.isFinite(o.geometry.drawRange.count)){
     const m=new T.Mesh(o.geometry.clone(),o.material)
     marks.push(m.geometry);m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);group.add(m)
     return
    }
    const key=kind+'/'+i+'/'+j++
    if(!templates.has(key)){
     const make=far=>({geometry:frozen(o,far),material:o.material})
     const near=make(false),far=o.userData.rings?make(true):near
     templates.set(key,{near,far})
    }
    pieces.push({ref:templates.get(key),transform:o.matrixWorld.clone()})
   })
  }
  bodies.push({group,marks,p:{...e.p},pieces,center:e.root.position.clone()})
 }
 // Reuse a draw call for each matching part across every visible resting body.
 const batches=new Set(),volume=new T.Sphere(new T.Vector3(),2.3)
 function showBodies(player){
  for(const ref of batches)ref.batch.count=0
  for(const b of bodies){
   volume.center.copy(b.center)
   b.group.visible=(b.p.l===player.l||floors.onStairs(b.p.x,b.p.z,b.p.l)&&floors[b.p.l].building.visible)&&frustum.intersectsSphere(volume)
   if(!b.group.visible)continue
   const near=b.center.distanceTo(eye.position)<5
   for(const piece of b.pieces){
    const ref=near?piece.ref.near:piece.ref.far
    let m=ref.batch
    if(!m||m.count===m.instanceMatrix.count){
     const n=new T.InstancedMesh(ref.geometry,ref.material,m?m.count*2:8)
     n.count=m?.count||0;n.frustumCulled=false
     if(m){n.instanceMatrix.array.set(m.instanceMatrix.array);m.removeFromParent();m.dispose()}
     batches.add(ref);world.add(n);ref.batch=m=n
    }
    m.setMatrixAt(m.count++,piece.transform)
   }
  }
  for(const ref of batches){
   const b=ref.batch
   b.visible=!!b.count
   if(b.visible)b.instanceMatrix.needsUpdate=true
  }
 }
 function reload(){
  if(!mode.over&&!load&&ammo<6)wantsReload=true
 }
 function strike(){
  if(mode.intro){skip=true;return}
  if(!mode.over&&images&&cool<=0&&ammo)queued=true
 }
 // Short airborne spray and persistent splashes are separate from pooled actors.
 const drops=[],dummy=new T.Object3D(),splashes=[]
 const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({vertexColors:false}),512)
 spray.frustumCulled=false;spray.count=0;world.add(spray)
 const paint=new T.CircleGeometry(1,9),stain=new T.MeshBasicMaterial({color:0x660d14,transparent:true,opacity:.83,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 function burst(point,head,side,e){
  fx('burst',0)
  const count=reduce.checked?22:head?108:72
  const forward=eye.getWorldDirection(new T.Vector3())
  for(let i=0;i<count;i++){
   const velocity=new T.Vector3().randomDirection().multiplyScalar(.65+Math.random()*2.75)
   velocity.y+=1.05
   velocity.addScaledVector(forward,Math.random()*2)
   if(side)velocity.addScaledVector(new T.Vector3(side,0,0).applyQuaternion(e.root.quaternion),1.05)
   const size=(head?.035:.028)*(i%9?.21+.55*Math.random():1.32)
   drops.push({pos:point.clone(),velocity,size,age:0,floor:e.root.position.y,l:e.p.l,
    color:new T.Color([0x990912,0xbf1015,0x640513,0xe02a1c,0x530913][i%5])})
  }
  if(drops.length>512)drops.splice(0,drops.length-512)
 }
 function updateSpray(dt){
  let n=0
  for(let i=drops.length-1;i>=0;i--){
   const d=drops[i],p=d.pos,v=d.velocity
   v.y-=9.81*dt;d.age+=dt
   p.addScaledVector(v,dt)
   if(p.y<=d.floor+.019||d.age>1.3){
    drops.splice(i,1)
    if(d.size>.011&&!floors.onStairs(p.x,p.z,d.l)){
     const list=splashes[d.l]??=[]
     let batch=list.at(-1)
     if(!batch||batch.count===256){
      batch=new T.InstancedMesh(paint,stain,256);batch.count=0;batch.frustumCulled=false
      list.push(batch);world.add(batch)
     }
     dummy.position.set(p.x,d.floor+.019,p.z)
     dummy.rotation.set(-Math.PI/2,0,Math.atan2(-v.z,v.x))
     dummy.scale.set(d.size*(2+Math.random()*2),d.size*1.6,1)
     dummy.updateMatrix();batch.setMatrixAt(batch.count++,dummy.matrix);batch.instanceMatrix.needsUpdate=true
    }
    continue
   }
   if(!floors[d.l].building.visible)continue
   dummy.position.copy(p);dummy.lookAt(p.x+v.x,p.y+v.y,p.z+v.z)
   dummy.scale.set(d.size,d.size,d.size*(1+Math.min(3,v.length()*.57)))
   dummy.updateMatrix();spray.setMatrixAt(n,dummy.matrix);spray.setColorAt(n++,d.color)
  }
  spray.count=n;spray.instanceMatrix.needsUpdate=true
  if(spray.instanceColor)spray.instanceColor.needsUpdate=true
  for(const l of [-1,0,1])for(const batch of splashes[l]||[])batch.visible=floors[l].building.visible
 }
 function clearSpray(){
  drops.length=spray.count=0
  for(const l of [-1,0,1])for(const batch of splashes[l]?.splice(0)||[]){batch.removeFromParent();batch.dispose()}
 }
 function fire(player){
  queued=wantsReload=false;load=0;ammo--;cool=.82;mode.flash=1
  fx('blast',0)
  if(!reduce.checked)uniforms.pulse.value=.75
  const trace=floors.cast(eye,26),contacts=new Map()
  const impacts=new Map(),rotation=Math.random()*Math.PI*2
  // Cast from the actual camera. The central pellet follows the dot exactly.
  for(let i=0;i<9;i++){
   const a=rotation+i*2.4,r=.041*Math.sqrt(i/8)
   ray.set(eye.position,new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,-1).normalize().applyQuaternion(eye.quaternion))
   ray.far=26
   let target,hit
   for(const e of live){
    if(e.health.dead||!e.root.visible)continue
    const h=e.pick(ray,true)
    if(h&&h.distance<ray.far){hit=h;target=e;ray.far=h.distance}
   }
   const surface=trace(ray)
   if(surface){
    const key=surface.owner||surface.tile
    if(key&&!contacts.has(key))contacts.set(key,surface)
    continue
   }
   if(!hit)continue
   if(!impacts.has(target))impacts.set(target,[])
   impacts.get(target).push(hit)
  }
  let floorHit=false
  for(const contact of contacts.values()){
   if(contact.tile&&floorHit)continue
   const result=floors.hit(contact,2)
   if(result==='Boquete')floorHit=true
   if(result&&!impacts.size)say(result,.55)
  }
  if(impacts.size)cross.classList.add('hit')
  for(const [e,pellets] of impacts){
   const headshot=pellets.some(h=>['head','neck'].includes(h.region.type))
   for(const h of pellets)e.hp-=h.region.type==='torso'?23:14
   const lethal=headshot||e.hp<=0
   const blast=(p,head,side)=>{
    e.bodyMask=(e.bodyMask||0)|(head?1:side<0?2:4)
    burst(p,head,side,e)
   }
   e.hit(pellets[0],{pellets,lethal,burst:blast,stun:.32},player)
   if(!lethal)continue
   kills++
   if(kills%10===0&&lives<3){lives++;say('+1 vida',1.45)}
   else if(headshot&&notice<=0)say('¡A la cabeza!',.62)
  }
 }
 function tick(dt,camera,unused,player,door,blocked,night,torch,walk){
  if(mode.intro){
   if(!dressed||!images){
    if(!dressed)say('Preparando a El Ciego…',.2)
    return true
   }
   progress=skip?1:Math.min(1,progress+dt/3.15)
   gun.animate(eye.aspect,0,0,0,0,reduce.checked)
   gun.orbit(progress,eye)
   if(progress===1){
    mode.intro=false;root.classList.remove('opening');mode.ready?.();say('')
   }
   return true
  }
  eye.updateMatrixWorld()
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
  if(images)time+=dt
  immune-=dt;next-=dt;notice-=dt
  if(notice<=0&&message.textContent)message.textContent=''
  mode.speed=Math.min(3.55,2.05+time*.012)
  if(images&&next<=0&&live.length<Math.min(7,3+Math.floor(time/22))){
   next=spawn(player)?Math.max(.82,2.75-time*.018):.4
  }
  for(const e of [...live]){
   e.tick(dt,player,false,door)
   if(e.health.dead&&e.settled()){
    archive(e);live.splice(live.indexOf(e),1);recycle(e)
   }
  }
  showBodies(player)
  if(cool>.54&&cool-dt<=.54)fx('pump',0)
  cool=Math.max(0,cool-dt);mode.flash=Math.max(0,mode.flash-dt*11)
  if(cool<.66)cross.classList.remove('hit')
  if(queued&&!mode.over)fire(player)
  if((wantsReload||!ammo)&&!cool&&!load){
   wantsReload=false;load=.51
  }
  if(load>0&&(load-=dt)<=0){fx('shell',0);load=++ammo<6?.48:0}
  updateSpray(dt)
  gun.animate(eye.aspect,walk,cool,load,mode.flash,reduce.checked)
  hud()
  return true
 }
 return mode
}

// First-person 12 gauge. Local -Z follows the bore, with a sliding walnut fore-end.
function shotgun(T){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.01,4),gun=new T.Group(),pump=new T.Group()
 scene.add(gun);gun.add(pump)
 const key=new T.DirectionalLight(0xffe6ce,2),edge=new T.DirectionalLight(0xb7d9ff,3)
 key.position.set(1,3,1);edge.position.set(-2,1,-3)
 scene.add(key,edge,new T.HemisphereLight(0xd2dbff,0x92755e,1.05))
 const material=(color,metalness=.1,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const blue=material(0x394252,.64,.31),iron=material(0x1d2129,.54,.43),silver=material(0x8c939b,.7,.25)
 const rubber=material(0x101218),leather=material(0x302a29),brass=material(0xe4ac51,.58),red=material(0xa32a1e)
 const cn=document.createElement('canvas');cn.width=512;cn.height=128
 const ctx=cn.getContext('2d')
 ctx.fillStyle='#874327';ctx.fillRect(0,0,512,128)
 for(let i=0;i<500;i++){
  const y=Math.random()*135
  ctx.strokeStyle=i%3?'#1e060221':'#ffc1702b';ctx.beginPath()
  ctx.moveTo(0,y);ctx.bezierCurveTo(160,y-15*Math.random(),370,y+12*Math.random(),512,y);ctx.stroke()
 }
 const walnut=material(0xffffff,.07,.37);walnut.map=new T.CanvasTexture(cn);walnut.map.colorSpace=T.SRGBColorSpace
 function mesh(geo,mat,x,y,z,parent=gun){
  const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z);return m
 }
 function tube(r,len,x,y,z,mat,parent){
  const m=mesh(new T.CylinderGeometry(r,r,len,36),mat,x,y,z,parent);m.rotation.x=Math.PI/2;return m
 }
 function box(w,h,d,x,y,z,mat,parent){return mesh(new T.BoxGeometry(w,h,d),mat,x,y,z,parent)}
 function oval(w,h,d,x,y,z,mat,parent){
  const m=mesh(new T.SphereGeometry(1,24,16),mat,x,y,z,parent);m.scale.set(w,h,d);return m
 }
 tube(.017,.74,0,0,-.60,blue)
 tube(.013,.002,0,0,-.971,new T.MeshBasicMaterial({color:0x07080a}))
 tube(.016,.54,0,-.037,-.53,iron)
 for(const z of [-.79,-.755,-.32])tube(.0185,.014,0,-.037,z,silver)
 box(.024,.038,.024,0,-.026,-.77,iron)
 box(.009,.004,.66,0,.022,-.622,iron)
 for(let i=0;i<10;i++)box(.008,.01,.018,0,.017,-.33-.066*i,blue)
 oval(.0038,.004,.009,0,.027,-.94,new T.MeshBasicMaterial({color:0xff4a21}))
 const profile=new T.Shape()
 profile.moveTo(-.025,-.054);profile.lineTo(.025,-.054);profile.lineTo(.025,0)
 profile.quadraticCurveTo(.024,.019,0,.019);profile.quadraticCurveTo(-.024,.019,-.025,0)
 mesh(new T.ExtrudeGeometry(profile,{depth:.214,bevelSize:.003,bevelThickness:.004,bevelSegments:3}),blue,0,0,-.32)
 box(.02,.004,.11,0,.019,-.17,iron)
 for(const x of [-.012,.012])box(.006,.011,.024,x,.024,-.216,iron)
 for(const z of [-.15,-.282])tube(.003,.003,0,.022,z,silver).rotation.x=0
 tube(.034,.225,0,-.04,-.548,walnut,pump).scale.z=1.12
 for(let i=0;i<17;i++)tube(.035,.003,0,-.04,-.642+i*.012,iron,pump).scale.z=1.12
 box(.016,.01,.27,0,-.046,-.37,silver)
 box(.016,.054,.148,-.032,-.023,-.206,rubber)
 for(let i=0;i<5;i++){
  const z=-.265+.029*i
  for(const [y,r,h,mat] of [[-.028,.012,.06,red],[.005,.0127,.012,brass],[.012,.006,.002,iron],[.013,.0035,.002,silver],[-.03,.013,.024,iron]])
   tube(r,h,-.044,y,z,mat).rotation.x=0
 }
 oval(.038,.054,.13,0,-.052,-.066,walnut)
 // Both grips live on the gun. The left wrist follows the sliding fore-end,
 // while the shoulder stays fixed and the elbow bends to absorb its travel.
 const skin=material(0xd59371,.02,.68),nail=material(0xe4ac91,.03,.48)
 const V=(...v)=>new T.Vector3(...v)
 function finger(parent,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>V(...p)))
  mesh(new T.TubeGeometry(path,15,r,10,false),skin,0,0,0,parent)
  const tip=points.at(-1)
  oval(r,r,r,...tip,skin,parent)
  return tip
 }
 const left=V(-.047,-.098,-.442),right=V(.044,-.092,-.008)
 oval(.042,.023,.059,-.014,-.085,-.503,skin,pump).rotation.z=-.29
 oval(.024,.031,.048,-.035,-.086,-.469,skin,pump)
 for(let i=0;i<4;i++){
  const z=-.548+i*.021,h=-.032-i*.004
  const tip=finger(pump,[[-.017,-.09,z],[.016,-.086,z],[.037,-.067,z],[.044,-.047,z],[.037,h,z]],.0105-i*.0005)
  oval(.003,.007,.006,tip[0]+.009,h-.003,z,nail,pump)
 }
 finger(pump,[[-.039,-.085,-.467],[-.05,-.067,-.478],[-.047,-.039,-.504],[-.042,-.028,-.531]],.014)
 oval(.003,.008,.01,-.055,-.029,-.529,nail,pump)
 // Pistol grip, trigger guard and cheek rest.
 oval(.029,.074,.035,0,-.089,-.088,walnut).rotation.x=-.44
 oval(.038,.063,.125,0,-.049,.011,walnut)
 box(.065,.11,.015,0,-.056,.124,rubber)
 const loop=new T.CatmullRomCurve3([V(0,-.05,-.17),V(0,-.084,-.164),V(0,-.084,-.115),V(0,-.049,-.103)])
 mesh(new T.TubeGeometry(loop,20,.004,10),iron,0,0,0)
 oval(.006,.016,.006,0,-.061,-.137,iron)
 oval(.022,.048,.052,.035,-.096,-.055,skin)
 for(let i=0;i<3;i++){
  const y=-.095-i*.018
  finger(gun,[[.039,y,-.066],[.027,y,-.104],[.004,y,-.116],[-.024,y,-.107],[-.029,y,-.087]],.01)
 }
 finger(gun,[[.042,-.073,-.077],[.035,-.068,-.129],[.016,-.067,-.149],[-.006,-.066,-.147]],.01)
 finger(gun,[[.038,-.079,-.04],[.006,-.087,-.038],[-.035,-.067,-.056],[-.038,-.068,-.092]],.014)
 const arms=[]
 let body
 function dress(images){
  if(body)return
  body=makeCiego(images).root
  body.position.set(0,-1.61,.09);body.rotation.y=Math.PI
  scene.add(body)
  for(const s of [-1,1]){
   const sleeve=body.getObjectByName('Brazo '+s),fore=sleeve.getObjectByName('Antebrazo')
   fore.getObjectByName('Mano').removeFromParent()
   const upper=sleeve.children[0]
   upper.geometry.translate(-s*169,-1380,0)
   scene.add(upper,fore);sleeve.removeFromParent()
   upper.position.set(-s*.18,-.229,.09-s*.058)
   const source=V(s*64,-249,0)
   const roll=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI)
   const elbowSkin=oval(.043,.043,.043,0,0,0,skin,scene)
   arms.push(()=>{
    const wrist=(s===1?pump:gun).localToWorld((s===1?left:right).clone())
    const delta=wrist.clone().sub(upper.position),d=delta.length()
    delta.normalize()
    const out=V(-s*.62,-1,.38).projectOnPlane(delta).normalize()
    const along=(d*d+.272**2-.252**2)/(2*d)
    const elbow=upper.position.clone().addScaledVector(delta,along).addScaledVector(out,Math.sqrt(Math.max(.002,.272**2-along**2)))
    const a=elbow.clone().sub(upper.position),b=wrist.sub(elbow)
    upper.scale.setScalar(a.length()/source.length())
    upper.quaternion.setFromUnitVectors(source.clone().applyQuaternion(roll).normalize(),a.normalize()).multiply(roll)
    fore.position.copy(elbow);elbowSkin.position.copy(elbow)
    fore.scale.set(.001,b.length()/237,.001)
    fore.quaternion.setFromUnitVectors(V(0,-1,0),b.normalize()).multiply(roll)
   })
  }
 }
 function orbit(t,eye){
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  const u=ease((t-.1)/.9),a=.45+u*1.48,k=ease((t-.55)/.45)
  const r=(1.44-.78*u)*(1-k)
  camera.position.set(-r*Math.sin(a),-.19*(1-u)+.043*Math.sin(Math.PI*u),-r*Math.cos(a)-.19*ease((t-.58)/.19)*(1-ease((t-.86)/.14)))
  camera.lookAt(0,-.225*(1-u),-.095-.94*ease((t-.38)/.58))
  camera.fov=60;camera.updateProjectionMatrix()
  if(body){
   body.visible=t<.84
   const low=1-ease((t-.29)/.42)
   gun.rotation.x-=.4*low
   gun.rotation.y+=.21*low
   gun.position.y-=.056*low
   for(const solve of arms)solve()
   body.getObjectByName('Cabeza').rotation.y=.14*(1-u)
  }
  // Match the office camera to the view-model camera through the whole orbit.
  eye.position.add(camera.position.clone().applyQuaternion(eye.quaternion))
  eye.quaternion.multiply(camera.quaternion)
  eye.fov=60+12*ease((t-.7)/.3);eye.updateProjectionMatrix()
 }
 const flash=new T.PointLight(0xff9940,0,1.3);flash.position.set(0,.1,-.85);gun.add(flash)
 const flame=new T.Group();gun.add(flame)
 for(let i=0;i<10;i++){
  const m=mesh(new T.ConeGeometry(.035,.16+Math.random()*.2,7),new T.MeshBasicMaterial({color:i%2?0xffab35:0xffffce,transparent:true,opacity:.78,blending:T.AdditiveBlending}),0,0,-1.02,flame)
  m.rotation.set(-Math.PI/2+Math.random()-.5,Math.random()-.5,0)
 }
 return {
  dress,orbit,
  animate(aspect,walk,cool,load,f,reduced){
   camera.aspect=aspect;camera.updateProjectionMatrix()
   const kick=reduced?0:Math.pow(cool/.82,7),slide=Math.max(0,1-Math.abs(cool-.4)*6)
   const sway=reduced?0:.004*Math.sin(walk),w=Math.min(1,aspect/.95)
   gun.position.set(.158*w+sway,-.157+kick*.016-.029*!!load,.0+kick*.072)
   gun.rotation.set(.059+kick*.12-.095*!!load,.107*w,-.042-(load&&!reduced?.54:0))
   pump.position.z=.087*slide
   for(const solve of arms)solve()
   flame.visible=f>.19;flash.intensity=f*.85
  },
  draw(renderer){
   const auto=renderer.autoClear;renderer.autoClear=false
   renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=auto
  }
 }
}
