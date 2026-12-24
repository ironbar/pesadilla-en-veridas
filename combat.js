'use strict';
// Bodies supply named regions, not world-space hit boxes. A severable surface
// has indexed rings with longitudinal UV.v, plus its distal attachments.
window.makeDamage=function(T,world,actor){
 const {root,anatomy}=actor
 const fresh=()=>({dead:false,disarmed:false,stun:0,legs:0,arms:0,pickup:0,left:false})
 const state=fresh()
 const arms=anatomy.filter(r=>r.type==='arm')
 const item=arms.find(r=>r.weapon)?.weapon,home=item?.parent
 const spare=arms.filter(r=>r.side>0).at(-1)?.distal
 const robe=anatomy.find(a=>a.label==='Túnica')
 let dropped
 const bit=r=>r.side<0?1:2
 function equip(left){
  if(!item)return
  if(state.left!==left){
   item.position.x*=-1
   ;(left?spare:home).add(item)
  }
  state.left=left
  for(const a of arms)a.weapon=(a.side>0)===left?item:null
  item.visible=true;state.disarmed=false
 }
 function disable(r){
  if(r.type==='leg'){
   state.legs|=bit(r)
   if(robe)robe.node.visible=false
  }else if(r.type==='arm'){
   state.arms|=bit(r)
   if(state.arms===3)state.pickup=0
  }
 }
 const regions=new Map(),parts=[],marks=[],cuts=new Map()
 const capMat=new T.MeshBasicMaterial({color:0x36171c,side:T.DoubleSide})
 const point=()=>new T.Vector3()
 const targets=[]
 for(const region of anatomy){
  region.node.traverse(o=>{
   if(!o.isMesh||o.userData.decoration)return
   if(!regions.has(o))targets.push(o)
   regions.set(o,region)
  })
 }
 // A volley reuses local bounds across its rays. Each band covers four
 // complete rows of the original mesh, including both boundary rings.
 const bands=new WeakMap(),localRay=new T.Ray(),inverse=new T.Matrix4()
 function pickVolley(ray,targets){
  const hits=[]
  for(const o of targets){
   const g=o.geometry,attr=g.attributes.position,r=o.userData.rings
   if(!r||attr.count<1000||Number.isFinite(g.drawRange.count)){
    o.raycast(ray,hits);continue
   }
   localRay.copy(ray.ray).applyMatrix4(inverse.copy(o.matrixWorld).invert())
   if(!g.boundingSphere)g.computeBoundingSphere()
   if(!localRay.intersectsSphere(g.boundingSphere))continue
   let data=bands.get(g)
   if(!data||data.version!==attr.version){
    data={version:attr.version,list:[]};bands.set(g,data)
    const v=point()
    for(let i=0;i<r.rows;i+=4){
     const end=Math.min(i+4,r.rows),box=new T.Box3()
     for(let j=i*(r.columns+1);j<(end+1)*(r.columns+1);j++)box.expandByPoint(v.fromBufferAttribute(attr,j))
     data.list.push({box,start:i*r.columns*6,count:(end-i)*r.columns*6})
    }
   }
   try{
    for(const band of data.list)if(localRay.intersectsBox(band.box)){
     g.setDrawRange(band.start,band.count);o.raycast(ray,hits)
    }
   }finally{g.setDrawRange(0,Infinity)}
  }
  return hits.sort((a,b)=>a.distance-b.distance)[0]
 }
 function pick(ray,volley=false){
  if(!root.visible||state.dead)return
  root.updateMatrixWorld(true)
  // Reject distant actors before testing the detailed face and clothing.
  if(ray.ray.origin.distanceTo(root.position)>ray.far+2.5)return
  const visible=targets.filter(o=>{
   for(let p=o;p;p=p.parent)if(!p.visible)return false
   return true
  })
  const hits=volley?null:ray.intersectObjects(visible,false)
  const h=volley?pickVolley(ray,visible):hits[0]
  // An axe blade can catch the neck through a collar or hanging hair.
  // Keep the outside contact distance for cover tests and the neck UV for cutting.
  if(hits&&h&&['head','torso'].includes(regions.get(h.object).type)){
   for(const hit of hits){
    if(hit.distance-h.distance>.16)break
    const region=regions.get(hit.object)
    if(region.type==='arm')break
    if(region.type==='neck'&&hit.uv.y>=.36&&hit.uv.y<=.78)
     return {...hit,distance:h.distance,region}
   }
  }
  if(h){
   let region=regions.get(h.object)
   if(region===robe&&root.worldToLocal(h.point.clone()).y<810){
    // Trace through the long robe to the actual trouser leg.
    const leg=(hits||ray.intersectObjects(visible,false)).find(o=>regions.get(o.object).type==='leg')
    if(leg)return {...leg,region:regions.get(leg.object)}
   }
   return {...h,region}
  }
 }
 // A frozen copy keeps the current pose, including bent joints.
 function lowest(group,torso=false){
  group.updateWorldMatrix(true,true)
  let bottom=Infinity
  group.traverseVisible(m=>{
   if(!m.isMesh||torso&&regions.get(m)?.type!=='torso')return
   const geo=m.geometry,pos=geo.attributes.position,idx=geo.index
   const {start,count}=geo.drawRange,limit=Math.min(start+count,idx?idx.count:pos.count)
   const e=m.matrixWorld.elements
   // A cut mesh retains unused vertices outside its draw range.
   for(let i=start;i<limit;i++){
    const j=idx?idx.getX(i):i
    bottom=Math.min(bottom,e[1]*pos.getX(j)+e[5]*pos.getY(j)+e[9]*pos.getZ(j)+e[13])
   }
  })
  return bottom
 }
 function release(obj,center,floor,side,weapon=false){
  const group=new T.Group();group.position.copy(center);world.add(group)
  group.attach(obj)
  // Orient the detached piece horizontally before measuring its resting height.
  const end=new T.Quaternion().setFromEuler(new T.Euler(0,side*.49,side*Math.PI/2))
  if(weapon){
   // Both the cue and the cleaver lie flat with their local X axis upright.
   end.setFromEuler(new T.Euler(0,Math.atan2(root.matrixWorld.elements[8],root.matrixWorld.elements[10])-1.52,Math.PI/2,"YXZ")).multiply(obj.quaternion.clone().invert())
  }
  group.quaternion.copy(end)
  const bottom=lowest(group)
  group.quaternion.identity()
  const rest=floor+.003+center.y-bottom
  parts.push({group,side,weapon,end,rest,t:0,origin:center.clone()})
 }
 function section(mesh,row,columns){
  const P=mesh.geometry.attributes.position
  const geom=new T.BufferGeometry(),xyz=new Float32Array((columns+2)*3),idx=[]
  for(let j=0;j<columns;j++)idx.push(0,j+1,j+2)
  geom.setAttribute('position',new T.BufferAttribute(xyz,3));geom.setIndex(idx)
  const lid=new T.Mesh(geom,capMat);lid.userData.temporary=true;lid.frustumCulled=false;mesh.add(lid)
  function update(){
   xyz.fill(0)
   for(let j=0;j<=columns;j++){
    const i=(row*(columns+1)+j)*3
    for(let k=0;k<3;k++){
     const val=P.array[i+k];xyz[(j+1)*3+k]=val
     if(j<columns)xyz[k]+=val/columns
    }
   }
   geom.attributes.position.needsUpdate=true
  }
  update();return {lid,update}
 }
 function sever(r,v,blast=false){
  disable(r)
  const {surface:m,distal,upper,side=1}=r,old=cuts.get(m)
  const {columns:n,rows}=m.userData.rings,step=n*6
  const at=Math.max(.001,Math.min(rows-.001,v*rows))
  const edge=upper?Math.ceil(at):Math.floor(at)
  const start=old?old.edge:upper?rows:0
  const source=old?old.source:m.geometry
  // Interpolate an extra boundary on each side of the struck row.
  function slice(lo,hi){
   const geo=source.clone()
   geo.setDrawRange(lo*step,(hi-lo)*step)
   return geo
  }
  function trim(geo,row,value){
   const a=Math.floor(value),b=Math.min(rows,a+1),f=value-a
   for(const name of ['position','normal','uv']){
    const src=source.attributes[name],attr=geo.attributes[name],stride=(n+1)*src.itemSize
    for(let j=0;j<stride;j++)attr.array[row*stride+j]=src.array[a*stride+j]*(1-f)+src.array[b*stride+j]*f
    attr.needsUpdate=true
   }
  }
  const piece=blast?null:new T.Group();if(piece)m.add(piece)
  if(piece&&(Math.abs(start-edge)>0||!old)){
   const end=upper?Math.floor(at):Math.ceil(at)
   const gone=slice(Math.min(start,end),Math.max(start,end))
   trim(gone,end,at)
   if(old)trim(gone,start,old.at)
   const scrap=new T.Mesh(gone,m.material);scrap.userData.temporary=true;piece.add(scrap);section(scrap,end,n)
   if(old)section(scrap,start,n)
  }
  if(old){m.remove(old.lid);old.lid.geometry.dispose();m.geometry.dispose()}
  m.geometry=upper?slice(0,edge):slice(edge,rows)
  const cap=section(m,edge,n)
  function sync(){
   const dst=m.geometry.attributes
   for(const name of ['position','normal']){
    dst[name].array.set(source.attributes[name].array);dst[name].needsUpdate=true
   }
   trim(m.geometry,edge,at)
   if(blast){
    // Break the silhouette at the last ring instead of leaving a flat axe cut.
    const pos=dst.position
    for(let i=0;i<=n;i++){
     const j=edge*(n+1)+i,a=2*Math.PI*i/n
     pos.setY(j,pos.getY(j)+8*Math.sin(7*a)+5*Math.cos(13*a))
    }
   }
   m.geometry.computeBoundingSphere();cap.update()
  }
  sync();cuts.set(m,{source,edge,at,lid:cap.lid,sync,distal})
  root.updateMatrixWorld(true)
  const center=m.localToWorld(point().fromBufferAttribute(cap.lid.geometry.attributes.position,0))
  if(!old){
   if(r.weapon)drop(r.weapon,true)
   if(blast){distal.visible=false;return}
   const copy=distal.clone(true);copy.matrix.copy(distal.matrixWorld);copy.matrix.decompose(copy.position,copy.quaternion,copy.scale)
   world.add(copy);piece.attach(copy);distal.visible=false
  }
  if(piece)release(piece,center,root.position.y,side)
 }
 function drop(item,recover=false){
  if(!item.visible)return
  const copy=item.clone(true);item.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale)
  world.add(copy);release(copy,copy.position.clone(),root.position.y,-1,true)
  item.visible=false;state.disarmed=true
  if(recover&&state.arms===1&&spare&&!state.dead){
   dropped=parts.at(-1);dropped.recover=true
   state.pickup=1.65
  }
 }
 // Project a stylized tear onto the hit triangles. The patch follows animation.
 function scar(hit,projectile){
  const o=hit.object,geo=o.geometry,pos=geo.attributes.position,indices=geo.index
  const center=o.worldToLocal(hit.point.clone()),scale=o.getWorldScale(point()).x
  const normal=hit.face.normal.clone(),axis=point().set(1,.52,.21).projectOnPlane(normal).normalize()
  const up=point().crossVectors(normal,axis),verts=[],uv=[],q=point()
  for(let k=0;k<indices.count;k+=3){
   const radius2=(projectile?.084:.135)**2/(scale*scale)
   if(q.fromBufferAttribute(pos,indices.getX(k)).distanceToSquared(center)>radius2&&
      q.fromBufferAttribute(pos,indices.getX(k+1)).distanceToSquared(center)>radius2&&
      q.fromBufferAttribute(pos,indices.getX(k+2)).distanceToSquared(center)>radius2)continue
   const ids=[indices.getX(k),indices.getX(k+1),indices.getX(k+2)]
   for(const i of ids){
    q.fromBufferAttribute(pos,i).sub(center).multiplyScalar(scale)
    uv.push(q.dot(axis)/(projectile?.074:.176)+.5,q.dot(up)/(projectile?.066:.044)+.5,q.dot(normal))
    verts.push(i)
   }
  }
  const patch=new T.BufferGeometry()
  patch.setAttribute('mark',new T.Float32BufferAttribute(uv,3))
  const P=new T.BufferAttribute(new Float32Array(verts.length*3),3);patch.setAttribute('position',P)
  const material=new T.ShaderMaterial({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide,
   vertexShader:'attribute vec3 mark; varying vec3 v; void main(){v=mark;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;void main(){
    float x=v.x*2.-1.;float d=abs(v.y-.5+.04*sin(31.*x)+.02*sin(57.*x));
    float width=.41*(1.-abs(x));if(d>width||abs(v.z)>.023)discard;
    gl_FragColor=vec4(d<width*.6?vec3(.15,.025,.03):vec3(.57,.08,.061),1.);
   }`})
  if(projectile)material.fragmentShader=`varying vec3 v;void main(){
    vec2 p=v.xy-.5;float a=atan(p.y,p.x);
    float d=length(p)+.036*sin(9.*a)+.022*cos(17.*a);
    if(d>.48||abs(v.z)>.021)discard;
    gl_FragColor=vec4(mix(vec3(.055,.014,.017),vec3(.62,.085,.043),smoothstep(.15,.43,d)),1.);
  }`
  const obj=new T.Mesh(patch,material);obj.frustumCulled=false;o.add(obj)
  const update=()=>{for(let j=0;j<verts.length;j++)P.copyAt(j,pos,verts[j]);P.needsUpdate=true}
  update();marks.push({obj,update})
  if(marks.length>16)erase(marks.shift().obj)
 }
 function erase(obj){obj.removeFromParent();obj.geometry.dispose();obj.material.dispose()}
 function apply(h,weapon){
  const r=h.region
  state.stun=weapon.stun
  if(weapon.pellets){
   const wounds=new Map()
   for(const hit of weapon.pellets){
    const region=hit.region
    if(region.type==='head'||region.type==='neck'){
     const neck=anatomy.find(a=>a.type==='neck')
     if(!wounds.has(neck))wounds.set(neck,{hit,v:.48})
    }else if(region.type==='arm'||region.type==='leg'){
     // UV.v rises from the cuff to the shoulder. Keep the highest strike per arm.
     const v=hit.object===region.surface?Math.min(.98,hit.uv.y+.035):.09
     if(!wounds.has(region)||v>wounds.get(region).v)wounds.set(region,{hit,v})
    }else scar(hit,true)
   }
   for(const [region,{hit,v}] of wounds){
    sever(region,v,true)
    weapon.burst(hit.point,region.type==='neck',region.side,region.type)
   }
   if(weapon.lethal){
    state.dead=true
    for(const a of anatomy)if(a.weapon)drop(a.weapon)
   }
   return
  }
  const action=weapon.effects[r.type]||'mark'
  if(action==='cut'||action==='fatal'){
   sever(r,r.surface===h.object?h.uv.y:r.endpoint??.06)
   if(action==='fatal'){
    state.dead=true
    for(const a of anatomy)if(a.weapon)drop(a.weapon)
   }
  }else{
   scar(h,weapon.projectile)
   if(weapon.projectile){
    disable(r)
    if(r.weapon)drop(r.weapon,true)
   }
  }
  return action
 }
 function disposePart({group}){
  group.removeFromParent()
  group.traverse(o=>{if(o.isMesh&&o.userData.temporary)o.geometry.dispose()})
 }
 function tick(dt){
  if(state.pickup&&!state.dead){
   if(dropped?.settled&&state.pickup<.73){
    // Ease the loose prop from its resting pose into the reaching hand.
    const blend=Math.min(1,dt/Math.max(.001,state.pickup-.53))
    dropped.group.position.lerp(spare.getWorldPosition(point()),blend)
   }
   state.pickup=Math.max(0,state.pickup-dt)
   if(dropped&&dropped.settled&&state.pickup<=.53){
    parts.splice(parts.indexOf(dropped),1);disposePart(dropped);dropped=null
    equip(true)
   }
  }
  state.stun=Math.max(0,state.stun-dt)
  for(const cut of cuts.values())cut.sync()
  for(const m of marks)m.update()
  for(const p of parts){
   if(p.settled)continue
   const g=p.group,t=p.t+=dt
   const y=p.origin.y+.7*t-4.9*t*t
   const u=Math.min(1,t/.39)
   g.quaternion.identity().slerp(p.end,u*u*(3-2*u))
   const yaw=root.rotation.y
   const lateral=p.recover?Math.min(.50,t)*1.02:p.side*t*(p.weapon?1.14:.68)
   const forward=p.recover?.34*t:-t*.34
   g.position.set(p.origin.x+lateral*Math.cos(yaw)+forward*Math.sin(yaw),Math.max(p.rest,y),
    p.origin.z+forward*Math.cos(yaw)-lateral*Math.sin(yaw))
   p.settled=u===1&&y<=p.rest
  }
 }
 function reset(){
  parts.splice(0).forEach(disposePart)
  for(const m of marks.splice(0))erase(m.obj)
  for(const [m,c] of cuts){m.geometry.dispose();m.geometry=c.source;c.lid.removeFromParent();c.lid.geometry.dispose();c.distal.visible=true}
  cuts.clear()
  dropped=null;equip(false)
  if(robe)robe.node.visible=true
  Object.assign(state,fresh())
 }
 function kill(){
  state.dead=true
  root.updateWorldMatrix(true,true)
  for(const a of anatomy)if(a.weapon)drop(a.weapon)
 }
 return {parts,state,pick,apply,tick,reset,lowest,kill}
}

// Separate first-person pass: the tool cannot clip into furniture.
window.makeAxe=function(T,hud,screen,fx,floors){
 const head={speed:6.2,up:7.3,deflect:0,spin:.42,tilt:-1.55,rest:1.26}
 const baseball={reach:1.85,impulses:{
  head,neck:head,
  torso:{speed:10.8,up:5.8,deflect:0,spin:0,tilt:-1.4,rest:.85},
  arm:{speed:8,up:5.3,deflect:.59,spin:4.7,tilt:-.78,rest:.78},
  leg:{speed:4.8,up:4.3,deflect:.09,spin:.56,tilt:1.48,rest:1.07}
 }}
 const gauntlet={reach:1.75,impulses:baseball.impulses}
 let charge=0,pulse=0
 const blade={reach:1.65,stun:.46,effects:{arm:'cut',neck:'fatal',leg:'cut',torso:'mark',head:'mark'}}
 let weapon=blade
 const layer=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.01,5)
 const axe=new T.Group();layer.add(axe)
 const lighting=makeFPSLighting(T,layer)
 // Lightly mottled enamel and satin metal: small finish variation, not damage.
 const wearCanvas=document.createElement('canvas');wearCanvas.width=wearCanvas.height=128
 const wearContext=wearCanvas.getContext('2d');wearContext.fillStyle='#dedede';wearContext.fillRect(0,0,128,128)
 let paintSeed=927;const paintRand=()=>((paintSeed=Math.imul(paintSeed,1664525)+1013904223>>>0)/4294967296)
 for(let n=0;n<380;n++){
  wearContext.fillStyle=n%4?'#ffffff':'#b9b9b9';wearContext.globalAlpha=.12+.15*paintRand()
  wearContext.fillRect(paintRand()*128,paintRand()*128,1+paintRand()*3,.7+paintRand()*1.5)
 }
 const wearMap=new T.CanvasTexture(wearCanvas);wearMap.colorSpace=T.SRGBColorSpace;wearMap.anisotropy=4
 function mesh(g,c,x,y,z,metal=0){
  const o=new T.Mesh(g,new T.MeshStandardMaterial({color:c,metalness:metal,roughness:metal>.3?.36:.51,map:wearMap}))
  o.position.set(x,y,z);axe.add(o);return o
 }
 function band(y,h,r,c){const o=mesh(new T.CylinderGeometry(r,r,h,20),c,0,y,0);o.scale.z=.74}
 function plate(points,depth,color,metal){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  return mesh(new T.ExtrudeGeometry(shape,{depth,bevelSize:.0034,bevelThickness:.003,bevelSegments:4}),color,0,.327,-depth/2,metal)
 }
 const red=0xa53727,iron=0x30343a
 band(.232,.244,.021,red);band(.017,.248,.019,iron)
 for(let j=0;j<16;j++)band(-.097+j*.015,.005,.020,0x16191e)
 for(let j=0;j<3;j++)band(.15+j*.011,.006,.022,0xf3cb61)
 band(.285,.042,.024,iron)
 plate([[-.132,.05],[-.129,-.073],[-.063,-.035],[.022,-.028],[.061,-.011],[.061,.019],[.024,.036],[-.07,.038]],.031,red,.24)
 plate([[-.132,.05],[-.149,.053],[-.155,.018],[-.155,-.033],[-.148,-.084],[-.129,-.073]],.024,0xe2e6eb,.5)
 plate([[.055,-.012],[.12,.015],[.121,.022],[.055,.021]],.022,0x747d86,.42)
 for(const y of [.315,.345])mesh(new T.CylinderGeometry(.006,.006,.041,12),0xa3a29d,0,y,0,.45).rotation.x=Math.PI/2
 // Turned ash, a dark wrapped grip and two enamel rings around the barrel.
 const hatchet=new T.Group(),bat=new T.Group()
 hatchet.add(...axe.children);axe.add(hatchet,bat)
 const profile=[[0,-.139],[.021,-.139],[.026,-.135],[.026,-.122],[.017,-.115],[.016,.12],[.019,.2],[.03,.39],[.036,.49],[.038,.64],[.037,.667],[.034,.678],[.025,.681],[0,.681]]
 const wood=document.createElement('canvas');wood.width=512;wood.height=1024
 const c=wood.getContext('2d')
 const timber=c.createLinearGradient(0,0,512,0);timber.addColorStop(0,'#a68158');timber.addColorStop(.24,'#c7a779');timber.addColorStop(.61,'#b99364');timber.addColorStop(1,'#a68158')
 c.fillStyle=timber;c.fillRect(0,0,512,1024)
 for(let i=0;i<230;i++){
  const x=i*2.24,phase=paintRand()*6.28
  c.strokeStyle=i%4?'#62432624':'#ecd8b948';c.lineWidth=.6+(i%8)*.21
  c.beginPath();c.moveTo(x,0)
  for(let y=16;y<=1024;y+=16)c.lineTo(x+8*Math.sin(y*.0045+phase)+4*Math.sin(y*.011+i*.035),y)
  c.stroke()
 }
 for(let i=0;i<12;i++){
  const x=paintRand()*512,y=paintRand()*1024
  c.strokeStyle='#70503335';c.lineWidth=.7;c.beginPath();c.ellipse(x,y,1+7*paintRand(),8+30*paintRand(),.10,0,Math.PI*2);c.stroke()
 }
 const maple=new T.CanvasTexture(wood);maple.colorSpace=T.SRGBColorSpace
 const barrel=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),40),
  new T.MeshStandardMaterial({map:maple,roughness:.53,metalness:.015}))
 bat.add(barrel)
 function wrap(y,r,h,color){
  const ring=new T.Mesh(new T.CylinderGeometry(r,r,h,32),new T.MeshStandardMaterial({color,roughness:.53}))
  ring.position.y=y;bat.add(ring)
 }
 wrap(-.001,.018,.226,0x211c1a)
 for(let i=0;i<16;i++)wrap(-.106+i*.014,.0186,.002,0x453731)
 wrap(.117,.0185,.014,0x921b18)
 wrap(.493,.0367,.019,0x811a14);wrap(.514,.0369,.006,0x411a13)
 wrap(.643,.0385,.007,0x811a14)
 const glove=makePowerGlove(T);layer.add(glove.root);glove.root.visible=false
 const axeRig=makeFPSRig(T,layer,hatchet,'axe'),batRig=makeFPSRig(T,layer,bat,'bat')
 let equipAge=.3,lastLook=new T.Quaternion(),lookReady=false,turnX=0,turnY=0
 const lookDelta=new T.Quaternion(),lookEuler=new T.Euler()
 function dress(){lookReady=false;turnX=turnY=0}
 const ui=document.createElement('div')
 ui.innerHTML=`<style>
 #aim{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;width:5px;height:5px;border-radius:50%;background:white;box-shadow:0 0 0 1px #0009,0 0 6px #000}
 #aim:after{content:'';position:absolute;inset:-7px;border:1px solid #fff9;border-radius:50%}
 #aim.ready{background:#ffc783}#aim.ready:after{border-color:#ffc783}
 #aim output{position:absolute;top:-12px;left:26px;font:15px Bebas;letter-spacing:.1em;white-space:nowrap;background:#110f10bf;padding:4px 9px;border-radius:3px}
 #aim output:empty{display:none}
 #floor #strike{display:none;position:absolute;right:7%;bottom:10%;border-radius:50%;width:82px;height:82px;padding:0;border:1px solid #efaf8c99;background:#421712ba}
 #floor #swapWeapon{position:absolute;right:3%;top:calc(3% + 56px);display:flex;align-items:center;gap:9px;min-height:44px;background:#100e0ed9;border:1px solid #ffedc65c;border-radius:5px;font-size:17px}
 #swapWeapon kbd{font:15px Bebas;border:1px solid #ffffff80;border-radius:3px;padding:2px 6px}
 #swapWeapon span{color:#ffd39e}
 #floor #gemCharge{position:absolute;top:calc(3% + 106px);right:3%;background:#100e0ed9;border:1px solid #d5ab5f;border-radius:4px;padding:8px 10px;color:#ffe4a3;font:16px Bebas;letter-spacing:.07em;pointer-events:none}
 #gemCharge[hidden]{display:none}
 @media(pointer:coarse){#floor #strike{display:block}#swapWeapon kbd{display:none}}
 </style><div id="aim"><output></output></div><button id="strike">Golpear</button><button id="swapWeapon"><kbd>Q</kbd><span></span></button><output id="gemCharge" hidden></output>`
 hud.append(ui)
 const aim=ui.querySelector('#aim'),label=ui.querySelector('output'),button=ui.querySelector('button')
 const ray=new T.Raycaster(),center=new T.Vector2()
 let elapsed=1,target=null,enabled=false,message='',hold=0,pending=null,last=null
 button.onpointerdown=e=>{e.preventDefault();strike()}
 const swap=ui.querySelector('#swapWeapon'),meter=ui.querySelector('#gemCharge')
 function showCharge(){meter.textContent='Gemas · '+charge+'/6';meter.dataset.charge=charge}
 function energize(){
  const full=charge===6
  charge=full?0:charge+1;pulse=1;showCharge()
  fx(full?'gloveBurst':charge===6?'gloveFull':'gloveCharge',0)
 }

 function equip(next){
  weapon=next;bat.visible=next===baseball;hatchet.visible=next===blade;glove.root.visible=next===gauntlet;axe.visible=next!==gauntlet;meter.hidden=next!==gauntlet;showCharge()
  axeRig.setVisible(next===blade);batRig.setVisible(next===baseball);equipAge=0
  swap.querySelector('span').textContent=next===blade?'Cambiar a bate':next===baseball?'Cambiar a guantelete':'Cambiar a hacha'
  pending=target=last=null;hold=0;label.textContent=''
 }
 function toggle(){
  if(!enabled||elapsed<.78)return
  equip(weapon===blade?baseball:weapon===baseball?gauntlet:blade)
 }
 swap.onclick=()=>{toggle();swap.blur()}
 function reset(){dress();elapsed=1;charge=pulse=0;glove.update(0,0);equip(blade);equipAge=.3;enabled=false}
 function strike(){
  if(!enabled||elapsed<.78)return
  elapsed=0;pending=target;fx('swing',1)
 }
 function tick(dt,eye,enemies,player,door,blocked,night,torch,walk,lightPulse=0){
  enabled=!blocked;ui.hidden=blocked
  if(blocked){elapsed=1;hold=0;pending=target=last=null;label.textContent='';return false}
  const before=elapsed;elapsed+=dt;equipAge+=dt;hold-=dt;pulse=Math.max(0,pulse-dt*2.7)
  eye.updateMatrixWorld(true)
  ray.setFromCamera(center,eye);ray.far=weapon.reach
  target=null
  for(const enemy of enemies){
   if(enemy.health.dead||!enemy.root.visible)continue
   const h=enemy.aim(ray,player,door)
   if(h&&(!target||h.distance<target.distance))target={...h,enemy}
  }
  if(before<.19&&elapsed>=.19){
   // Recheck reach and cover at contact. Do not redirect a miss to a different limb.
   ray.far=target?.distance??(weapon!==blade?weapon.reach:2.3)
   const surface=floors.cast(eye,ray.far)(ray)
   if(surface){
    const label=floors.hit(surface)
    if(label){message=label;fx('hit',0);hold=.56}
   }else if(pending){
    const {enemy,region}=pending
    const fresh=target?.enemy===enemy?target:null
    if(fresh&&fresh.region===region){
     const powered=weapon===gauntlet
     const impact=powered?{...gauntlet,impulses:Object.fromEntries(Object.entries(baseball.impulses).map(([k,v])=>[k,{...v,speed:v.speed*(1.12+.085*charge),up:v.up*(1+.035*charge)}]))}:weapon
     const result=enemy.hit(fresh,impact,player)
     if(powered&&result==='impact')energize()
     message=result==='impact'?'Golpe · '+region.label:result==='fatal'?'Abatido':result==='cut'&&region.weapon?'Desarmado':region.label
     fx('hit',0);hold=.56
    }
   }
   pending=null
  }
  const text=hold>0?message:target?.region.label||''
  if(label.textContent!==text)label.textContent=text
  aim.classList.toggle('ready',!!target)
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
  const wind=smooth(elapsed/.105),chop=smooth((elapsed-.105)/.155),back=smooth((elapsed-.30)/.45)
  const pull=wind-chop,follow=chop-back
  const aspect=camera.aspect=screen.clientWidth/screen.clientHeight
  camera.updateProjectionMatrix()
  const width=Math.min(1,aspect/.97),lowMotion=typeof reduce!=='undefined'&&reduce.checked
  if(lookReady){lookDelta.copy(lastLook).invert().multiply(eye.quaternion);lookEuler.setFromQuaternion(lookDelta,'YXZ')
   turnX=T.MathUtils.clamp(turnX*.76-lookEuler.y*.22,-.085,.085);turnY=T.MathUtils.clamp(turnY*.76-lookEuler.x*.25,-.06,.06)
  }
  lastLook.copy(eye.quaternion);lookReady=true
  if(lowMotion)turnX=turnY=0
  const equipDip=lowMotion?0:(1-smooth(equipAge/.24))*.06,step=lowMotion?0:.006*Math.sin(walk),drift=lowMotion?0:.005*Math.cos(walk*.5)
  axe.scale.setScalar(Math.max(.47,width))
  axe.position.set(.193*Math.min(1.7,aspect)+.055*pull-.32*Math.min(1.7,aspect)*follow+turnX*.16+drift,-.305*Math.max(.47,width)+.042*pull-.04*follow+step-equipDip,-.60+.026*pull-.022*follow)
  axe.rotation.set(-.32-.22*pull-.31*follow+turnY,-.53+turnX,.27-.62*pull+1.12*follow+equipDip*.6,'ZYX')
  if(bat.visible){
   // A level sweep with the hands leading the barrel through the centre.
   axe.position.y+=.043+.078*follow
   axe.rotation.set(-.68+.46*pull-.42*follow+turnY,-.20+.8*pull-.54*follow+turnX,.12-1.08*pull+1.29*follow+equipDip*.6,'ZYX')
  }
  if(weapon===gauntlet){
   glove.root.scale.setScalar(Math.max(.58,width)*1.08)
   glove.root.position.set(.155*Math.min(1.7,aspect)+.085*pull-.10*follow+turnX*.12,-.17*Math.max(.58,width)-.08*pull+.11*follow+step-equipDip,-.61+.13*pull-.27*follow)
   glove.root.rotation.set(-.40-.35*pull-.70*follow+turnY,-.28+.24*follow+turnX,-.21-.27*pull+.20*follow,'ZYX')
   glove.update(charge,pulse,.30+.22*pull+.68*follow)
  }else(weapon===blade?axeRig:batRig).solve({walk})
  lighting.update(night,torch,player,lightPulse)
  const dirty=elapsed<.85||before<.85||enabled!==last||weapon===gauntlet&&pulse>0||equipAge<.25||Math.abs(turnX)+Math.abs(turnY)>.004
  last=enabled;return dirty
 }
 function draw(renderer){
  if(!enabled)return
  const clear=renderer.autoClear;renderer.autoClear=false
  renderer.clearDepth();renderer.render(layer,camera);renderer.autoClear=clear
 }
 return {ui,tick,draw,strike,reset,toggle}
}
