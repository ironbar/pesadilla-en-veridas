'use strict'
window.loadHandyman=(()=>{
 let loading
 function build(api,map){
  const {root,head,skin,part,mat,grid,suit}=api
  root.scale.setScalar(.00102)
  skin.color.setHex(0xc58864)
  makePortraitHead(api,map)
  const hair=actorSurfaceMaps.dress(THREE,mat(0x675a4b,.72),'hair',.48)
  grid(head,hair,96,26,(u,v)=>{
   const a=Math.PI*(2*u-1),c=Math.cos(a)
   const start=104+70*Math.max(c,0)+45*Math.min(1,Math.pow(Math.max(c,0)/.55,9))-26*Math.max(0,(c-.55)/.45)
   const y=start+(249-start)*v+2*Math.sin(56*a)*Math.pow(1-v,3)
   const r=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,y-140)/109,2))) * (1+.012*Math.sin(64*a+v*5))
   return [83*r*Math.sin(a),y,-13+99*r*c]
  })
  const neck=suit(root,skin,[[1365,64,69],[1450,51,56],[1555,48,53]])
  const body=part('Jersey negro'),shirt=mat(0x202126),rib=mat(0x15161a)
  suit(body,shirt,[[860,176,120],[921,188,128],[1050,164,115],[1210,189,129],[1360,204,115],[1410,175,102],[1440,82,73],[1448,56,51]],4)
  suit(body,rib,[[851,178,120],[889,185,126],[906,185,127]],1)
  suit(body,rib,[[1430,105,86],[1444,80,74],[1452,56,55]],1)
  return {neck,body,shirt,threads:[]}
 }
 function weapon({T,part,mesh,mat,rod},hand){
  const gun=part('Termofusible',hand),green=mat(0x008a59,.46),orange=mat(0xff5115),dark=mat(0x172b27)
  function casing(material,points,depth){
   const outline=new T.Shape(points.map(([y,z])=>new T.Vector2(z,y)))
   const geo=new T.ExtrudeGeometry(outline,{depth,bevelSegments:3,bevelSize:5,bevelThickness:5})
   geo.translate(0,0,-depth/2);geo.rotateY(-Math.PI/2)
   mesh(gun,geo,material)
  }
  casing(green,[[-109,-65],[-96,-94],[100,-47],[131,-92],[236,-92],[236,199],[210,297],[153,297],[120,231],[120,42]],62)
  casing(orange,[[108,45],[104,88],[21,109],[24,72]],29)
  rod(gun,orange,[0,181,300],[0,181,356],22,7)
  rod(gun,mat(0xe6edf2),[0,184,-93],[0,184,-189],15)
  for(const s of [-1,1]){
   const x=s*37
   rod(gun,dark,[x,181,245],[x,77,287],4)
   for(let z=86;z<204;z+=17)rod(gun,green,[x,164,z],[x,209,z+15],4)
   const label=mesh(gun,new T.BoxGeometry(3,43,82),dark)
   label.position.set(x,185,-16)
   rod(gun,mat(0xeeeeea),[x+s*2,185,-42],[x+s*2,185,10],4)
  }
 }
 return async()=>{
  if(!loading){
   const image=new Image();image.src='manitas-uv.webp'
   loading=image.decode().then(()=>{
    const map=new THREE.Texture(image);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true
    return map
   }).catch(err=>{loading=null;throw err})
  }
  const map=await loading
  return ()=>{
   const actor=makeOfficeRig(null,null,{name:'El Manitas',id:'manitas',weaponName:'Termofusible',weapon,
    build:api=>build(api,map),
    swing(side,item,spine,ready,follow,stride){
     const a=.38*stride-1.6*ready-.93*follow,b=-.16-.62*ready
     side.arm(a,b)
     side.hand.rotation.x=.09-1.03*ready+1.81*follow-a-b-spine.rotation.x
     item.rotation.z=.16+.18*ready-.44*follow
    }})
   return actor
  }
 }
})()
