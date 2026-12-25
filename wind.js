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
   return [x,max(y,9+.0015*x*x)+(1-min(1,y/92))*(12+24*max(0,-c)+11*(1-c*c)),z]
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
  const hairMap=new T.CanvasTexture(hairCanvas);hairMap.colorSpace=T.SRGBColorSpace;hairMap.anisotropy=8;actorSurfaceMaps.dress(T,dark,'hair',.48);

  const shade=[]
  function scalp(a,t){
   const flow=18*a+5.4*t+2.7*sin(a*3+t*4),k=1.6*sin(flow)+.8*sin(flow*2.7)
   return [(82+k)*sin(t)*sin(a),133+(117+k)*cos(t),-15+(106+k)*sin(t)*cos(a)]
  }
  grid(head,dark,96,32,(u,v)=>{
   const a=PI*(2*u-1),t=(1-v)*(.78+(old?-.28:0)+1.08*(1-cos(a))*.5+.35*sin(a)**6+.035*sin(29*a+.4)+.011*sin(59*a+1.8))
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
  const cotton=weave.clone();cotton.colorSpace=T.SRGBColorSpace;cotton.repeat.set(2,2);
  linen.map=cotton;linen.color.setHex(old?0xc0cdd2:0xd9e2e4);

  const torso=[[846,190,136],[912,186,128],[1020,171,116],[1240,191,126],[1360,202,119],[1408,176,103],[1427,107,81],[1435,58,51]]
  suit(body,shirt,torso,3)
  suit(body,linen,[[1420,81,91],[1456,63,68],[1467,53,56]])
  function panel(material,rows){
   grid(body,material,12,24,(u,v)=>{
    const [x,y,z,X,Y,Z]=sample(rows,(rows.length-1)*v)
    return [x+(X-x)*u,y+(Y-y)*u,z+(Z-z)*u+4*sin(PI*u)+2.2*sin(PI*v)*sin(2*PI*u)]
   },false)
  }
  // The shirt front actually rests on the underlying sweater, not on a
  // second flat plane several centimetres in front of it. Follow the
  // local elliptical torso cross-section at each vertex.
  function chest(x,y){
   const j=torso.findIndex((r,i)=>i>0&&y<r[0]),k=j<0?torso.length-2:Math.max(0,j-1),lo=torso[k],hi=torso[k+1],f=Math.max(0,Math.min(1,(y-lo[0])/(hi[0]-lo[0])));
   const w=lo[1]+(hi[1]-lo[1])*f,d=lo[2]+(hi[2]-lo[2])*f;
   return d*Math.sqrt(Math.max(.02,1-(x/w)**2));
  }
  const bottom=old?1124:1354,buttonColour=mat(0x747c7b,.43);
  grid(body,linen,18,24,(u,v)=>{
   const y=bottom+(1442-bottom)*v,w=1+69*v**.83,x=(u*2-1)*w;
   return [x,y,chest(x,y)+3.6+1.6*sin(PI*u)*sin(2.4*PI*v)];
  },false);
  for(const s of [-1,1]){
   // Eased band, a curved fold line and a tapered point rather than two
   // angular, hovering white blades.
   grid(body,linen,16,24,(u,v)=>{
    const a=v*1.52;
    const hx=s*(22+38*sin(a)),hy=1452+8*sin(a),hz=56*cos(a)+32;
    const lx=s*(49+37*sin(a)),ly=1397+38*v,lz=chest(lx,ly)+6;
    const roll=3.0*Math.sin(Math.PI*u)*(.4+.6*Math.sin(Math.PI*v));
    return [hx+(lx-hx)*u,hy+(ly-hy)*u,hz+(lz-hz)*u+roll];
   },false);
   if(old)panel(mat(0x576147),[[0,1085,chest(0,1085)+4,s*2,1085,chest(s*2,1085)+5],[s*42,1292,chest(s*42,1292)+4,s*126,1334,chest(s*126,1334)+5],[s*58,1396,chest(s*58,1396)+5,s*98,1376,chest(s*98,1376)+6],[s*62,1454,68,s*130,1418,72]]);
   else {
    const coords=[];
    for(let i=0;i<=10;i++){const f=i/10,x=s*(1+67*f**.83),y=bottom+(1433-bottom)*f;coords.push(new T.Vector3(x,y,chest(x,y)+5))}
    const rib=actorSurfaceMaps.dress(T,mat(0x254979),'jersey',.23);
    const edge=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(coords),24,2.7,6,false),rib);body.add(edge);
   }
  }
  for(const y of (old?[1276,1343,1392]:[1390]))ball(body,buttonColour,0,y,chest(0,y)+5,2.5,2.5,1.3);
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
