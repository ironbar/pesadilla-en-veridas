'use strict'
// An optional event in the HR corner. The scene and buffers are reused on retries.
window.makeBreach=function(T,world,root,floors,scenery,rise,reduce,flash){
 const device=new T.Group(),wreck=new T.Group()
 floors[1].building.add(device);world.add(wreck)
 device.position.set(.19,1.31,18.75);device.rotation.y=Math.PI/2
 const cube=new T.BoxGeometry()
 function block(parent,m,x,y,z,w,h,d){
  const piece=new T.Mesh(cube,m);piece.position.set(x,y,z);piece.scale.set(w,h,d);parent.add(piece);return piece
 }
 const lacquer=new T.MeshStandardMaterial({color:0xf83e36,roughness:.32,emissive:0x74140e})
 const wrap=new T.MeshStandardMaterial({color:0x28252b,roughness:.29,emissive:0x100e13})
 const rim=new T.MeshStandardMaterial({color:0x777278,emissive:0x363335,metalness:.32,roughness:.34})
 function shape(g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);device.add(o);return o
 }
 const stick=new T.CylinderGeometry(.062,.062,.77,36)
 for(const y of [-.124,0,.124])for(const z of [-.03,.094]){
  shape(stick,lacquer,0,y,z).rotation.z=Math.PI/2
 }
 // Rounded bands following the outside silhouette of the bundle.
 const tape=new T.Shape()
 tape.moveTo(-.124,-.064);tape.lineTo(.124,-.064)
 tape.absarc(.124,0,.064,-Math.PI/2,0)
 tape.lineTo(.188,.124);tape.absarc(.124,.124,.064,0,Math.PI/2)
 tape.lineTo(-.124,.188);tape.absarc(-.124,.124,.064,Math.PI/2,Math.PI)
 tape.lineTo(-.188,0);tape.absarc(-.124,0,.064,Math.PI,1.5*Math.PI)
 const belt=new T.ExtrudeGeometry(tape,{depth:.054,bevelSize:.002,bevelThickness:.002,bevelSegments:3})
 belt.rotateX(Math.PI/2);belt.rotateZ(Math.PI/2)
 for(const x of [-.228,.228])shape(belt,wrap,x-.027,0,-.03)
 for(const [i,color] of [0xe8a224,0x15141a,0xc5271c].entries()){
  const curve=new T.CatmullRomCurve3([[-.17,.055,.18],[-.32,.07+.013*i,.16],[-.435,.092+.018*i,.129],[-.45,.017+.014*i,.07],[-.38,0,.05]].map(p=>new T.Vector3(...p)))
  shape(new T.TubeGeometry(curve,24,.006,8),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.28}),0,0,0)
 }
 block(device,wrap,0,.024,.178,.425,.205,.057)
 block(device,rim,0,.024,.207,.421,.2,.008)
 block(device,wrap,0,.024,.212,.409,.19,.008)
 const screw=new T.SphereGeometry(.005,10,6)
 for(const x of [-.195,.195])for(const y of [-.055,.103])shape(screw,rim,x,y,.216)
 const face=document.createElement('canvas');face.width=512;face.height=240
 const ctx=face.getContext('2d'),texture=new T.CanvasTexture(face)
 texture.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(.366,.168),new T.MeshBasicMaterial({map:texture}))
 device.add(panel);panel.position.set(0,.024,.217)
 const ui=document.createElement('div')
 ui.innerHTML=`<style>
 #floor #armHR,#hrClock{position:absolute;left:50%;transform:translateX(-50%);background:#170e12ed;color:#ffe9cf;border:1px solid #ec7146;padding:10px 18px;font:22px Bebas;letter-spacing:.07em;white-space:nowrap}
 #floor #armHR{bottom:29%}#hrClock{top:14%;pointer-events:none;border-left:5px solid #ff5035}
 </style><button id="armHR" hidden></button><output id="hrClock" hidden></output>`
 root.append(ui)
 const button=ui.querySelector('button'),clock=ui.querySelector('output')
 button.textContent=(matchMedia('(pointer:coarse)').matches?'':'E · ')+'Activar bomba'
 const torn=new T.MeshStandardMaterial({color:0x69625a,roughness:1})
 for(let i=0;i<60;i++){
  const u=Math.random()*6,h=.04+Math.random()*.25
  const p=block(wreck,torn,i%2?u:6.09,i%4<2?3.29:6.54,i%2?16.44:16.48+u,.14+Math.random()*.27,h,.19+Math.random()*.18)
  p.rotation.set(Math.random()*.6,Math.random()*3,Math.random()*.5)
 }
 const dust=new T.Group();wreck.add(dust)
 const haze=new T.MeshBasicMaterial({color:0xb39c82,transparent:true,depthWrite:false})
 const puff=new T.IcosahedronGeometry(1,1)
 for(let i=0;i<36;i++){
  const o=new T.Mesh(puff,haze);dust.add(o)
  o.userData.v=new T.Vector3((Math.random()-.5)*8,Math.random()*6-2,(Math.random()-.38)*8)
 }
 const drops=new Float32Array(3600*6),geo=new T.BufferGeometry()
 const positions=new T.BufferAttribute(drops,3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',positions)
 const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc9e4ff,transparent:true,opacity:.38,depthWrite:false}))
 rain.frustumCulled=false;wreck.add(rain)
 for(let i=0;i<drops.length;i+=6){
  drops[i]=Math.random()*46-9;drops[i+1]=Math.random()*9;drops[i+2]=Math.random()*24+15.8
  if(i<6000){drops[i]=Math.random()*6;drops[i+2]=16.55+Math.random()*5.95}
 }
 function weather(dt){
  for(let i=0;i<drops.length;i+=6){
   const x=drops[i],z=drops[i+2]
   const y=drops[i+1]=(drops[i+1]+9-dt*(7+i%5))%9
   const blocked=x>=0&&x<35&&(z<22.5&&(x>=6.05||z<16.45)||x>6.07&&z>=22.5&&z<25.3&&y<3.25)
   drops[i+3]=x+(blocked?0:.026);drops[i+4]=blocked?y:y+.24;drops[i+5]=z
  }
  positions.needsUpdate=true
 }
 let left,age,shown,open
 function read(seconds){
  if(seconds===shown)return
  shown=seconds
  const label='00:'+String(seconds).padStart(2,'0')
  ctx.fillStyle='#100a0c';ctx.fillRect(0,0,512,240)
  const masks=[63,6,91,79,102,109,125,7,127,111]
  ctx.save();ctx.transform(1,0,-.09,1,11,0)
  ctx.shadowColor='#ff2110'
  for(const [i,x] of [[0,80],[1,185],[3,327],[4,432]]){
   const bits=masks[Number(label[i])]
   const segments=[[0,-82],[41,-41],[41,41],[0,82],[-41,41],[-41,-41],[0,0]]
   segments.forEach(([dx,dy],j)=>{
    const on=bits&(1<<j)
    ctx.save();ctx.translate(x+dx,120+dy)
    if(dx)ctx.rotate(Math.PI/2)
    ctx.fillStyle=on?'#ff3326':'#321518';ctx.shadowBlur=on?13:0
    ctx.beginPath()
    for(const [u,v] of [[-39,0],[-29,-10],[29,-10],[39,0],[29,10],[-29,10]])ctx.lineTo(u,v)
    ctx.fill();ctx.restore()
   })
  }
  ctx.fillStyle='#ff3326';ctx.shadowBlur=12
  for(const y of [83,149])ctx.fillRect(245,y,22,22)
  ctx.restore();texture.needsUpdate=true
  clock.textContent='BOMBA   ·   '+label
  if(left&&audio?.state==='running')layer(3700,.85,audio.currentTime,.145)
 }
 function reset(){
  open=false;left=age=0;shown=null;device.visible=true;wreck.visible=false
  button.hidden=clock.hidden=true;read(10)
 }
 function arm(){
  if(button.hidden||left||open)return false
  left=10;shown=null;button.hidden=true;clock.hidden=false;read(10);return true
 }
 button.onclick=arm
 function explode(){
  open=true;device.visible=false;wreck.visible=true;scenery.demolish()
  clock.textContent='SALIDA A LA CALLE'
  flash()
  if(audio?.state==='running'){
   const t=audio.currentTime
   for(const [hz,gain,delay,d] of [[4200,1.6,0,.25],[780,3,0,.9],[165,6,.03,2],[96,5,.15,3],[1800,.9,.27,1.45]])layer(hz,gain,t+delay,d)
  }
 }
 function update(dt,x,z,l,play){
  button.hidden=!play||left>0||open||l!==1||x<.1||x>2.05||Math.abs(z-18.75)>1.21
  if(!play)return false
  if(left>0){
   left=Math.max(0,left-dt)
   if(left<1e-6){left=0;explode()}else read(Math.ceil(left))
  }
  if(open){
   age+=dt;clock.hidden=age>4
   wreck.visible=l>=0
   dust.visible=age<2.6&&!reduce.checked
   if(dust.visible){
    haze.opacity=.44*(1-age/2.6)
    for(const o of dust.children){
     o.position.set(2,2.4,19).addScaledVector(o.userData.v,1-Math.exp(-age*2))
     o.scale.setScalar(.32+age*.71)
    }
   }
   if(wreck.visible)weather(Math.min(dt,.08))
  }
  return open||left>0
 }
 reset()
 return {update,reset,arm,get open(){return open},get active(){return left>0}}
}
