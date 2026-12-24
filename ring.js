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
 // Retarget each actor's own sleeve/forearm topology and texture to a continuous
 // rounded elbow path. The sampled source cross sections preserve silhouette,
 // shirt pattern and skin/sleeve transition; no separate shoulder/elbow balls.
 const gaussian=(v,s)=>Math.exp(-(v*v)/(s*s)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
 const clothBump=texture(128,(g,n)=>{
  g.fillStyle='#808080';g.fillRect(0,0,n,n)
  for(let y=0;y<n;y+=4)for(let x=0;x<n;x+=4){g.fillStyle=(x+y)%8?'#979797':'#696969';g.fillRect(x,y,2,3)}
 });clothBump.colorSpace=T.NoColorSpace;clothBump.wrapS=clothBump.wrapT=T.RepeatWrapping;clothBump.repeat.set(3,5)
 const gloveColors=[0x087d92,0xb9402a],gloveMaterial=gloveColors.map(color=>new T.MeshStandardMaterial({color,roughness:.48,metalness:.02,bumpMap:clothBump,bumpScale:.45}))
 const gloveSeam=gloveColors.map(color=>mat(new T.Color(color).multiplyScalar(.50))),tapeMat=mat(0xe4ddca)
 const bodySize={strong:1.19,chef:1.13,maria:.86,blind:1,jeque:1,manitas:1,gonzalo:.98,eduardo:.97,esteban:1,paco:1.04,victor:1.04}
 function tube(parent,material,points,r=2){
  return add(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vec(...p))),Math.max(14,points.length*3),r,6),material)
 }
 // Lofted hand: broad padded knuckles, compressed finger edge, tapered wrist,
 // integrated curved thumb pocket, cuffs and stitching (no spherical fists).
 function mitt(parent,s,size){
  const hand=new T.Group();hand.scale.setScalar(size);parent.add(hand)
  const profile=[[-71,41,38],[-63,46,42],[-41,51,48],[-26,59,53],[-4,70,56],[17,76,57],[40,68,53],[60,47,39],[70,12,11],[71,0,0]]
  function loft(target,rows,material){
   const pts=[],uv=[],idx=[],N=28,H=36
   for(let j=0;j<=H;j++){
    const r=j/H*(rows.length-1),k=Math.min(rows.length-2,Math.floor(r)),f=r-k
    const [z,w,h,x=0,y=0]=rows[k].map((v,i)=>{
     const a=rows[k+1][i]??0,l=rows[Math.max(0,k-1)][i]??v,b=rows[Math.min(rows.length-1,k+2)][i]??a
     return v+(a-v)*smooth(f)+.5*f*(1-f)*((1-f)*(a-l)-f*(b-v))
    })
    for(let i=0;i<=N;i++){const a=i/N*2*PI,sn=sin(a),cs=cos(a)
     pts.push(x+Math.max(0,w)*Math.sign(sn)*Math.abs(sn)**.74,y+Math.max(0,h)*Math.sign(cs)*Math.abs(cs)**.86,z);uv.push(i/N,j/H)
     const q=j*(N+1)+i;if(i<N&&j<H)idx.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2)
    }
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
   return add(target,geo,material)
  }
  const shell=loft(hand,profile,gloveMaterial[0])
  // Thumb profile lives partly inside the shell and curves back into its palm.
  const thumb=loft(hand,[[-30,8,11,-s*44,-8],[-18,25,24,-s*50,-17],[5,26,27,-s*60,-15],[30,20,23,-s*65,-8],[40,14,15,-s*54,-2],[44,0,0,-s*45,0]],gloveMaterial[0])
  const seam=tube(hand,gloveSeam[0],[[-s*48,-33,-32],[-s*63,-37,-6],[-s*66,-36,20],[-s*44,-38,43],[0,-40,48],[s*45,-38,40]],2.5)
  const welt=tube(hand,gloveSeam[0],[[-s*54,25,-20],[-s*57,37,8],[-s*43,45,35],[0,51,44],[s*43,45,35],[s*57,37,8]],1.8)
  const cuff=add(hand,new T.CylinderGeometry(48,44,32,28),gloveSeam[0],0,0,-55);cuff.rotation.x=PI/2;cuff.scale.z=.91
  const strap=add(hand,new T.BoxGeometry(58,4,26),gloveMaterial[0],0,43,-55)
  const tag=add(hand,new T.BoxGeometry(25,2,14),tapeMat,0,46,-55)
  const stitches=[]
  for(const z of [-65,-44])for(let i=-5;i<=5;i++)stitches.push(add(hand,new T.BoxGeometry(2,1.3,4),tapeMat,i*5,45,z))
  return {hand,paint(role){shell.material=thumb.material=strap.material=gloveMaterial[role];seam.material=welt.material=cuff.material=gloveSeam[role]}}
 }
 function bareHand(parent,s,size,skin){
  const hand=new T.Group();hand.scale.setScalar(size);parent.add(hand)
  const palm=new T.BoxGeometry(1,1,1,4,4,4),P=palm.attributes.position
  for(let i=0;i<P.count;i++){const v=vec(P.getX(i),P.getY(i),P.getZ(i));v.lerp(v.clone().normalize().multiplyScalar(.54),.74);P.setXYZ(i,v.x*83,v.y*70,v.z*80)}palm.computeVertexNormals()
  add(hand,palm,skin,0,-3,3)
  // Curled proximal/middle/distal phalanges follow a continuous rounded path.
  for(let i=0;i<4;i++){const x=(i-1.5)*18,rad=i===0||i===3?8.2:9.1
   tube(hand,skin,[[x,14,13],[x,23,29],[x,17,45],[x,2,49],[x,-12,34]],rad)
  }
  tube(hand,skin,[[-s*29,-14,-12],[-s*42,-9,4],[-s*40,1,24],[-s*26,-3,38]],12)
  const wrist=add(hand,new T.CylinderGeometry(29,25,42,18),skin,0,0,-43);wrist.rotation.x=PI/2
  return hand
 }
 function ringProfile(source){
  const {columns:N,rows:H}=source.userData.rings,P=source.geometry.attributes.position
  const profile=[]
  for(let j=0;j<=H;j++){
   let x=0,y=0,z=0
   for(let i=0;i<N;i++){const k=j*(N+1)+i;x+=P.getX(k);y+=P.getY(k);z+=P.getZ(k)}
   x/=N;y/=N;z/=N
   profile.push({x,y,z,offsets:Array.from({length:25},(_,i)=>{const k=j*(N+1)+Math.round(i*N/24);return [P.getX(k)-x,P.getZ(k)-z,P.getY(k)-y]})})
  }
  if(profile[0].y<profile[H].y)profile.reverse()
  return profile
 }
 function arm(root,s,id,anatomy){
  const size=bodySize[id]||1,main=anatomy.find(a=>!a.secondary),fore=anatomy.find(a=>a.secondary),spine=root.getObjectByName('Columna')
  const shape=ringProfile(main.surface),first=shape[0],shoulderHome=vec(first.x,first.y,first.z)
  // Source coordinates are in millimetres. Some rigs have a spine pivot;
  // attach shoulder to that pose instead of its pre-animation root location.
  const shoulder=vec(),elbow=vec(),hand=vec(),wrist=vec(),direction=vec(),bend=vec(),axis=vec(0,0,1)
  const skinSrc=main.distal.getObjectByName('Mano')||main.distal
  let sourceSkin;skinSrc.traverse(o=>{if(!sourceSkin&&o.isMesh&&!o.userData.decoration&&o.material&&!o.material.map)sourceSkin=o.material})
  const skin=sourceSkin?sourceSkin.clone():mat(0xb6785a);skin.side=T.DoubleSide;skin.roughness=.72
  const glove=mitt(root,s,size),bare=bareHand(root,s,size,skin)
  // Anatomical UVs, winding and radial profile are taken from the actor's
  // actual sleeves. Forearm and shirt meet in an overlapping cuff on Ciego.
  function makeSkin(source,profile,start,end){
   const N=24,H=30,pts=new Float32Array((N+1)*(H+1)*3),uv=[],idx=[]
   for(let j=0;j<=H;j++)for(let i=0;i<=N;i++){
    uv.push(i/N,1-j/H);const k=j*(N+1)+i
    if(i<N&&j<H)idx.push(k,k+1,k+N+1,k+N+1,k+1,k+N+2)
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
   const cloth=source.material.clone();cloth.vertexColors=false;cloth.side=T.DoubleSide
   if(source===main.surface){cloth.bumpMap=clothBump;cloth.bumpScale=id==='chef'?.4:.85;cloth.roughness=Math.max(.68,cloth.roughness)}
   const surface=add(root,geo,cloth);surface.frustumCulled=false
   // Ribbed hems with darker inner facing and genuine visible thickness.
   const cuffMat=cloth.clone();cuffMat.color.multiplyScalar(.84);cuffMat.bumpScale=1.1
   const cuff=add(root,new T.CylinderGeometry(1,1,1,28,1,true),cuffMat)
   function draw(path,bent){
    const tangent=vec(),side=vec(),normal=vec(),p=vec()
    for(let j=0;j<=H;j++){
     const t=j/H,at=start+(end-start)*t,row=t*(profile.length-1),k=Math.min(profile.length-2,Math.floor(row)),f=row-k
     path(at,p);tangent.subVectors(path(Math.min(1,at+.008),vec()),path(Math.max(0,at-.008),vec())).normalize()
     side.set(1,0,0).addScaledVector(tangent,-tangent.x).normalize();if(side.lengthSq()<.1)side.set(0,0,1).addScaledVector(tangent,-tangent.z).normalize()
     normal.crossVectors(tangent,side).normalize()
     for(let i=0;i<=N;i++){
      const a=i/N*PI*2,r=profile[k].offsets[i],q=profile[k+1].offsets[i],x=r[0]+(q[0]-r[0])*f,z=r[1]+(q[1]-r[1])*f,y=r[2]+(q[2]-r[2])*f
      // Creases concentrate on the bent elbow and compressed cuff; broad
      // outer sleeve stays smooth. Source profile already supplies the folds.
      const clothFold=source===main.surface?(2.5+5*bent*gaussian(at-.5,.16))*sin(at*77+sin(a*3)*2.1)*gaussian(at-.52,.25)+2*sin(a*7+at*12)*gaussian(t-.92,.09):0
      const n=(j*(N+1)+i)*3,xx=x+sin(a)*clothFold,zz=z+cos(a)*clothFold
      pts[n]=p.x+side.x*xx+normal.x*zz+tangent.x*y*.35;pts[n+1]=p.y+side.y*xx+normal.y*zz+tangent.y*y*.35;pts[n+2]=p.z+side.z*xx+normal.z*zz+tangent.z*y*.35
     }
    }
    geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
    if(source===main.surface){
     const a=path(Math.max(start,end-.045),vec()),b=path(end,vec()),r=profile.at(-1).offsets
     const rx=Math.max(22,...r.map(v=>Math.abs(v[0])))+2,rz=Math.max(26,...r.map(v=>Math.abs(v[1])))+2
     cuff.visible=true;cuff.position.lerpVectors(a,b,.5);direction.subVectors(b,a);cuff.scale.set(rx,direction.length(),rz);cuff.quaternion.setFromUnitVectors(vec(0,1,0),direction.normalize())
    }else cuff.visible=false
   }
   return draw
  }
  const lofts=fore?[makeSkin(main.surface,shape,0,.53),makeSkin(fore.surface,ringProfile(fore.surface),.42,1)]:[makeSkin(main.surface,shape,0,1)]
  return (x,y,z,role,settle=0)=>{
   shoulder.copy(shoulderHome);if(spine){shoulder.y-=940;spine.localToWorld(shoulder);root.worldToLocal(shoulder)}
   hand.set(x*s,y,z);direction.subVectors(hand,shoulder)
   const len=direction.length();direction.normalize()
   bend.set((.48+.15*settle)*s,-1+.55*settle,-.28+.85*settle).addScaledVector(direction,-bend.dot(direction)).normalize()
   elbow.lerpVectors(shoulder,hand,.47).addScaledVector(bend,Math.sqrt(Math.max(0,(305*size)**2-(len*.5)**2)))
   wrist.copy(hand).lerp(elbow,role===2?.12:.17)
   const before=vec().lerpVectors(shoulder,elbow,.82),after=vec().lerpVectors(elbow,wrist,.18)
   const path=(t,out)=>{
    if(t<.4)return out.lerpVectors(shoulder,before,t/.4)
    if(t>.6)return out.lerpVectors(after,wrist,(t-.6)/.4)
    const f=(t-.4)/.2;return out.copy(before).multiplyScalar((1-f)**2).addScaledVector(elbow,2*f*(1-f)).addScaledVector(after,f*f)
   }
   const bent=1-vec().subVectors(elbow,shoulder).normalize().dot(vec().subVectors(wrist,elbow).normalize())
   lofts.forEach(draw=>draw(path,bent))
   direction.subVectors(hand,wrist).normalize()
   const o=role===2?bare:glove.hand
   bare.visible=role===2;glove.hand.visible=role!==2;o.position.copy(hand);o.quaternion.setFromUnitVectors(axis,direction)
   if(role!==2)glove.paint(role)
  }
 }
 const cast=actors.map(({root,pose,anatomy,rest,kneel,facePose},i)=>{
  const legs=[],feet=[],limbs=anatomy.filter(a=>a.type==='arm')
  for(const a of anatomy){
   if(a.type==='arm')a.node.visible=false
   if(a.type==='leg'){
    const legacy=['blind','chef'].includes(order[i]),joint=legacy?a.node:a.node.parent
    const pivot=new T.Group();pivot.position.copy(joint.position)
    joint.parent.add(pivot);joint.position.set(0,0,0);pivot.add(joint)
    legs.push(pivot);feet.push(a.distal)
   }
  }
  const shadeMesh=add(scene,new T.PlaneGeometry(1.45,.89),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
  shadeMesh.rotation.x=-PI/2
  const body=new T.Group();body.add(root);scene.add(body)
  const arms=[-1,1].map(s=>arm(root,s,order[i],limbs.filter(a=>a.side===s)))
  return {id:order[i],body,root,pose,rest,kneel,facePose,head:root.getObjectByName('Cabeza'),spine:root.getObjectByName('Columna'),shadeMesh,arms,legs,feet,torso:anatomy.filter(a=>a.type==='torso'||a.type==='head').map(a=>a.node)}
 })
 // Ground soles against the actual deformed mesh, not a hard-coded character
 // height. During a KO include the head, clothing and arms as contact surfaces.
 // Sampling uses only visible geometry and bounded work per mesh.
 function lowestOf(nodes,fallen=false){
  let lowest=Infinity
  function visit(m){
   if(!m.visible)return
   if(m.isMesh&&m.geometry?.attributes.position){
    const p=m.geometry.attributes.position,mat=m.matrixWorld.elements,step=Math.max(1,Math.floor(p.count/(fallen?140:70)))
    for(let i=0;i<p.count;i+=step){const y=mat[1]*p.getX(i)+mat[5]*p.getY(i)+mat[9]*p.getZ(i)+mat[13];lowest=Math.min(lowest,y)}
   }
   for(const c of m.children)visit(c)
  }
  nodes.forEach(visit);return lowest
 }
 function groundActor(o,fallen=false,settle=0){
  o.root.updateMatrixWorld(true)
  // When the back settles, balance the foot and torso contact planes so
  // the entire character does not hang above the floor on one shoulder.
  if(settle>.01)for(let pass=0;pass<3;pass++){
   const feet=lowestOf(o.feet,true),chest=lowestOf(o.torso,true)
   if(!Number.isFinite(feet)||!Number.isFinite(chest)||Math.abs(feet-chest)<.014)break
   o.root.rotation.x+=Math.max(-.22,Math.min(.22,(feet-chest)/.95))*settle
   o.root.updateMatrixWorld(true)
  }
  const lowest=lowestOf(fallen?[o.root]:o.feet,fallen)
  if(Number.isFinite(lowest))o.root.position.y+=.004-lowest
 }
 function place(o,x,z,yaw){
  o.body.position.set(x,0,z);o.body.rotation.y=yaw
  o.shadeMesh.position.set(x,.009,z);o.shadeMesh.rotation.set(-PI/2,0,0)
 }
 let crowd,duo,quality=1,slow=0,fast=0
 function renderScale(){
  const preset=window.visualQuality;
  return preset&&preset.mode!=='auto'?preset.scale:Math.min(quality,preset?.scale??1)
 }
 function renderTier(scale){return scale>=.99?0:scale>=.8?1:2}
 function arrange({p,b}){
  const scale=renderScale();window.visualQuality?.beginMeasurement?.('fight',renderTier(scale),scale);
  duo=[p,b].map(f=>cast.find(o=>o.id===f.id))
  crowd=cast.filter(o=>!duo.includes(o))
  for(const o of cast){
   o.body.visible=o.shadeMesh.visible=true;o.root.position.set(0,0,0);o.root.rotation.set(0,0,0);o.crowdTick=-1;o.pose(0,0,0,0,0,3,0);o.shadeMesh.scale.set(1,1,1)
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
  const scale=renderScale();
  const w=Math.min(canvas.clientWidth*devicePixelRatio,1280,920*aspect)*scale
  if(canvas.width!==Math.floor(w)||canvas.height!==Math.floor(w/aspect))renderer.setSize(w,w/aspect,false)
  const fallen=p.hp===0?p:b.hp===0?b:null,wide=fallen?smooth(fall):0
  // Frame the entire falling figure (whose chest moves backwards from the
  // planted feet) without moving the simulation's collision positions.
  const cx=(p.x+b.x)/2-(fallen?sin(fallen.angle)*.44*wide:0),cz=(p.z+b.z)/2-(fallen?cos(fallen.angle)*.44*wide:0)
  const face=Math.atan2(p.x-b.x,p.z-b.z)
  const angle=p.angle-PI/2
  const k=reduce.checked?0:intro,zoom=clamp((1.1-aspect)*1.5)
  const required=Math.max(3.62,(distance(p,b)/2+.58)/(.35*aspect))+.9*wide
  const radius=Math.min(5.3,required)
  camera.fov=2*Math.atan(Math.tan(.375)*(1+(1-k)*(required/radius-1)))*180/PI;camera.aspect=aspect;camera.updateProjectionMatrix()
  const X=cx+sin(angle+.26)*radius,Z=cz+cos(angle+.26)*radius
  const close=1.12+1.11*zoom
  camera.position.set(X+(b.x+sin(face+.28)*close-X)*k,1.55+zoom*.4+shake,Z+(b.z+cos(face+.28)*close-Z)*k)
  camera.lookAt(cx+(b.x-cx)*k,.96+zoom*.08+k*(duo[1].root.scale.y*1410-.96-zoom*.08)-.26*wide,cz+(b.z-cz)*k)
  key.position.copy(camera.position);key.position.y=3.1
  duo.forEach((o,i)=>{
   const f=i?b:p,h=f.attack,down=f.hp===0?fall:0,lean=f.hurt*2
   const slump=smooth(down/.46),land=smooth((down-.28)/.72),twistFall=(i?1:-1)*.15*land
   place(o,f.x,f.z,f.angle)
   o.root.position.set(0,0,0)
   o.root.rotation.set(-1.48*land-lean*.26+.045+.045*sin(4*time)+.06*(f.blocking?1:0),0,twistFall)
   o.legs.forEach(l=>l.rotation.set(0,0,0))
   o.pose(time,f.walk,f.pace*(1-down),0,0,2,0)
   o.facePose?.(time,{effort:h?.75:f.blocking?.5:.12,alarm:f.hurt>0||f.hp===0?.8:.05,look:0})
   // Crouch and fold at the hips/knees before losing balance. Shoulder and
   // neck lag behind the torso and settle on the floor after the legs.
   const fold=slump*(1-.65*land)
   if(down){
    if(o.kneel)o.kneel(.53*fold);else o.rest?.(.7*fold)
    if(o.spine){o.spine.rotation.x+=.22*fold-.21*land;o.spine.rotation.z+=twistFall*.85}
    if(o.head){o.head.rotation.x+=.26*fold-.19*land;o.head.rotation.z+=.13*land*(i?1:-1)}
   }
   const t=h?h.time/h.wind:0
   const ext=h?Math.sin(PI*.5*clamp((t-.52)/.48))*clamp(1-(h.time-h.wind)/.22):0
   const wind=h?Math.sin(PI*clamp(t/.82)):0
   const twist=h?(h.hand==='left'?-1:1)*(.21*ext-.21*wind):0
   o.root.rotation.y=twist*(1-down)+twistFall
   o.legs.forEach((l,j)=>l.rotation.set((j?-.18:.18)*(1-f.pace)*(1-down)+(j?-.30:.22)*fold+(j?.20:.13)*land,0,(j?.081:-.081)+(j?.14:-.09)*land))
   o.root.updateMatrixWorld(true)
   const targetY=duo[1-i].root.scale.y*1570/o.root.scale.y
   const reach=clamp((distance(p,b)-.21)/o.root.scale.y,780)
   o.arms.forEach((arm,j)=>{
    const hit=h&&j===(h.power?0:1),g=f.blocking
    if(down)arm(158+(j?155:230)*land,1440+(j?-170:-380)*slump-40*land,250-110*land+(j?65:-30)*fold,i,land)
    else if(hit)arm(184-42*ext+43*wind,1450+(targetY-1450)*ext-90*wind,255+(reach-255)*ext-115*wind,i)
    else arm(g?82:158,g?1580:1440+25*sin(5*time+j),g?235:241+j*48,i)
   })
   groundActor(o,down>.35,smooth((land-.72)/.28))
   o.shadeMesh.position.x-=sin(f.angle)*.57*land;o.shadeMesh.position.z-=cos(f.angle)*.57*land
   o.shadeMesh.rotation.z=(f.angle-PI/2)*land;o.shadeMesh.scale.set(1+.66*land,1+.24*land,1)
  })
  crowd.forEach((o,i)=>{
   const a=o.body.position,dx=camera.position.x-cx,dz=camera.position.z-cz
   // Cut away just the spectators between the lens and the fighters.
   const near=((a.x-cx)*dx+(a.z-cz)*dz)/(dx*dx+dz*dz)
   const across=Math.abs((a.x-cx)*dz-(a.z-cz)*dx)/Math.hypot(dx,dz)
   o.body.visible=o.shadeMesh.visible=!(near>0&&near<1.17&&across<1.75)
   if(!o.body.visible)return
   const phase=time*(.7+i*.037)+i*1.73,wave=sin(phase),beat=sin(phase*3.1+i*.7),lift=smooth(.5+.5*wave),cheer=smooth(.5+.5*sin(phase*1.9+i*.65))
   o.body.rotation.y=Math.atan2(cx-a.x,cz-a.z)+.052*wave
   o.root.position.set(0,0,0);o.root.rotation.set(.035*beat+.056*fall,0,.045*wave)
   o.legs.forEach((l,j)=>l.rotation.set((j?.07:-.07)*wave,0,j?.054:-.054))
   const poseTick=Math.floor(time*20+i*.71)
   if(o.crowdTick!==poseTick){o.crowdTick=poseTick;o.pose(time+i*.4,0,0,0,0,3,.18*wave)}
   o.facePose?.(time+i*.7,{effort:.12+.5*cheer,alarm:.05+.48*fall,speech:cheer*.35,look:.1*wave})
   o.root.updateMatrixWorld(true)
   // Four asynchronous gestures: clap at chest, one-hand fist pump, two-arm
   // celebration, and a reserved crossed/low guard. Each spectator keeps
   // feet on the floor while shifting weight through the torso.
   o.arms.forEach((arm,j)=>{
    const reaction=i%4,boost=fall*.18
    if(reaction===0){const clap=smooth(.5+.5*sin(phase*6.2));arm(155-99*clap,1200+65*lift,315+37*clap,2)}
    else if(reaction===1){const up=j===i%2;arm(up?235:135,up?1380+390*(cheer+boost):1030+70*lift,up?245:140,2)}
    else if(reaction===2)arm(225+64*cheer,1350+420*(lift+boost),250+36*sin(phase+j),2)
    else arm(125-25*j,1120+65*beat+70*boost,260+65*j,2)
   })
   groundActor(o)
  })
  const start=performance.now();renderer.render(scene,camera);
  window.visualQuality?.sampleMeasurement?.(ms,performance.now()-start,renderer,canvas,renderTier(scale),scale);
 }
 return {draw,arrange}
}
