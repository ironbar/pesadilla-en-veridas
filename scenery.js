'use strict'
// Instance ownership stays separate from the render batches. Only touched
// instances need an undo matrix, including the floor strips cut out at runtime.
window.makeScenery=function(T,floors,rise){
 const types={Sofá:2,Estantería:2,Ordenador:1,Silla:1,Mesa:2,Estor:1,Cristal:1,Tabique:3}
 let current=null
 function part(kind,build){
  const parent=current
  const obj=current={kind,hp:types[kind],pieces:[],colliders:[],extras:[],children:[]}
  try{build(obj)}finally{current=parent}
  return obj
 }
 const changed=new Set(),holes=[],cuts=[],undo=[],debris=[],bounds=new WeakMap()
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
    (Math.abs(y)<.1&&w>.35&&d>.35||y>2.96&&y<3.25)){
   const tile={mesh,i,l,x,y,z,w,h,d,plane:y>2?l+1:l}
   cuts.push(tile)
   ;(mesh.tiles??=[])[i]=tile
  }
 }
 function hide(mesh,i){
  const saved=new T.Matrix4()
  mesh.getMatrixAt(i,saved);undo.push([mesh,i,saved])
  mesh.setMatrixAt(i,hidden);mesh.instanceMatrix.needsUpdate=true
  ;(mesh.removed??=new Set()).add(i)
 }
 function remove(obj,l){
  if(obj.broken)return
  obj.broken=true;changed.add(obj)
  for(const [mesh,i] of obj.pieces)hide(mesh,i)
  for(const mesh of obj.extras)mesh.visible=false
  if(obj.pc?.mesh)obj.pc.mesh.visible=false
  for(const child of obj.children)remove(child,l)
  const f=floors[l]
  for(const w of obj.colliders){
   for(const list of [f.walls,f.supports,f.opaque]){
    const i=list.indexOf(w)
    if(i>=0)list.splice(i,1)
   }
   if(Array.isArray(w))invalidate(l,w)
  }
 }
 function holeAt(l,x,z,r=0){
  return holes.some(h=>h.l===l&&Math.abs(h.x-x)<h.r+r&&Math.abs(h.z-z)<h.r+r)
 }
 // Subtract a square from each floor finish, slab and corresponding ceiling.
 // Replacement meshes use the same material and are raycast just like the originals.
 function slice(tile,hole){
  const {mesh,i,l,x,y,z,w,h,d}=tile
  if(tile.plane!==hole.l||Math.abs(x-hole.x)>=w/2+hole.r||Math.abs(z-hole.z)>=d/2+hole.r)return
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
 const rubbleGeometry=new T.BoxGeometry(),rubbleMaterial=new T.MeshStandardMaterial({roughness:.82})
 function scatter(l,point,kind){
  const mesh=new T.InstancedMesh(rubbleGeometry,rubbleMaterial,12),o=new T.Object3D()
  const color=new T.Color(({Cristal:0x9fcddd,Tabique:0xbdb7a9,Mesa:0x987650,Suelo:0x847b71})[kind]||0x303844)
  const rand=()=>Math.random()-.5
  for(let j=0;j<12;j++){
   o.position.set(point.x+rand()*.8,.023,point.z+rand()*.8)
   o.scale.set(.04+Math.random()*.12,.02,.025+Math.random()*.05)
   if(kind==='Suelo'){
    if(j%2)o.position.x=point.x+(j%4===1?1:-1)*(.73+.14*Math.random())
    else o.position.z=point.z+(j%4===0?1:-1)*(.73+.14*Math.random())
   }
   if(holeAt(l,o.position.x,o.position.z))o.position.y=-rise+.023
   o.rotation.set(rand()*.18,rand()*6,rand()*.2);o.updateMatrix()
   mesh.setMatrixAt(j,o.matrix);mesh.setColorAt(j,color)
  }
  mesh.rubble=true;floors[l].building.add(mesh);debris.push(mesh)
  if(debris.length>32){const old=debris.shift();old.removeFromParent();old.dispose()}
 }
 function breach(l,point){
  const {x,z}=point,r=.67
  if(l<=-1||x<1||x>34||z<1||z>21.5||x>13&&x<23&&z>6.5&&z<16.35||
     holeAt(l,x,z,r)||holes.length>=24)return false
  // Leave clearance for the entire landing footprint, including the player's radius.
  for(const k of [l,l-1])if(floors[k].walls.some(([a,b,c,d])=>
    x>a-r&&x<b+r&&z>c-r&&z<d+r))return false
  const hole={x,z,l,r}
  holes.push(hole)
  for(const tile of cuts)slice(tile,hole)
  invalidate(l,[x-r,x+r,z-r,z+r])
  return true
 }
 // Broad phase once per swing or volley. The precise closest intersection
 // decides both obstruction and damage, so pellets cannot pass through a desk.
 const probe=new T.Mesh(),center=new T.Vector3(),matrix=new T.Matrix4()
 function cast(eye,range){
  const axis=eye.getWorldDirection(new T.Vector3()),candidates=[],moving=[]
  for(const l of [-1,0,1]){
   const b=floors[l].building
   if(!b.visible)continue
   b.updateWorldMatrix(true,true)
   for(const o of b.children){
    if(!o.visible||o.rubble)continue
    if(!o.isInstancedMesh){moving.push(o);continue}
    if(!bounds.has(o)){
     const list=new Float32Array(4*o.count)
     for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld)
      center.setFromMatrixPosition(matrix).toArray(list,4*i)
      list[4*i+3]=matrix.getMaxScaleOnAxis()*.88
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
   if(best)best.owner=best.object.breakable
   for(const [o,i,l] of candidates){
    hits.length=0
    o.getMatrixAt(i,probe.matrixWorld);probe.matrixWorld.premultiply(o.matrixWorld)
    probe.geometry=o.geometry;probe.material=o.material
    probe.raycast(ray,hits)
    for(const h of hits)if(!best||h.distance<best.distance){
     best=h;best.owner=o.owners?.[i];best.tile=o.tiles?.[i];best.l=l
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
   if(owner.hp>0)return owner.kind+' · '+owner.hp
   remove(owner,owner.l);scatter(owner.l,point,owner.kind)
   return owner.kind+' ×'
  }
  if(tile&&tile.l===tile.plane&&tile.y<.1){
   if(!breach(tile.l,point))return 'Suelo reforzado'
   scatter(tile.l,point,'Suelo')
   return 'Boquete'
  }
 }
 function reset(){
  for(const [mesh,i,m] of undo){
   mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true;mesh.removed.delete(i)
  }
  for(const obj of changed){
   obj.broken=false;obj.hp=types[obj.kind]
   for(const mesh of obj.extras)mesh.visible=true
   for(const w of obj.colliders){
    const f=floors[obj.l],list=Array.isArray(w)?f.walls:f.opaque
    if(!list.includes(w))list.push(w)
    if(Number.isFinite(w.top)&&!f.supports.includes(w))f.supports.push(w)
   }
  }
  for(const t of cuts)if(t.patch){t.patch.removeFromParent();t.patch.dispose();t.patch=t.strips=null}
  for(const m of debris){m.removeFromParent();m.dispose()}
  changed.clear();holes.length=undo.length=debris.length=changeLog.length=0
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
 Object.assign(floors,{holeAt,holes,changeLog,epoch:0,cast,hit,miss})
 return {part,bind,reset,get owner(){return current}}
}
