'use strict'
window.makePortraitHead=function({T,head,grid,mat,skin,ball,sample},map){
 const {PI,sin,cos,abs,max,min,exp}=Math
  const rows=[[0,0,42,42],[.045,36,77,8],[.16,66,82,-55],[.34,79,84,-95],[.56,81,81,-107],[.75,76,80,-105],[.91,61,57,-79],[.98,33,23,-47],[1,0,-12,-12]]
  const face=grid(head,mat(0xffffff,.84,0,map),88,72,(u,v)=>{
   const a=PI*(2*u-1),c=cos(a),[f,w,front,back]=sample(rows,v*8),x=w*sin(a),y=f*245
   const bump=(X,Y,S,D)=>exp(-(((abs(x)-X)/S)**2+((y-Y)/D)**2))
   let z=(front+back)/2+(front-back)/2*Math.sign(c)*abs(c)**.78
   if(c>0)z+=min(1,c*4)*(17*bump(0,89,15,16)+12*bump(0,106,11,30)+5*bump(15,86,8,7)
    -7*bump(34,124,21,11)+3*bump(34,129,16,5)+3*bump(34,118,15,4)+5*bump(38,142,24,10)+6*bump(43,97,26,17)+3*bump(0,63,29,8)-1*bump(0,57,29,5)+3*bump(0,51,27,8))
   return [x,max(y,9+.0015*x*x)+(1-min(1,y/92))*(12+24*max(0,-c)+11*(1-c*c)),z]
  })
  const uv=face.geometry.attributes.uv
  for(let j=0;j<=72;j++)for(let i=0;i<=88;i++)uv.setY(j*89+i,sample(rows,j/9)[0])
  for(const s of [-1,1])makeDetailedEar({T,head,grid,skin},s)
}
window.loadSheikh=(()=>{
 let loading
 const {PI,sin,cos,abs,max,min,exp}=Math
 function build({T,root,head,part,mat,ball,rod,grid,suit,sample,skin,rnd},map){
  root.scale.setScalar(.00104)
  skin.color.setHex(0xca896d)
  makePortraitHead({T,head,grid,mat,skin,ball,sample},map)
  const ivory=mat(0xfffcf4),silk=mat(0xe5e8ed),black=mat(0x17171e),gold=mat(0xf4bc53,.38,.38)
  // Ghutra, with a folded forehead edge and two cords around the crown.
  suit(head,ivory,[[181,94,110,0,-12],[216,99,118,0,-12],[233,97,116,0,-12],[252,72,88,0,-12],[265,0,0,0,-12]],2)
  for(const y of [216,232])grid(head,black,80,12,(u,v)=>{
   const a=u*2*PI,b=v*2*PI,r=9*cos(b)
   return [(99+r)*sin(a),y+9*sin(b)-6*cos(a),-10+(118+r)*cos(a)]
  })
  grid(head,ivory,100,36,(u,v)=>{
   const a=(u-.5)*(4.7-.41*sin(PI*v)),r=1+v*.49+.055*sin(14*a+v*3)*v
   const w=sin(a)*r
   return [94*w,214-v*(397+61*w*w+13*cos(6*a)), -10-113*r*cos(a)+max(0,-cos(a))*v*111+v*v*96*(abs(u-.5)*2)**8]
  },false)
  const neck=suit(root,skin,[[1365,64,69],[1450,51,56],[1555,48,53]])
  const body=part('Bisht'),shirt=black
  suit(body,silk,[[1430,85,96],[1481,67,71],[1504,60,65]])
  for(let y=1242;y<1450;y+=44)ball(body,gold,0,y,y>1390?123:142,5,5,4)
  // Continuous panels blend from the hips to the spine across the waist.
  const skirt=part('Túnica',root),fabric=[]
  function cloth(m,from,to,outer,n){
   const rows=[[120,253,193],[320,245,206],[630,220,186],[870,190,145],[1010,186,141],[1230,193,138],[1380,212,125],[1424,170,102],[1461,80,74]]
   const surface=grid(skirt,m,n,44,(u,v)=>{
    const [y,w,d]=sample(rows,v*(rows.length-1))
    const gap=.61-.48*v
    const a=outer?gap+(from+(to-from)*u)*(2*PI-2*gap):2*PI*u
    const drape=(8-5*v)*sin(a*16+.4*v)+2*cos(23*a+v)
    const r=drape+(outer?13:0)+(m===gold?3:0)
    return [(w+r)*sin(a),y+(outer?16*(1-v):0),(d+r)*cos(a)]
   },!outer)
   const p=surface.geometry.attributes.position
   fabric.push([p,p.array.slice()])
  }
  cloth(ivory,0,1,false,80)
  cloth(black,0,1,true,100)
  for(const a of [0,.982])cloth(gold,a,a+.018,true,4)
  for(const s of [-1,1]){
   rod(body,gold,[s*31,1401,130],[0,1340,157],3)
   rod(body,gold,[0,1340,157],[s*22,1280,161],2)
   rod(body,gold,[s*22,1280,161],[s*24,1247,163],4,9)
  }
  return {neck,body,shirt,threads:[],skirt,fabric}
 }
 function weapon({part,mat,ball,rod},hand){
  const cane=part('Bastón',hand),gold=mat(0xf6be58,.28,.48),onyx=mat(0x201916,.24)
  rod(cane,onyx,[0,-135,0],[0,724,0],16,22)
  for(const y of [-130,-68,58,620,672,708])rod(cane,gold,[0,y,0],[0,y+14,0],24)
  ball(cane,gold,0,742,0,42,38,42)
  ball(cane,mat(0x008a70,.18,.2),0,784,0,33,42,33)
  ball(cane,gold,0,823,0,16,12,16)
 }
 return async()=>{
  if(!loading){
   const image=new Image();image.src='jeque-uv.webp'
   loading=image.decode().then(()=>{
    const map=new THREE.Texture(image);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true
    return map
   }).catch(err=>{loading=null;throw err})
  }
  const map=await loading
  return ()=>{
   let clothes
   const actor=makeOfficeRig(null,null,{name:'El Jeque',id:'jeque',weaponName:'Bastón',weapon,
    build:api=>clothes=build(api,map),
    swing(side,item,spine,ready,follow,stride){
     const a=.38*stride-1.6*ready-.93*follow,b=-.16-.62*ready
     side.arm(a,b)
     side.hand.rotation.x=.09-1.03*ready+1.81*follow-a-b-spine.rotation.x
     item.rotation.z=.16+.18*ready-.44*follow
    }})
   actor.anatomy.push({node:clothes.skirt,type:"torso",label:"Túnica"})
   const hips=actor.root.getObjectByName('Cadera')
   hips.add(clothes.skirt)
   const spine=actor.root.getObjectByName('Columna'),point=new THREE.Vector3()
   const pose=actor.pose
   actor.pose=(t,phase,move,run,...args)=>{
    pose(t,phase,move,run,...args)
    const reach=cos(phase)*move*(335+185*run)
    for(const [p,base] of clothes.fabric){
     for(let i=0;i<base.length;i+=3){
      const y=base[i+1],f=max(0,1-y/910),bend=min(1,max(0,(y-550)/430))
      if(bend){
       point.fromArray(base,i).sub(spine.position).applyQuaternion(spine.quaternion).add(spine.position)
       p.array[i]=base[i]+bend*(point.x-base[i])
       p.array[i+1]=y+bend*(point.y-y)
       p.array[i+2]=base[i+2]+bend*(point.z-base[i+2])
       p.array[i+2]-=reach*f*base[i]/195
       p.array[i+1]+=abs(reach)*.22*f
       continue
      }
      p.array[i+2]=base[i+2]-reach*f*base[i]/195
      p.array[i+1]=base[i+1]+abs(reach)*.22*f
     }
     p.needsUpdate=true
    }
   }
   return actor
  }
 }
})()
