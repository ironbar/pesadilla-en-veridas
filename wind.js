'use strict'
window.loadWind=(()=>{
 const textures=new Map()
 const {PI,sin,cos,abs,max,min,exp}=Math
 function build({T,root,head,part,mat,ball,rod,grid,suit,sample,skin,rnd},map,old,cache){
  root.scale.setScalar(old?.001015:.00090)
  skin.color.setHex(old?0xc88062:0xd6967e)
  const rows=[[0,0,42,42],[.045,36,77,8],[.16,60,82,-55],[.34,73,84,-95],[.56,77,81,-107],[.75,76,80,-105],[.91,61,57,-79],[.98,33,23,-47],[1,0,-12,-12]]
  const face=grid(head,mat(0xffffff,.84,0,map),88,72,(u,v)=>{
   const a=PI*(2*u-1),c=cos(a),[f,w,front,back]=sample(rows,v*8),x=w*sin(a),y=f*245
   const bump=(X,Y,S,D)=>exp(-(((abs(x)-X)/S)**2+((y-Y)/D)**2))
   let z=(front+back)/2+(front-back)/2*Math.sign(c)*abs(c)**.78
   if(c>0)z+=min(1,c*4)*((old?22:18)*bump(0,89,15,16)+14*bump(0,107,9,29)+5*bump(15,86,8,7)
    -8*bump(34,124,20,10)+4*bump(34,128,16,5)+3*bump(34,119,15,4)+5*bump(38,142,24,10)
    +6*bump(45,99,23,17)+3*bump(0,64,27,8)-1*bump(0,57,29,5)+3*bump(0,51,27,8)
    +4*bump(0,33,28,12)-2*bump(57,72,16,20))
   return [x,max(y,10+.002*x*x)+max(0,54-y)*.48*(1-c)*min(1,y/20),z]
  })
  const uv=face.geometry.attributes.uv
  for(let j=0;j<=72;j++)for(let i=0;i<=88;i++)uv.setY(j*89+i,sample(rows,j/9)[0])
  for(const s of [-1,1])makeDetailedEar({T,head,grid,skin},s,old?76:73,old?104:101,-7,old?1.03:.94)
  // Deliberate swept clumps and carved ridges instead of hundreds of identical spikes.
  const dark=mat(old?0x938781:0x211917,.83);dark.vertexColors=true
  const hairCanvas=document.createElement('canvas');hairCanvas.width=512;hairCanvas.height=256;
  const hg=hairCanvas.getContext('2d');hg.fillStyle='#dedede';hg.fillRect(0,0,512,256);
  for(let n=0;n<160;n++){
   const x=n*3.2+rnd()*2.2,phase=rnd()*6.28,curve=(old?19:8)+rnd()*12;
   hg.strokeStyle=n%3?'#a1a1a17f':'#ffffff8a';hg.lineWidth=1+rnd()*1.7;hg.beginPath();
   for(let j=0;j<=32;j++)hg.lineTo(x+curve*j/32+4*Math.sin(j/9+phase),j*8);
   hg.stroke();
  }
  const hairMap=new T.CanvasTexture(hairCanvas);hairMap.colorSpace=T.SRGBColorSpace;hairMap.anisotropy=8;dark.map=hairMap;

  const shade=[]
  function scalp(a,t){
   const flow=18*a+5.4*t+2.7*sin(a*3+t*4),k=1.6*sin(flow)+.8*sin(flow*2.7)
   return [(82+k)*sin(t)*sin(a),133+(117+k)*cos(t),-15+(106+k)*sin(t)*cos(a)]
  }
  grid(head,dark,96,32,(u,v)=>{
   const a=PI*(2*u-1),t=(1-v)*(.78+(old?-.28:0)+1.08*(1-cos(a))*.5+.35*sin(a)**6)
   const tone=.79+.11*sin(18*a+5.4*t+2.7*sin(a*3+t*4))+.09*sin(47*a+13*t)
   shade.push(tone,tone,tone);return scalp(a,t)
  }).geometry.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  const threads=(old?[0x9b9187,0xb5aaa1,0x776b64]:[0x33231e,0x211917,0x48352a]).map(c=>mat(c,.80))
  if(!cache.has('hair'))for(let i=0;i<(old?66:92);i++){
   const a=rnd()*2*PI,t=.16+rnd()*((old?.34:.63)+.49*(1-cos(a))*.5),len=.13+rnd()*.16,w=.018+rnd()*.032
   const drift=old?.55:.18+.36*sin(a);const h=(old?1.1:4.0)+rnd()*(old?2.3:4.4)
   grid(head,threads[i%3],6,12,(u,v)=>{
    const t2=Math.max(.035,t-len*v),a2=a+drift*v+(u-.5)*w*2*Math.sin(Math.PI*(.11+.87*v))
    const [x,y,z]=scalp(a2,t2),bulge=h*Math.sin(Math.PI*v)*(1-.70*Math.abs(2*u-1))
    return [x+bulge*sin(t2)*sin(a2),y+bulge*cos(t2),z+bulge*sin(t2)*cos(a2)]
   },false)
  }
  const neck=suit(root,skin,[[1365,64,69],[1450,51,56],[1555,48,53]])
  const body=part(old?'Americana verde':'Jersey azul'),shirt=mat(old?0x51583a:0x2557a1),linen=mat(old?0xa4bddd:0xc2d1e8)
  // Subtle woven structure in close shots, filtered to a uniform tone at distance.
  const textile=document.createElement('canvas');textile.width=textile.height=128;
  const ctx=textile.getContext('2d');ctx.fillStyle='#b8b8b8';ctx.fillRect(0,0,128,128);
  for(let i=0;i<32;i++){
   ctx.fillStyle=i%2?'#b0b0b0':'#bcbcbc';ctx.fillRect(i*4,0,1.3,128);ctx.fillRect(0,i*4,128,1.2);
  }
  const weave=new T.CanvasTexture(textile);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(3,4);weave.anisotropy=4;
  shirt.bumpMap=weave;shirt.bumpScale=.0006;linen.bumpMap=weave;linen.bumpScale=.0003;

  const torso=[[846,190,136],[912,186,128],[1020,171,116],[1240,191,126],[1360,202,119],[1408,176,103],[1427,107,81],[1435,58,51]]
  suit(body,shirt,torso,3)
  suit(body,linen,[[1418,84,108],[1462,64,76],[1470,55,59]])
  function panel(material,rows){
   grid(body,material,12,24,(u,v)=>{
    const [x,y,z,X,Y,Z]=sample(rows,(rows.length-1)*v)
    return [x+(X-x)*u,y+(Y-y)*u,z+(Z-z)*u+4*sin(PI*u)+2.2*sin(PI*v)*sin(2*PI*u)]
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
