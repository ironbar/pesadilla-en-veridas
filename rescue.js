'use strict'
window.makeRescue=function({T,world,root,eye,floors,rise,fx,struck,lightActor,restart,leave,reduce,uniforms}){
 const point=(x,z,l=0)=>({x,z,l}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const sites=[
  point(5.9,5.5,-1),point(28.5,5.1,-1),point(8.5,1.93),
  point(4.1,6.1,1),point(28.1,15.87,1)
 ]
 // One captor and 39 patrols. The final waypoint is the starting position.
 const routes=[
  [[23.3,4.9],[23.3,15.7],[25.9,10.9]],
  [[10.5,14.3],[4.3,8.5],[1.9,13.1]],
  [[0.9,1.9],[10.1,1.9],[12.9,5.7]],
  [[14.9,1.3],[21.9,5.5],[17.3,6.1]],
  [[34.5,1.7],[30.3,5.9],[30.1,12.3]],
  [[31.7,20.5],[26.9,20.3],[22.9,19.5]],
  [[1.9,19.7],[5.5,17.3],[8.3,16.9]],
  [[12.9,6.1,1],[8.7,6.1,1],[2.5,5.7,1]],
  [[32.9,11.1,1],[31.5,5.9,1],[30.5,14.9,1]],
  [[1.3,14.5,1],[4.1,10.3,1],[9.7,14.3,1]],
  [[1.9,17.9,1],[8.9,15.9,1],[12.1,20.9,1]],
  [[18.1,3.7,1],[18.9,5.9,1],[22.5,5.7,1]],
  [[23.9,15.9,1],[27.9,20.5,1],[29.7,16.3,1]],
  [[8.9,10.1,-1],[4.9,3.9,-1],[10.9,15.9,-1]],
  [[26.7,8.7,-1],[29.5,14.3,-1],[25.1,15.9,-1]],
  [[2.9,7.9,-1],[8.5,17.7,-1],[7.7,21.1,-1]],
  [[15.9,19.5,-1],[21.7,19.7,-1],[25.7,19.7,-1]],
  [[17.9,2.1,-1],[12.5,2.3,-1],[20.5,2.1,-1]],
  [[31.9,18.1,-1],[31.5,21.5,-1],[30.1,18.5,-1]],
  [[31.9,1.9],[33.9,3.9],[32.9,3.9]],
  [[32.9,7.3],[31.3,8.9],[33.9,9.7]],
  [[33.9,14.9],[31.3,15.9],[32.9,16.9]],
  [[8.9,1.9],[4.7,4.1],[1.9,4.9]],
  [[4.1,9.9],[4.9,13.9],[3.9,12.7]],
  [[26.5,4.1],[29.7,5.9],[26.9,8.9]],
  [[9.9,16.9],[11.9,15.5],[10.9,19.3]],
  [[0.7,1.3,1],[5.5,5.1,1],[8.9,1.9,1]],
  [[2.9,6.9,1],[4.9,9.1,1],[7.3,12.3,1]],
  [[19.9,4.9,1],[19.9,0.9,1],[18.9,0.9,1]],
  [[27.9,5.1,1],[31.9,0.7,1],[25.3,2.9,1]],
  [[32.1,14.9,1],[31.9,18.5,1],[31.1,20.1,1]],
  [[10.9,17.9,1],[13.9,19.9,1],[7.7,20.9,1]],
  [[15.9,14.7,1],[19.9,16.9,1],[19.9,20.9,1]],
  [[1.1,1.9,-1],[4.1,5.9,-1],[8.9,1.9,-1]],
  [[7.9,18.9,-1],[4.9,14.5,-1],[7.9,10.9,-1]],
  [[17.9,1.5,-1],[20.9,2.9,-1],[14.9,2.9,-1]],
  [[27.7,7.9,-1],[32.9,9.9,-1],[31.9,2.9,-1]],
  [[29.9,13.9,-1],[32.9,12.9,-1],[31.1,6.9,-1]],
  [[15.3,18.7,-1],[18.9,19.9,-1],[15.9,19.9,-1]],
 ].map(row=>row.map(q=>point(...q)))
 const ui=document.createElement('div')
 ui.id='rescue';ui.hidden=true;root.append(ui)
 ui.innerHTML=`
 <div class="feed"><span>● &nbsp; CÁMARA INTERIOR</span><button>Saltar</button><div class="caption"></div></div>
 <div class="mission">
  <div class="task"><span></span><div></div></div>
  <div class="dot"></div><div class="info"></div>
  <div class="status"></div><button class="ammo"></button>
  <button class="shoot">Disparar</button><button class="talk" hidden></button>
 </div>
 <div class="finish" hidden><div></div><h2></h2><p></p><button>Otra misión</button><button>Menú</button></div>`
 const get=s=>ui.querySelector(s),feed=get('.feed'),hud=get('.mission'),end=get('.finish')
 const talk=get('.talk'),ammoLabel=get('.ammo'),status=get('.status'),task=get('.task div'),tag=get('.task span'),info=get('.info')
 const live=[],nav={},captive={nav,escort:true,follow:false},captor={nav,route:[]}
 const mode={live,reset,stop,tick,draw,interact,strike,reload,over:false,intro:false,flash:0}
 const gun=makeSuppressedPistol(T)
 const gate=new T.Group();world.add(gate);gate.visible=false
 const marker=new T.MeshBasicMaterial({color:0x42ebbf,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide})
 const ring=new T.Mesh(new T.RingGeometry(1.19,1.25,64),marker)
 ring.rotation.x=-Math.PI/2;gate.add(ring)
 for(let i=0;i<3;i++){
  const stripe=new T.Mesh(new T.PlaneGeometry(.82,.065),marker)
  stripe.position.z=(i-1)*.19;stripe.rotation.x=-Math.PI/2;gate.add(stripe)
 }
 const exit=point(17.42,21.04);gate.position.set(exit.x,.028,exit.z)
 let ticket=0,built,active=false,site,last=-1,hostage,boss,awake=false
 // Light the two actors like a security-camera shot instead of blowing out the
 // rear wall with the player's flashlight. Detach when the film ends.
 const filmKey=new T.DirectionalLight(0xffdebc,1.74),filmFill=new T.DirectionalLight(0xabcae7,.51),filmRim=new T.DirectionalLight(0xffe3c3,1.14)
 let filmLighting=null;
 function filmLight(y){
  if(!filmLighting){
   filmLighting=[uniforms.dim.value,uniforms.flashlight.value];
   for(const l of [filmKey,filmFill,filmRim])world.add(l,l.target);
  }
  uniforms.dim.value=.58;uniforms.flashlight.value=.09;
  const {x,z}=site;
  filmKey.position.set(x+2.6,y+2.55,z+1.4);filmKey.target.position.set(x,y+1.3,z);
  filmFill.position.set(x+1.4,y+1.55,z-2.3);filmFill.target.position.set(x,y+1.6,z);
  filmRim.position.set(x-1.6,y+2.6,z+.2);filmRim.target.position.set(x,y+1.5,z);
 }
 function endFilmLight(){
  if(!filmLighting)return;
  [uniforms.dim.value,uniforms.flashlight.value]=filmLighting;filmLighting=null;
  for(const l of [filmKey,filmFill,filmRim])world.remove(l,l.target);
 }

 let elapsed,film,loaded,skip,canTalk,found,queued,cool,ammo,loading,lives,immune,notice,mark,kills
 const ray=new T.Raycaster(),casualties=[]
 function say(text,seconds=1.6){info.textContent=text;notice=seconds}
 function build(){
  return Promise.all([loadDuo('maria'),loadDuo('victor'),office.loadCiego()]).then(([woman,man,images])=>{
   gun.dress(images)
   const create=(model,mission)=>{
    const e=makeHunt(T,world,floors,rise,model,hurt,fx,lightActor,null,mission)
    e.model=model;live.push(e);return e
   }
   const maria=woman()
   maria.root.getObjectByName('Bolso').removeFromParent()
   hostage=create(maria,captive)
   boss=create(man(),captor)
   for(const route of routes)create(man(),{nav,route})
  }).catch(err=>{built=null;throw err})
 }
 function deploy(){
  const m=point(site.x,site.z+.23,site.l),v=point(site.x-.55,site.z-.49,site.l)
  captor.route.splice(0,captor.route.length,point(site.x+1.4,site.z,site.l),v)
  hostage.place(m,point(m.x+1,m.z))
  boss.place(v,m)
  routes.forEach((route,i)=>live[i+2].place(route.at(-1),route[0]))
  for(const [i,e] of live.entries()){
   e.sync();e.hp=100
   e.known=new Set();e.nextCheck=i*.0075;e.warnUntil=0
  }
 }
 function stop(){
  endFilmLight();ticket++;active=false;mode.intro=false;mode.ready=null;mode.flash=0
  ui.hidden=true;gate.visible=false
  root.classList.remove('opening','rescuing')
  eye.fov=72;eye.updateProjectionMatrix()
  casualties.length=0
  for(const e of live){e.reset();e.known?.clear();if(e.warning)e.warning.visible=false}
 }
 function reset(retry=false){
  stop();active=true;ui.hidden=false;feed.hidden=false;hud.hidden=end.hidden=talk.hidden=true
  root.classList.add('opening','rescuing')
  mode.over=false;mode.intro=true;loaded=false;skip=retry||reduce.checked
  get('.caption').textContent='Conectando con seguridad…'
  const choice=Math.floor(Math.random()*(sites.length-(last<0?0:1)))
  last=last>=0&&choice>=last?choice+1:choice;site=sites[last]
  elapsed=film=cool=loading=immune=notice=mark=kills=0;ammo=12;lives=4
  found=canTalk=captive.follow=queued=awake=false
  const n=ticket
  ;(built??=build()).then(()=>{
   if(n!==ticket)return
   deploy();loaded=true
  }).catch(err=>{
   if(n===ticket){console.error(err);finish(false,'Error al cargar los personajes')}
  })
 }
 function finish(win,reason){
  endFilmLight();mode.over=true;mode.intro=false;gate.visible=false;end.hidden=false;feed.hidden=hud.hidden=true
  root.classList.remove('opening')
  if(document.pointerLockElement)document.exitPointerLock()
  get('.finish div').textContent=win?'EXTRACCIÓN COMPLETADA':'OPERACIÓN FALLIDA'
  get('.finish h2').textContent=win?'María está a salvo':reason
  get('.finish p').textContent=Math.floor(elapsed/60)+':'+String(Math.floor(elapsed%60)).padStart(2,'0')+'   ·   Guardias abatidos '+kills+' / '+(live.length-1)
  if(win&&audio)for(const i of [0,1,2])layer(530+i*320,.3,audio.currentTime+.15*i,.4)
 }
 function hurt(){
  if(immune>0||mode.over||mode.intro)return
  struck();immune=1.5
  if(!--lives)finish(false,'Te han abatido')
  else say('¡Cúbrete!',.85)
 }
 function interact(){
  if(!active||!canTalk||mode.intro||mode.over)return
  captive.follow=!captive.follow;found=true
  fx('shell',0);say(captive.follow?'María · Voy contigo':'María · Espero aquí')
 }
 function reload(){
  if(mode.over||mode.intro||loading||ammo===12)return
  queued=false;loading=1.35;fx('shell',0)
 }
 function strike(){
  if(mode.intro){skip=true;return}
  if(!mode.over&&!loading&&!cool&&ammo)queued=true
 }
 get('.feed button').onclick=()=>{skip=true}
 get('.shoot').onpointerdown=e=>{e.preventDefault();strike()}
 talk.onclick=interact;ammoLabel.onclick=reload
 get('.finish button').onclick=restart;get('.finish button:last-child').onclick=leave
 // The victim, the captor and the camera use the same hiding spot as the mission.
 function opening(dt){
  if(!loaded)return
  film+=dt
  if(skip||film>6.1){
   endFilmLight();
   mode.intro=false;feed.hidden=true;hud.hidden=false;root.classList.remove('opening')
   eye.fov=72;eye.updateProjectionMatrix();mode.ready?.();mode.ready=null
   for(const e of live)e.root.visible=e.shadow.visible=false
   return
  }
  for(const l of [-1,0,1])floors[l].building.visible=l===site.l
  const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
  const catchUp=smooth((film-.45)/1.55),threat=smooth((film-1.3)/1.02),recoil=smooth((film-2.09)/.47),settle=smooth((film-2.62)/1.28),scan=smooth((film-4.72)/.85)
  const y=site.l*rise,close=smooth((film-3.15)/2.6);
  filmLight(y);
  const set=(e,offset,yaw,walk,swing,look)=>{
   const {x,z}=e.p;e.root.visible=e.shadow.visible=true;
   e.root.position.set(x+offset,y,z);e.root.rotation.set(0,yaw,0);
   e.shadow.position.set(x+offset,y+.018,z);
   e.model.pose(film,film*9,walk,0,swing,1.7,look);
  };
  // The hostage scans the room, notices the captor, flinches asymmetrically
  // and keeps one hand forward to defend while the other stays close to her body.
  const anxious=.28+.64*recoil-.18*settle;
  set(hostage,.20*(1-recoil)-.06*settle,1.43-.12*recoil+.23*scan,Math.sin(recoil*Math.PI)*.52,0,-.14-.25*recoil+.2*scan);
  const captiveRig=hostage.model;
  captiveRig.facePose?.(film,{effort:.28+threat*.12,alarm:anxious,speech:film<2.3?.83:0,look:-.48*recoil+.25*scan,direct:true});
  const brace=recoil*(1-.18*settle),guard=threat*.32+brace;
  // Release the initial brace after her reaction; keep her hands below her
  // face in the reaction shot rather than freezing in a symmetric guard.
  const release=smooth((film-2.63)/1.44),breath=Math.sin(4.5*film)*.018;
  captiveRig.actingArms?.([-.23-.41*guard+.29*release+breath,-.31-.53*guard+.16*release,.12+.12*brace,.12,.08],[-.08-.32*brace+.24*release,-.22-.48*brace+.36*release,-.10-.09*brace,.19,-.12]);
  hostage.root.rotation.set(.035+.12*brace-.08*settle,hostage.root.rotation.y,-.045*brace+.02*Math.sin(film*4));
  // Victor advances and raises the accessory in a different, deliberate beat.
  set(boss,-.58*(1-catchUp),1.04+.21*threat+.14*close,Math.sin(catchUp*Math.PI),.39*threat+.095*settle,.13+.14*close);
  boss.model.facePose?.(film,{effort:.2+.66*threat,alarm:.19*recoil,speech:film>2.3&&film<4.8?.84:0,look:-.12-.25*close,direct:true});
  boss.root.rotation.z=.026*Math.sin(film*2.7)*threat;
  if(!awake&&film>2.25){awake=true;fx('victor',0)}
  const width=Math.max(1,1/eye.aspect);
  // Two editorial shots rather than an arbitrary digital zoom: establish the
  // room and both figures, then cut to María listening. Keep the existing
  // optical axis and use the actual posed skull, not an assumed actor height.
  const target=new T.Vector3(),reverse=film>=2.78;
  if(!reverse){
   const push=smooth(film/2.78);
   eye.position.set(site.x+(2.62-.32*push)*Math.min(1.45,width),y+1.55+.10*push,site.z-.29-.22*push);
   eye.fov=47;eye.lookAt(site.x-.18,y+1.22+.09*push,site.z-.10);
  }else{
   const turn=smooth((film-2.78)/3.2),skull=hostage.root.getObjectByName('Cabeza');
   hostage.root.updateMatrixWorld(true);
   if(skull){skull.localToWorld(target.set(0,104,17))}else target.set(hostage.root.position.x,y+1.62,hostage.root.position.z);
   // A narrow lens keeps the actor's face undistorted. Pull out a little on
   // the last line to reconnect the close-up with the surrounding room.
   eye.position.set(target.x+(.99+.27*turn)*Math.min(1.38,width),target.y+.044,target.z-.30+.09*turn);
   eye.fov=36+4*turn;eye.lookAt(target.x-.085,target.y-.060-.08*turn,target.z-.075);
  }
  eye.updateProjectionMatrix();
  get('.caption').textContent=film<2.3?'María · ¿Hay alguien ahí?':film<4.8?'Víctor · ¡Quietecita! De aquí no sales.':'Encuentra a María. Sácala de aquí.'
 }
 // Pool one short-lived visual cue per guard. Depth testing hides it behind walls.
 const icon=document.createElement('canvas');icon.width=64;icon.height=128
 const ctx=icon.getContext('2d')
 ctx.fillStyle='#ffbf47';ctx.strokeStyle='#301000';ctx.lineWidth=7
 ctx.font='bold 118px sans-serif';ctx.textAlign='center'
 ctx.strokeText('!',32,108);ctx.fillText('!',32,108)
 const texture=new T.CanvasTexture(icon);texture.colorSpace=T.SRGBColorSpace
 const warning=new T.SpriteMaterial({map:texture,depthWrite:false})
 function noticeGuard(g,q,kind){
  const wasAlert=g.alertState
  g.alert(q,kind)
  if(!wasAlert&&g.alertState){
   g.warnUntil=elapsed+1.6
   if(!g.warning){
    g.warning=new T.Sprite(warning);g.warning.visible=false
    g.warning.scale.set(.16,.32,1);world.add(g.warning)
   }
  }
 }
 function hearShot(player,end){
  const start=eye.position,segment=new T.Line3(start,end),near=new T.Vector3(),ear=new T.Vector3()
  for(let i=1;i<live.length;i++){
   const g=live[i],p=g.p
   if(g.health.dead)continue
   if(p.l===player.l&&dist(player,p)<9){
    noticeGuard(g,player,'shot')
    continue
   }
   ear.set(p.x,g.body().y+(g.health.legs===3?.35:1.2),p.z)
   segment.closestPointToPoint(ear,true,near)
   if(Math.abs(ear.y-end.y)<1.9&&dist(p,end)<5){
    noticeGuard(g,point(end.x,end.z,p.l),'impact')
   }else if(near.distanceTo(ear)<2.3){
    noticeGuard(g,point(near.x,near.z,p.l),'pass')
   }
  }
 }
 function watch(g,door){
  // Spread the visibility checks over several frames, even with 40 guards.
  if(!g.health.dead&&elapsed>=g.nextCheck){
   g.nextCheck=elapsed+.31
   for(const body of casualties){
    if(g.known.has(body)||!g.seesBody(body.p,door))continue
    g.known.add(body)
    noticeGuard(g,body.p,'body')
   }
  }
  if(g.warning){
   g.warning.visible=g.root.visible&&!g.health.dead&&elapsed<g.warnUntil
   if(g.warning.visible)g.warning.position.set(g.p.x,g.body().y+(g.health.legs===3?.78:2.08),g.p.z)
  }
 }
 function fire(player){
  queued=false;ammo--;cool=.265;mode.flash=.16
  fx('suppressed',0)
  ray.set(eye.position,eye.getWorldDirection(new T.Vector3()));ray.far=32
  let hit,target
  for(const e of live){
   if(e.health.dead||!e.root.visible)continue
   const h=e.pick(ray,true)
   if(h&&h.distance<ray.far){hit=h;target=e;ray.far=h.distance}
  }
  const cover=floors.shotTrace(eye,32)(ray)
  hearShot(player,cover?.point||hit?.point||ray.ray.at(32,new T.Vector3()))
  if(cover){
   if(cover.owner)floors.hit(cover)
  }else if(target===hostage)say('¡Cuidado con María!')
  else if(target){
   const type=hit.region.type
   target.hp-=type==='head'||type==='neck'?100:type==='torso'?52:35
   const lethal=target.hp<=0
   target.hit(hit,{effects:{},projectile:true,stun:.29},player)
   if(lethal){target.kill();casualties.push(target);kills++;if(target.warning)target.warning.visible=false}
   mark=.18
  }
 }
 function tick(dt,camera,unused,player,door,blocked,night,torch,walk,lightPulse=0){
  if(mode.intro){opening(dt);return true}
  if(!active||mode.over)return true
  elapsed+=dt;immune-=dt;notice-=dt;mark-=dt;cool=Math.max(0,cool-dt);mode.flash=Math.max(0,mode.flash-dt*2)
  if(loading&&(loading=Math.max(0,loading-dt))===0){ammo=12;fx('shell',0)}
  for(const e of live){
   e.tick(dt,player,blocked,door)
   if(e!==hostage)watch(e,door)
  }
  if(mode.over)return true
  if(queued)fire(player)
  if(!ammo&&!loading&&!cool)reload()
  canTalk=hostage.closeTo(player,door)&&!blocked
  talk.hidden=!canTalk
  talk.textContent=captive.follow?'E · Espera aquí':'E · Sígueme'
  const here=player.l===0&&dist(player,exit)<1.32
  const together=hostage.p.l===0&&dist(hostage.p,exit)<1.45
  gate.visible=found&&player.l===0
  if(here&&together&&found&&captive.follow){finish(true);return true}
  tag.textContent=found?'02   /   Extracción':'01   /   Localización'
  const floor=['Sótano','Planta baja','Primera planta'][hostage.p.l+1]
  task.textContent=!found?(elapsed<40?'Encuentra a María':'Busca en '+floor.toLowerCase()):!captive.follow?'María espera · '+floor:here?'Espera a María':player.l!==0?'Vuelve por las escaleras':'Lleva a María al vestíbulo'
  info.textContent=notice>0?info.textContent:found?'María · '+(hostage.p.l===player.l?Math.round(dist(hostage.p,player))+' m':floor):''
  status.textContent='♥ '.repeat(lives)
  ammoLabel.textContent=loading?'Recargando…':ammo+' / 12  ·  R'
  get('.dot').classList.toggle('marked',mark>0)
  gun.animate(eye.aspect,walk,cool,loading,reduce.checked,night,torch,player,lightPulse)
  return true
 }
 function draw(renderer){if(!mode.over&&!mode.intro)gun.draw(renderer)}
 return mode
}

// Decorative casting for the camera-facing shell. Analytic edge normals stay
// continuous across UV seams; flat faces keep their own normals instead of
// bending the studio reflection across the whole surface. All extents stay put.
function rescueShellArt(T,w,h,d){
 const g=new T.BoxGeometry(w,h,d,6,6,6),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 const edge=Math.min(w,h)*.21,r=new T.Vector3(edge,edge,Math.min(edge,d*.23)),half=new T.Vector3(w/2,h/2,d/2);
 const core=new T.Vector3(),v=new T.Vector3(),normal=new T.Vector3(),c=[],inside=T.MathUtils.clamp;
 function section(x,h,r){
  const k=Math.round((x/h+1)*3);
  return [-h,-h+r*.54,-h+r,0,h-r,h-r*.54,h][k]
 }
 for(let i=0;i<p.count;i++){
  v.set(section(p.getX(i),half.x,r.x),section(p.getY(i),half.y,r.y),section(p.getZ(i),half.z,r.z));
  core.set(inside(v.x,-half.x+r.x,half.x-r.x),inside(v.y,-half.y+r.y,half.y-r.y),inside(v.z,-half.z+r.z,half.z-r.z));
  const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
  v.sub(core).divide(r).normalize();normal.copy(v).divide(r).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);
  const roll=1-Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z)),value=.97+.38*roll;
  c.push(value,value,value);v.multiply(r).add(core);p.setXYZ(i,v.x,v.y,v.z);
  uv.setXY(i,.5+(nx?-nx*v.z/d:(nz||1)*v.x/w),.5+(ny?-ny*v.z/d:v.y/h))
 }
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g
}
// Original low-contrast moulded cartouche: lacquer grain, a turned corner
// and two quiet parallel strokes. Painted finish, not a component or label.
let rescueCartoucheMap;
function rescueCartouche(T){
 if(rescueCartoucheMap)return rescueCartoucheMap;
 const size=128,data=new Uint8Array(size*size*4);let seed=58231;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size,k=(y*size+x)*4;
  const dx=Math.abs(u-.5)-.365,dy=Math.abs(v-.5)-.345;
  const edge=Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)-.055;
  const hair=Math.exp(-((edge+.005)**2)/.000018)-.66*Math.exp(-((edge-.008)**2)/.000020);
  const arc=Math.hypot(u-.89,(v+.24)*.87);
  const slash=Math.exp(-((arc-.85)**2)/.000082)+.74*Math.exp(-((arc-.891)**2)/.000061);
  const ink=(1-T.MathUtils.smoothstep(edge,-.035,-.005))*slash;
  const grain=4*(rand()-.5)+3*(rand()-.5);
  const val=Math.round(182+grain+13*hair+22*ink+2*Math.cos(v*10+u*5));
  data[k]=data[k+1]=data[k+2]=val;data[k+3]=255
 }
 const map=new T.DataTexture(data,size,size,T.RGBAFormat);
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
 return rescueCartoucheMap=map
}

