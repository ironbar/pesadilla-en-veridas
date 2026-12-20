'use strict'
// Distinct profiles, clothes and attacks on the office rig. Share the UV maps
// across both modes, but keep the moving leather mesh local to each actor.
window.loadDuo=(()=>{
 const maps=new Map()
 const {PI,sin,cos,abs,exp,max,min}=Math
 const clamp=t=>max(0,min(1,t))
 function build({T,root,head,part,mat,ball,rod,grid,suit,mesh,sample,skin,black,rnd},map,m){
  root.scale.setScalar(m?.000962:.00102)
  skin.color.setHex(m?0xe7ad94:0xb57451)
  const gold=mat(0xe4b26b,.28,.68)
  const contour=m?[[0,0,66,66],[.05,39,78,8],[.16,59,81,-55],[.36,74,85,-96],[.58,78,82,-112],[.75,79,84,-108],[.9,68,64,-89],[1,0,-13,-13]]:
   [[0,0,59,59],[.035,35,80,10],[.15,61,83,-50],[.33,70,78,-97],[.56,77,82,-112],[.76,78,78,-108],[.9,62,55,-86],[.97,35,27,-54],[1,0,-12,-12]]
  const face=grid(head,mat(0xffffff,.82,0,map),96,76,(u,v)=>{
   const a=PI*(2*u-1),c=cos(a),[f,w,front,back]=sample(contour,v*(contour.length-1))
   const x=w*sin(a),y=f*(m?229:249)
   const bump=(X,Y,S,D)=>exp(-(((abs(x)-X)/S)**2+((y-Y)/D)**2))
   let z=(front+back)/2+(front-back)/2*Math.sign(c)*abs(c)**.76
   if(c>0)z+=min(1,c*4)*((m?22:30)*bump(0,89,13,16)+14*bump(0,108,10,30)+7*bump(15,86,8,7)
    -7*bump(34,124,21,11)+5*bump(38,142,24,10)+6*bump(43,97,26,17)+6*bump(0,51,34,11))
   return [x,y+max(0,54-y)*.57*(1-c)+(m?13:10)*exp(-((y/13)**2)),z]
  })
  const uv=face.geometry.attributes.uv
  for(let j=0;j<=76;j++)for(let i=0;i<=96;i++)uv.setY(j*97+i,sample(contour,j/76*(contour.length-1))[0])
  for(const s of [-1,1]){
   ball(head,skin,s*75,102,-7,14,30,17,.14*s)
   ball(head,mat(m?0xcc8374:0x894834),s*81,103,1,6,19,10)
   if(m)ball(head,gold,s*78,76,6,5,6,5)
  }
  let threads=[]
  if(m){
   // Locks curve from the temples down over the shoulders.
   const colors=[0xb08060,0xd3a584,0xe7bf99,0xb98a6d,0xe2b795].map(x=>mat(x))
   for(let i=0;i<34;i++){
    const a=1.32+i/33*(2*PI-2.64),h=305+65*rnd()+45*sin(a),r=15+rnd()*9
    grid(head,colors[i%5],8,20,(u,v)=>{
     const t=2*PI*u,k=r*(1-v**6),f=sin(PI*v)
     return [(75+24*f+16*v+9*sin(7*v+a))*sin(a)+k*cos(t),182-v*h,
      -20+116*cos(a)+k*sin(t)+12*sin(8*v+i*.3)+max(0,cos(a))*270*v*v]
    })
   }
   // Off-centre part and swept layers of hair, with a longer left side.
   threads=colors
   ball(head,mat(0xac805e),0,152,-38,92,87,98)
   for(const side of [-1,1])for(let i=0;i<32;i++){
    const f=i/31,X=side*98,z=101-199*f,end=side<0?-248:-139
    const rows=[[15-side*3,240-124*(f-.41)**2,z*.78-13,6],
     [side*36,240-122*(f-.41)**2,z*.99-15,13],[X*(side<0?.62:.77),199-22*f,z*1.04-10,21],
     [X,103,z-1,18],[X*1.14,9,z*1.15+6,21],
     [X*1.26,end*.57,z*1.47+11,21],[X*1.36,end+65*rnd(),z*1.72,1]]
    const wave=rnd()*PI*2
    grid(head,colors[i%5],7,34,(u,v)=>{
     const [x,y,d,r]=sample(rows,6*v),a=2*PI*u
     return [x+r*cos(a)*(1-exp(-v*5))+10*sin(10*v+wave)*v,y+side*r*cos(a)*max(0,1-v*3),d+.48*r*sin(a)+7*sin(wave+v*6)]
    })
   }
  }
  const neck=suit(root,skin,[[1365,64,69],[1450,51,56],[1555,48,53]])
  const body=part(m?'Jersey de cuello alto':'Chaqueta'),shirt=mat(m?0xf5e7db:0x494749)
  suit(body,shirt,m?[[890,148,100],[926,161,109],[1040,137,90],[1120,133,98],[1240,168,122],[1310,179,128],[1390,187,95],[1426,157,86],[1453,65,57]]:
   [[883,170,102],[915,176,112],[1010,178,117],[1250,192,121],[1360,205,119],[1408,182,105],[1444,107,81],[1455,64,59]],3)
  if(m){
   suit(body,shirt,[[1430,82,73],[1464,68,65],[1478,70,65],[1490,63,61],[1513,65,62],[1516,47,45]],1)
  }else{
   // Charcoal overshirt, folded collar and a narrow teal inner layer.
   const stitch=mat(0x686566),placket=mat(0x383638),lining=mat(0x138c91)
   suit(body,lining,[[1388,65,84],[1430,76,108],[1476,66,79],[1484,55,70]])
   suit(body,placket,[[1416,106,82],[1464,89,77],[1493,77,66],[1495,63,59]])
   for(const s of [-1,1]){
    grid(body,shirt,20,20,(u,v)=>{
     const [a,b,c,d,e,f]=sample([[9,1400,131,84,1355,123],[32,1458,103,114,1418,84],[70,1491,39,109,1440,9],[26,1491,-64,45,1441,-90]],3*v)
     return [s*(a+u*(d-a)),b+u*(e-b),c+u*(f-c)+8*sin(PI*u)]
    },false)
    rod(body,lining,[s*34,1457,103],[s*5,1397,128],5)
    rod(body,stitch,[s*107,1432,13],[s*185,1406,38],2)
   }
   const seam=[[893,110],[935,120],[1040,124],[1150,125],[1260,128],[1360,127],[1404,117]]
   grid(body,placket,6,36,(u,v)=>{
    const [y,z]=sample(seam,v*6)
    return [32*u-16,y,z+2*sin(PI*u)]
   },false)
   for(const [y,z] of seam.slice(1))ball(body,black,0,y,z+5,6,6,3)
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
 return async id=>{
  const m=id==='maria'
  if(!maps.has(id)){
   const image=new Image();image.src=id+'-uv.webp?v=40'
   maps.set(id,image.decode().then(()=>{
    const map=new THREE.Texture(image);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true
    return map
   }).catch(err=>{maps.delete(id);throw err}))
  }
  const map=await maps.get(id)
  return ()=>makeOfficeRig(null,null,{
   name:m?'María':'Víctor',weaponName:m?'Bolso':'Látigo',id,
   build:api=>build(api,map,m),weapon:m?bag:whip,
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
