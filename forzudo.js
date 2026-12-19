'use strict'
window.loadForzudoFactory=async function(){
 const face=new Image()
 face.src='forzudo.webp'
 await face.decode()
 const {PI,sin,cos,abs,exp,max}=Math
 const weaponName='Garrafa de agua'
 function paint(T,w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'))
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
 }
 function build({T,root,head,part,mat,ball,rod,grid,suit,mesh,sample,skin,black,rnd}){
  // Y in the portrait, half-width, front and back depths in millimetres.
  const profile=[[634,0,66,66],[625,55,80,40],[603,94,83,4],[565,125,83,-47],[510,139,82,-84],[459,145,85,-106],[410,149,84,-115],[380,152,82,-120],[340,161,87,-124],[292,169,88,-126],[246,176,85,-123],[210,178,81,-115],[167,162,78,-97],[131,126,60,-74],[107,73,28,-52],[99,0,-12,-12]]
  const faceMap=new T.Texture(face);faceMap.colorSpace=T.SRGBColorSpace;faceMap.anisotropy=8;faceMap.needsUpdate=true
  grid(head,mat(0xffffff,.78,0,faceMap),152,128,(u,v)=>{
   const a=PI*(2*u-1),c=cos(a),[y,w,f,b]=sample(profile,v*(profile.length-1))
   let x=w*sin(a),z=(f+b)/2+(f-b)/2*Math.sign(c)*abs(c)**.79
   const bump=(X,Y,S,D)=>exp(-(((abs(x)-X)/S)**2+((y-Y)/D)**2))
   if(c>0)z+=Math.min(1,c*3)*(26*bump(0,456,24,24)+16*bump(0,422,19,44)+8*bump(22,465,13,10)
    -10*bump(66,386,38,19)+4*bump(66,385,20,10)+4*bump(61,347,43,15)+6*bump(83,436,45,34)
    +7*bump(0,511,60,21)+4*bump(0,527,40,9)-3*bump(0,519,68,4)+5*bump(0,588,42,19))
   const wave=Math.min(1,max(0,(246-y)/88))*(2*sin(17*a+v*12)+1.4*sin(29*a+v*25))
   return [x*.51+wave*sin(a),(634-y)*.51+max(0,y-494)*.24*(1-c)+wave,z+wave*c]
  })
  for(const s of [-1,1]){
   ball(head,skin,s*76,89,-1,14,30,18,s*.13)
   ball(head,mat(0xb87569),s*84,90,6,6,17,9)
   ball(head,skin,s*81,82,12,5,9,6)
  }
  const neck=grid(root,skin,56,30,(u,v)=>{
   const a=PI*(2*u-1),r=60+15*(1-v)**3
   return [r*sin(a),1365+v*200,9+(r+3)*cos(a)]
  })
  const body=part('Camisa')
  const cotton=paint(T,1024,640,g=>{
   g.fillStyle='#dedff8';g.fillRect(0,0,1024,640)
   for(let j=0;j<40;j++)for(let i=0;i<64;i++){
    g.fillStyle=(j+i)%7?'#37456c':'#b25461'
    g.fillRect(i*16+(j%2)*8,j*16,1.65,2.1)
   }
  })
  const shirt=mat(0xffffff,.85,0,cotton),collar=mat(0xdadcf1),navy=mat(0x1c2447)
  const rows=[[881,145,96],[904,171,109],[930,179,114],[965,175,113],[1030,165,112],[1130,176,123],[1220,205,136],[1290,223,148],[1352,234,140],[1390,229,125],[1420,194,108],[1444,134,91],[1460,72,74],[1465,57,58]]
  grid(body,shirt,96,92,(u,v)=>{
   const a=PI*(2*u-1),[y,w,d]=sample(rows,v*(rows.length-1))
   const fold=2*sin(19*a+.01*y)+4*sin(.09*y+3*sin(a*5))*exp(-(((y-979)/68)**2))
   return [(w+fold)*sin(a),y,(d+fold)*cos(a)+max(0,cos(a))*7*exp(-(((abs(sin(a))-.4)/.26)**2))]
  })
  for(const [y,z] of [[944,115],[1020,115],[1100,121],[1180,133],[1260,147],[1340,145],[1410,118]])ball(body,navy,0,y,z+1,6,6,4)
  for(const s of [-1,1]){
   rod(body,navy,[s*5,1397,123],[s*51,1466,62],7)
   grid(body,collar,24,18,(u,v)=>{
    const [x,y,z,X,Y,Z]=sample([[67,1476,12,78,1439,20],[45,1466,71,101,1420,96],[15,1432,104,75,1366,144]],2*v)
    return [s*(x+(X-x)*u),y+(Y-y)*u,z+(Z-z)*u+7*sin(PI*u)]
   },false)
   ball(body,navy,s*73,1381,141,4,4,3)
  }
  rod(body,black,[0,892,0],[0,915,0],171).scale.z=.69
  const buckle=mesh(body,new T.BoxGeometry(69,29,9),mat(0xababab,.26,.74));buckle.position.set(0,903,118)
  return {neck,body,shirt,threads:[]}
 }
 function weapon({T,part,mat,rod,mesh,grid},hand){
  const jug=part(weaponName,hand,0,0,2)
  const blue=mat(0x0871cc,.19,.24),rim=mat(0x40baf4,.23,.16),cap=mat(0x063478,.38)
  const ring=(y,h,r,m)=>rod(jug,m,[0,y,0],[0,y+h,0],r,r,56)
  ring(-108,48,37,cap);ring(-64,8,35,rim);ring(-56,147,21,blue)
  for(const y of [-51,59,76])ring(y,7,27,cap)
  const contour=[[21,82],[34,104],[69,123],[127,148],[153,172],[161,194],[161,739],[159,752],[148,770],[119,774],[97,765],[0,765]]
  mesh(jug,new T.LatheGeometry(contour.map(([r,y])=>new T.Vector2(r,y)),64),blue)
  for(const y of [195,238,281,585,631,677,728]){
   const rib=mesh(jug,new T.TorusGeometry(159,9,10,64),rim);rib.rotation.x=PI/2;rib.position.y=y
  }
  const label=paint(T,1536,384,g=>{
   g.fillStyle='#effaff';g.fillRect(0,0,1536,384)
   for(let i=0;i<2;i++){
    const x=i*768
    for(let j=0;j<3;j++){
     g.fillStyle=['#a2edfa','#28bceb','#0752aa'][j];g.beginPath();g.moveTo(x,384);g.lineTo(x,280+j*28)
     g.bezierCurveTo(x+268,125+j*55,x+505,414+j*8,x+768,280+j*28);g.lineTo(x+768,384);g.fill()
    }
    g.fillStyle='#09357f';g.textAlign='center';g.font='italic 900 108px sans-serif';g.fillText('H₂OH!',x+384,161)
    g.font='bold 32px sans-serif';g.fillText('AGUA DE TAJONAR',x+384,213)
    g.fillStyle='white';g.font='bold 41px sans-serif';g.fillText('50 L',x+384,351)
   }
  })
  grid(jug,mat(0xffffff,.4,0,label),72,1,(u,v)=>[163*sin(2*PI*(u-.25)),314+v*241,163*cos(2*PI*(u-.25))])
 }
 function swing(side,jug,spine,ready,follow,stride,run,t){
  const shoulder=-.16+.38*stride-1.42*ready-.73*follow,elbow=-.18-.7*ready-.15*follow
  side.arm(shoulder,elbow)
  side.hand.rotation.x=-shoulder-elbow+.24-.94*ready+1.40*follow
  jug.rotation.z=.28+.13*ready-.75*follow+.023*sin(t*3)
  spine.rotation.y+=.58*ready-.45*follow
 }
 return ()=>makeOfficeRig(null,null,{name:'El Forzudo',weaponName,build,weapon,swing})
}

window.loadForzudo=async ()=>(await loadForzudoFactory())()
