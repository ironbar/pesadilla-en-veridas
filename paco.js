'use strict'
window.loadPaco=(()=>{
 let loading
 const {sin,cos,PI,abs,max,min}=Math
 function build(api,map){
  const {T,head,root,skin,grid,part,mat,mesh,rod,ball,suit}=api
  root.scale.setScalar(.00103)
  skin.color.setHex(0xd38c73)
  makePortraitHead(api,map)
  // Project the unframed portrait onto the cheekbones, keeping the eyes level.
  const {uv,position}=head.children[0].geometry.attributes
  for(let i=0;i<uv.count;i++){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const side=min(1,max(0,-z/40))
   uv.setXY(i,.5+(x*3.94+side*Math.sign(x)*max(0,296-abs(x)*3.94))/1254,1-(1210-y*4.97)/1254)
  }
  const specs=part('Gafas',head),acetate=mat(0x171421,.23)
  function curve(points,r,closed=false){
   const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed)
   mesh(specs,new T.TubeGeometry(path,40,r,8,closed),acetate)
  }
  for(const s of [-1,1]){
   const contour=[[8,134],[22,141],[60,141],[70,137],[68,114],[60,105],[23,105],[14,111]]
   curve(contour.map(([x,y])=>[s*x,y,102-.0039*x*x]),2.35,true)
   curve([[s*68,136,86],[s*78,134,74],[s*84,131,12],[s*82,120,-16]],2.6)
  }
  curve([[-10,134,102],[0,136,104],[10,134,102]],3.4)
  // Corrugated locks with silver streaks swept away from the forehead.
  const hair=mat(0xffffff,.91,0,map),colors=[]
  const locks=grid(head,hair,144,48,(u,v)=>{
   const a=PI*(2*u-1),c=cos(a),edge=42+85*max(0,min(1,(c+.48)*2))+76*max(0,min(1,(c-.36)*2.1))
   const t=v*PI/2,y=edge+(267-edge)*sin(t)
   const wave=a*14+2.1*sin(v*8+a*3)+1.4*cos(a*7+v*5)
   const r=Math.sqrt(max(0,1-(max(0,y-140)/127)**2))*(1+.064*sin(wave)+.025*cos(33*a-v*11))
   const silver=1.08+.22*cos(wave)+.68*Math.pow(abs(sin(wave*3.7)),6)
   colors.push(silver*.49,silver*.69,silver*.83)
   return [(103+8*sin(v*PI))*r*sin(a),y+3*cos(wave)*cos(t),-19+114*r*c]
  }).geometry
  locks.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  for(let i=0;i<locks.attributes.uv.count;i++){
   const a=2*PI*locks.attributes.uv.getX(i),v=locks.attributes.uv.getY(i)
   locks.attributes.uv.setXY(i,.5+.164*sin(2*a+.25*sin(5*v)),.911+.026*cos(4*a)-.021*sin(3*PI*v))
  }
  hair.vertexColors=true
  const neck=suit(root,skin,[[1365,64,69],[1450,51,56],[1555,48,53]])
  const body=part('Jersey granate'),shirt=mat(0x581d34),rib=mat(0x401226)
  suit(body,shirt,[[860,176,120],[921,188,128],[1050,174,119],[1210,189,129],[1360,204,115],[1410,175,102],[1440,82,73],[1448,56,51]],5)
  suit(body,rib,[[851,180,123],[889,192,132],[906,194,134]],1)
  rod(body,rib,[0,1263,117],[0,1390,107],15)
  for(let j=0;j<3;j++)ball(body,rib,0,1275+j*35,134-j*4,7,7,4)
  mesh(body,new T.BoxGeometry(15,15,5),mat(0xe98b45)).position.set(103,1281,110)
  const scarf=mat(0xffffff),print=[]
  grid(body,scarf,112,40,(u,v)=>{
   const a=2*PI*u,c=cos(a),f=sin(17*v+a*2+sin(4*a)),r=80+14*sin(PI*v)+6*f+5*cos(a*5)
   const stripe=sin(42*v+3*sin(a*7))
   print.push(...(stripe>.64&&cos(29*a+5*v)>.32?[.63,.69,.27]:v<.18?[.18,.34,.45]:[.022,.094+.047*f,.23+.08*f]))
   return [r*sin(a),1428+96*v-32*max(0,c)+9*sin(a*3+v),10+(r+23)*c]
  }).geometry.setAttribute('color',new T.Float32BufferAttribute(print,3))
  scarf.vertexColors=true
  return {neck,body,shirt,threads:[]}
 }
 function weapon({T,part,mat,grid,sample,rod},hand){
  const fruit=part('Plátano',hand),peel=mat(0xffffff,.53),tip=mat(0x482519)
  // Centreline and peel radius in the grip's local frame.
  const rows=[[0,-81,0],[0,-78,14],[1,-65,11],[0,-30,14],[0,20,19],
   [-11,58,31],[-40,113,41],[-54,182,45],[-49,242,43],[-24,300,37],
   [9,345,27],[45,375,14],[55,381,0]]
  const colors=[]
  grid(fruit,peel,32,72,(u,v)=>{
   const t=v*(rows.length-1),[x,y,r]=sample(rows,t)
   const [ax,ay]=sample(rows,max(0,t-.01)),[bx,by]=sample(rows,min(rows.length-1,t+.01))
   const angle=Math.atan2(bx-ax,by-ay),a=u*2*PI
   const rib=cos(5*a+.8*v),width=r*(1+.043*rib)
   const shade=.91+.085*rib+.04*sin(a*3+v*12)
   const color=new T.Color(t<1?0x573015:t<4?0x9cae32:t>11.4?0x60331b:0xffdf14)
   colors.push(color.r*shade,color.g*shade,color.b*shade)
   return [x+width*cos(a)*cos(angle),y-width*cos(a)*sin(angle),width*sin(a)]
  }).geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  peel.vertexColors=true
  rod(fruit,tip,[49,377,0],[60,386,0],10,7)
 }
 return async()=>{
  if(!loading){
   const image=new Image();image.src='paco-face.webp'
   loading=image.decode().then(()=>{
    const map=new THREE.Texture(image);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true
    return map
   }).catch(err=>{loading=null;throw err})
  }
  const map=await loading
  return ()=>makeOfficeRig(null,null,{name:'Paco',id:'paco',weaponName:'Plátano',weapon,
   build:api=>build(api,map),
   swing(side,item,spine,ready,follow,stride){
    const a=.39*stride-1.42*ready-1.12*follow,b=-.24-.67*ready
    side.arm(a,b)
    side.hand.rotation.x=.25-.98*ready+1.6*follow-a-b-spine.rotation.x
    item.rotation.set(0,.12+.68*follow,.31+.64*ready-.82*follow)
   }})
 }
})()
