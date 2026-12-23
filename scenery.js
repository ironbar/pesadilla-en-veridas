'use strict'
// Instance ownership stays separate from the render batches. Only touched
// instances need an undo matrix, including the floor strips cut out at runtime.
window.makeScenery=function(T,floors,rise,lightActor){
 const types={Coche:4,Servidor:3,Extintor:1,Sofá:2,Estantería:2,Ordenador:1,Silla:1,Mesa:2,Estor:1,Cristal:1,Tabique:3,Puerta:2,Escultura:3,Televisor:1,Pizarra:2,Revestimiento:1,Mostrador:2,Maceta:1,Lámpara:1,Mueble:2}
 let current=null
 function part(kind,build){
  const parent=current
  const obj=current={kind,hp:types[kind],pieces:[],colliders:[],extras:[],children:[],lamps:[]}
  try{build(obj)}finally{current=parent}
  return obj
 }
 const changed=new Set(),holes=[],cuts=[],undo=[],bounds=new WeakMap()
 const hidden=new T.Matrix4().makeTranslation(0,-500,0)
 const changeLog=[]
 function invalidate(l,rect){changeLog.push({l,rect})}
 function bind(mesh,i,item,l){
  const [x,y,z,w,h,d,,ry,rz,rx]=item
  const obj=item.owner
  if(obj){
   obj.pieces.push([mesh,i])
   ;(mesh.owners??=[])[i]=obj
  }else if(!ry&&!rz&&!rx&&mesh.geometry.type==='BoxGeometry'&&h<=.2&&
    (Math.abs(y)<.1&&w>.12&&d>.12||y>2.96&&y<3.25)){
   const tile={mesh,i,l,x,y,z,w,h,d,plane:y>2?l+1:l}
   cuts.push(tile)
   ;(mesh.tiles??=[])[i]=tile
  }
 }
 function hide(mesh,i){
  if(!mesh.tiles?.[i])clearMarks(m=>m.source===mesh&&m.index===i)
  const saved=new T.Matrix4()
  mesh.getMatrixAt(i,saved);undo.push([mesh,i,saved])
  mesh.setMatrixAt(i,hidden);mesh.instanceMatrix.needsUpdate=true
  ;(mesh.removed??=new Set()).add(i)
 }
 function remove(obj,l,point,bulk=false){
  if(obj.broken)return
  obj.broken=true;changed.add(obj)
  if(obj.vehicle){
   hide(...obj.vehicle.shadow)
   wreck(obj.vehicle,l,point)
  }else if(!bulk)fracture(obj,l,point)
  for(const [mesh,i] of obj.pieces)hide(mesh,i)
  for(const mesh of obj.extras)mesh.visible=false
  for(const lamp of obj.lamps){const j=floors[l].lamps.indexOf(lamp);if(j>=0)floors[l].lamps.splice(j,1)}
  if(obj.pc?.mesh)obj.pc.mesh.visible=false
  for(const child of obj.children)remove(child,l,point,bulk)
  const f=floors[l]
  for(const w of obj.colliders){
   for(const list of [f.walls,f.supports,f.opaque]){
    const i=list.indexOf(w)
    if(i>=0)list.splice(i,1)
   }
   if(!bulk&&Array.isArray(w))invalidate(l,w)
  }
  if(!bulk)wake(l)
 }
 function holeAt(l,x,z,r=0){
  return holes.some(h=>h.l===l&&Math.abs(h.x-x)<h.r+r&&Math.abs(h.z-z)<h.r+r)
 }
 // Subtract a square from each floor finish, slab and corresponding ceiling.
 // Replacement meshes use the same material and are raycast just like the originals.
 function slice(tile,hole){
  const {mesh,i,l,x,y,z,w,h,d}=tile
  if(tile.plane!==hole.l||Math.abs(x-hole.x)>=w/2+hole.r||Math.abs(z-hole.z)>=d/2+hole.r)return
  clearMarks(m=>m.tile===tile&&Math.abs(m.point.x-hole.x)<hole.r&&Math.abs(m.point.z-hole.z)<hole.r)
  if(!tile.strips){hide(mesh,i);tile.strips=[[x-w/2,x+w/2,z-d/2,z+d/2]]}
  const out=[]
  for(const [a,b,c,e] of tile.strips){
   const u=Math.max(a,hole.x-hole.r),v=Math.min(b,hole.x+hole.r)
   const m=Math.max(c,hole.z-hole.r),n=Math.min(e,hole.z+hole.r)
   if(u>=v||m>=n){out.push([a,b,c,e]);continue}
   if(a<u)out.push([a,u,c,e])
   if(b>v)out.push([v,b,c,e])
   if(c<m)out.push([u,v,c,m])
   if(e>n)out.push([u,v,n,e])
  }
  tile.strips=out
  tile.patch?.removeFromParent();tile.patch?.dispose()
  const patch=tile.patch=new T.InstancedMesh(mesh.geometry,mesh.material,out.length)
  const color=new T.Color()
  mesh.getColorAt(i,color);patch.tiles=[]
  out.forEach(([a,b,c,e],j)=>{
   patch.setMatrixAt(j,new T.Matrix4().makeScale(b-a,h,e-c).setPosition((a+b)/2,y,(c+e)/2))
   patch.setColorAt(j,color);patch.tiles[j]=tile
  })
  if(out.length)floors[l].building.add(patch)
 }
 // The original geometry, proportions and colors survive the destruction.
 // Instance batches grow only as required; settled fragments never need another update.
 const rubbleGeometry=new T.BoxGeometry(),chipGeometry=new T.IcosahedronGeometry(.5,0)
 const rubbleMaterial=new T.MeshStandardMaterial({roughness:.82})
 const glassMaterial=new T.MeshStandardMaterial({roughness:.24,metalness:.22,transparent:true,opacity:.76,depthWrite:false})
 const dustMaterial=new T.MeshBasicMaterial({color:0x9b9587})
 const sparkMaterial=new T.MeshBasicMaterial({color:0xffe6a1})
 const batches=new Map(),moving=new Set(),resting=new Set(),solids=[],effects=[]
 const transform=new T.Object3D(),color=new T.Color(),local=new T.Vector3(),scale=new T.Vector3(),rotation=new T.Quaternion()
 const axes=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)]
 const rand=()=>Math.random()-.5
 let revision=0,total=0
 function allocate(l,geometry,mat){
  const key=l+':'+geometry.type+':'+JSON.stringify(geometry.parameters)+':'+mat.uuid
  let batch=batches.get(key)
  if(!batch){batch={l,geometry,mat,mesh:null,count:0,capacity:0};batches.set(key,batch)}
  if(batch.count===batch.capacity){
   const capacity=Math.max(64,batch.capacity*2),m=new T.InstancedMesh(geometry,mat,capacity)
   if(batch.mesh){
    m.instanceMatrix.array.set(batch.mesh.instanceMatrix.array)
    if(batch.mesh.instanceColor)m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3),m.instanceColor.array.set(batch.mesh.instanceColor.array)
    batch.mesh.removeFromParent();batch.mesh.dispose()
   }
   m.count=batch.count;m.rubble=true;m.frustumCulled=false
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);lightActor(m)
   floors[l].building.add(m);batch.mesh=m;batch.capacity=capacity
  }
  const i=batch.count++;batch.mesh.count=batch.count
  return {batch,i}
 }
 function write(f){
  transform.position.copy(f.pos);transform.position.y+=(f.l-f.batch.l)*rise
  transform.quaternion.copy(f.q);transform.scale.copy(f.size);transform.updateMatrix()
  f.batch.mesh.setMatrixAt(f.i,transform.matrix);f.batch.mesh.instanceMatrix.needsUpdate=true
 }
 function fragment(l,geometry,mat,pos,q,size,tint,origin,kind){
  const f={...allocate(l,geometry,mat),l,pos:pos.clone(),q:q.clone(),size:size.clone(),kind,tint:tint.clone(),
   vel:new T.Vector3(),spin:new T.Vector3(rand()*9,rand()*8,rand()*9),age:0}
  const dx=pos.x-origin.x,dz=pos.z-origin.z
  f.vel.set(dx*.85+rand()*1.7,.45+Math.random()*1.7,dz*.85+rand()*1.7)
  const min=[size.x,size.y,size.z].indexOf(Math.min(size.x,size.y,size.z))
  f.rest=new T.Quaternion().setFromUnitVectors(axes[min],axes[1])
  f.rest.premultiply(new T.Quaternion().setFromAxisAngle(axes[1],rand()*Math.PI*2))
  f.radius=Math.max(.018,Math.min(.27,Math.min(size.x,size.z)*.35))
  f.batch.mesh.setColorAt(f.i,tint);f.batch.mesh.instanceColor.needsUpdate=true
  moving.add(f);total++;write(f)
 }
 function burst(l,point,kind){
  const count=kind==='Ordenador'?15:kind==='Cristal'?8:10
  // Brief chips and sparks have a short independent lifetime.
  for(let i=0;i<count&&effects.length<100;i++){
   const m=new T.Mesh(chipGeometry,(kind==='Ordenador'||kind==='Coche')&&i<9?sparkMaterial:dustMaterial)
   m.position.set(point.x+rand()*.12,point.y-l*rise+rand()*.12,point.z+rand()*.12)
   m.scale.setScalar(kind==='Ordenador'?.032:.055+Math.random()*.045)
   m.rubble=true;floors[l].building.add(m)
   effects.push({m,l,v:new T.Vector3(rand()*3,1+Math.random()*2,rand()*3),life:.25+Math.random()*.4})
  }
 }
 const tire=new T.TorusGeometry(.355,.145,8,24)
 const steel=new T.MeshStandardMaterial({roughness:.43,metalness:.38})
 function shatter({x,z},l,point){
  const origin=new T.Vector3(point.x,point.y-l*rise,point.z)
  for(let i=0;i<26;i++){
   const at=new T.Vector3(x+rand()*2.2,1.14+rand()*.45,z+(i%2?.81:-.81))
   fragment(l,chipGeometry,glassMaterial,at,new T.Quaternion(),new T.Vector3(.08+Math.random()*.14,.028,.13),new T.Color(0x82b2c8),origin,'Cristal')
  }
 }
 function wreck({x,z,color},l,point){
  const origin=new T.Vector3(point.x,point.y-l*rise,point.z)
  const piece=(u,y,v,w,h,d,c,geo=rubbleGeometry,mat=steel)=>{
   fragment(l,geo,mat,new T.Vector3(x+u,y,z+v),new T.Quaternion(),new T.Vector3(w,h,d),new T.Color(c),origin,'Coche')
  }
  for(const s of [-1,1]){
   piece(2.07*s,.38,0,.12,.17,1.55,0x262930)
   for(const t of [-1,1]){
    piece(1.32*s,.34,.85*t,.67,.67,.21,0x171719,tire,rubbleMaterial)
    piece(.48*s,.57,.88*t,.86,.61,.07,color)
    piece(1.53*s,.82,.39*t,.93,.055,.74,color)
    piece(2.08*s,.64,.59*t,.09,.15,.39,s<0?0xaf1321:0xc2cccf)
    piece(.36*s,.37,.31*t,.65,.16,.43,0x353639)
   }
   piece(.5*s,1.42,0,.94,.055,1.29,color)
  }
  burst(l,point,'Coche')
 }
 function fracture(obj,l,point){
  const origin=new T.Vector3(point.x,point.y-l*rise,point.z)
  const pieces=obj.pieces.slice(0,128).map(([mesh,i])=>{
   const matrix=new T.Matrix4();mesh.getMatrixAt(i,matrix)
   const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3()
   matrix.decompose(p,q,s)
   const c=new T.Color();mesh.getColorAt(i,c);c.convertSRGBToLinear()
   return {mesh,p,q,s,c,volume:s.x*s.y*s.z}
  }).sort((a,b)=>b.volume-a.volume)
  // Large coherent parts are recognizable, tiny screws and cables become chips.
  for(const {mesh,p,q,s,c,volume} of pieces.slice(0,28)){
   if(volume<.000008)continue
   const dims=[s.x,s.y,s.z],axis=dims.indexOf(Math.max(...dims))
   const panel=mesh.geometry.type==='BoxGeometry'&&(obj.kind==='Cristal'||obj.kind==='Tabique'||obj.kind==='Estor'||obj.kind==='Mostrador'||obj.kind==='Pizarra'||obj.kind==='Revestimiento'||(obj.kind==='Mesa'&&s.y<.13&&dims[axis]>.65)||((obj.kind==='Ordenador'||obj.kind==='Televisor')&&s.x>.48&&s.y>.2))
   const n=panel?Math.min(6,Math.max(2,Math.ceil(dims[axis]/.44))):1
   for(let j=0;j<n;j++){
    const size=s.clone(),at=p.clone()
    size.setComponent(axis,dims[axis]/n*(n>1?.94:1))
    at.add(axes[axis].clone().multiplyScalar(dims[axis]*((j+.5)/n-.5)).applyQuaternion(q))
    // Glass panels become irregular shards smaller than the original pane.
    const glass=obj.kind==='Cristal'
    if(glass){size.multiplyScalar(.72);size.y*=.63}
    fragment(l,glass?chipGeometry:mesh.geometry,glass?glassMaterial:rubbleMaterial,at,q,size,c,origin,obj.kind)
   }
  }
  burst(l,point,obj.kind)
 }
 function scatter(l,point,kind){
  const origin=new T.Vector3(point.x,point.y-l*rise,point.z)
  for(let i=0;i<16;i++){
   const at=origin.clone().add(new T.Vector3(rand()*.92,.06+Math.random()*.15,rand()*.92))
   fragment(l,chipGeometry,rubbleMaterial,at,new T.Quaternion(),new T.Vector3(.13+Math.random()*.27,.06+Math.random()*.12,.13+Math.random()*.23),new T.Color(0x9b9587),origin,kind)
  }
  burst(l,point,kind)
 }
 function extent(f,axis){
  let r=0
  for(let k=0;k<3;k++)r+=Math.abs(local.copy(axes[k]).applyQuaternion(f.q).getComponent(axis))*f.size.getComponent(k)/2
  return r
 }
 function detachSolid(f){
  if(!f.solid)return
  const w=f.solid
  for(const list of [floors[f.l].walls,floors[f.l].supports]){const i=list.indexOf(w);if(i>=0)list.splice(i,1)}
  const i=solids.findIndex(s=>s.w===w);if(i>=0)solids.splice(i,1)
  invalidate(f.l,w);f.solid=null
 }
 function wake(l){
  for(const f of resting)if(f.l===l&&(f.support&&!floors[l].supports.includes(f.support)||holeAt(l,f.pos.x,f.pos.z,-f.radius))){
   detachSolid(f);resting.delete(f);f.support=null;f.age=0;f.vel.set(0,0,0);moving.add(f)
  }
 }
 function settle(f,floor=0,support=null){
  f.q.copy(f.rest)
  f.pos.y=floor+extent(f,1)+.012
  moving.delete(f);f.support=support;resting.add(f);write(f)
  // Only hefty raised fragments obstruct navigation; the flat shards are walkable.
  const h=extent(f,1)*2,rx=extent(f,0),rz=extent(f,2)
  if(support||h<.24||rx<.13||rz<.13||floors.onStairs(f.pos.x,f.pos.z,f.l))return
  const w=[f.pos.x-rx,f.pos.x+rx,f.pos.z-rz,f.pos.z+rz]
  if(floors[f.l].walls.some(b=>w[0]<b[1]&&w[1]>b[0]&&w[2]<b[3]&&w[3]>b[2]))return
  const occupied=floors.occupants?.()||[]
  if(occupied.some(p=>p.l===f.l&&p.x>w[0]-.45&&p.x<w[1]+.45&&p.z>w[2]-.45&&p.z<w[3]+.45))return
  w.top=f.pos.y+h/2;floors[f.l].walls.push(w);floors[f.l].supports.push(w)
  f.solid=w;solids.push({l:f.l,w});invalidate(f.l,w)
 }
 function tick(dt){
  if(!moving.size&&!effects.length)return
  revision++
  const n=Math.max(1,Math.ceil(dt*60)),h=dt/n
  for(const f of moving){
   f.age+=dt
   for(let j=0;j<n;j++){
    const old=f.pos.clone(),y=extent(f,1)
    f.vel.y-=9.81*h;f.pos.addScaledVector(f.vel,h)
    f.q.multiply(rotation.setFromAxisAngle(local.copy(f.spin).normalize(),f.spin.length()*h))
    if(f.pos.x<f.radius||f.pos.x>35-f.radius){f.pos.x=old.x;f.vel.x*=-.35}
    if(f.pos.z<f.radius||f.pos.z>22.5-f.radius){f.pos.z=old.z;f.vel.z*=-.35}
    if(floors[f.l].walls.some(w=>w.top>f.pos.y-y&&f.pos.x>w[0]-f.radius&&f.pos.x<w[1]+f.radius&&f.pos.z>w[2]-f.radius&&f.pos.z<w[3]+f.radius)){
     f.pos.x=old.x;f.pos.z=old.z;f.vel.x*=-.32;f.vel.z*=-.32
    }
    const hole=holeAt(f.l,f.pos.x,f.pos.z,-f.radius)
    if(hole&&f.pos.y<-.3&&f.l>-1){
     f.batch.mesh.setMatrixAt(f.i,hidden);f.batch.mesh.instanceMatrix.needsUpdate=true
     const {geometry,mat}=f.batch
     f.l--;f.pos.y+=rise;Object.assign(f,allocate(f.l,geometry,mat))
     f.batch.mesh.setColorAt(f.i,f.tint);f.batch.mesh.instanceColor.needsUpdate=true
    }
    let floor=floors.onStairs(f.pos.x,f.pos.z,f.l)?floors.stairHeight(f.pos.x,f.pos.z,f.l)-f.l*rise:0,under=null
    for(const w of floors[f.l].supports)if(w.top>floor&&old.y-y>=w.top-.04&&f.pos.y-y<=w.top+.04&&
      f.pos.x>w[0]&&f.pos.x<w[1]&&f.pos.z>w[2]&&f.pos.z<w[3]){floor=w.top;under=w}
    if((!hole||under)&&f.pos.y<floor+y){
     f.pos.y=floor+y
     f.vel.y=Math.abs(f.vel.y)*.23;f.vel.x*=.63;f.vel.z*=.63;f.spin.multiplyScalar(.62)
     if(f.vel.length()<.4||f.age>2.4){settle(f,floor,under);break}
    }
   }
   if(moving.has(f))write(f)
  }
  for(let i=effects.length-1;i>=0;i--){
   const e=effects[i];e.life-=dt;e.v.y-=8*dt;e.m.position.addScaledVector(e.v,dt)
   if(e.life<=0){e.m.removeFromParent();effects.splice(i,1)}
  }
 }
 function breach(l,point){
  const {x,z}=point,r=.67
  if(l<=-1)return 'Cimientos del sótano'
  if(x<1||x>34||z<1||z>21.5)return 'Borde del edificio'
  if(x>13&&x<23&&z>6.5&&z<16.35)return 'Zona de escalera y ascensor'
  if(holeAt(l,x,z,r))return 'Demasiado cerca de otro boquete'
  if(holes.length>=48)return 'Límite de 48 boquetes'
  for(const k of [l,l-1]){
   const obstacle=floors[k].walls.find(w=>w.top===Infinity&&(!w.owner||w.owner.kind==='Tabique'||w.owner.kind==='Puerta')&&
    x>w[0]-r&&x<w[1]+r&&z>w[2]-r&&z<w[3]+r)
   if(obstacle){
    const wall=obstacle.owner?.kind==='Tabique'
    if(k===l)return wall?'Pared demasiado cerca':'Obstáculo cercano'
    return wall?'Pared debajo':'Obstáculo debajo'
   }
  }
  const hole={x,z,l,r}
  holes.push(hole);clearTrail(hole);wake(l)
  for(const tile of cuts)slice(tile,hole)
  invalidate(l,[x-r,x+r,z-r,z+r])
  return true
 }
 // Broad phase once per swing or volley. The precise closest intersection
 // decides both obstruction and damage, so pellets cannot pass through a desk.
 const probe=new T.Mesh(),center=new T.Vector3(),matrix=new T.Matrix4()
 // Keep one bounded draw call per storey. The chips belong to the surface
 // that was hit so removing a wall or opening a hole cannot leave floating decals.
 const decals=new Map(),limit=256
 const plane=new T.PlaneGeometry(1,1),stamp=new T.Object3D()
 let ink
 function impactMaterial(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const c=canvas.getContext('2d')
  c.translate(64,64)
  const dust=c.createRadialGradient(0,0,9,0,0,61)
  dust.addColorStop(0,'#1b100ae0');dust.addColorStop(.6,'#261e1755');dust.addColorStop(1,'#291c1200')
  c.fillStyle=dust;c.fillRect(-64,-64,128,128)
  for(let i=0;i<8;i++){
   c.rotate(2.38);c.strokeStyle='#211811b0';c.lineWidth=1.6
   c.beginPath();c.moveTo(10,0);c.lineTo(30,4);c.lineTo(35,-1);c.lineTo(41+Math.random()*20,4);c.stroke()
  }
  for(const [size,color] of [[29,'#c4b8a5'],[23,'#493f37'],[17,'#100d0b']]){
   c.fillStyle=color;c.beginPath()
   for(let j=0;j<24;j++){
    const a=j*Math.PI/12,r=size*(.78+.38*Math.random())
    c.lineTo(r*Math.cos(a),r*Math.sin(a))
   }
   c.fill()
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 }
 function clearMarks(test){
  for(const b of decals.values()){
   for(let i=0;i<b.mesh.count;i++){
    if(!b.refs[i]||!test(b.refs[i]))continue
    b.refs[i]=null;b.mesh.setMatrixAt(i,hidden);b.mesh.instanceMatrix.needsUpdate=true
   }
  }
 }
 // One bounded draw batch per floor, shared by every crawling actor.
 const trails=new Map()
 function clearTrail({x,z,r,l}){
  const mesh=trails.get(l)?.mesh
  if(!mesh)return
  const transform=new T.Matrix4()
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,transform)
   const pos=transform.elements
   if(Math.abs(pos[12]-x)<r+.08&&Math.abs(pos[14]-z)<r+.08){
    mesh.setMatrixAt(i,hidden);mesh.instanceMatrix.needsUpdate=true
   }
  }
 }
 floors.bleed=(p,angle)=>{
  const l=p.l
  if(floors.holeAt(l,p.x,p.z,0))return
  let b=trails.get(l)
  if(!b){
   const mesh=new T.InstancedMesh(new T.CircleGeometry(1,11),
    new T.MeshBasicMaterial({color:0x690b13,transparent:true,opacity:.86,depthWrite:false}),512)
   mesh.name='Reguero';mesh.rubble=true;mesh.frustumCulled=false;mesh.count=0
   floors[l].building.add(mesh)
   b={mesh,next:0};trails.set(l,b)
  }
  for(const s of [-1,1,0]){
   const w=s?.035+Math.random()*.045:.013
   const x=s?s*.062:(Math.random()-.5)*.49
   stamp.position.set(p.x+x*Math.cos(angle),.012,p.z-x*Math.sin(angle))
   stamp.rotation.set(-Math.PI/2,angle+(Math.random()-.5)*.4,0,'YXZ')
   stamp.scale.set(w,s?.10+Math.random()*.055:w,1);stamp.updateMatrix()
   b.mesh.setMatrixAt(b.next++%512,stamp.matrix)
  }
  b.mesh.count=Math.min(512,b.next);b.mesh.instanceMatrix.needsUpdate=true
 }
 function markImpact(h){
  const {source,index,l,owner,tile,point,normal}=h
  if(!source||owner&&!['Tabique','Revestimiento','Puerta','Pizarra'].includes(owner.kind))return
  let b=decals.get(l)
  if(!b){
   const mesh=new T.InstancedMesh(plane,ink??=impactMaterial(),limit)
   mesh.count=0;mesh.frustumCulled=false;mesh.rubble=true;mesh.name='Impactos'
   floors[l].building.add(mesh)
   b={mesh,next:0,refs:[]};decals.set(l,b)
  }
  stamp.position.copy(point).addScaledVector(normal,.002)
  stamp.position.y-=l*rise
  stamp.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
  stamp.rotateZ(Math.random()*Math.PI*2);stamp.scale.setScalar(.125+Math.random()*.04)
  stamp.updateMatrix()
  const i=b.next++%limit
  b.refs[i]={source,index,tile,point}
  b.mesh.setMatrixAt(i,stamp.matrix);b.mesh.instanceMatrix.needsUpdate=true
  b.mesh.count=Math.min(b.next,limit)
 }
 // ray.far is already limited by the nearest character. Reuse the broad
 // phase across panes and pellets, discarding broken instances immediately.
 function shotTrace(eye,range){
  const trace=cast(eye,range)
  return ray=>{
   let h=trace(ray)
   while(h?.owner?.kind==='Cristal'&&h.glass&&!h.owner.broken){
    hit(h)
    h=trace(ray)
   }
   if(h)markImpact(h)
   return h
  }
 }
 function cast(eye,range){
  const axis=eye.getWorldDirection(new T.Vector3()),candidates=[],moving=[]
  for(const l of [-1,0,1]){
   const b=floors[l].building
   if(!b.visible)continue
   b.updateWorldMatrix(true,true)
   for(const o of b.children){
    if(!o.visible||o.rubble||o.userData.shadow)continue
    if(!o.isInstancedMesh){moving.push(o);continue}
    if(!bounds.has(o)){
     // Vehicles are built at full size, with their origin at road level.
     const list=new Float32Array(4*o.count)
     if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere()
     const sphere=o.geometry.boundingSphere
     for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld)
      center.copy(sphere.center).applyMatrix4(matrix).toArray(list,4*i)
      list[4*i+3]=matrix.getMaxScaleOnAxis()*sphere.radius
     }
     bounds.set(o,list)
    }
    const a=bounds.get(o)
    for(let i=0;i<a.length;i+=4){
     if(o.removed?.has(i/4))continue
     center.fromArray(a,i).sub(eye.position)
     const d=center.dot(axis),r=a[i+3]+Math.max(d,0)*.05
     if(d<-r||d>range+r||center.lengthSq()-d*d>r*r)continue
     candidates.push([o,i/4,l])
    }
   }
  }
  return ray=>{
   const hits=ray.intersectObjects(moving,true).filter(h=>h.object.visible)
   let best=hits[0]
   if(best){best.owner=best.object.breakable;best.glass=best.object.material.transparent}
   for(const [o,i,l] of candidates){
    if(o.removed?.has(i))continue
    hits.length=0
    o.getMatrixAt(i,probe.matrixWorld);probe.matrixWorld.premultiply(o.matrixWorld)
    probe.geometry=o.geometry;probe.material=o.material
    probe.raycast(ray,hits)
    for(const h of hits)if(!best||h.distance<best.distance){
     best=h;best.owner=o.owners?.[i];best.tile=o.tiles?.[i];best.l=l
     best.source=o;best.index=i
     const k=o.material.defines?.K
     best.glass=k===6||k===7
     best.normal=h.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(probe.matrixWorld))
    }
   }
   return best
  }
 }
 function hit(contact,power=1){
  const {owner,tile,point}=contact
  if(owner){
   if(owner.broken)return
   changed.add(owner);owner.hp-=power
   if(owner.vehicle&&owner.vehicle.windows.visible){
    owner.vehicle.windows.visible=false
    shatter(owner.vehicle,owner.l,point)
   }
   if(owner.hp>0){burst(owner.l,point,owner.kind);return owner.kind+' · '+owner.hp}
   remove(owner,owner.l,point)
   return owner.kind+' ×'
  }
  if(tile&&tile.l===tile.plane&&tile.y<.1){
   const result=breach(tile.l,point)
   if(result!==true){burst(tile.l,point,'Suelo');return result}
   scatter(tile.l,point,'Suelo')
   return 'Boquete'
  }
 }
 // The corner has independent facade sections. Keep the ground slab as
 // a walkable apron, cut through both overhead slabs and their finishes.
 const restoreCorner=[]
 function demolish(){
  const hole={x:3.035,z:19.465,r:3.035,l:1}
  holes.push(hole);clearTrail(hole)
  for(const tile of cuts){
   if(tile.plane===1||tile.plane===2||tile.l===0&&tile.y>0)
    slice(tile,{x:2.9,z:19.6,r:3.17,l:tile.plane})
  }
  const inside=(x,z)=>x<6.065&&z>16.42
  const m=new T.Matrix4(),center=new T.Vector3(1.6,rise,18.6)
  for(const l of [0,1]){
   const f=floors[l],owners=new Set()
   for(const mesh of f.building.children){
    if(mesh.rubble||!mesh.visible)continue
    if(!mesh.isInstancedMesh){
     if(inside(mesh.position.x,mesh.position.z)){
      if(mesh.breakable)owners.add(mesh.breakable)
      else{mesh.visible=false;restoreCorner.push(()=>mesh.visible=true)}
     }
     continue
    }
    for(let i=0;i<mesh.count;i++){
     if(mesh.tiles?.[i]||mesh.removed?.has(i))continue
     mesh.getMatrixAt(i,m)
     if(!inside(m.elements[12],m.elements[14]))continue
     const owner=mesh.owners?.[i]
     if(owner)owners.add(owner)
     else hide(mesh,i)
    }
   }
   for(const obj of owners)remove(obj,l,center,true)
   for(const list of [f.walls,f.supports,f.opaque,f.lintels]){
    for(let i=list.length-1;i>=0;i--){
     const w=list[i],mid=(w.lo+w.hi)/2
     if(Array.isArray(w)?inside((w[0]+w[1])/2,(w[2]+w[3])/2):inside(w.vertical?w.fixed:mid,w.vertical?mid:w.fixed)){
      list.splice(i,1);restoreCorner.push(()=>list.splice(i,0,w))
     }
    }
   }
   invalidate(l,[0,6.4,16,22.5]);wake(l)
  }
  for(const [x,z] of [[1,18],[3,20],[5,21],[1,22],[5,17]])scatter(1,new T.Vector3(x,rise+.6,z),'Suelo')
  revision++
 }
 function reset(){
  for(const b of trails.values())b.next=b.mesh.count=0
  for(const b of decals.values()){b.next=b.mesh.count=b.refs.length=0}
  while(restoreCorner.length)restoreCorner.pop()()

  for(const [mesh,i,m] of undo){
   mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true;mesh.removed.delete(i)
  }
  for(const obj of changed){
   obj.broken=false;obj.hp=types[obj.kind]
   if(obj.vehicle)obj.vehicle.windows.visible=true
   for(const mesh of obj.extras)mesh.visible=true
   for(const lamp of obj.lamps)if(!floors[obj.l].lamps.includes(lamp))floors[obj.l].lamps.push(lamp)
   for(const w of obj.colliders){
    const f=floors[obj.l],list=Array.isArray(w)?f.walls:f.opaque
    if(!list.includes(w))list.push(w)
    if(Number.isFinite(w.top)&&!f.supports.includes(w))f.supports.push(w)
   }
  }
  for(const t of cuts)if(t.patch){t.patch.removeFromParent();t.patch.dispose();t.patch=t.strips=null}
  for(const {l,w} of solids)for(const list of [floors[l].walls,floors[l].supports]){const i=list.indexOf(w);if(i>=0)list.splice(i,1)}
  solids.length=0
  for(const e of effects)e.m.removeFromParent()
  effects.length=0
  for(const b of batches.values()){b.mesh.removeFromParent();b.mesh.dispose()}
  batches.clear();moving.clear();resting.clear();total=0;revision++
  changed.clear();holes.length=undo.length=changeLog.length=0
  floors.epoch++
 }
 // A missed swing can hit the scenery with a cane, cleaver, cue or jug.
 const swing=new T.Raycaster(),direction=new T.Vector3()
 function miss(p,y,angle,power){
  if(!floors[p.l].building.visible)return
  direction.set(Math.sin(angle),-.32,Math.cos(angle)).normalize()
  swing.ray.origin.set(p.x,y+1.09,p.z);swing.ray.direction.copy(direction);swing.far=1.48
  const contact=cast({position:swing.ray.origin,getWorldDirection:v=>v.copy(direction)},swing.far)(swing)
  if(contact?.owner)hit(contact,power)
 }
 Object.assign(floors,{holeAt,holes,changeLog,epoch:0,cast,shotTrace,hit,miss})
 return {part,bind,demolish,reset,tick,get revision(){return revision},get count(){return total},get active(){return moving.size+effects.length},get owner(){return current}}
}
