'use strict'
window.loadWind=(()=>{
 const textures=new Map()
 const {PI,sin,cos,abs,max,min,exp}=Math
 function build({root,head,part,mat,ball,rod,grid,suit,sample,skin,rnd},map,old,cache){
  root.scale.setScalar(old?.001015:.00090)
  skin.color.setHex(old?0xc88062:0xd6967e)
  const rows=[[0,0,42,42],[.045,36,77,8],[.16,60,82,-55],[.34,73,84,-95],[.56,77,81,-107],[.75,76,80,-105],[.91,61,57,-79],[.98,33,23,-47],[1,0,-12,-12]]
  const face=grid(head,mat(0xffffff,.84,0,map),88,72,(u,v)=>{
   const a=PI*(2*u-1),c=cos(a),[f,w,front,back]=sample(rows,v*8),x=w*sin(a),y=f*245
   const bump=(X,Y,S,D)=>exp(-(((abs(x)-X)/S)**2+((y-Y)/D)**2))
   let z=(front+back)/2+(front-back)/2*Math.sign(c)*abs(c)**.78
   if(c>0)z+=min(1,c*4)*((old?21:17)*bump(0,89,15,16)+12*bump(0,106,11,30)+5*bump(15,86,8,7)
    -6*bump(34,124,21,11)+5*bump(38,142,24,10)+6*bump(43,97,26,17)+5*bump(0,56,34,11))
   return [x,max(y,10+.002*x*x)+max(0,54-y)*.48*(1-c)*min(1,y/20),z]
  })
  const uv=face.geometry.attributes.uv
  for(let j=0;j<=72;j++)for(let i=0;i<=88;i++)uv.setY(j*89+i,sample(rows,j/9)[0])
  for(const s of [-1,1])ball(head,skin,s*75,102,-7,14,30,17,.14*s)
  const dark=mat(old?0x938781:0x211917)
  grid(head,dark,60,16,(u,v)=>{
   const a=2*PI*(u-.5),t=(1-v)*(.78+(old?-.28:0)+1.08*(1-cos(a))*.5+.35*sin(a)**6)
   return [82*sin(t)*sin(a),133+117*cos(t),-15+106*sin(t)*cos(a)]
  })
  const threads=(old?[0xccc6c3,0xf3ebdf,0xb7aba3]:[0x33231e,0x231817,0x4a3830]).map(c=>mat(c))
  if(!cache.has('hair'))for(let i=0;i<580;i++){
   const a=rnd()*2*PI,t=rnd()*((old?.52:.81)+.7*(1-cos(a))*.5),len=(old?4:5)+rnd()*(old?6:12)
   const x=82*sin(t)*sin(a),y=133+117*cos(t),z=-15+106*sin(t)*cos(a)
   grid(head,threads[i%3],5,4,(u,v)=>{
    const r=(old?2:4)*(1-v),b=2*PI*u
    return [x+r*cos(b)+(old?17:4)*v,y+len*v*(1-.5*v*Number(old)),z+r*sin(b)-11*v*v]
   })
  }
  const neck=suit(root,skin,[[1365,64,69],[1450,51,56],[1555,48,53]])
  const body=part(old?'Americana verde':'Jersey azul'),shirt=mat(old?0x51583a:0x2557a1),linen=mat(old?0xa4bddd:0xc2d1e8)
  const torso=[[846,190,136],[912,186,128],[1020,171,116],[1240,191,126],[1360,202,119],[1408,176,103],[1427,107,81],[1435,58,51]]
  suit(body,shirt,torso,3)
  suit(body,linen,[[1418,84,108],[1462,64,76],[1470,55,59]])
  function panel(material,rows){
   grid(body,material,12,24,(u,v)=>{
    const [x,y,z,X,Y,Z]=sample(rows,(rows.length-1)*v)
    return [x+(X-x)*u,y+(Y-y)*u,z+(Z-z)*u+4*sin(PI*u)]
   },false)
  }
  const bottom=old?1070:1295
  panel(linen,[[0,bottom,140,0,bottom,140],[-69,1376,141,69,1376,141],[-90,1442,124,90,1442,124]])
  for(const s of [-1,1]){
   panel(linen,[[s*12,1446,138,s*40,1375,151],[s*31,1474,75,s*91,1441,104],[s*55,1485,0,s*92,1430,0]])
   if(old)panel(mat(0x646a48),[[0,1066,145,s*2,1066,146],[s*42,1292,144,s*127,1334,103],[s*58,1396,134,s*98,1376,121],[s*69,1461,65,s*137,1418,78]])
   else rod(body,mat(0x214882),[0,1294,150],[s*87,1434,133],7)
  }
  for(const y of [1364,1400])ball(body,mat(0x697f99),0,y,y===1364?148:142,4,4,3)
  if(old)for(const y of [944,1050])ball(body,mat(0x292a21),0,y,120,11,11,5)
  return {neck,body,shirt,threads}
 }
 function turbine({T,part,mat,ball,rod,mesh,grid},hand){
  const tower=part('Aerogenerador',hand),white=mat(0xf5f6f7,.4),metal=mat(0xa6b6bf,.34,.45)
  rod(tower,white,[0,-147,0],[0,698,0],29,16)
  rod(tower,metal,[0,-162,0],[0,-142,0],49)
  rod(tower,metal,[0,60,0],[0,68,0],27)
  ball(tower,white,0,695,-15,43,41,97)
  rod(tower,metal,[0,695,56],[0,695,98],18)
  const rotor=part('Rotor',tower,0,695,97)
  ball(rotor,white,0,0,8,38,38,51)
  for(let i=0;i<3;i++){
   const blade=part('Pala',rotor)
   blade.rotation.z=2*PI*i/3
   grid(blade,white,10,20,(u,v)=>{
    const chord=10*(1-v)+22*sin(PI*v)**.6
    return [chord*(cos(2*PI*u)-.6)+22*v*v,21+282*v,chord*(.28*sin(2*PI*u)+(.45-.5*v)*cos(2*PI*u))]
   })
  }
  tower.rotor=rotor
 }
 return async id=>{
  const old=id==='esteban'
  if(!textures.has(id)){
   const image=new Image();image.src=id+'-uv.webp'
   textures.set(id,image.decode().then(()=>{
    const map=new THREE.Texture(image);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true
    return {map,cache:new Map()}
   }).catch(e=>{textures.delete(id);throw e}))
  }
  const {map,cache}=await textures.get(id)
  return ()=>makeOfficeRig(null,cache,{name:old?'Esteban':'Eduardo',id,weaponName:'Aerogenerador',
   build:api=>build(api,map,old,cache),weapon:turbine,
   swing(side,item,spine,ready,follow,stride,run,t){
    const a=.43*stride-1.7*ready-.93*follow,b=-.14-.62*ready
    side.arm(a,b)
    side.hand.rotation.x=.12-.88*ready+1.79*follow-a-b-spine.rotation.x
    item.rotation.z=.21+.23*ready-.47*follow
    item.rotor.rotation.z=t*1.35+follow*2.7
   }})
 }
})()
