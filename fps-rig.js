'use strict';
let fpsSkinTexture;
// View-model art shared by Adventure, Survival and Rescue. All positions live in
// the miniature camera scene, not the game simulation. A continuous skin mesh
// extends from shoulder through wrist and palm; fingers use per-prop silhouettes.
window.makeFPSRig=function(T,scene,prop,kind,supportProp=null){
 const V=(...a)=>new T.Vector3(...a), group=new T.Group();scene.add(group)
 const warm=new T.Color(0xd3aa94)
 // A single, low-contrast surface for palms, digits and arms avoids photo-map seams.
 const tex=new Uint8Array(128*128*4)
 let seed=3391;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const i=(y*128+x)*4,n=rand(),m=.91+.047*Math.sin(x*.21)*Math.sin(y*.13)+.026*Math.cos(x*.47+y*.29)+.055*n
  tex[i]=Math.round(255*Math.min(1,m+.012*n));tex[i+1]=Math.round(250*Math.min(1,m));tex[i+2]=Math.round(247*Math.min(1,m-.008*n));tex[i+3]=255
 }
 if(!fpsSkinTexture){
  const t=new T.DataTexture(tex,128,128);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;fpsSkinTexture=t
  // Reuse a small detail crop from the game's original arm texture. Equalise
  // its broad lighting and mirror the crop into a seamless tile, so palm,
  // wrist and fingers share a natural skin surface without hard atlas bands.
  fetch('limbs.json').then(r=>r.json()).then(async data=>{
   const im=new Image();im.src=data[2];await im.decode()
   const cn=document.createElement('canvas');cn.width=cn.height=64
   const c=cn.getContext('2d');c.drawImage(im,im.width*.08,im.height*.09,im.width*.31,im.height*.22,0,0,64,64)
   const image=c.getImageData(0,0,64,64).data
   const lum=(x,y)=>(image[(y*64+x)*4]*.299+image[(y*64+x)*4+1]*.587+image[(y*64+x)*4+2]*.114)
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const u=x<64?x:127-x,v=y<64?y:127-y,local=lum(u,v)
    let avg=0
    for(let j=-4;j<=4;j+=2)for(let k=-4;k<=4;k+=2)avg+=lum(Math.max(0,Math.min(63,u+k)),Math.max(0,Math.min(63,v+j)))
    avg/=25
    const detail=Math.max(-.060,Math.min(.048,(local-avg)/200))
    const i=(y*128+x)*4,m=.93+detail+.017*Math.sin(u*.15)*Math.cos(v*.11)+.027*rand()
    tex[i]=Math.round(255*Math.max(.72,Math.min(1,m+.016)));tex[i+1]=Math.round(252*Math.max(.72,Math.min(1,m)));tex[i+2]=Math.round(248*Math.max(.72,Math.min(1,m-.008)));tex[i+3]=255
   }
   t.needsUpdate=true
  }).catch(()=>{}) // Procedural skin is the fully working offline fallback.
 }
 const map=fpsSkinTexture
 const skin=new T.MeshStandardMaterial({color:warm,map,bumpMap:map,bumpScale:.000075,roughness:.76,metalness:0,vertexColors:true})
 const cloth=new T.MeshStandardMaterial({color:0x303b4b,roughness:.92,vertexColors:true})
 const nail=new T.MeshStandardMaterial({color:0xd9b39f,roughness:.58,metalness:0})
 const clamp=(a,b,c)=>Math.max(b,Math.min(c,a))
 const mm=p=>V(...p).multiplyScalar(.001)
 const geometry=(rows,sides)=> {
  const geo=new T.BufferGeometry(),p=new Float32Array((rows+1)*(sides+1)*3),c=new Float32Array(p.length),uv=[],idx=[]
  for(let j=0;j<=rows;j++)for(let k=0;k<=sides;k++){
   uv.push(k/sides,j/rows*1.65)
   const i=j*(sides+1)+k
   if(j<rows&&k<sides)idx.push(i,i+1,i+sides+1,i+1,i+sides+2,i+sides+1)
  }
  geo.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('color',new T.BufferAttribute(c,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
  geo.userData={rows,sides};return geo
 }
 function shape(geo,points,radii,guide,style='arm'){
  const {rows,sides}=geo.userData,p=geo.attributes.position,col=geo.attributes.color
  const curve=new T.CatmullRomCurve3(points,false,'centripetal')
  const x=V(),y=V(),v=V(),centre=V(),tangent=V()
  for(let j=0;j<=rows;j++){
   const u=j/rows;curve.getPoint(u,centre);curve.getTangent(u,tangent)
   x.copy(guide).addScaledVector(tangent,-guide.dot(tangent))
   if(x.lengthSq()<.001){x.set(1,0,0).addScaledVector(tangent,-tangent.x);if(x.lengthSq()<.001)x.set(0,0,1).addScaledVector(tangent,-tangent.z)}
   x.normalize();y.crossVectors(tangent,x).normalize()
   const r=u*(radii.length-1),k=Math.min(radii.length-2,Math.floor(r)),f=r-k
   const smooth=f*f*(3-2*f),a=T.MathUtils.lerp(radii[k][0],radii[k+1][0],smooth),b=T.MathUtils.lerp(radii[k][1],radii[k+1][1],smooth)
   for(let h=0;h<=sides;h++){
    const theta=h/sides*Math.PI*2,index=j*(sides+1)+h,cs=Math.cos(theta),sn=Math.sin(theta)
    const tendon=Math.exp(-(((u-.68)/.16)**2))*Math.max(0,-sn)**4*(.020+.020*Math.exp(-(((cs-.33)/.22)**2))+.016*Math.exp(-(((cs+.36)/.20)**2)))
    const detail=style==='cloth'?1+.041*Math.sin(u*44+theta*2)+.022*Math.cos(theta*5-u*26):
     style==='finger'?1+.03*Math.sin(theta*3)*Math.sin(u*Math.PI):1+.012*Math.sin(theta*3+u*4)+.007*Math.cos(u*21+theta)+tendon
    v.copy(centre).addScaledVector(x,cs*a*detail).addScaledVector(y,sn*b*detail)
    p.setXYZ(index,v.x,v.y,v.z)
    let shade=1
    if(style==='finger'){
      // Softer knuckles and short folds rather than a stack of sausages.
      shade=.96+.035*Math.cos(theta)+.022*Math.sin(u*7)
      shade-=.065*Math.exp(-(((u-.38)/.035)**2))+.045*Math.exp(-(((u-.65)/.035)**2))
    }else if(style==='cloth')shade=.86+.11*Math.cos(theta*4+u*30)+.045*Math.sin(theta*6-u*18)
    else shade=.979+.029*Math.cos(theta*2+u*4)-.035*Math.exp(-(((u-.75)/.024)**2))*(1+sn)*.5+.030*tendon
    col.setXYZ(index,shade,shade*.988,shade*.975)
   }
  }
  p.needsUpdate=col.needsUpdate=true;geo.computeVertexNormals()
  // The repeated seam ring shares its smooth normal with its other edge.
  const norm=geo.attributes.normal
  for(let j=0;j<=rows;j++){const a=j*(sides+1),b=a+sides;v.fromBufferAttribute(norm,a).add(V().fromBufferAttribute(norm,b)).normalize();norm.setXYZ(a,v.x,v.y,v.z);norm.setXYZ(b,v.x,v.y,v.z)}
  norm.needsUpdate=true;geo.computeBoundingSphere()
 }
 function mesh(parent,g,m){const o=new T.Mesh(g,m);parent.add(o);return o}
 function digit(parent,points,r,guide,nailNormal){
  const pos=points.map(mm),g=geometry(26,16)
  const radii=[[.76,.70],[1,.90],[.94,.83],[.85,.75],[.79,.65],[.63,.52],[.18,.16],[.008,.008]].map(([x,y])=>[x*r*.001,y*r*.001])
  shape(g,pos,radii,V(...guide),'finger');mesh(parent,g,skin)
  if(nailNormal){
   // Nail is an inset patch taken from the digit's own surface: no floating caps.
   const rows=g.userData.rows,sides=g.userData.sides,normal=V(...nailNormal).normalize(),p=g.attributes.position,n=g.attributes.normal
   const vertices=[],indices=[],v=V(),nn=V()
   const start=Math.floor(rows*.69),end=Math.floor(rows*.91),columns=5
   for(let j=start;j<=end;j++){
    let middle=0,best=-2
    for(let k=0;k<sides;k++){const d=nn.fromBufferAttribute(n,j*(sides+1)+k).dot(normal);if(d>best){best=d;middle=k}}
    const taper=1-Math.abs((j-start)/(end-start)*2-1)*.34
    for(let h=0;h<columns;h++){
     const k=(middle+Math.round((h-2)*taper)+sides)%sides,i=j*(sides+1)+k
     v.fromBufferAttribute(p,i).addScaledVector(nn.fromBufferAttribute(n,i),.00022)
     vertices.push(v.x,v.y,v.z)
     if(j<end&&h<columns-1){const a=(j-start)*columns+h;indices.push(a,a+1,a+columns,a+1,a+columns+1,a+columns)}
    }
   }
   const ng=new T.BufferGeometry();ng.setAttribute('position',new T.Float32BufferAttribute(vertices,3));ng.setIndex(indices);ng.computeVertexNormals();mesh(parent,ng,nail)

  }
 }
 const arms=[]
 function makeLimb(parent,side,spec){
  const hand=new T.Group();parent.add(hand)
  const skinGeo=geometry(42,24),sleeveGeo=geometry(18,24)
  const arm=mesh(group,skinGeo,skin),sleeve=mesh(group,sleeveGeo,cloth)
  // The hand's palm is formed by the last rings of the same mesh as its arm.
  // Fingers begin below the palm surface and emerge along its knuckle line.
  for(const d of spec.digits)digit(hand,d[0],d[1],spec.guide,d[2])
  const worldGuide=V(),scaleV=V(),rot=new T.Quaternion(),w=V(),p0=V(),p1=V(),p2=V(),p3=V();let lastRelax=-1,lastWalk=-1;const lastMatrix=new T.Matrix4();lastMatrix.elements.fill(Infinity)
  arms.push({hand,arm,sleeve,solve(relax=0,walk=0){
   const f=spec.relax?.some(v=>v!==0)?clamp(relax,0,1):0
   parent.updateWorldMatrix(true,false)
   if(Math.abs(f-lastRelax)<.0008&&Math.abs(walk-lastWalk)<.0008&&parent.matrixWorld.elements.every((v,i)=>Math.abs(v-lastMatrix.elements[i])<.00008))return
   lastRelax=f;lastWalk=walk;lastMatrix.copy(parent.matrixWorld)
   hand.position.set(spec.relax?.[0]*f||0,spec.relax?.[1]*f||0,spec.relax?.[2]*f||0)
   hand.rotation.set(0,side*f*.09,side*f*.05);hand.updateMatrixWorld(true)
   hand.getWorldQuaternion(rot);hand.getWorldScale(scaleV);const scale=scaleV.y;worldGuide.set(...spec.guide).applyQuaternion(rot).normalize()
   const world=p=>hand.localToWorld(mm(p))
   w.copy(world(spec.wrist));p0.copy(world(spec.palm[0]));p1.copy(world(spec.palm[1]));p2.copy(world(spec.palm[2]));p3.copy(world(spec.palm[3]))
   const shoulder=V(side*.285*scale,-.39*scale,.13),elbow=V(side*.235*scale,(-.42+.008*Math.sin(walk))*scale,-.027)
   // Keep the forearm's proportions stable as the grip advances or retracts.
   const move=w.clone().sub(elbow)
   elbow.addScaledVector(move,.08)
   const length=w.distanceTo(elbow)
   if(length>.42*scale)elbow.lerp(w,(length-.42*scale)/length)
   const upper=shoulder.clone().lerp(elbow,.45),muscle=elbow.clone().lerp(w,.28),taper=elbow.clone().lerp(w,.76)
   shape(skinGeo,[shoulder,upper,elbow,muscle,taper,w,p0,p1,p2,p3],
    [[.044,.051],[.050,.052],[.042,.043],[.046,.041],[.035,.028],[.030,.025],[.033,.024],[.043,.025],[.040,.021],[.005,.004]].map(r=>r.map(v=>v*scale)),worldGuide)
   const cuff=elbow.clone().lerp(w,.18),lip=elbow.clone().lerp(w,.21)
   shape(sleeveGeo,[shoulder,upper,elbow,cuff,lip],[[.049,.055],[.055,.058],[.047,.048],[.047,.044],[.046,.043]].map(r=>r.map(v=>v*scale)),worldGuide,'cloth')
  }})
 }
 function axeSpec(bat){
  const radius=bat?21:24,dy=bat?-9:0
  const digits=[]
  for(let i=0;i<4;i++){
   const y=[91,70,50,31][i]+dy,reach=[8,13,9,3][i],r=[11.2,11.1,10.2,9.1][i],k=radius
   digits.push([[[37,y-6,-4],[29,y,-14],[17,y,-k],[0,y,-k],[-19,y-2,-k*.68],[-k,y-4,2],[-k*.64,y-6,k*.68],[0,y-6,k],[reach,y-5,k*.91],[17,y-5,k*.88],[23,y-5,k*.73]],r,[0,0,1]])
  }
  const thumb=bat?[[40,54,10],[34,62,24],[21,66,29],[1,69,30],[-16,67,24],[-23,60,14]]:[[40,57,9],[33,71,26],[20,77,31],[1,78,32],[-18,76,25],[-29,68,15]]
  digits.push([thumb,10.7,[0,0,1]])
  return {wrist:bat?[78,31,16]:[77,45,19],palm:[[63,55+dy,17],[48,60+dy,11],[37,62+dy,-1],[24,64+dy,-9]],guide:[0,1,0],digits,relax:[0,0,0]}
 }
 function rearSpec(shot){
  const z=shot?-88:-365,ys=[-83,-105,-129]
  const digits=ys.map((y,i)=>[[[43,y+8,z+13],[36,y,z-15],[14,y-3,z-29],[-6,y-2,z-30],[-24,y+1,z-19],[-30,y+4,z-5],[-25,y+5,z+9]],10.6-i*.55,[0,0,-1]])
  digits.push([[[44,-66,z+4],[37,-64,z-18],[27,-65,z-39],[12,-65,z-50],[-2,-67,z-46]],9.5,[0,1,0]])
  digits.push([[[43,-91,z+44],[28,-85,z+43],[10,-80,z+37],[-8,-73,z+24],[-22,-68,z+10]],10.7,[0,0,1]])
  return {wrist:[65,-145,z+58],palm:[[55,-128,z+37],[43,-109,z+21],[36,-99,z+8],[30,-96,z-1]],guide:[0,1,0],digits,relax:[0,0,0]}
 }
 function supportSpec(shot){
  if(shot){
   const digits=[]
   for(let i=0;i<4;i++){
    const z=-548+i*22
    digits.push([[[-36,-83,z+5],[-40,-96,z],[-24,-99,z],[2,-93,z],[25,-72,z],[38,-45,z],[33,-26-i*4,z]],10.2-i*.45,[1,0,0]])
   }
   digits.push([[[-43,-99,-479],[-43,-80,-487],[-44,-61,-503],[-38,-43,-519]],10.6,[-1,0,0]])
   return {wrist:[-57,-145,-433],palm:[[-49,-126,-452],[-36,-106,-479],[-19,-88,-508],[-12,-83,-528]],guide:[0,0,1],digits,relax:[-.022,-.055,.012]}
  }
  const digits=[]
  for(let i=0;i<4;i++){const y=-88-i*18;digits.push([[[-53,y+7,-378],[-47,y,-401],[-22,y,-420],[3,y,-423],[25,y,-408],[42,y+2,-386],[43,y+4,-374]],10.1-i*.45,[0,0,-1]])}
  digits.push([[[-56,-116,-344],[-53,-97,-355],[-48,-83,-379],[-42,-72,-401]],10.0,[-1,0,0]])
  return {wrist:[-76,-154,-318],palm:[[-65,-140,-340],[-53,-121,-361],[-46,-111,-379],[-39,-110,-389]],guide:[0,1,0],digits,relax:[-.012,-.037,.018]}
 }
 if(kind==='axe'||kind==='bat')makeLimb(prop,1,axeSpec(kind==='bat'))
 else{
  const shot=kind==='shotgun';makeLimb(prop,1,rearSpec(shot));makeLimb(supportProp||prop,-1,supportSpec(shot))
 }
 return {group,solve({relax=0,walk=0}={}){for(const a of arms)a.solve(relax,walk)},setVisible(v){group.visible=v;for(const a of arms)a.hand.visible=v}}
}
// Small shared camera-local light rig. Its brightness/tint follows the actual
// floor and flashlight state rather than permanently illuminating the hands.
window.makeFPSLighting=function(T,scene){
 const hemi=new T.HemisphereLight(0xd2e1ee,0x89766c,1.05),key=new T.DirectionalLight(0xffe6ce,1.3),edge=new T.DirectionalLight(0xc0d7ef,.58),torch=new T.PointLight(0xfff0d7,0,2.1,2)
 key.position.set(-2.2,3.8,.9);edge.position.set(1.7,1.3,-1.7);torch.position.set(-.06,.02,-.08)
 scene.add(hemi,key,edge,torch)
 function update(night=false,flashlight=false,player={},pulse=0,burst=0){
  const basement=player?.l<0,warm=basement&&player?.z>16
  hemi.color.set(night?0x7690ae:basement?0xd4e1dd:0xdfebf5)
  hemi.groundColor.set(night?0x344354:0xa49282)
  key.color.set(night?0x92b0d7:warm?0xffdcb1:0xfff1de)
  edge.color.set(night?0x87a9d8:0xc2d6e5)
  hemi.intensity=(night?.14:1.23)+pulse*.32
  key.intensity=(night?.16:1.48)+pulse*.72
  edge.intensity=(night?.19:.64)+pulse*.52
  torch.intensity=night&&flashlight?.30:0
  if(burst>0){key.color.lerp(new T.Color(0xffb060),Math.min(1,burst));key.intensity+=burst*.85}
 }
 update();return {update}
}
// Rounded visual edges for camera-close props. Geometry is decorative only.
window.makeFPSBevelBox=function(T,w,h,d){
 const g=new T.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position
 const r=Math.min(w,h,d)*.15,half=new T.Vector3(w/2-r,h/2-r,d/2-r),v=new T.Vector3(),core=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);core.set(T.MathUtils.clamp(v.x,-half.x,half.x),T.MathUtils.clamp(v.y,-half.y,half.y),T.MathUtils.clamp(v.z,-half.z,half.z))
  v.sub(core).normalize().multiplyScalar(r).add(core);p.setXYZ(i,v.x,v.y,v.z)
 }
 g.computeVertexNormals();return g
}