function makeSuppressedPistol(T){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.01,4)
 const hand=new T.Group(),slide=new T.Group()
 scene.add(hand);hand.add(slide)
 const lighting=makeFPSLighting(T,scene)
 const mat=(color,roughness=.55,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const steel=mat(0x525b62,.54,.47),frame=mat(0x373d42,.68,.22),rubber=mat(0x262b2e,.84,.02),bronze=mat(0x716757,.63,.40);
 const shell=steel.clone(),enamel=mat(0x6a7074,.64,.19),trim=mat(0x363c41,.71,.22),bands=mat(0x3e4549,.65,.36),satin=mat(0x4a5359,.58,.43);
 shell.vertexColors=enamel.vertexColors=true;enamel.map=rescueCartouche(T);
 for(const m of [shell,steel,frame,bronze,enamel,trim,bands,satin])m.roughnessMap=fpsFinish(T,'metal-finish')
 // The shared roughness photograph describes a large sheet. Limit its contrast
 // on the small hero surfaces, so it reads as a finish rather than craters.
 for(const m of [shell,enamel,satin]){
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughness,roughnessFactor,.48);')};
  m.customProgramCacheKey=()=> 'rescue-satin-72'
 }
 const dot=new T.MeshBasicMaterial({color:0xbaffd0})
 function add(parent,geo,m,x,y,z){
  const part=new T.Mesh(geo,m);part.position.set(x,y,z);parent.add(part);return part
 }
 function box(m,x,y,z,w,h,d,parent=hand){return add(parent,makeFPSBevelBox(T,w,h,d),m,x,y,z)}
 function pipe(m,r,d,z){add(hand,new T.CylinderGeometry(r,r,d,24),m,0,.002,z).rotation.x=Math.PI/2}
 box(frame,0,-.038,-.426,.061,.042,.216)
 add(slide,rescueShellArt(T,.058,.049,.245),shell,0,0,-.43)
 add(slide,rescueShellArt(T,.047,.009,.239),shell,0,.024,-.43)
 add(slide,rescueShellArt(T,.045,.037,.005),enamel,0,.002,-.306)
 box(bronze,.009,.029,-.437,.029,.002,.048,slide)
 for(const s of [-1,1]){
  for(let i=0;i<8;i++)box(trim,s*.029,0,-.325-i*.006,.003,.039,.003,slide).rotation.x=-.19
  box(frame,s*.017,.035,-.322,.016,.016,.019,slide)
  box(dot,s*.017,.036,-.311,.005,.005,.002,slide)
 }
 box(frame,0,.035,-.542,.009,.015,.013,slide)
 box(dot,0,.036,-.534,.005,.005,.002,slide)
 pipe(frame,.017,.05,-.57);pipe(satin,.029,.233,-.702)
 for(const z of [-.59,-.60,-.61,-.79,-.801,-.813])pipe(bands,.03,.006,z)
 box(rubber,0,-.101,-.36,.055,.16,.081).rotation.x=-.22
 box(frame,0,-.077,-.464,.013,.047,.01)
 box(frame,0,-.098,-.433,.013,.009,.064)
 box(steel,0,-.069,-.422,.009,.03,.008).rotation.x=.32
 const rig=makeFPSRig(T,scene,hand,'pistol')
 return {
  dress(){},
  animate(aspect,walk,cool,load,reduce,night=false,torch=false,player={},lightPulse=0){
   camera.aspect=aspect;camera.updateProjectionMatrix()
   const kick=reduce?0:(cool/.265)**3,dip=reduce?0:Math.max(0,Math.sin(Math.PI*load/1.35))
   const width=Math.min(1,aspect),sway=reduce?0:.004*Math.sin(walk)
   hand.scale.setScalar(Math.max(.65,width))
   hand.position.set(.207*width+sway,-.126-.048*dip+(reduce?0:.006*Math.sin(walk)),-.153+.027*kick-.06*(1-width))
   hand.rotation.set(.072+.088*kick,.218*width+sway*.55,-.075+.27*dip)
   slide.position.z=kick*.038;rig.solve({relax:dip,walk});lighting.update(night,torch,player,lightPulse,kick*.25)
  },
  draw(renderer){
   const clear=renderer.autoClear;renderer.autoClear=false
   renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=clear
  }
 }
}
