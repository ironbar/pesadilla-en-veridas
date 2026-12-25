'use strict'
// Distinct profiles, clothes and attacks on the office rig. Share the UV maps
// across both modes, but keep the moving leather mesh local to each actor.
window.loadDuo=(()=>{
 const maps=new Map(),mariaCache=new Map()
 const {PI,sin,cos,abs,exp,max,min}=Math
 const clamp=t=>max(0,min(1,t))
 function build({T,root,head,part,mat,ball,rod,grid,suit,mesh,sample,skin,black,rnd},[map,jacket,sleeve],m){
  root.scale.setScalar(m?.000962:.00102)
  skin.color.setHex(m?0xe7ad94:0xb57451)
  const gold=mat(0xe4b26b,.28,.68)
  const contour=m?[[0,0,43,43],[.028,31,76,8],[.16,56,81,-55],[.36,74,85,-96],[.58,78,82,-112],[.75,79,84,-108],[.9,68,64,-89],[1,0,-13,-13]]:
   [[0,0,59,59],[.035,35,80,10],[.15,61,83,-50],[.33,70,78,-97],[.56,77,82,-112],[.76,78,78,-108],[.9,62,55,-86],[.97,35,27,-54],[1,0,-12,-12]]
  const face=grid(head,mat(0xffffff,.82,0,map),96,76,(u,v)=>{
   const a=PI*(2*u-1),c=cos(a),[f,w,front,back]=sample(contour,v*(contour.length-1))
   const x=w*sin(a),y=f*(m?229:249)
   const bump=(X,Y,S,D)=>exp(-(((abs(x)-X)/S)**2+((y-Y)/D)**2))
   let z=(front+back)/2+(front-back)/2*Math.sign(c)*abs(c)**.76
   if(c>0)z+=min(1,c*4)*((m?13:30)*bump(0,89,13,16)+14*bump(0,108,10,30)+7*bump(15,86,8,7)
    -7*bump(34,124,21,11)+5*bump(38,142,24,10)+6*bump(43,97,26,17)+6*bump(0,51,34,11))
   return [x,(m?Math.max(y,15+.002*x*x):y)+max(0,54-y)*(1-c)*(m?.42*min(1,y/18):.57)+(m?5:10)*exp(-((y/13)**2)),z]
  })
  const uv=face.geometry.attributes.uv
  for(let j=0;j<=76;j++)for(let i=0;i<=96;i++)uv.setY(j*97+i,sample(contour,j/76*(contour.length-1))[0])
  for(const s of [-1,1]){
   makeDetailedEar({T,head,grid,skin},s,75,102,-7,m?.86:1)
   if(m)ball(head,gold,s*78,76,6,5,6,5)
  }
  let threads=[]
  if(m)ball(head,mat(0x604035),0,146,-35,88,92,98)
  // The rig batches the locks once and clones the group for each enemy.
  if(m&&!mariaCache.has("hair")){
   const cloth=document.createElement('canvas')
   cloth.width=512;cloth.height=1024
   const ctx=cloth.getContext('2d')
   const shade=ctx.createLinearGradient(0,0,0,1024)
   for(const [t,col] of [[0,'#c39b77'],[.47,'#d7b490'],[.72,'#b89378'],[.88,'#896757'],[1,'#482f29']])shade.addColorStop(t,col)
   ctx.fillStyle=shade;ctx.fillRect(0,0,512,1024)
   for(let i=0;i<670;i++){
    const x=rnd()*512,k=rnd()*9,p=rnd()*6
    ctx.strokeStyle=rnd()<.48?'rgba(45,21,14,.09)':'rgba(255,235,195,.12)'
    ctx.lineWidth=1.4+rnd()*2.1
    ctx.beginPath()
    for(let j=0;j<=64;j++)ctx.lineTo(x+k*sin(j*.135+p)+1.2*sin(j*.19+p),j*16)
    ctx.stroke()
   }
   const hairMap=new T.CanvasTexture(cloth);hairMap.colorSpace=T.SRGBColorSpace;hairMap.anisotropy=8;hairMap.minFilter=T.LinearMipmapLinearFilter;hairMap.magFilter=T.LinearFilter
   threads=[0xfff8ef,0xe8e0db,0xd3c5be,0xfffcf8].map(color=>mat(color,.87,0,hairMap))
   function lock(rows,r,d,color,phase){
    grid(head,threads[color],12,40,(u,v)=>{
     const [x,y,z,angle]=sample(rows,(rows.length-1)*v)
     const a=2*PI*u,k=(1-v**2.75)*(.94+.06*sin(6*v+phase)),w=cos(a)*r*k
     return [x+w*cos(angle)+sin(11*v+phase)*v*8,y+w*sin(angle),z+sin(a)*d*k*.72+3*sin(8*v+phase)+1.1*sin(6*a+v*5)*k]
    })
   }
   for(let i=0;i<21;i++){
    const a=1.6+i/20*3.1,x=sin(a),z=cos(a)
    lock([[53*x,212,-35+67*z,0],[83*x,154,-24+106*z,0],[91*x,60,-24+111*z,0],[96*x,-25,-22+119*z,0],[115*x,-130+50*rnd(),-32+132*z,0]],21,22,i%3,i)
   }
   for(const side of [-1,1])for(let i=0;i<31;i++){
    const f=i/30,L=side<0,h=240-105*(f-.4)**2,z=88-199*f
    const front=L?1-f:0,depth=L?z: z-46*(1-f),s=side
    const tip=(L?-196:-125)+rnd()*53+32*f
    lock([[29-4*s,h-7,z*.78-7,s*PI/2],
     [L?-3:54,h+8+4*sin(11*f),z*.9-4,s*1.35],
     [s*(L?42:78),h-12,z,s*.92],
     [s*(L?74:94),164+17*sin(f*3),depth,s*.42],
     [s*(91+6*f),93,depth-13+22*front,0],
     [s*(93+11*f),20,depth-20+45*front,0],
     [s*(111+4*sin(10*f)),tip*.38,depth-13+65*front,0],
     [s*(110+15*sin(7*f)),tip*.78,depth-11+85*front,0],
     [s*(108+25*sin(7*f))+rnd()*15,tip,depth+93*front,0]],
     12+7*rnd(),11+7*rnd(),i%4,rnd()*6)
   }
   for(let i=0;i<24;i++){
    const f=i/23,t=rnd()*55-205
    lock([[34,217,60-45*f,-1.45],[6,236+f*10,82-51*f,-1.37],
     [-36,219+23*f,94-46*f,-.87],[-69-21*f,160+30*f,98-27*f,-.42],
     [-79-27*f,88,103-38*f,0],[-86-30*f,19,119-29*f,0],
     [-91-41*f,-49,146-25*f,0],[-93-45*f,t*.72,177-29*f,0],
     [-84-58*f+19*sin(f*8),t,191-32*f,0]],4+9*rnd(),4+6*rnd(),i%4,rnd()*6)
   }
   for(let i=0;i<60;i++){
    const f=i/60,s=i%3? -1:1,h=s<0,z=h?107-46*f:59-156*f,t=h?-122-95*rnd():-83-60*rnd()
    lock([[28,220,60-55*f,s*1.52],[h?-8:66,242+7*sin(6*f),z*.79,s*1.28],
     [s*(h?53:92),204+24*f,z,s*.86],[s*(71+31*f),128+25*f,z+4,s*.25],
     [s*(79+29*f),65,z+(h?13:0),0],[s*(78+43*f),4,z+(h?23:0),0],
     [s*(95+31*f),t*.38,z+(h?53:0),0],[s*(91+52*f),t*.77,z+(h?79:0),0],
     [s*(72+65*f),t,z+(h?90:0),0]],.5+2*rnd(),1.1,i%4,rnd()*6)
   }
  }
  const neck=suit(root,skin,[[1365,64,69],[1450,51,56],[1555,48,53]])
  const body=part(m?'Jersey de cuello alto':'Chaqueta'),shirt=m?mat(0xf5e7db):mat(0xffffff,.64,0,sleeve)
  suit(body,m?shirt:mat(0xffffff,.65,0,jacket),m?[[890,148,100],[926,161,109],[1040,137,90],[1120,133,98],[1240,168,122],[1310,179,128],[1390,187,95],[1426,157,86],[1453,65,57]]:
   [[823,196,141],[879,196,139],[1010,178,117],[1250,192,121],[1360,205,119],[1408,182,105],[1444,107,81],[1480,67,61]],3)
  if(m){
   suit(body,shirt,[[1430,82,73],[1464,68,65],[1478,70,65],[1490,63,61],[1513,65,62],[1516,47,45]],1)
  }
  return {neck,body,shirt,threads}
 }
 function bag({T,part,mat,rod,mesh,suit,ball},hand){
  const bag=part('Bolso',hand),hide=mat(0x84253b,.47),edge=mat(0x491425,.53),gold=mat(0xd9a657,.28,.75)
  for(const z of [-1,1]){
   const curve=new T.CatmullRomCurve3([[-134,-180,z*48],[-90,-21,z*20],[0,0,z*8],[90,-21,z*20],[134,-180,z*48]].map(v=>new T.Vector3(...v)))
   mesh(bag,new T.TubeGeometry(curve,24,9,8,false),edge)
   for(const x of [-134,134])ball(bag,gold,x,-174,z*54,14,17,9)
  }
  suit(bag,hide,[[-425,0,0],[-424,166,64],[-409,207,85],[-360,215,89],[-185,185,67],[-161,162,55],[-160,0,0]])
  suit(bag,edge,[[-289,199,83],[-283,202,86],[-177,184,68],[-160,162,55]])
  for(const z of [-1,1]){
   const clasp=mesh(bag,new T.BoxGeometry(52,37,12),gold)
   clasp.position.set(0,-283,z*85)
   ball(bag,edge,0,-281,z*92,13,6,3)
  }
 }
 function whip({T,part,mat,rod,grid},hand){
  const grip=part('Látigo',hand),leather=mat(0x783c21,.52),dark=mat(0x361b12)
  rod(grip,dark,[0,-93,0],[0,185,0],19,14)
  for(const y of [-93,-80,66,82,98,114,130,146,162])rod(grip,leather,[0,y,0],[0,y+9,0],21)
  const n=60,ring=8
  const lash=grid(grip,leather,ring,n,(u,v)=>[cos(2*PI*u),v,sin(2*PI*u)])
  lash.frustumCulled=false
  const geom=lash.geometry,P=geom.attributes.position
  const axis=new T.Vector3(),normal=new T.Vector3(),binormal=new T.Vector3()
  const path=Array.from({length:n+1},()=>new T.Vector3())
  // The travelling loop moves towards the tip just before the crack.
  grip.bend=(ready,follow,time,reach)=>{
   const out=clamp(follow*1.25)
   for(let j=0;j<=n;j++){
    const v=j/n,t=v*PI*3.35
    const wave=sin(v*PI)*sin(2*PI*(v-follow)+.3)
    path[j].set((-145*(1-cos(t)))*(1-out)+out*v*230,
     185+(178*sin(t)-560*v+sin(time*3)*v*18)*(1-out)+out*(v*reach+130*wave),
     (65*sin(t)+260*ready*v)*(1-out)+out*(wave*120+44*v))
   }
   for(let j=0;j<=n;j++){
    axis.subVectors(path[min(n,j+1)],path[max(0,j-1)]).normalize()
    normal.set(0,0,1).cross(axis).normalize();binormal.crossVectors(axis,normal)
    const r=15-11*j/n,p=path[j]
    for(let i=0;i<=ring;i++){
     const a=2*PI*i/ring,x=r*cos(a),y=r*sin(a)
     P.setXYZ(j*(ring+1)+i,p.x+normal.x*x+binormal.x*y,p.y+normal.y*x+binormal.y*y,p.z+normal.z*x+binormal.z*y)
    }
   }
   P.needsUpdate=true;geom.computeVertexNormals();geom.computeBoundingSphere()
  }
  grip.bend(0,0,0,0)
 }
 async function texture(path){
  const image=new Image()
  image.src=path
  await image.decode()
  const map=new THREE.Texture(image)
  map.colorSpace=THREE.SRGBColorSpace
  map.needsUpdate=true
  return map
 }
 return async id=>{
  const m=id==='maria'
  if(!maps.has(id)){
   const paths=[m?'maria-uv.webp?v=42':'victor-uv.webp?v=40']
   if(!m)paths.push('victor-jacket.webp','victor-sleeve.webp')
   maps.set(id,Promise.all(paths.map(texture)).catch(err=>{maps.delete(id);throw err}))
  }
  const textures=await maps.get(id)
  return ()=>makeOfficeRig(null,m?mariaCache:null,{
   name:m?'María':'Víctor',weaponName:m?'Bolso':'Látigo',id,
   build:api=>build(api,textures,m),weapon:m?bag:whip,
   swing(side,item,spine,ready,follow,stride,run,t,distance){
    const a=stride*.42-(m?.70:1.55)*ready-.79*follow,b=-.12-.56*ready
    side.arm(a,b)
    const rotation=m?1.12*ready-1.87*clamp(follow*1.24):.08-1.32*ready+1.64*clamp(follow*1.24)
    side.hand.rotation.x=rotation-a-b-spine.rotation.x
    item.rotation.z=m?-.22-.71*ready+.35*follow:.09*(1-follow)
    spine.rotation.y+=.36*ready-.36*follow
    if(!m)item.bend(ready,follow,t,max(470,min(2090,distance*980-660)))
   }
  })
 }
})()
