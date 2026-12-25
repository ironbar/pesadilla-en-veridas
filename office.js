'use strict';
window.office=(()=>{
const T=window.THREE,game={active:false,enter,captureMouse,loadCiego,loadChef},root=document.createElement('div');
root.id='floor';root.hidden=true;document.body.append(root);
root.innerHTML=`<style>
#floor{position:fixed;inset:0;background:#080b0e;touch-action:none;user-select:none;color:white;font:16px system-ui;text-shadow:0 2px 5px black}
#floor canvas{width:100%;height:100%}
#floor header,#floor footer{position:absolute;left:3%;right:3%;display:flex;align-items:center;gap:12px;pointer-events:none}
#floor header{top:3%}#floor footer{bottom:4%;justify-content:center}
#floor b,#floor button,#floor small{background:#080e14a8;border-radius:3px;color:white;font:20px Bebas;letter-spacing:.07em;padding:10px 14px}
#floor b{margin-right:auto}#floor button{pointer-events:auto}
#floor button:hover{background:#86312e}#floor small{font:14px system-ui;transition:opacity .5s;text-align:center}
#floor aside{position:absolute;bottom:8%;left:7%;height:112px;width:112px;background:#ffffff14;border:1px solid #fff6;border-radius:100%;display:none}
#floor i{position:absolute;left:36px;top:36px;background:#ffffff70;width:40px;height:40px;border-radius:100%}
@media(pointer:coarse){#floor aside{display:block}#floor footer{bottom:47%}}@media(max-width:760px){#floor header{gap:4px}#floor button,#floor b{font-size:clamp(12px,3.6vw,16px);padding:11px 6px}}
#floor #jump{display:none;position:absolute;right:calc(7% + 99px);bottom:10%;width:68px;height:68px;padding:0;border-radius:50%;border:1px solid #fff9}
@media(pointer:coarse){#floor:not(.exploring):not(.opening) #jump{display:block}}
</style><header><div class="hud-state"><b>00 · Recepción</b></div><div class="hud-actions"><button>Luz</button><button>Linterna</button><button>Menú</button><button id="floor-help" aria-label="Mostrar ayuda de controles" aria-expanded="false">?</button></div></header><button id="jump">Saltar</button><aside><i></i></aside><footer><small></small></footer>`;
const [mode,lamp,exit]=root.querySelectorAll('button'),hint=root.querySelector('small'),stick=root.querySelector('aside');
const floorHelp=root.querySelector('#floor-help'),header=root.querySelector('header');
function setHint(on){
 hint.style.opacity=on?'1':'0';floorHelp.setAttribute('aria-expanded',String(on));
 floorHelp.setAttribute('aria-label',on?'Ocultar ayuda de controles':'Mostrar ayuda de controles');
}
function toggleHint(){clearTimeout(tip);setHint(floorHelp.getAttribute('aria-expanded')!=='true')}
floorHelp.onclick=toggleHint;
new ResizeObserver(()=>{if(!root.hidden)root.style.setProperty('--hud-top',Math.ceil(header.getBoundingClientRect().bottom+7)+'px')}).observe(header);

// Request lock during the menu gesture, before the Adventure cinematic expires.
const screen=document.createElement('canvas');
root.prepend(screen);
let freeAim=false;
function captureMouse(){
 if(document.pointerLockElement||!matchMedia('(pointer:fine)').matches)return;
 freeAim=true; // Follow the cursor inside the canvas if lock is unavailable.
 try{screen.requestPointerLock?.()?.catch(()=>{})}catch{}
}
screen.addEventListener('click',e=>{
 if(!intro.hidden){e.stopImmediatePropagation();finish()}
});
document.addEventListener('pointerlockchange',()=>{
 freeAim=false;
 if(!document.pointerLockElement&&game.active)clear();
});
let renderer,world,eye,lastTime,night=false,torch=false,seed=78,tip;
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const H=3.1, rise=3.4, floors=[];
const scenery=makeScenery(T,floors,rise,lightActor)
function part(kind,build){return scenery.part(kind,obj=>{obj.l=level;build(obj)})}
let walls,batches,rooms,level=0,atlas,a,building;
function beginFloor(index){
 level=index;
 building=new T.Group();building.position.y=index*rise;world.add(building);
 walls=[];batches={};rooms=[];floors[index]={walls,rooms,building,opaque:[],lintels:[],supports:[],lamps:[]};
 atlas=document.createElement('canvas');atlas.width=1792;atlas.height=1152;
 a=atlas.getContext('2d');a.scale(51.2,51.2);a.fillStyle='white';a.fillRect(0,0,35,22.5);
}
const uniforms={dim:{value:0},flashlight:{value:0},pulse:{value:0},shade:{value:null},torchShadow:{value:0},torchDepth:{value:null},torchProjection:{value:new T.Matrix4()},torchTexel:{value:1/384}};
const charcoal=0x333943,black=0x161a21,white=0xe2e3df,steel=0x939ba4,grey=0x74767a,oak=0xba8f64;
function detailRand(x,z,i){const v=Math.sin(x*127.1+z*311.7+i*74.7)*43758.5453;return v-Math.floor(v)}
function shadow(x,z,w,d,p=.34){
 a.fillStyle='rgba(0,0,0,'+p+')';a.shadowColor='#000';a.shadowBlur=25;a.fillRect(x-w/2,z-d/2,w,d);
}
let quarterTurn=false,chairPose=null
function block(x,z,w,d,top=Infinity){
 if(quarterTurn)[x,z,w,d]=[z,-x,d,w]
 const wall=[x-w/2,x+w/2,z-d/2,z+d/2]
 wall.top=top
 if(scenery.owner){wall.owner=scenery.owner;scenery.owner.colliders.push(wall)}
 walls.push(wall)
 if(Number.isFinite(top))floors[level].supports.push(wall)
 if(scenery.owner?.kind!=='Coche')shadow(x,z,w,d)}
function box(x,y,z,w,h,d,c,k=0,shape='cube',ry=0,rz=0,rx=0){
 if(w<=0||h<=0||d<=0)return;
 if(OfficeProps.custom(shape))[x,y,z,w,h,d]=OfficeProps.fit(shape,x,y,z,w,h,d,rx,ry,rz);
 if(chairPose){
  // Furniture is not arrayed with identical factory-perfect alignment: swivel visual pieces as a unit.
  // Gameplay block/support registrations deliberately remain on their authored coordinates.
  const c=chairPose,u=x-c.x,v=z-c.z;x=c.x+c.ox+c.cos*u+c.sin*v;z=c.z+c.oz-c.sin*u+c.cos*v;
  if(Math.abs(rx)+Math.abs(rz)<1.e-7)ry+=c.yaw;
  else{const a=new T.Euler(rx,ry,rz);a.setFromQuaternion(c.spin.clone().multiply(new T.Quaternion().setFromEuler(a)));rx=a.x;ry=a.y;rz=a.z}
 }
 if(quarterTurn){
  const oldX=x;x=z;z=-oldX
  const angles=new T.Euler(rx,ry,rz)
  angles.setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI/2,0)).multiply(new T.Quaternion().setFromEuler(angles)))
  rx=angles.x;ry=angles.y;rz=angles.z
 }
 const item=[x,y,z,w,h,d,c,ry,rz,rx]
 item.owner=scenery.owner
 if(!item.owner&&shape==='cube'&&h>=1.0&&Math.min(w,d)<=.08&&Math.max(w,d)>=.7&&
   x>.14&&x<34.86&&z>.14&&z<22.36&&y<2.8){
  part('Revestimiento',obj=>{item.owner=obj})
 }
 ;(batches[shape+':'+k]??=[]).push(item)
}
function prop(name,x,base,z,size,angle=0,tint=0xffffff){
 const h=OfficeProps.size(name)[1]*size;
 box(x,base+h/2,z,size,size,size,tint,OfficeInteriors[name].desk?43:32,name,angle);
}
function solid(x,z,w,d,h,c,k=0){const build=()=>{box(x,h/2,z,w,h,d,c,k);block(x,z,w,d)};if(!scenery.owner&&h<2.5&&Math.min(w,d)>.18&&x>.4&&x<34.6&&z>.4&&z<22.1)part('Mueble',build);else build()}
function cylinder(x,y,z,r,h,c,k=0){box(x,y,z,r*2,h,r*2,c,k,'tube')}
function ball(x,y,z,w,h,d,c,tilt=0){box(x,y,z,w,h,d,c,0,'leaf',rnd()*3,tilt)}
function textPanel(text,x,y,z,w,h,angle=0,bg='#20242b',fg='white'){
 const cn=document.createElement('canvas');cn.width=512;cn.height=Math.round(512*h/w);
 const g=cn.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,cn.height);
 if(text==='EXTINTOR'||text==='BIE'||text==='ALARMA'){
  g.fillStyle='#fcf6e8';g.fillRect(154,104,92,161);g.fillRect(169,74,67,22)
  g.strokeStyle='#fcf6e8';g.lineWidth=15;g.beginPath();g.moveTo(166,65);g.quadraticCurveTo(76,82,128,196);g.stroke()
  g.lineWidth=8;for(let i=0;i<3;i++){
   const x=303+i*33
   g.beginPath();g.moveTo(x,244);g.bezierCurveTo(x+43,193,x-38,161,x+7,113);g.stroke()
  }
 }else if(text==='das·nano'){
  g.fillStyle='#131a2a';g.beginPath();g.arc(128,cn.height/2,119,0,7);g.fill();
  g.font='100px Arial';g.fillStyle='white';g.fillText('das',72,cn.height/2+36);
  g.fillStyle='#47699d';g.fillText('·nano',244,cn.height/2+36);
 }else{
 g.textBaseline='middle';g.textAlign='center';g.fillStyle=fg;g.font='bold '+Math.min(cn.height*.55,420/text.length*1.6)+'px Arial';g.fillText(text,256,cn.height*.51,475)}
 const map=new T.CanvasTexture(cn);map.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.1}));
 mesh.position.set(x,y,z);mesh.rotation.y=angle;mesh.userData.ink=0xffffff;building.add(mesh);
 if(scenery.owner){mesh.breakable=scenery.owner;scenery.owner.extras.push(mesh)}
}
// Small painted profile pictograms, drawn as original silhouettes.
function wcFigure(x,y,z,angle,woman){
 const canvas=document.createElement('canvas');canvas.width=96;canvas.height=256
 const g=canvas.getContext('2d');g.fillStyle='#252525'
 g.beginPath();g.ellipse(51,30,17,23,-.19,0,Math.PI*2);g.fill()
 if(woman){g.beginPath();g.ellipse(36,41,12,24,.28,0,Math.PI*2);g.fill()}
 g.beginPath();g.moveTo(44,52);g.quadraticCurveTo(64,68,59,96);g.quadraticCurveTo(53,115,68,139)
 g.lineTo(woman?76:65,167);g.lineTo(58,176);g.lineTo(54,237);g.lineTo(65,242);g.lineTo(65,248);g.lineTo(42,248);g.lineTo(42,190);g.lineTo(30,165);g.quadraticCurveTo(39,131,34,96);g.quadraticCurveTo(20,66,44,52);g.fill()
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const m=new T.Mesh(new T.PlaneGeometry(.092,.245),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.1}))
 m.position.set(x,y,z);m.rotation.y=angle;building.add(m)
 if(scenery.owner){m.breakable=scenery.owner;scenery.owner.extras.push(m)}
}
function bronzeArt(x,z){
 part('Escultura',()=>{
  block(x,z,.63,.36,1.84)
  box(x,.043,z,.68,.086,.4,0x42362e,10)
  // overlapping, flared bronze fins, modelled from tapered and rotated plates
  for(const [dx,h,w,lean,c,ry] of [[-.19,1.78,.41,-.22,0xae7955,-.35],[.12,1.35,.32,.28,0xb9855c,.34],[.04,1.12,.34,-.42,0x62402d,-.28]]){
   box(x+dx+Math.sin(lean)*h*.5,.09+Math.cos(lean)*h*.5,z,w,h,.052,c,10,'bronze',ry,-lean)
  }
 })
}
function shelving(x,z,w,vertical=false,reverse=false){
 part('Estantería',()=>{
  const put=(u,y,v,a,b,c,col,k=0)=>box(x+(vertical?v:u),y,z+(vertical?u:v),vertical?c:a,b,vertical?a:c,col,k)
  block(x,z,vertical?.39:w,vertical?w:.39,2.05)
  put(0,.27,0,w,.54,.39,white)
  for(const v of [-1,1])put(v*(w/2-.022),1.32,0,.044,1.56,.39,white)
  for(let i=0;i<4;i++){
   const y=.55+i*.49
   put(0,y,0,w,.044,.39,white)
   if(i===3)continue
   for(let j=0;j<Math.floor(w/.095);j++){
    if(rnd()<.42)continue
    const h=.19+rnd()*.23
    put(-w/2+.1+j*.095,y+.024+h/2,0,.071,h,.26,[0x704838,0xc0ad81,0xd4cab9,0x253642,black][j%5])
   }
  }
  put(0,1.31,reverse?.175:-.175,w,1.53,.031,0xc8c6c1)
 })
}
function tv(x,z,w,angle=0){
 part('Televisor',()=>{
  box(x,1.62,z,w,.62*w,.067,black,10,'cube',angle)
  box(x+Math.sin(angle)*.04,1.62,z+Math.cos(angle)*.04,w*.95,.565*w,.015,0x262b30,19,'cube',angle)
  cylinder(x,.75,z,.045,1.5,steel,10)
  box(x,.045,z,.48,.08,.42,black)
  block(x,z,.48,.42,.12)
 })
}
// Coordinates in metres. Front entrance at z=22.5, looking toward -Z.
// The finished corridor face and the end of the planted wall share one corner.
const corridorWall=14.96,mossEdge=corridorWall-.07
function partition(vertical,fixed,start,end,doors=[],style='wall'){
 function piece(u,l,y,h,t,c,k=0,offset=0){
  box(vertical?fixed+offset:u,y,vertical?u:fixed+offset,vertical?t:l,h,vertical?l:t,c,k);
 }
 function run(lo,hi){
  const outer=fixed<.15||fixed>(vertical?34.85:22.35)
  const core=vertical?(fixed===14||fixed===22)&&lo<13.32&&hi>7.45:(fixed===7.5||fixed===13.32)&&lo>=14&&hi<=22
  if(outer||core||style==='window')return section(lo,hi)
  const n=Math.max(1,Math.ceil((hi-lo)/1.65))
  for(let i=0;i<n;i++)part(style==='glass'?'Cristal':'Tabique',()=>section(lo+(hi-lo)*i/n,lo+(hi-lo)*(i+1)/n))
 }
 function section(lo,hi){
  let u=(lo+hi)/2,l=hi-lo;if(l<.01)return;
  block(vertical?fixed:u,vertical?u:fixed,vertical?.14:l,vertical?l:.14);
  if(style!=='glass'&&style!=='window'){
   const occluder={vertical,fixed,lo,hi}
   floors[level].opaque.push(occluder);scenery.owner?.colliders.push(occluder)
  }
  if(style==='glass'){
   piece(u,l,1.55,H,.035,0xbcd7e5,6);
   for(let j=lo;j<hi-.16;j+=1.32)piece(j,.035,1.55,H,.08,black);
   piece(u,l,3.07,.06,.12,black);
  }else if(style==='window'){
   piece(u,l,.44,.88,.2,grey);piece(u,l,2.83,.54,.2,grey);
   // The exterior sill and safety rails remain the map boundary.
   for(let j=lo;j<hi;j+=1.26){
    const w=Math.min(hi-j,1.26)
    part('Cristal',()=>piece(j+w/2,w,1.72,1.68,.04,0xa4bfd8,7))
   }
   for(let j=lo;j<hi;j+=1.26)piece(j,.085,1.72,1.75,.21,black);
   for(let j=lo;j<hi;j+=.22)piece(j,.031,1.72,1.72,.055,0x485261);
   piece(u,l,.87,.08,.36,black);piece(u,l,2.55,.1,.23,black);
  }else piece(u,l,H/2,H,.14,style==='linen'?0xc4b8ac:style==='dark'?charcoal:style==='taupe'?0x99938a:0xd0ccc6,style==='dark'?3:style==='linen'?16:0);
  piece(u,l,.06,.12,.17,steel);
 }
 let from=start;
 for(const [u,name,width=1.24] of doors){
  const lo=u-width/2,hi=u+width/2;run(from,lo);from=hi;
  if(style!=='glass')floors[level].lintels.push(vertical?[fixed-.21,fixed+.21,lo,hi]:[lo,hi,fixed-.21,fixed+.21])
  if(level<0&&(style==='linen'||fixed===14.82||fixed===14&&u>13)){
   for(const j of [lo,hi])piece(j,.065,1.13,2.26,.178,white)
   piece(u,width,2.66,.88,.14,style==='dark'?0x56575b:0xc4b8ac)
   piece(u,width,2.22,.064,.18,white)
   continue
  }
  if(level>=0&&style!=='dark'){
   const c=style==='glass'?(level===1||fixed===19.7?black:white):white
   const h=style==='glass'?H:2.29
   for(const j of [lo,hi])piece(j,.054,h/2,h,.176,c)
   if(h<H)piece(u,width,(h+H)*.5,H-h,.142,style==='taupe'?0x99938a:0xd0ccc6)
   piece(u,width,h-.03,.06,.183,c)
   if(style!=='glass'&&width<1.6){
    // An open door leaf sits along the jamb, clear of the passage.
    const dir=vertical?(fixed===14?-1:1):(fixed===corridorWall||fixed===17.15?1:-1)
    const reach=Math.min(width,.91)
    const px=vertical?fixed+dir*reach/2:lo+.044,pz=vertical?lo+.044:fixed+dir*reach/2
    part('Puerta',()=>{box(px,1.132,pz,vertical?reach:.046,2.235,vertical?.046:reach,white)
    block(px,pz,vertical?reach:.046,vertical?.046:reach)
    for(const side of [-1,1]){
     const hx=vertical?px+dir*(reach/2-.113):px+.07*side,hz=vertical?pz+.07*side:pz+dir*(reach/2-.113)
     box(hx,1.018,hz,vertical?.149:.029,.029,vertical?.029:.149,steel,10)
     box(hx,1.018,hz,.048,.047,.048,steel,10)
    }})
   }
   continue
  }
  for(const j of [lo,hi])piece(j,.075,1.19,2.38,.2,black);
  piece(u,width,2.75,.7,.14,style==='glass'?black:charcoal);
  piece(u,width,2.38,.065,.21,black);
  if(name)for(const side of [-1,1])textPanel(name,vertical?fixed+side*.081:u,2.62,vertical?u:fixed+side*.081,Math.min(1.1,width-.1),.245,vertical?side*Math.PI/2:side===1?0:Math.PI);
 }
 run(from,end);
}
const X=(...args)=>partition(false,...args),Z=(...args)=>partition(true,...args);
function room(name,x,z,r,b){rooms.push([name,x,z,r,b])}
function architecture(){
 slab(-.06,.12,0xe3dfd7,1);
 slab(H+.075,.15,0xd8d8d3,2);
 function carpet(x,z,r,b,c=0x585960){box((x+r)/2,.002,(z+b)/2,r-x,.004,b-z,c,3)}
 carpet(0,16,5.95,19,0x64615f);carpet(0,19,3,22.5,0x64615f);carpet(3,19,8.8,22.5,0x4b4d50);
 carpet(6,13,14,corridorWall,0x76716c);carpet(14,12,22,22.5,0x675f5a);carpet(30.8,0,35,22.5);
 X(0,0,35,[],'window');Z(0,0,16.43,[],'window');Z(0,16.43,22.5,[],'window');Z(35,0,22.5,[],'window');
 X(22.5,0,6.07,[],'window');X(22.5,6.07,14,[],'window');X(22.5,22,35,[],'window');
 // The street doors stay locked. The inner automatic pair is parked open.
 block(18,22.5,8,.2)
 box(18,2.875,22.5,8,.45,.17,0x373738)
 for(const [x,w] of [[15.11,2.22],[16.91,1.38],[18.29,1.38],[20.49,3.02]]){
  part('Cristal',()=>{
   box(x,1.32,22.5,w,2.64,.041,0x314654,7)
   for(const y of [1.01,1.43])box(x,y,22.46,w,.027,.009,0xbcccd2,6)
  })
  for(const y of [.084,2.605])box(x,y,22.5,w,.098,.125,black)
 }
 for(const x of [14.06,16.22,17.6,18.98,21.94])box(x,1.33,22.5,.073,2.66,.135,black)
 box(17.6,.017,21.2,3.43,.026,2.184,0x28282a)
 for(let i=0;i<42;i++)box(17.6,.033,20.15+i*.051,3.41,.006,.016,0x726f68,10)
 for(const x of [15.72,19.48]){
  part('Cristal',()=>{
   box(x,1.28,19.796,1.228,2.543,.026,0x96a1a1,6)
   for(const dx of [-.61,.61])box(x+dx,1.28,19.796,.047,2.543,.071,black)
   box(x,.062,19.8,1.23,.084,.085,black)
  })
 }
 box(17.6,2.598,19.8,5.1,.147,.218,black)
 box(17.6,2.506,19.851,.194,.053,.138,0x222323)
 textPanel('SALIDA',17.6,2.84,22.399,.68,.21,Math.PI,'#157252');
 X(19.7,14,22,[[17.6,'',2.5]],'glass');Z(22,13.32,15.38);officeGlass();
 Z(14,corridorWall,18.32,[],'glass');Z(14,18.32,22.5,[[19,'',1.09]]);X(corridorWall,8.8,14.08,[[10.1,'',1.08]]);X(18.32,8.8,14);
 Z(8.8,corridorWall,22.5);X(16,0,5.95);X(corridorWall,5.95,8.8,[[7.36,'']]);Z(5.95,corridorWall,19,[[17.55,'DESPACHO']]);
 X(19,3,8.8,[[7.4,'DESPACHO']]);Z(3,19,22.5);
 room('Sala 1',8.8,18.32,14,22.5);room('Sala 2',8.8,corridorWall,14,18.32);
 room('Despacho',3,19,8.8,22.5);room('Despacho',0,16,5.95,22.5);
 X(7.5,0,14,[[4.4,'']]);Z(14,0,7.5,[[3.9,'SALA GRANDE',1.6]],'glass');
 Z(6,7.5,corridorWall,[[13.98,'',1.68]]);
 // Half of the double door at the end of the corridor stays shut.
 solid(6,13.514,.064,.686,2.245,white)
 textPanel('das·nano',6.039,1.67,13.51,.49,.28,Math.PI/2,'transparent')
 box(6.092,1.022,13.76,.068,.032,.137,steel,10)
 textPanel('←  SALIDA',13.18,2.31,13.085,.518,.186,0,'#146347')
 // Shared recessed entrance with opposing WC doors.
 X(13,6,14,[[10, '',2.8]]);
 Z(10,7.5,11.8,[],'dark');
 X(11.8,8.6,11.4,[],'dark');
 for(const side of [-1,1]){
  const jamb=10+side*1.4
  Z(jamb,11.8,13,[[12.4,'WC',1.04]],'dark')
  // Both leaves open into the rooms, against the corridor wall.
  part('Puerta',()=>{solid(jamb+side*.51,12.9,1.02,.046,2.29,white)
  box(jamb+side*.89,1.02,12.9,.038,.038,.18,steel,10)
  box(jamb+side*.84,1.02,12.8,.14,.032,.03,steel,10)
  for(const d of [-1,1])wcFigure(jamb+side*.24,1.91,12.9+d*.027,d===1?0:Math.PI,side===1)
  })
 }
 bronzeArt(10,12.05)
 carpet(8.67,11.87,11.33,13,0x76716c)
 room('Aseos',6,7.5,14,13);room('Oficina',0,7.5,6,16);room('Sala multiusos',0,0,14,7.5);
 room('Pasillo',6,13,14,corridorWall);room('Vestíbulo',14,19.7,22,22.5);
 room('Recepción',14,13,22,19.7);room('Escalera',14,7.5,22,13);
 const limits=[0,3.5,6.65,10.15,16.55,19.7,22.5];
 const doors=[];
 for(let j=0;j<6;j++){
  const lo=limits[j],hi=limits[j+1],name='Sala '+(j+3);
  doors.push([(lo+hi)/2,name.toUpperCase()]);if(j)X(lo,30.8,35);
  room(name,30.8,lo,35,hi);
 }
 Z(30.8,0,22.5,doors,'glass');
 room('Sala grande',0,0,35,22.5);
 lights();
}
function lights(){
 for(let x=1.5;x<35;x+=3)for(let z=1.5;z<22.5;z+=3){
  if(x>13&&x<22&&z>7&&z<13)continue;
  if(level===0&&x>6&&x<22&&z>13){
   for(const dx of [-.76,.76]){
    cylinder(x+dx,3.082,z,.101,.026,0x837f79)
    cylinder(x+dx,3.063,z,.077,.013,0xfff7db,4)
   }
   if(x!==19.5||z!==16.5)continue
  }
  if((x+z)%6===0){
   box(x+1.2,3.086,z,.56,.022,.54,steel);
   for(let k=0;k<8;k++)box(x+1.2,3.073,z-.21+.06*k,.46,.007,.022,charcoal);
  }
  box(x,3.085,z,.68,.028,.68,steel);box(x,3.065,z,.61,.025,.61,0xfffdf2,4);
 }
}
// Both staircases wrap around two landings.
const crossStart=16.48,crossRun=3.04,stepHeight=rise/20
// The upper flight runs under the west corridor before turning south.
const seam=floors.seam=19.6, upperStart=18.42, upperDepth=(20.4-upperStart)/7
floors.stairHeight=(x,z,l)=>{
 const left=x<seam,lower=left?l:l-1
 const clamp=t=>Math.max(0,Math.min(t,1))
 if(l===1&&z>=11.5)return rise-stepHeight*4*clamp((x-19.2)/1.2)
 if(lower===0){
  if(x<=16.48)return stepHeight*4*clamp((11.8-z)/1.2)
  return stepHeight*(4+7*clamp((x-upperStart)/(7*upperDepth))+5*clamp((z-9.08)/1.55))
 }
 const short=4*clamp((11.8-z)/1.2)
 const across=12*clamp((x-crossStart)/crossRun)
 return lower*rise+stepHeight*(across+(left?short:8-short))
}
function slab(y,h,c,k){
 // Only the ground ceiling and first floor share the extended stair opening.
 const upperOpening=level===0&&k===2||level===1&&k===1
 const edge=upperOpening?19.2:14, end=upperOpening?13.32:12
 for(const [l,t,r,b] of [[0,0,35,7.5],[0,end,35,22.5],[0,7.5,edge,end],[22,7.5,35,end]])
  box((l+r)/2,y,(t+b)/2,r-l,h,b-t,c,k);
}
// Decorative travel only. The original linear progress remains authoritative for
// sensors and clearance. At each passage threshold, both poses agree exactly.
function makeDoorTravel(threshold){
 const launch=Math.min(.23,threshold),settle=Math.min(.20,1-threshold);
 const ease=t=>t*t*(2-t),slope=t=>t*(4-3*t);
 function profile(q){
  if(q<launch){const t=q/launch;return [launch*ease(t),slope(t)]}
  if(q>1-settle){const t=(1-q)/settle;return [1-settle*ease(t),slope(t)]}
  return [q,1]
 }
 let last=0,value=0,velocity=0,direction=0,bridge=null;
 return (q,reduced=false)=>{
  const dir=Math.sign(q-last);
  let [next,rate]=profile(q);
  if(reduced){last=value=q;velocity=0;direction=0;bridge=null;return q}
  if(!dir)return value;
  if(direction&&dir!==direction){
   // A short Hermite turn-around retains the outgoing velocity and rejoins
   // the nominal path, but never bridges across a clearance boundary.
   const low=last<threshold||last===threshold&&dir<0?0:threshold;
   const high=last>threshold||last===threshold&&dir>0?1:threshold;
   const forward=dir>0?high-last:last-low;
   const back=dir>0?value-low:high-value;
   const span=Math.min(.135,forward,Math.max(0,back)*2/Math.max(.5,Math.abs(velocity)));
   if(span>.004){
    const [end,endRate]=profile(last+dir*span);
    bridge={from:last,start:value,end,span,beginRate:velocity,endRate:dir*endRate};
   }else bridge=null;
  }
  let v=dir*rate;
  if(bridge){
   const b=bridge,t=(q-b.from)*dir/b.span;
   if(t>=1)bridge=null;
   else{
    const tt=t*t,ttt=tt*t;
    next=(2*ttt-3*tt+1)*b.start+(ttt-2*tt+t)*b.span*b.beginRate
         +(-2*ttt+3*tt)*b.end+(ttt-tt)*b.span*b.endRate;
    v=((6*tt-6*t)*(b.start-b.end))/b.span
         +(3*tt-4*t+1)*b.beginRate+(3*tt-2*t)*b.endRate;
   }
  }
  // Even an interrupted reversal respects both end stops and the exact moment
  // of passage. Clamp defensively against herding at the threshold.
  const lo=q>threshold?threshold+Math.min(1e-8,q-threshold):0,hi=q<threshold?threshold-Math.min(1e-8,threshold-q):1;
  if(q===0||q===1||q===threshold){
   next=q; if(q!==threshold)v=0; bridge=null;
  }else if(next<lo||next>hi){next=Math.max(lo,Math.min(hi,next));v=0;bridge=null}
  last=q;value=next;velocity=v;direction=dir;
  return next
 }
}
const fireDoorTravel=makeDoorTravel(1.28/(Math.PI*.5)),serverDoorTravel=makeDoorTravel(.83);
let leaf,openAngle=0,serverDoor,serverGap=0;
const stairDoorX=floors.stairDoorX=20.28;
function basementDoor(){
 // Recess the fire door behind the lift fascia.
 // The lintel sits below the returning treads.
 for(const z of [12.035,13.305])solid(stairDoorX,z,.14,.07,2.7,charcoal)
 box(stairDoorX,2.535,12.67,.14,.33,1.2,charcoal)
 textPanel('SÓTANO  ↓',stairDoorX-.081,2.507,12.67,.94,.205,-Math.PI/2)
 box(20.72,1.33,13.314,2.56,2.66,.045,charcoal);block(20.72,13.314,2.56,.045);
 Z(22,13,13.32,[],'taupe');
 leaf=new T.Group();leaf.position.set(stairDoorX-.01,0,13.23);building.add(leaf);
 function panel(x,y,z,w,h,d,color){
  const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
  part.position.set(x,y,-z);leaf.add(part);
 }
 panel(0,1.154,.553,.059,2.306,1.106,0x48515b);
 panel(0,.156,.553,.064,.24,1.08,0x777f84);
 panel(0,1.045,.98,.1,.27,.08,0x24282a);
 panel(0,1.06,.98,.21,.038,.04,0x95989d);
 for(const side of [-1,1]){
  panel(.097*side,1.06,.877,.031,.033,.233,0xc6c7be);
  panel(.031*side,1.63,.55,.01,.384,.38,0x182028);
  panel(.038*side,1.63,.55,.01,.329,.321,0x304451);
 }
}
function swing(dt){
 const near=!exploring&&(survival?horde.live:[hunter,wanderer,strongman,victor,maria,eduardo,esteban,jeque,manitas,paco]).some(hunter=>hunter&&!hunter.health.dead&&hunter.p.l===0&&Math.abs(hunter.p.x-stairDoorX)<1.65&&hunter.p.z>11.1&&hunter.p.z<13.52)||level===0&&Math.abs(x-stairDoorX)<1.95&&z>11.1&&z<13.52;
 const target=near?Math.PI*.5:0;
 openAngle+=Math.sign(target-openAngle)*Math.min(dt*3.65,Math.abs(target-openAngle));
 leaf.rotation.y=-Math.PI*.5*fireDoorTravel(openAngle/(Math.PI*.5),reduce.checked);
 const atServer=(u,v)=>Math.abs(u-17.45)<1.05&&Math.abs(v-12.41)<1
 const open=level===1&&atServer(x,z)||!exploring&&(survival?horde.live:[hunter,wanderer,strongman,victor,maria,eduardo,esteban,jeque,manitas,paco]).some(c=>c&&c.p.l===1&&atServer(c.p.x,c.p.z))
 serverGap+=Math.sign(+open-serverGap)*Math.min(dt*3,Math.abs(+open-serverGap))
 floors.serverIsOpen=serverGap>.83
 serverDoor.position.z=12.41-1.11*serverDoorTravel(serverGap,reduce.checked)
 serverDoor.children.forEach(m=>m.material.color.copy(m.userData.day??=m.material.color.clone()).multiplyScalar(night?(torch?.54:.11):1))
 leaf.children.forEach(part=>part.material.color.copy(part.userData.day??=part.material.color.clone()).multiplyScalar(night?(torch ? .54:.11):1));
}
function core(){
 const finish=level<0?'linen':'taupe'
 X(7.5,level===1?19.2:14,22,[],level===0?'dark':finish);if(level!==1)Z(14,7.5,13,[],level===0?'dark':finish);Z(22,7.5,level===1?13.32:13,[],finish)
 if(level<0)X(12,16.48,22,[],finish)
 else if(level===1)Z(19.2,7.5,11.5,[],finish)
 else solid(19.9,12,.76,.14,2.71,charcoal)
 if(level===0)basementDoor();
 if(level===0){
  // The lobby floor continues under the open stair. Only its edges block movement.
  box(18,-.06,10.54,3.04,.12,2.92,0xe3dfd7,1)
  box(18,.002,10.54,3.04,.004,2.92,0x675f5a,3)
  block(16.46,10.45,.08,2.74)
  block(18,9.08,3.04,.08)
  // Close the inner edge down to the lobby, leaving the stair above open.
  // The lower flight runs underneath, so this fascia stays inside the core.
  const skirt=(a,b,h)=>box((a+b)/2,h/2,9.102,b-a,h,.064,0x514f4c,12)
  skirt(crossStart,upperStart,.522)
  for(let i=0;i<7;i++){
   const a=upperStart+i*upperDepth
   if(a<19.52)skirt(a,Math.min(19.52,a+upperDepth),stepHeight*(4+i)+.005)
  }
  box(16.445,.261,9.84,.07,.522,1.52,0x514f4c,12)
  block(19.513,10.54,.07,2.92)
  part('Cristal',()=>box(16.45,.987,9.86,.02,1.12,1.65,0xaabdc2,6))
  box(19.513,1.55,10.54,.05,3.1,2.91,charcoal)
  for(let i=0;i<7;i++){
   const h=.17*(5+i),u=upperStart+(i+.5)*upperDepth
   part('Cristal',()=>box(u,h+.457,9.077,upperDepth-.003,.927,.018,0xa5bdc1,6))
  }
  part('Cristal',()=>box(17.45,1.14,9.077,1.94,.92,.018,0xa5bdc1,6))
  beam([16.4,1.66,9.034],[upperStart,1.66,9.034],.034,steel)
  beam([upperStart,1.66,9.034],[20.4,2.85,9.034],.034,steel)
  for(const x of [16.48,17.45,upperStart,19.41,20.4]){
   const y=.68+Math.max(0,x-upperStart)*1.19/1.98
   cylinder(x,y+.48,9.034,.022,.96,steel,10)
  }
 }else if(level<0)solid(18,10.54,3.04,2.92,H,0xc4b8ac)
 else{
  solid(19.835,10.29,1.13,2.42,H,0x99938a)
  // Continuous plaster across the storey joint on the inner return.
  box(20.406,.7,10.29,.012,4.8,2.42,0x99938a)
  for(const z of [9.074,11.506])box(19.966,.7,z,.892,4.8,.012,0x99938a)
  box(20.6,1.11,13.34,2.8,3.98,.08,0x99938a)
 }
 if(level<0)block(20.74,10.54,2.5,2.92);
 if(level===0)box(20.75,-.08,11.9,2.46,.16,.2,grey);
 if(level<1)box(15.26,-.08,11.9,2.46,.16,.2,grey);
 // Lift opens towards the staircase, on the west face of the shaft.
 landingLift();
 if(level===0){
  solid(19.224,15.369,.61,.066,H,white)
  for(let j=0;j<37;j++)box(18.96+j*.082,1.55,15.411,.05,H,.073,white)
  for(const x of [19.061,21.866])box(x,2.967,15.473,.063,.078,.099,black)
  box(19.342,.166,15.687,.47,.309,.381,oak,18)
  box(19.342,.164,15.881,.048,.314,.012,0xddc69a)
  textPanel('das·nano',20.132,2.074,15.458,1.875,.93,0,'transparent');
  textPanel('VeriDas',20.978,1.518,15.46,1.699,.532,0,'transparent','#16204a')
  stairFlights()
  return
 }
 if(level===1)return
 stairFlights()
 textPanel('SALIDA   →',15.37,2.63,7.59,.558,.213,0,'#13634a')
 box(15.37,2.813,7.625,.356,.097,.112,white)
 textPanel('←   SALIDA',21.896,4.32,8.54,.54,.2,-Math.PI/2,'#176642')
}
function basement(){
 box(17.5,-.06,11.25,35,.12,22.5,0x949899,12);
 slab(H+.075,.15,0x777d82,12);
 for(const z of [0,22.5])X(z,0,35,[],'dark');
 for(const x of [0,35])Z(x,0,22.5,[],'dark');
 core();
 // core() already builds both stair walls between z=7.5 and z=13.
 Z(14,0,7.5,[[2.46,'LABORATORIO']]);
 Z(14,13,22.5,[[13.68,'ASEO'],[15.84,'GARAJE',1.49]]);
 Z(10.4,7.5,14.65);X(7.5,10.4,14);X(14.65,10.4,14);
 X(4.35,14,22,[[17.79,'ALMACÉN 1']]);
 Z(22,0,7.5,[[2.29,'ALMACÉN 2']]);Z(22,13,14.82);
 for(const x of [22,25.3])Z(x,14.82,17,[[15.91,'',1.62]],'linen')
 X(14.82,22,25.3,[[24.06,'',1.26]],'taupe');
 Z(25.3,0,14.82);
 X(17,14,28,[[17.12,'',1.39]],'linen');
 X(17,28,35,[],'dark');Z(28,17,22.5,[[19.87,'',1.35]],'linen');
 room('Aseo',10.4,7.5,14,14.65);room('Garaje',0,0,14,22.5);
 room('Laboratorio',14,0,22,4.35);room('Almacén 1',14,4.35,22,7.5);
 room('Almacén 2',22,0,25.3,14.82);room('Salón de actos',25.3,0,35,14.82);room('Atrio',25.3,14.82,35,17);
 room('Cocina · Comedor',14,17,28,22.5);room('Billar',28,17,35,22.5);
 room('Distribuidor',14,7.5,25.3,17);
 for(const x of [12.1,15.8,20.1,24.9,27.3])for(const z of [2.15,5.77,9.6,12.74,15.93]){
  if(x>25.3||x<14&&z<7.5||x>14&&x<22&&z>7.5&&z<12.4)continue;
  box(x,3.04,z,1.19,.09,.32,steel);box(x,2.984,z,1.12,.028,.245,0xe5f4ff,4);
 }
 // Washroom
 part('Tabique',()=>{
  solid(11.21,8.92,1.45,.13,2.26,charcoal);
 })
 part('Mueble',()=>{
  cylinder(11.28,.23,8.29,.31,.45,white);block(11.28,8.28,.61,.85);
 })
 part('Tabique',()=>{
  solid(12.16,10.92,.16,3.92,2.18,charcoal);
 })
 part('Mueble',()=>{
  box(11.2,.54,9.52,.58,.92,.27,white);cylinder(11.2,.24,10,.31,.46,white);block(11.2,9.8,.63,1.16);
 })
 part('Mueble',()=>{
  solid(13.58,10.96,.62,2.45,.82,white);box(13.88,1.64,10.96,.07,1.36,2.4,steel,10);
  for(const z of [10.35,11.51]){cylinder(13.55,.84,z,.248,.08,steel);cylinder(13.76,.962,z,.03,.23,steel)}
 })
 lowerLobby();garage();laboratory();auditorium();canteen();billiards();
}
function garage(){
 const yellow=0xf1b532;
 for(let z of [1,4.3,7.6,10.9,14.2,17.5,20.8]){
  box(6.7,2.71,z,1.74,.088,.26,black);
  for(let d of [-.059,.059])box(6.7,2.65,z+d,1.58,.034,.042,0xe6f7ff,4);
  if(z<7)continue;
  box(2.75,.007,z,5,.012,.072,white);
  solid(.36,z-.06,.47,.38,H,0x898d8b,12);
  for(let i=0;i<3;i++)box(.36,.52+i*.23,z-.06,.49,.12,.41,yellow);
 }
 for(let j=0;j<4;j++){
  const z=9.25+j*3.3;
  textPanel('P 0'+(j+1),.094,1.5,z,1.26,.68,Math.PI/2,'#293035','#ffcd48');
  box(.86,.09,z,.16,.18,1.67,yellow);
 }
 box(5.25,.007,14.2,.068,.012,13.2,white);
 for(let i=0;i<12;i++)box(7.73,.009,1.03+i*1.76,.062,.015,.89,yellow);
 for(const x of [2,4,8.85]){
  box(x,2.81,11.22,.114,22.33,.114,x===4?steel:0x933734,0,'tube',0,0,Math.PI/2);
 }
 for(const z of [2.57,6.98,11.4,15.82,20.23]){
  box(5.17,2.971,z,10.3,.255,.38,0x777c7e,12);
  if(z<7||z>15){
   solid(9.81,z,.51,.51,H,0x838685,12);
   box(9.81,.75,z,.52,.56,.52,yellow);
  }
 }
 // Vehicle entrance on the short end wall, adjoining the rear yard.
 for(let j=0;j<28;j++)box(.14,.083+j*.092,4.33,.09,.086,4.56,steel,10);
 for(const z of [1.98,6.68]){
  box(.19,1.36,z,.24,2.72,.156,black);
  part('Mueble',()=>{
   cylinder(.65,.42,z,.087,.84,yellow);block(.65,z,.18,.18);
   for(const y of [.28,.58])cylinder(.65,y,z,.089,.14,black);
  })
 }
 box(.18,2.72,4.33,.26,.19,4.92,black);
 textPanel('ACCESO VEHÍCULOS',.324,2.72,4.33,1.84,.19,Math.PI/2,'#1b3735');
 for(const z of [2.08,6.58])box(3.44,.009,z,6.15,.016,.073,yellow);
 for(const side of [-1,1])box(4.56,.009,4.33+side*.25,.84,.015,.103,white,0,'cube',-side*.67);
 box(5.22,.009,4.33,1.88,.015,.103,white);
 for(const z of [7.03,13.63,20.23]){
  box(6.6,.006,z,.48,.012,.31,0x252a2d,10)
  for(let j=0;j<9;j++)box(6.6+(j-4)*.048,.013,z,.023,.005,.275,steel,10)
  for(const a of [-1,1])box(6.6,.013,z+a*.147,.48,.005,.019,steel,10)
 }
 for(const z of [8.9,12.2,15.5,18.8,22]){
  box(.099,.256,z,.05,.22,.93,0x343536,0,'pad')
  for(const a of [-1,1])box(.129,.256,z+a*.34,.01,.05,.05,steel,10,'tube',0,0,Math.PI/2)
 }
 for(const z of [2.57,6.98,11.4,15.82,20.23]){
  for(const x of [2,4,8.85]){
   box(x,2.899,z,.031,.19,.031,steel,10)
   box(x,2.816,z,.15,.043,.08,steel,10,'pad')
  }
 }
 textPanel('← SALIDA',9.514,2.15,15.82,.38,.16,-Math.PI/2,'#204b3a')
 // Galvanised runs and stand-offs, a spring drum and a wall-mounted door control.
 for(const z of [2.12,6.52]){
  box(1.69,2.66,z,3.19,.051,.056,0x8a959b,10)
  for(const x of [.76,2.64]){box(x,2.80,z,.024,.23,.036,steel,10);box(x,2.91,z,.16,.024,.08,steel,10)}
 }
 box(.32,2.78,4.30,.138,4.47,.138,0x525a60,10,'tube',0,0,Math.PI/2)
 box(.40,2.72,6.51,.316,.25,.235,0x333e43,10,'pad')
 box(.136,1.33,6.89,.063,.225,.154,0x9ca5a2,10,'pad')
 for(const [y,c] of [[1.38,0x508866],[1.28,0xb64c3c]])box(.172,y,6.89,.021,.043,.043,c,0,'orb')
 for(const z of [1,4.3,7.6,10.9,14.2,17.5,20.8]){
  for(const x of [6.02,7.38])box(x,2.71,z,.018,.063,.295,steel,10)
 }
 const parked=[['estate',3,0,15.85,0,0x405166],['van',3,0,9.25,0,0xaeb2b0],['saloon',3,0,19.15,0,0x892c33]]
 const cars=parked.map(([,x,,z])=>part('Coche',()=>block(x,z,4.28,1.97)))
 fleet(building,parked,cars)
}
function laboratory(){
 part('Mostrador',()=>{
  solid(18,.6,7.13,.91,.86,0xb6c2c9);
  box(18, .898,.6,7.19,.08,1,0xebf4f5);
  for(let x=14.98;x<21.7;x+=1.01){
   box(x,1.97,.314,.97,.83,.46,white);box(x,1.97,.55,.86,.69,.027,0x74828b);
   box(x,1.5,.48,.97,.038,.105,0xdeffff,5);
   box(x,.43,1.068,.955,.71,.03,white);box(x,.69,1.102,.29,.025,.05,steel);
  }
  for(const x of [15.5,19.86]){
   box(x,1.2,.78,.86,.54,.44,0xadb8b8);
   box(x-.116,1.2,1.013,.48,.32,.04,0x123744);
   for(let j=0;j<13;j++)box(x-.33+j*.035,1.2+.074*Math.sin(j*.94),1.042,.035,.012,.01,0x41eeac,5);
   for(let j=0;j<3;j++)box(x+.26,1.07+j*.13,1.061,.079,.045,.079,black,0,'tube',0,0,Math.PI/2);
  }
  for(let j=0;j<8;j++){cylinder(16.53+j*.23,1.06,.76,.081,.26,0x547878);cylinder(16.53+j*.23,1.209,.76,.048,.051,0x35678a)}
 })
 desk(15.84,3.77,-1);desk(20.28,3.77,-1);
 function rack(x,z,angle){
  const dx=angle ? .7:2.43,dz=angle?2.43:.7;
  part('Estantería',()=>{
   block(x,z,dx,dz);
   for(const i of [-1,1])for(const j of [-1,1])box(x+i*(dx/2-.04),1.21,z+j*(dz/2-.04),.073,2.42,.073,0x425369);
   for(let k=0;k<5;k++){
    const y=.18+k*.54;
    box(x,y,z,dx,.06,dz,0xb76b33);
    for(let j=-1;j<=1;j++){
     if(rnd()<.21)continue;
     const a=x+(angle?0:j*.745),b=z+(angle?j*.745:0),h=.23+rnd()*.21;
     box(a,y+.03+h/2,b,.65,h,.61,rnd()<.75?0xb28f65:0x878884,11);
     box(a,y+.032+h,b,.088,.007,.614,0xdac298);
     box(a+(angle?(x<25?.328:-.328):0),y+.18,b+(angle?0:.307),angle?.006:.19,.089,angle?.19:.006,white);
    }
   }
  })
 }
 for(const x of [15.74,18.35,20.94])rack(x,6.99,false);
 for(const z of [1.68,4.5,7.32,10.14,12.96]){if(z<12)rack(24.82,z,true);if(z>3)rack(22.59,z,true)}

}
function lowerLobby(){
 X(15.23,14,19.44,[[15.63,'',1.31]],'linen')
 // White skirting, the stepped stone stringer and a darker tiled corridor.
 for(let i=0;i<4;i++){
  for(const x of [14.088,16.445]){
   box(x,.17*(i+1)+.055,11.65-.3*i,.047,.124,.301,0xe6ded0)
  }
  box(21.906,.17*(i+17)+.055,10.75+.3*i,.051,.124,.301,0xe6ded0)
 }
 for(let i=0;i<12;i++)
  box(16.48+(i+.5)*3.04/12,.17*(i+5)+.055,7.598,.254,.123,.052,0xe6ded0)
 for(const x of [15.278,20.722]){
  const h=x<18?.68:2.72
  box(x,h+.061,7.594,2.385,.127,.065,0xe6ded0)
  box(x<18?14.09:21.91,h+.061,9.066,.066,.127,2.998,0xe6ded0)
 }
 for(const [x,z,w] of [[17.824,15.326,3.006],[22.75,14.921,1.31],[25,14.921,.49],[15.244,16.898,2.284],[21.56,16.898,7.34]]){
  box(x,.074,z,w,.145,.041,white)
 }
 box(16.78,.011,13.593,5.39,.02,3.04,0xd6cbbb,1)
 box(19.69,.009,16.1,11.21,.017,1.64,0x555458,1)
 box(15.63,.023,15.23,1.31,.021,.186,steel,10)
 for(const [x,z] of [[15.4,13.6],[17.9,13.6],[23.62,15.95]]){
  box(x,3.063,z,.6,.034,.6,0xfbf8ed,4)
 }
 box(14.091,1.67,13.09,.04,.088,.069,white)
 textPanel('WC',14.106,2.02,13.678,.243,.14,Math.PI/2,'transparent','#171719')
 // Both sets swing back towards the kitchen side of the corridor.
 for(const x of [22,25.3]){
  box(x,.02,15.91,.158,.014,1.56,steel,10)
  for(const side of [-1,1]){
   const z=15.91+side*.735
   part('Puerta',()=>{
    solid(x-.413,z,.785,.048,2.218,white)
    box(x-.705,1.05,z-side*.045,.045,.186,.057,steel,10)
    box(x-.644,1.072,z-side*.086,.157,.026,.028,black)
    for(const y of [.22,1.93])cylinder(x-.05,y,z,.013,.087,steel,10)
   })
  }
 }
 // Door leaves parked against the returns of the corridor.
 for(const [x,z,turn] of [[16.39,14.54,0],[16.469,17.659,0],[28.7,20.506,1]]){
  const w=turn?1.26:.052,d=turn?.052:1.22
  part('Puerta',()=>{
   box(x,1.106,z,w,2.154,d,0xe8e4dd)
   block(x,z,w,d)
   box(x+(turn?.46:.075),1.04,z+(turn?-.069:.426),turn?.192:.029,.032,turn?.03:.186,steel,10)
  })
 }
 textPanel('SALIDA',17.12,2.386,17.09,.61,.17,0,'#155e43')
 firePoint(18.14,17.205,0,false)
 part('Puerta',()=>{
  solid(13.319,15.168,1.239,.041,2.182,0x636661)
  box(12.83,1.084,15.213,.045,.147,.044,steel,10)
  box(12.907,1.118,15.255,.185,.029,.03,steel,10)
 })
 box(25.02,1.1,14.918,.111,.119,.032,white)
}
function highWindow(x,y,z,w,rot=false){
 const panel=(u,v,a,b,t,c,k=0)=>{
  box(x+(rot?t:u),y+v,z+(rot?u:t),rot?.044:a,b,rot?a:.044,c,k)
 }
 panel(0,0,w,.73,0,black)
 for(const s of [-1,1])part('Cristal',()=>panel(s*w*.242,0,w*.459,.603,-.035,0xb7d6e0,4))
 panel(0,-.355,w+.04,.053,-.081,black)
}
function couch(...args){return part('Sofá',()=>buildCouch(...args))}
function buildCouch(x,z,angle,n,pallet=false){
 const dx=Math.cos(angle),dz=-Math.sin(angle),w=n*.78
 function part(u,y,v,a,b,c,tint,k=9,shape='pad',tilt=0){
  box(x+dx*u-dz*v,y,z+dz*u+dx*v,a,b,c,tint,k,shape,angle,0,tilt)
 }
 block(x,z,Math.abs(dx)*w+Math.abs(dz)*.91,Math.abs(dz)*w+Math.abs(dx)*.91)
 if(pallet){
  for(let j=0;j<2;j++){
   for(let i=0;i<=n;i++)part((i-n/2)*.742,.093+j*.143,0,.083,.121,.89,0x9b744f,8,'cube')
   for(let i=0;i<6;i++)part(0,.156+j*.143,i*.15-.375,w,.032,.124,0xc39a6b,8,'cube')
  }
 }else{
  part(0,.237,0,w,.327,.876,0xddd4bc)
  for(const end of [-1,1])part(end*w*.487,.489,0,.17,.548,.914,0xede5d3)
 }
 for(let j=0;j<n;j++){
  const u=(j+.5-n/2)*.78
  part(u,.427,.027,.772,.228,.83,pallet?0x484849:0xe9dfce)
  part(u,.736,-.342,.772,.652,.195,pallet?0x353338:0xe7ddce,9,'pad',-.103)
  if(pallet){
   const size=[.48,.39,.51,.425][j%4]
   part(u+.08*Math.sin(j*4),.539+size*.443,-.102,size,size,.181,[0xb59971,0xeee6d6,0x9e9688,0xd9ceb6][j%4],9,'pad',-.16-.055*j)
  }else if(j%2===0)part(u+.045,.693,-.103,.464,.42,.155,j%2?0xd4c19c:0xf3ebda,9,'pad',-.23)
 }
}
function auditorium(){
 const cream=0xe8ddce
 // A cutout in the parquet opens onto the turf in front of the stage.
 box(30.115,.009,8.5,9.61,.016,16.86,0x42692e,17)
 box(28.02,.023,8.39,5.24,.012,14.29,0x965e3b,18)
 box(31.75,.023,5.56,2.22,.012,8.63,0x965e3b,18)
 for(const [x,z,len] of [[30.637,12.82,5.45],[32.865,5.56,8.63]])box(x,.021,z,.024,.022,len,0x565341,10)
 box(30.11,3.049,8.5,9.62,.09,16.86,cream)
 for(const x of [25.39,34.91]){
  const length=x<30?14.61:16.83
  box(x,1.52,.095+length/2,.037,3,length,x<30?0xb7a79a:0xd7cabb,16)
  box(x,.1,.095+length/2,.069,.16,length,white)
 }
 box(30.15,1.52,.095,9.45,3,.042,cream,16)
 box(30.14,1.52,16.907,9.52,3,.042,cream,16)
 box(30.14,.083,16.87,9.52,.13,.04,white)
 for(const x of [26.13,32.13,33.65]){
  const length=16.786
  box(x,2.978,.12+length/2,.038,.051,length,white)
  for(let z=1.02;z<length;z+=1.52){
   box(x,2.855,z,.108,.238,.108,cream,0,'tube',0,x<30?.45:-.45)
   cylinder(x+(x<30?.05:-.05),2.74,z,.043,.016,0xffe1b3,4)
  }
 }
 solid(32.67,5.942,.432,.432,H,cream)
 // Clear sight from the double doors across the grass to the presentation bench.
 firePoint(27.59,16.715,Math.PI)
 for(let i=0;i<8;i++){
  box(32.489+i*.052,1.504,6.17,.029,2.964,.025,0xb3a99a)
  box(32.439,1.504,5.753+i*.052,.024,2.964,.029,0xb3a99a)
 }
 const graphic=new T.Shape()
 graphic.moveTo(-1.16,-1.37);graphic.lineTo(1.16,-1.37)
 graphic.lineTo(1.16,1.37);graphic.lineTo(.12,1.37);graphic.closePath()
 const mural=new T.Mesh(new T.ShapeGeometry(graphic),new T.MeshBasicMaterial({color:0xd6817a,side:T.DoubleSide}))
 mural.position.set(33.64,1.535,.143);mural.userData.ink=0xd6817a;building.add(mural)
 // Long dark table with mustard tub seats.
 const cx=29.36
 part('Mesa',()=>{
  block(cx,9.16,1.55,5.55,.848)
  box(cx,.792,9.16,1.546,.112,4.24,0x614a38,8,'edge')
  box(cx+.18,.8492,10.863,.186,.002,.077,0x302e29,0,'pad');
  for(const off of [-.055,0,.055])cylinder(cx+.18+off,.851,10.863,.015,.002,0x615e55,13);
  box(cx-.383,.850,11.38,.197,.002,.268,0xe9e3ce,0,'cube',.142)
  box(cx-.294,.853,11.4,.007,.006,.136,0x504b42,13,'pad',.19)
  prop('journalClosed',cx-.416,.85,8.48,.239,.21)
  prop('journal',cx+.288,.85,9.73,.328,-.13)
  for(const end of [-1,1]){
   cylinder(cx,.792,9.16+end*2.12,.773,.111,0x614a38,8)
   const z=9.16+end*3.13
   part('Silla',()=>{
    block(cx,z,.54,.51,.555)
    for(const a of [-1,1])for(const b of [-1,1])beam([cx+a*.211,.03,z+b*.21],[cx+a*.14,.45,z+b*.14],.016,black)
    box(cx,.485,z,.536,.145,.533,0xcaa04d,35,'cushion')
    box(cx,.731,z,.55,.47,.56,0xcc9c45,35,'softTub',end>0?0:Math.PI)
   })
  }
  for(const z of [7.36,10.96]){
   cylinder(cx,.41,z,.14,.733,black);cylinder(cx,.051,z,.49,.045,black)
  }
 })
 for(let i=0;i<6;i++)for(const s of [-1,1]){
  const x=cx+1.074*s,z=7.063+i*.837
  part('Silla',()=>{
   block(x,z,.553,.576,.555)
   for(const a of [-1,1])for(const b of [-1,1])beam([x+a*.219,.032,z+b*.209],[x+a*.143,.461,z+b*.142],.016,black)
   box(x,.485,z,.542,.139,.542,0xcaa04d,35,'cushion')
   box(x,.731,z,.55,.47,.56,0xcc9c45,35,'softTub',s*Math.PI/2)
  })
 }
 for(let i=0;i<3;i++){
  const z=7.46+i*1.7
  cylinder(cx,2.6,z,.011,.831,black)
  if(i===1)pendant(cx,z)
  else{
   lampClearance(cx,z,.35,1.99)
   cylinder(cx,2.087,z,.133,.186,0xffe2ae,4)
   for(let j=0;j<9;j++)box(cx+.151*Math.sin(j*.698),2.186,z+.151*Math.cos(j*.698),.197,.068,.384,i?0xd27b53:0xf2dfb8,9,'pad',j*.698,0,.44)
  }
 }
 couch(28.93,2.082,0,4);couch(26.21,3.664,Math.PI/2,3)
 couch(33.996,3.724,-Math.PI/2,3);couch(32.83,1.95,0,2)
 box(29.31,1.51,.174,7.59,2.93,.112,0x303137,9)
 box(29.31,2.05,.252,6.96,.833,.055,0x22262a,13)
 for(const dx of [-3,-2,-1,0,1,2,3])box(29.31+dx*.975,2.052,.286,.947,.768,.024,0x414348,19)
 for(const [x,z] of [[33.02,7.6],[31.36,10.25],[32.37,10.52],[31.35,11.52],[32.39,11.77]]){
  part('Silla',()=>{
   block(x,z,.53,.59)
   cylinder(x,.46,z,.293,.074,0x60574e)
   for(const a of [-1,1])for(const b of [-1,1])
    beam([x+.196*a,.42,z+.168*b],[x+.249*a,.032,z+.241*b],.014,steel)
   for(let i=-6;i<=6;i++){
    const a=i*.218
    beam([x-.14,.458,z],[x-.36*Math.cos(a),.839,z+.36*Math.sin(a)],.011,black)
    if(i<6)beam([x-.36*Math.cos(a),.839,z+.36*Math.sin(a)],[x-.36*Math.cos(a+.218),.839,z+.36*Math.sin(a+.218)],.017,black)
   }
  })
 }

 part('Mesa',()=>{
  prop('journal',28.43,.418,3.93,.317,.13)
  prop('bowl',29.38,.417,3.93,.294,-.34)
  block(28.95,3.93,1.66,.865,.415)
  box(28.95,.386,3.93,1.65,.057,.853,0x543e35,8)
  for(const x of [28.29,29.61])box(x,.191,3.93,.047,.38,.743,black)
 })
 // An open pinboard with original paper sketches.
 for(let j=0;j<3;j++){
  const y=.958+j*.504
  beam([25.441,y,6.4],[25.441,y,12.94],.008,0x51422e)
  for(let i=0;i<12;i++){
   if(rnd()<.23)continue
   const z=6.67+i*.521,u=y-.163+.064*rnd()
   const tilt=.22*rnd()-.11;
   box(25.457,u,z,.012,.365,.316,0xece7da,0,'cube',0,0,tilt);
   box(25.469,u,z,.304,.35,.002,white,39,'pin'+((i+3*j)%8),Math.PI/2,0,tilt);
   box(25.48,y-.006,z,.021,.047,.034,0x827a60,34,'pad')
   for(let m=0;m<7;m++)for(let q=0;q<5;q++)rnd();
  }
 }
 // Two continuous L-shaped tiers. Dark risers, hardwood caps and nosing.
 function tier(x,z,base,y){
  const right=34.87,end=16.84
  const depth=right-x,run=z-9.73
  const h=y-base-.048
  box(x+depth/2,base+h/2,9.73+run/2,depth,h,run,0x382e2b,8)
  box((30.39+right)/2,base+h/2,(z+end)/2,right-30.39,h,end-z,0x382e2b,8)
  box(x+depth/2-.012,y-.024,9.73+run/2,depth+.024,.048,run,0x845138,18)
  box((30.39+right)/2,y-.024,(z+end)/2,right-30.39,.048,end-z,0x845138,18)
  box(x-.026,y-.036,(9.73+z)/2,.016,.045,run,0x996340,8)
  box((30.39+x)/2,y-.036,z-.01,x-30.39,.045,.02,0x996340,8)
 }
 block(34.07,12.58,1.6,5.7,.44)
 block(32.63,16.135,4.48,1.41,.44)
 block(34.51,13.285,.72,7.11,.87)
 block(32.27,16.535,3.76,.61,.87)
 tier(33.27,15.43,0,.44)
 tier(34.15,16.23,.44,.87)
 textPanel('Just be you!',34.865,1.248,13.48,2.96,.565,-Math.PI/2,'transparent','#1e1b21')
 for(const z of [10.33,11.19,12.12]){
  box(33.72,.484,z,.645,.087,.68,0x514b49,9,'cushion')
  box(33.72,.45,z,.618,.024,.653,0x393533,9,'pad')
 }
 for(const z of [10.16,11.05,15.83]){
  box(34.55,1.095,z,.088,.45,.357,charcoal)
  box(34.5,1.095,z,.014,.37,.277,white)
  box(34.42,.888,z,.31,.036,.425,black)
 }
 box(34.53,.897,11.88,.283,.054,.4,black)
 box(34.54,1.01,11.88,.05,.22,.05,steel)
 ball(34.54,1.208,11.88,.206,.206,.065,0x292731,0)
 // Easel in the corner and a lectern facing the audience.
 part('Pizarra',()=>{
  block(32.14,15.02,.52,.67)
  for(const d of [-1,1])beam([31.94,.025,15.02+d*.31],[32.12,1.83,15.02+d*.2],.018,steel)
  beam([32.41,.025,15.02],[32.12,1.74,15.02],.018,steel)
  box(32.027,1.302,15.02,.044,1.054,.72,white,0,'cube',0,-.10)
  box(31.94,.78,15.02,.09,.028,.74,steel)
 })
 // Slim decorative firs along the return wall.
 for(const [x,h] of [[28.42,1.37],[29.1,1.92],[29.83,1.57]]){
  part('Maceta',()=>{
   block(x,16.56,.28,.28)
   cylinder(x,.038,16.56,.14,.026,black)
   cylinder(x,h/2,16.56,.016,h,0x72583e)
   for(let i=0;i<11;i++)for(let j=0;j<7;j++){
    const a=j*.898+2.4*i,r=h*(.098-.008*i)
    box(x+r*.68*Math.sin(a),h*(.45+.051*i),16.56+r*.68*Math.cos(a),r*.75,.065,r*1.78,i%2?0x21422d:0x2d5233,0,'leaf',a,0,.46)
   }
  })
 }
 part('Mueble',()=>{
  solid(26.57,12.48,.65,.52,1.041,0x413839,8)
  box(26.57,1.107,12.48,.794,.06,.65,oak,18,'cube',0,0,.19)
  beam([26.34,1.19,12.31],[26.4,1.55,12.31],.013,black)
  beam([26.4,1.55,12.31],[26.59,1.59,12.37],.02,black)
 })

}
function beam(a,b,r,color,material=10){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),mid=start.clone().lerp(end,.5);
 const delta=end.sub(start),height=delta.length();
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 const rot=new T.Euler().setFromQuaternion(q);
 box(mid.x,mid.y,mid.z,r*2,height,r*2,color,material,'tube',rot.y,rot.z,rot.x);
}
function lampClearance(x,z,radius,bottom){
 const item=[x,z,(radius+.11)**2,bottom-1.76];floors[level].lamps.push(item);if(scenery.owner)scenery.owner.lamps.push(item)
}
function pendant(x,z){return part('Lámpara',()=>buildPendant(x,z))}
function buildPendant(x,z){
 lampClearance(x,z,.24,1.96)
 cylinder(x,2.72,z,.012,.77,black);
 cylinder(x,2.354,z,.063,.125,black);
 cylinder(x,2.222,z,.071,.153,0xffce83,5);
 const rings=[[2.381,.064],[2.132,.237],[1.969,.121]];
 function point(i,j){
  const [h,r]=rings[j],t=i*Math.PI/4;
  return [x+r*Math.cos(t),h,z+r*Math.sin(t)];
 }
 for(let i=0;i<8;i++)for(let j=1;j<3;j++){
  beam(point(i,j-1),point(i,j),.008,0xc89962);
  beam(point(i,j),point(i+1,j),.008,0xbb8c5a);
 }
}
function shadeLamp(x,z){return part('Lámpara',()=>buildShadeLamp(x,z))}
function buildShadeLamp(x,z){
 lampClearance(x,z,.26,2)
 cylinder(x,2.614,z,.011,.84,black)
 cylinder(x,2.272,z,.069,.164,black)
 box(x,2.014,z,1,1,1,0x282925,13,'domeLamp')
 cylinder(x,2.015,z,.242,.010,0xffe6bc,4)
}
function diningRow(left,z,n){
 for(let j=0;j<n;j++){
  const x=left+.715+j*1.43
  shadeLamp(x,z)
  part('Mesa',()=>{
   block(x,z,1.424,.822,.812)
   box(x,.747,z,1.428,.066,.815,black)
   for(let k=0;k<4;k++)box(x,.792,z-.3+k*.2,1.397,.039,.199,[0xb69369,0xbba078,0xc0a37c,0xb1946e][(j+k)%4],18)
   if(j===2)prop('bowl',x+.27,.815,z+.045,.271,-.4);
   if(j===3)prop('journalClosed',x+.226,.815,z-.05,.203,.23);
   if(j===1||j===4){
    const u=x-.21,v=z-.13
    cylinder(u,.821,v,.073,.012,0xd3cfc4);box(u,.826,v,1,1,1,0xe1dfd1,13,'mug',.37*j);cylinder(u,.911,v,.034,.002,0x58422e,13)
    box(x+.27,.818,z+.17,.13,.008,.088,0xd6c6af,9,'pad',.21)
   }
   for(const d of [-1,1])for(const a of [-1,1]){
    box(x+.66*a,.371,z+.358*d,.04,.73,.04,black)
    const X=x+.351*a,Z=z+d*(.696+rnd()*.078)
    part('Silla',()=>{
     block(X,Z,.429,.442,.50)
     box(X,.467,Z,.43,.059,.42,0x41403c,13,'seatPan',d>0?0:Math.PI);
     box(X,.65,Z+.17*d,.445,.40,.067,0x444441,13,'diningBack',d>0?0:Math.PI,0,d*.12);
     for(const a of [-1,1])for(const k of [-1,1])
       beam([X+a*.211,.019,Z+k*.211],[X+a*.152,.453,Z+k*.145],.014,0x3f403e,13);
     for(const a of [-1,1])beam([X+a*.159,.446,Z+.108*d],[X+a*.155,.565,Z+.18*d],.010,0x50514a,13);
    })
   }
  })
 }
}
function wallLettering(text,x,y,z,w,h){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w)
 const g=canvas.getContext('2d'),lines=text.split('|'),row=canvas.height/lines.length
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#51463b'
 for(let i=0;i<lines.length;i++){
  g.font='900 '+Math.floor(row*.92)+'px Georgia, serif'
  g.fillText(lines[i],512,row*(i+.54),1000)
 }
 g.globalCompositeOperation='destination-out'
 let seed=127
 for(let i=0;i<5800;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const u=seed%1024
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const v=seed%canvas.height
  g.fillRect(u,v,1+seed%5,1+(seed>>>8)%5)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,alphaTest:.12}))
 m.position.set(x,y,z);building.add(m)
 m.userData.ink=0xffffff
 if(scenery.owner){m.breakable=scenery.owner;scenery.owner.extras.push(m)}
}
function canteen(){
 box(21,.009,19.75,13.83,.017,5.34,0x887f73,21)
 box(21,3.041,19.75,13.86,.1,5.34,0x232225)
 box(21,1.536,22.394,13.827,2.93,.05,0xc6b7a5,20)
 box(27.888,1.519,18.117,.054,2.962,2.043,0xdfd4c3,20)
 box(27.888,1.519,21.502,.054,2.962,1.833,0xdfd4c3,20)
 for(const x of [19.44,23.16,26.61])highWindow(x,2.217,22.345,2.178)
 // Stencilled lettering on the original brick wall.
 part('Revestimiento',()=>wallLettering('THE|DAS-NANO|BAR',20.5,2.11,17.158,3.15,1.18))
 part('Revestimiento',()=>wallLettering('STAY HUNGRY,|STAY FOOLISH',25.18,2.15,17.158,2.7,.75))
 // Print and limewash confined to the long dining wall and billiard return.
 for(const [x,w] of [[15.243,2.2],[22.87,9.98]]){
  for(let j=0,n=Math.ceil(w/1.5);j<n;j++)part('Revestimiento',()=>{const u=x-w/2+(j+.5)*w/n;box(u,1.457,17.114,w/n,2.882,.051,0xd1c4af,20);box(u,.086,17.158,w/n,.127,.044,white)})
 }
 box(21.03,.099,22.349,13.762,.145,.046,white)
 box(19.43,2.718,22.226,.557,.206,.042,0x174c36)
 textPanel('SALIDA',19.43,2.718,22.198,.546,.186,Math.PI,'#135039')
 box(21.306,2.846,22.161,12.589,.173,.244,black)
 for(const x of [18.57,22.15,25.72])cylinder(x,2.625,22.219,.074,.456,black)
 // Reflective ceramic backsplash with outlet plates.
 for(const z of [18.53,20.29,21.09]){
  box(14.148,1.39,z,.037,.086,.186,white)
  for(const d of [-.04,.04])box(14.169,1.39,z+d,.009,.052,.054,0xbeb9ac)
 }
 // The countertop spans are split around two open, recessed bowls.
 for(const z of [19.18,19.82]){
  const x=14.594
  box(x,.952,z,1,1,1,0x939a9b,34,'sinkFlange');
  box(x,.865,z,.434,.166,.484,0x969da0,34,'basin');
  cylinder(x,.788,z,.042,.007,0x333735);
  cylinder(x,.793,z,.038,.006,0xa0a5a2,34);cylinder(x,.797,z,.014,.006,0x757874,34);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;box(x+Math.sin(a)*.026,.797,z+Math.cos(a)*.026,.004,.002,.013,0x2a3031,0,'pad',a)
  }
 }
 cylinder(14.38,.955,19.58,.043,.023,0xb2b4ad,34);
 cylinder(14.38,1.011,19.58,.028,.104,0x9ba1a0,34);
 box(14.38,1.053,19.58,1,1,1,0xaeb6b4,34,'spout');
 cylinder(14.621,1.265,19.58,.020,.023,0xb7bbb8,34);cylinder(14.621,1.253,19.58,.014,.002,0x555853);
 beam([14.38,1.036,19.605],[14.38,1.064,19.652],.019,0x9b9e99,34)
 beam([14.38,1.063,19.648],[14.382,1.133,19.673],.009,0xb2b5b1,34)
 // Integral draining board with raised ribs tapering towards the basin.
 box(14.594,.948,18.644,.493,.014,.506,0x9ba1a0,34,'pad')
 for(let i=-3;i<=3;i++)box(14.594+i*.051,.957,18.655,.014,.009,.357-.011*Math.abs(i),0xa9aea8,34,'pad')
 box(14.65,.959,19.445,.081,.017,.051,0x959b53,35,'pad',.19)
 box(14.65,.970,19.445,.079,.006,.049,0x65774c,35,'pad',.19)
 prop('kettle',14.592,.947,20.56,.31,-.26)
 prop('bowl',14.601,.945,21.03,.236,.74)
 // Exposed black ductwork, cable trays and ceiling cassettes.
 for(const z of [18.16,20.78,21.4]){
  box(21,2.843,z,13.827,.257,.441,0x373438)
  for(let j=0;j<11;j++)box(14.6+1.263*j,2.842,z,.022,.278,.455,0x504d49)
 }
 for(let i=0;i<5;i++)beam([14.11,2.741,19.246+.067*i],[27.9,2.741,19.246+.067*i],.023,i===3?0x643426:black)
 for(const x of [16.3,21.54,25.88]){
  box(x,2.863,19.859,1.132,.19,1.128,0xaaa59a)
  box(x,2.755,19.859,.931,.053,.944,black)
  box(x,2.716,19.859,.835,.039,.828,0xbdb5aa)
  for(let j=0;j<13;j++)box(x,2.691,19.56+.05*j,.684,.016,.022,0x625f58)
 }
 // Stainless lower units and continuous oak wall cabinets.
 part('Mueble',()=>{
  // Preserve the original cabinet collision rectangle. Only its hidden top geometry is cut back.
  block(14.527,19.759,.86,5.21)
  box(14.527,.379,19.759,.86,.758,5.21,0x85837e,10)
  for(const x of [14.196,14.887])box(x,.825,19.759,.136,.136,5.21,0x85837e,10)
 })
 for(const [a,b] of [[17.145,18.922],[19.438,19.562],[20.078,22.375]])box(14.55,.914,(a+b)/2,.902,.061,b-a,0x565552,42,'edge');
 for(const [x,w] of [[14.229,.26],[14.902,.192]])box(x,.914,19.50,w,.061,1.156,0x565552,42,'edge');
 box(15.001,.914,19.76,.009,.05,5.23,0x5d5a55,0,'edge');
 for(let i=0;i<7;i++){
  const z=17.58+i*.725
  box(14.353,2.159,z,.5,.842,.714,0xb98756,18)
  box(14.625,2.088,z+.266,.034,.311,.018,steel,10)
  box(14.496,1.728,z,.158,.016,.726,0xffefce,4)
  for(let k=0;k<3;k++){
   box(14.975,.225+.256*k,z,.046,.248,.712,0x85827d,10)
   box(15.029,.299+.256*k,z,.038,.019,.423,steel,10)
  }
 }
 for(let j=0;j<10;j++)box(14.11,.982+.078*j,19.83,.04,.074,5.1,0xc1b5a2)

 for(const z of [17.686,21.882]){
  part('Mueble',()=>{
   solid(14.59,z,.974,.907,2.222,0x787674,10)
   box(15.086,1.48,z,.035,.875,.804,black,0,'pad')
   box(15.108,1.443,z,.009,.56,.675,0x242d32,19,'pad')
   box(15.115,1.46,z,.033,.04,.825,steel,10,'pad')
   box(15.121,.778,z,.041,.037,.72,steel,10,'pad')
   box(15.112,1.872,z,.019,.106,.765,0x515459,10,'pad')
   box(15.128,1.87,z,.009,.048,.134,0x294447,19,'pad')
   for(const a of [-1,1])box(15.129,1.87,z+a*.28,.028,.071,.071,steel,10,'tube',0,0,Math.PI/2)
  })
 }
 // Amber detergent pump with a translucent-looking fill line, label and raised nozzle.
 for(const [z,tint] of [[18.38,0x596a57],[20.15,0x87602f]]){
  const u=14.32;
  box(u,1.041,z,.079,.182,.062,tint,13,'cushion');
  box(u+.041,1.042,z,.002,.070,.047,0xe5dfc5,0,'pad')
  for(let i=0;i<3;i++)box(u+.043,1.053-.009*i,z,.001,.002,.025-i*.003,0x635b46);
  cylinder(u,1.139,z,.023,.024,0x454947,13);cylinder(u,1.168,z,.009,.04,steel,34);
  box(u+.019,1.189,z,.059,.009,.022,0x353936,13,'pad')
 }
 // Coffee island, shelves and potted herbs.
 part('Mostrador',()=>{
  block(16.88,21.254,.785,2.161)
  box(16.88,1.037,21.254,.832,.092,2.178,white)
  box(16.88,.078,21.254,.822,.127,2.17,white)
  // Stacked timber crates. Alternate upright books and flat piles.
  const spines=[0x333737,0x8b4025,0xe0ca99,0x446063,0xb4a87a,0x304533]
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
   const z=20.47+i*.525,y=j?.578:.142
   for(let k=0;k<5;k++)box(16.889,y+.21,z+(k-2)*.098,.02,.42,.091,0x735236,8)
   for(let k=0;k<5;k++){
    const c=spines[(2*i+j+k)%6],h=.232+.032*((i+3*k+j)%5)
    if((i+j)%3===0)box(17.093,y+.025+k*.053,z+.023*Math.sin(k),.247,.048,.329,c)
    else{
     const v=z-.183+k*.063
     box(17.08,y+h/2,v,.238,h,.058,c)
     box(17.201,y+h-.057,v,.006,.011,.05,0xdfcc9f)
    }
   }
  }
  for(const z of [20.799,21.843])for(let i=0;i<13;i++){
   ball(17.31+.027*Math.sin(i),1.143-i*.051,z+.063*Math.cos(i*3),.061,.126,.045,i%2?0x364825:0x628139,i*.87)
  }
  for(const y of [.095,.553])box(16.88,y,21.254,.747,.048,2.121,oak,18)
  for(let i=0;i<=4;i++)box(16.88,.52,20.206+i*.525,.739,.979,.041,0x684c35,8)
  for(let i=0;i<9;i++){
   const z=20.344+i*.228;
   if(i%2===0)prop('aloe',17.09,1.083,z,.205+.013*(i%3),i*1.71);
   for(let j=0;j<60;j++)rnd(); // old 12 leaves each consumed 5 draws, including ball rotation.
  }
  for(const z of [20.394,20.972,21.55,22.128])pendant(16.82,z)
  for(const z of [20.51,21.23,21.95]){
   box(16.706,1.421,z,.381,.667,.556,0x222021,9,'pad')
   box(16.495,1.407,z,.038,.318,.412,steel,10)
   cylinder(16.422,1.168,z,.059,.149,white)
  }
 })
 diningRow(17.92,21.22,6)
 diningRow(18.25,18.309,6)
 // Service trolley near the ovens.
 part('Mueble',()=>{
  block(15.864,17.893,.63,.702)
  for(const side of [-1,1]){
   cylinder(15.864+.289*side,.537,17.893,.017,.953,steel)
   for(const a of [-1,1])ball(15.864+.29*side,.089,17.893+.262*a,.11,.157,.147,black)
  }
  box(15.864,.521,17.893,.571,.758,.627,0x285186,9,'pad')
  box(15.864,.914,17.893,.604,.113,.669,black)
  box(15.864,1.01,17.893,.535,.144,.445,0x376887)
  beam([15.89,.975,17.856],[16.18,2.01,17.688],.016,oak)
  // Trolley handles, caster forks and the blue collection bin.
  for(const dx of [-.277,.277]){
   beam([15.864+dx,.962,17.578],[15.864+dx,1.167,17.412],.018,steel)
   beam([15.864+dx,.203,17.563],[15.864+dx,.203,18.212],.022,steel)
  }
  beam([15.587,1.167,17.412],[16.141,1.167,17.412],.026,black)
 })
 part('Mueble',()=>{
  solid(15.365,17.488,.414,.498,.791,0x1d4377)
  box(15.365,.877,17.488,.459,.19,.557,0x255589,9,'pad')
  box(15.589,.868,17.488,.019,.083,.32,black)
 })
 // Bean-to-cup machine to the right as you enter the pool room.
 part('Mostrador',()=>{solid(27.54,21.32,.68,1.421,.878,oak,18)
 box(27.54,.91,21.32,.72,.066,1.45,black)
 box(27.54,1.29,21.06,.53,.704,.686,0x94897c,10,'pad')
 box(27.269,1.337,21.06,.018,.438,.584,black)
 box(27.254,1.49,21.06,.022,.097,.241,0x385065,13)
 box(27.194,1.324,21.06,.144,.091,.169,steel,10)
 box(27.197,1.011,21.06,.174,.025,.291,black)
 cylinder(27.19,1.084,21.06,.049,.112,white)
 })
}
function billiards(){
 box(31.5,.01,19.75,6.84,.018,5.334,0x7a858b,9)
 box(31.5,3.049,19.75,6.84,.083,5.33,0x212124)
 for(const z of [17.11,22.39])box(31.5,1.528,z,6.843,2.997,.042,0x878789,16)
 box(34.892,1.52,19.75,.05,2.979,5.315,0x737678)
 for(const z of [19.091,20.433]){
  cylinder(31.94,2.988,z,.116,.06,0x151519)
  beam([31.94,3.003,z],[34.832,3.003,z],.014,black)
 }
 for(const z of [17.618,21.879]){
  solid(33.96,z,.621,.571,.456,0x2d2929)
  cylinder(33.96,.527,z,.067,.137,white)
 }
 cylinder(34.423,.04,21.336,.229,.053,black)
 beam([34.423,.047,21.336],[34.423,1.58,21.336],.019,black)
 beam([34.423,1.58,21.336],[34.12,1.808,21.16],.018,black)
 box(34.12,1.748,21.16,.238,.218,.221,0x285f56,0,'tube',0,-.52)
 box(28.135,1.279,18.925,.063,.382,.206,black)
 box(28.171,1.315,18.925,.012,.191,.144,0x48677a)
 highWindow(31.187,2.245,22.341,2.61)
 couch(29.49,21.927,Math.PI,2,true)
 couch(29.49,17.586,0,2,true)
 const x=31.94,z=19.762
 for(const s of [-1,1])shadeLamp(x,z+s*.671)
 part('Mesa',()=>{
  block(x,z,1.512,2.76,.82)
  for(const s of [-1,1])for(const t of [-1,1])cylinder(x+s*.499,.347,z+t*1.068,.109,.684,0x201c1b)
  box(x,.621,z,1.485,.312,2.726,0x282220,8)
  box(x,.811,z,1,1,1,0x276d63,36,'poolBed')
  for(const s of [-1,1]){
   for(const t of [-1,1]){
    box(x+s*.72,.787,z+t*.664,.132,.115,1.171,0x49332b,8,'edge');
    box(x+s*.666,.815,z+t*.666,.073,.060,1.162,0x366b5a,36,'cushion');
   }
   box(x,.787,z+s*1.328,1.237,.114,.131,0x49332b,8,'edge');
   box(x,.815,z+s*1.283,1.192,.06,.062,0x366b5a,36,'cushion')
   for(const t of [-1,0,1]){
    const xx=x+s*.689,zz=z+t*1.306;
    box(xx,.825,zz,1,1,1,0x343632,34,'poolPocket');
    cylinder(xx,.725,zz,.049,.008,0x141819)
   }
   for(let t=-3;t<=3;t++)if(t)box(x+s*.731,.847,z+t*.320,.014,.005,.023,0xcac8b8,0,'cube',Math.PI/4)
   for(let t=-1;t<=1;t++)box(x+t*.316,.847,z+s*1.34,.016,.005,.022,0xcac8b8,0,'cube',Math.PI/4)
  }
  // 57.15 mm balls contact the felt. A single UV-labelled mesh contains all 15 ball surfaces.
  box(x,.83958,z-.595,1,1,1,0xffffff,33,'racked')
  box(x+.206,.83958,z+.595,.05715,.05715,.05715,0xe6e1d4,13,'orb')
  const tri=[[x,.831,z-.664],[x-.157,.831,z-.345],[x+.157,.831,z-.345]]
  for(let i=0;i<3;i++)beam(tri[i],tri[(i+1)%3],.008,0x74513b,8)
  box(x+.73,.860,z+.29,.027,.026,.027,0x38677a,9,'pad')
 })
 for(let j=0;j<4;j++)beam([34.65,.026,19.28+j*.156],[34.756,1.562,19.28+j*.159],.014,oak)
 for(const y of [.24,1.27])box(34.759,y,19.52,.173,.072,.804,0x473226,8)
}

function lounge(){
 // Opposite the flight, a reading corner and an informal meeting table.
 const ivory=0xe6dfce
 part('Sofá',()=>{
  solid(21.21,18.55,.8,2.42,.35,ivory)
  box(21.22,.434,18.55,.84,.177,2.44,ivory,9,'pad')
  box(21.585,.69,18.55,.19,.627,2.48,ivory,9,'pad')
  for(const z of [17.39,19.71])box(21.18,.58,z,.915,.455,.176,ivory,9,'pad')
 })
 table(18.21,20.82,2.66,1.05)
 for(const x of [17.48,18.94])for(const dir of [-1,1]){
  const z=20.82+dir*.803
  part('Silla',()=>{
   block(x,z,.45,.49,.503)
   for(const a of [-1,1])for(const b of [-1,1])beam([x+.215*a,.01,z+.213*b],[x+.117*a,.437,z+.086*b],.019,oak)
   box(x,.46,z,.48,.087,.461,white,0,'pad')
   box(x,.665,z+dir*.2,.481,.443,.079,white,0,'pad',0,0,dir*.18)
  })
 }
 const x=15.016,z=18.254
 part('Estantería',()=>{
  block(x,z,.35,.934)
  for(const dz of [-.45,0,.45])box(x,.935,z+dz,.35,1.87,.03,white)
  for(let i=0;i<=4;i++){
   box(x,.047+.449*i,z,.35,.037,.927,white)
   if(i===4)break
   for(let j=0;j<10;j++){
    const h=.192+.169*rnd()
    box(x,.071+i*.449+h/2,z-.382+j*.073+(j>4?.066:0),.265,h,.059,[0x783832,white,0x273948,0x908465,black][(i+j)%5])
   }
  }
 })
 solid(15.03,20.56,.44,2.02,.29,white)
 part('Lámpara',()=>{
  cylinder(15.29,1.537,19.274,.156,.31,charcoal)
  cylinder(15.29,.71,19.274,.022,1.42,black)
  cylinder(15.29,.019,19.274,.163,.033,black)
  cylinder(15.29,1.385,19.274,.132,.007,0xd5c2a0)
 })
 // Pale oak braces under the two moulded visitor seats.
 for(const x of [17.48,18.94])for(const side of [-1,1]){
  const z=20.82+.803*side
  for(const dx of [-1,1])beam([x+dx*.181,.079,z-.171],[x-dx*.117,.369,z+.123],.006,black)
 }
 box(21.891,2.14,20.72,.092,.183,.16,0xae2427)
 box(21.832,2.14,20.72,.035,.086,.093,white)
 box(21.81,1.551,21.07,.154,3.09,.625,0x90897f)
 part('Maceta',()=>{block(21.32,20.49,.516,.516);cylinder(21.32,.236,20.49,.258,.472,0x28282a)
 for(let i=0;i<18;i++){
  const a=i*2.39,y=1.18+.032*i
  beam([21.31,.45,20.49],[21.31+.32*Math.sin(a),y,20.49+.32*Math.cos(a)],.011,0x455235)
  box(21.31+.32*Math.sin(a),y,20.49+.32*Math.cos(a),.13,.37,.076,i%2?0x3c5637:0x34472d,0,'leaf',a,.86)
 }
 })
 box(15.257,.196,20.56,.024,.159,1.933,0x4c4947)
 for(const z of [19.694,20.514,21.496])box(15.274,.183,z,.031,.227,.03,white)
 for(let i=0;i<4;i++)box(15.08,.31+i*.041,20.11,.253,.04,.35,[oak,white,charcoal,white][i])

 firePoint(19.64,11.59,0,false)

}
function roller(...args){return part('Estor',()=>buildRoller(...args))}
function buildRoller(x,z,w,vertical=false,h=1.47){
 box(x,2.54-h/2,z,vertical?.037:w,h,vertical?w:.037,0x222327,9)
 box(x,2.54-h,z,vertical?.049:w,.029,vertical?w:.049,black)
}
function softRoom(cx,z){
 part('Mesa',()=>{
  for(const x of [cx-.26,cx+.26])beam([cx,.737,z],[x,.035,z],.021,oak)
  block(cx,z,.94,.94,.774)
  cylinder(cx,.747,z,.559,.054,white)
  cylinder(cx,.36,z,.055,.72,black);cylinder(cx,.026,z,.315,.041,black)
 })
 for(const d of [-1,1]){
  const x=cx+d*.735
  part('Silla',()=>{
   block(x,z,.461,.504,.53)
   for(const a of [-1,1])for(const b of [-1,1])
    beam([x+.21*a,.015,z+.207*b],[x+.16*a,.459,z+.147*b],.014,black)
   box(x,.47,z,.513,.122,.528,0x514e49,9,'pad')
   box(x+.235*d,.688,z,.116,.441,.529,0x514e49,9,'pad')
  })
 }
 lampClearance(cx,z,.25,2.08)
 cylinder(cx,2.661,z,.012,.876,black)
 for(let k=0;k<23;k++)cylinder(cx,2.379-k*.013,z,.034+.000436*k*k,.014,0xd4c29d)

 cylinder(cx,2.093,z,.202,.014,0xffefba,4)
}

function upper(){
 slab(-.08,.16,0xe5e1db,1);
 box(17.5,H+.05,11.25,35,.1,22.5,0xd8d8d3,2);
 X(0,0,35,[],'window');X(22.5,0,6.07,[],'window');X(22.5,6.07,35,[],'window');
 Z(0,0,16.43,[],'window');Z(0,16.43,22.5,[],'window');Z(35,0,22.5,[],'window');
 core();lights();
 function rug(l,t,r,b){box((l+r)/2,.002,(t+b)/2,r-l,.004,b-t,0x575a61,3)}
 rug(0,17.15,14.7,22.5);rug(17.45,0,22,4.62);rug(22,6.63,30,14.85);
 // Two work areas, connected through the central lobby.
 Z(13.4,7.5,15.78,[],'taupe')
 Z(17.45,0,7.5,[[6.03,'OESTE',1.47]],'taupe')
 X(7.5,13.4,17.45)
 X(13.34,13.4,17.45,[],'dark')
 Z(15.425,13.34,15.78,[],'dark')
 X(15.78,13.4,17.45,[[14.41,'WC',1.04],[16.44,'WC',1.04]],'dark')
 Z(17.45,7.5,11.85,[],'taupe')
 Z(17.45,12.97,15.78,[],'taupe')
 box(17.45,2.69,12.41,.14,.82,1.12,0x99938a)
 for(const z of [11.85,12.97])box(17.45,1.15,z,.16,2.3,.062,white)
 box(17.45,2.283,12.41,.16,.067,1.19,white)
 serverDoor=new T.Group()
 serverDoor.rotation.y=-Math.PI/2
 serverDoor.position.set(17.555,0,12.41)
 building.add(serverDoor)
 function trim(x,y,z,w,h,d,c){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}))
   m.position.set(x,y,z);serverDoor.add(m)
  }
  trim(0,1.13,0,1.082,2.25,.04,0xd4cfc5)
  trim(-.38,1.027,-.058,.039,.127,.072,steel)
  trim(-.325,1.061,-.102,.157,.028,.023,black)
  trim(0,1.655,-.024,.34,.516,.006,white)
  trim(0,1.807,-.03,.319,.164,.007,0x265880)
  trim(0,1.663,-.03,.319,.102,.007,0x628499)
  for(let i=0;i<6;i++)trim(0,1.57-i*.023,-.03,.24,.007,.006,grey)
 textPanel('SERVIDORES',17.531,2.45,12.41,.84,.16,Math.PI/2)
 room('Servidores',13.4,7.5,17.45,13.34)
 room('Aseos',13.4,13.34,17.45,15.78)
 room('Sala oeste',0,0,13.4,17.15);room('Sala oeste',13.4,0,17.45,7.5)
 room('Pasillo oeste',17.45,4.62,19.2,11.5)
 for(const z of [8.44,10.73]){
  box(18.32,3.08,z,.59,.025,.59,steel)
  box(18.32,3.06,z,.55,.02,.55,0xfffcf4,4)
 }
 for(let j=0;j<6;j++){
  const cx=14.07+(j%3)*.94,cz=j<3?8.23:10.7
  part('Servidor',()=>{
   solid(cx,cz,.88,1.03,2.18,black);
   for(let n=0;n<16;n++){
    box(cx,.19+n*.12,cz+.53,.8,.103,.055,0x33383e);
    box(cx-.1,.19+n*.12,cz+.565,.52,.046,.016,black);
    for(let k=0;k<3;k++)box(cx+.18+k*.047,.19+n*.12,cz+.566,.018,.014,.012,rnd()<.87?0x7affa1:0xffb746,5);
   }
  })
 }
 for(const cx of [14.41,16.44]){
  part('Mueble',()=>{
   cylinder(cx,.24,14.01,.305,.46,white)
   box(cx,.57,13.58,.61,.74,.27,white)
   block(cx,13.93,.65,1)
  })
  const side=cx<15.45?-1:1,sx=cx+side*.69
  box(cx,.009,14.56,1.87,.012,2.28,0x403f3e,12)
  part('Mueble',()=>{
   block(sx,15.09,.45,.75)
   box(sx,.767,15.09,.45,.15,.75,white)
   box(sx,.845,15.09,.32,.012,.59,0x969694)
   cylinder(sx+.15*side,.988,15.09,.031,.29,steel,10)
   box(sx+.08*side,1.122,15.09,.18,.032,.052,steel,10)
   box(sx+.21*side,1.69,15.09,.035,1.17,.77,0x515353,19)
  })
 }
 Z(22,0,6.63,[[5.57,'ESTE',1.54]],'glass');
 X(4.62,17.45,22,[[20.27,'REUNIÓN',1.37]],'glass');
 meeting(19.75,2.28,2.78,3);
 wallTV(17.57,1.58,2.42,2.32,1.28,Math.PI/2);
 plant(21.27,.77);room('Reunión',17.45,0,22,4.62);
 const cuts=[0,3.32,6.07,10.53,14.7],titles=['RR. HH.','Reunión','Despacho','Contabilidad'];
 const holes=[];
 for(let j=0;j<4;j++){
  const l=cuts[j],r=cuts[j+1],cx=(l+r)/2;
  holes.push([cx,titles[j].toUpperCase(),1.18]);
  // Accounting opens only onto the corridor, never into the lounge.
  Z(r,17.15,22.5,[],j===3?'taupe':'wall')
  room(titles[j],l,17.15,r,22.5)
  if(j===1)meeting(cx-.15,19.92,1.57,2);
  else{desk(cx,20.1,1);plant(l+.48,21.91);solid(r-.32,21.13,.43,1.91,1.33,white)}
 }
 X(17.15,0,14.7,holes,'taupe');
 Z(22,14.85,22.5,[[16.17,'',1.54]],'taupe');
 for(const x of [23,25.8,28.6]){
  cylinder(x,3.049,15.696,.074,.036,white)
  cylinder(x,3.025,15.696,.052,.016,0xfff9dd,4)
 }
 box(21.894,1.46,17.204,.084,.191,.128,white)
 box(21.849,1.474,17.204,.012,.053,.089,black)
 box(21.907,1.059,17.177,.04,.095,.201,white)

 Z(22,6.63,7.5,[],'dark');Z(22,13.32,14.85,[],'dark');Z(30,6.63,14.85,[[10.87,'REUNIÓN']],'glass');
 X(6.63,22,30,[[23.07,'A'],[25.72,'B'],[28.36,'C']],'glass');
 X(9.31,22,30);X(11.99,22,30);
 X(14.85,22,30,[[25.04,'D'],[26.96,'E']],'glass');
 for(let j=0;j<3;j++){
  const l=22+j*8/3;if(j)Z(l,6.63,9.31);
  room('Cabina '+'ABC'[j],l,6.63,l+8/3,9.31);
  softRoom(l+1.51,8.04);
 }
 Z(26,11.99,14.85);
 for(let j=0;j<2;j++){
  softRoom(23.8+j*4.15,13.42);
  room('Reunión '+'DE'[j],22+j*4,11.99,26+j*4,14.85);
 }
 room('Reuniones',22,9.31,30,11.99);
 meeting(25.64,10.65,4.83,5,true);wallTV(22.12,1.52,10.65,1.94,1.08,Math.PI/2);
 room('Sala este',22,0,35,22.5);room('Distribuidor',0,0,35,22.5);
 // Longitudinal benches. Single-sided desks leave a cross aisle at the meeting door.
 function bench(cx,cz,n,sides=[-1,1]){
  quarterTurn=true
  for(let j=0;j<n;j++)for(const side of sides)desk(-cz+(j-(n-1)/2)*1.56,cx+.39*side,side)
  quarterTurn=false
  box(cx,1.046,cz,.04,.51,n*1.56-.04,0xd1c7ac,9)
  box(cx,1.31,cz,.044,.018,n*1.56-.04,steel,10)
 }
 for(const x of [2.2,6.65,11.1])bench(x,2.92,3)
 for(const x of [2.1,6.25,10.4])bench(x,10.9,4)
 for(const x of [23.69,26.79,29.89,32.99]){
  bench(x,2.91,3)
  bench(x,19.46,3)
 }
 for(const z of [8.44,13.3]){
  bench(31.05,z,2,[1])
  bench(34.56,z,2,[-1])
 }
 for(const [cx,cz] of [[.62,.68],[9.36,6.89],[14.16,6.98],[30.56,14.32],[34.34,.5],[34.4,21.99]])plant(cx,cz)
 lounge()
 for(const [x,z] of [[6.94,16.784],[12.9,15.32]]){
  solid(x,z,.619,.449,.771,white)
  box(x,.88,z,.514,.194,.345,0x242528,9,'pad')
  box(x,.987,z,.404,.055,.271,0x333333)
  box(x,1.022,z,.286,.014,.206,white)
 }
 for(const [x,z] of [[5.85,11.21],[2.42,8.05]]){
  for(let i=0;i<6;i++)box(x+(i%3)*.075,.787+.006*i,z+.044*Math.sin(i),.124,.033,.268,i%2?0xbb4327:0x9d3218,9,'pad',.13*i)
 }
 for(const z of [2.24,6.14,12.55,15.16])roller(.21,z,2.35,true)
 for(const x of [2.49,6.22,9.98,24.02,27.85,32.22])roller(x,.223,3.12,false,x===27.85?.65:1.44)
 for(const z of [3.02,8.33,15.88,19.47])roller(34.79,z,3.1,true)
 for(const x of [24.34,27.62,32.44])roller(x,22.28,3.12)
 firePoint(7.62,16.95,Math.PI)
 for(const [x,z] of [[6.22,13.54],[6.22,8.76],[23.51,17.17],[30.63,17.14],[16.03,17.39]]){
  box(x,.009,z,.296,.016,.267,steel,10)
  box(x,.018,z,.264,.004,.238,0x87827c)
 }
 for(const [x,z] of [[8.84,4.69],[8.46,13.99],[31.5,16.48]]){
  solid(x,z,.398,.398,H,0xc1bdb4,12)
 }
}
function floorCode(i){return i===-1?'−1':'0'+i}
function setLevel(i){level=i;walls=floors[i].walls;rooms=floors[i].rooms}
floors.onStairs=(x,z,l)=>x>14&&x<22&&z>7.5&&(l===1?x>19.2&&z<13.32:z<12)&&!(l===0&&x>=16.48&&x<=19.52&&z>=9.08)
function onStairs(){return floors.onStairs(x,z,level)}
function nearStairDoors(){return x>13&&x<23&&z>=12&&z<16}
// The upstairs enclosure is visible through the open entrance to the flight.
function showStorey(i){
 if(passenger)return false
 if(i===level)return true
 if(floors.holes.some(h=>i===h.l||i===h.l-1))return true
 if(Math.abs(i-level)!==1)return false
 if(level===0&&i===1&&x>=16.4&&x<=19.6&&z>=9&&z<=12)return true
 if(onStairs()||nearStairDoors()||level===1&&z>=11.5&&x>14&&x<22)return true
 return i>=0&&level>=0&&z>=12&&z<=22.5&&x>13&&x<22
}
function elevation(){
 if(level===0&&street(x,z))return x<0?-.175:z>26.7?-.13:-.019
 if(!onStairs())return level*rise;
 return floors.stairHeight(x,z,level);
}
// Foot height above the current floor. Stair height is continuous across storeys.
let feet=0,vy=0,grounded=true
function resetJump(){feet=vy=0;grounded=true}
function jump(){
 if(!game.active||exploring||passenger||inCar()||inThreshold()||editor.open||!grounded||survival&&(horde.intro||horde.over))return
 vy=6.75;grounded=false
}
function overlaps(w,u,v,r){
 const dx=Math.max(w[0]-u,0,u-w[1]),dz=Math.max(w[2]-v,0,v-w[3])
 return dx*dx+dz*dz<r*r
}
function headroom(u,v){
 for(const [a,b,r2,h] of floors[level].lamps)if((u-a)**2+(v-b)**2<r2)return h
 if(floors.onStairs(u,v,level)||u>19&&u<22&&v>11.8&&v<15.4||level===1&&Math.abs(u-17.45)<.25&&Math.abs(v-12.41)<.67)return .42
 for(const [l,r,t,b] of floors[level].lintels)if(u>l&&u<r&&v>t&&v<b)return .47
 return 1.18
}
function walk(dx,dz){
 if(level===1&&serverGap<.83&&Math.abs(x+dx-17.555)<.25&&Math.abs(z-12.41)<.68)dx=0
 if(level===0&&z>12&&z<13.34&&openAngle<1.28&&Math.abs(x+dx-stairDoorX)<.27)dx=0
 const u=x+dx
 if(dx&&free(u,z)){
  const crossing=z>7.5&&z<9.1&&(x<seam)!==(u<seam)&&onStairs()
  if(!crossing)x=u
  else{
   const next=level+Math.sign(dx)
   // Crossing at the inside corner must clear the wall on BOTH floors.
   if(floors[next]&&floors.onStairs(u,z,next)&&!blocked(u,z,floors[next].walls)){
    setLevel(next);x=u
   }
  }
 }
 if(dz&&free(x,z+dz))z+=dz
}
function movePlayer(dx,dz,dt){
 const n=Math.max(1,Math.ceil(dt*90)),h=dt/n
 for(let i=0;i<n;i++){
  walk(dx/n,dz/n)
  let support=0
  if(!onStairs())for(const w of floors[level].supports)
   if(w.top>support&&overlaps(w,x,z,.19))support=w.top
  feet+=vy*h-10*h*h;vy-=20*h
  if(feet<=0&&support===0&&floors.holeAt(level,x,z,-.19)){
   setLevel(level-1);feet+=rise
  }
  const limit=feet>1.3?Infinity:headroom(x,z)
  if(feet>=limit){feet=limit;vy=Math.min(0,vy)}
  grounded=feet<=support&&vy<=0
  if(grounded){feet=support;vy=0}
 }
}
// A single car serves three independent landing doors. Heights are in metres.
const lift=document.createElement('div');
lift.id='lift';
lift.innerHTML=`<style>
#lift{position:absolute;bottom:3%;left:50%;transform:translateX(-50%);text-align:center;max-width:96vw;white-space:nowrap;background:#0b1219ed;border:1px solid #93adba6b;padding:6px;box-shadow:0 4px 22px #0006;border-radius:5px}
#lift output{display:block;font:17px Bebas;letter-spacing:.09em;color:#bce5f3;padding:4px 7px}
#lift button{font-size:18px;min-height:44px;padding:8px 12px}
#lift button:disabled{color:#8fbfd0;background:#162632}
@media(max-width:700px){#lift button{font-size:16px;padding:6px}}
@media(pointer:coarse){#lift{bottom:auto;top:calc(3% + 54px)}}
#floor:has(#lift:not([hidden])) footer{visibility:hidden}
#floor:has(#lift:not([hidden])) canvas:active{cursor:crosshair}
</style><output aria-live="polite"></output><div><button>E · Llamar</button><button>B · Sótano</button><button>0 · Baja</button><button>1 · Primera</button><button>E · Abrir</button></div>`;
lift.hidden=true;root.append(lift);
const [callButton,...controls]=lift.querySelectorAll('button'),readout=lift.querySelector('output');
const stops=[-1,0,1],landing={},buttons=[],displays=[],targets=[];
const car=new T.Group();
let state,doorGap,carY,destination,origin,elapsed,duration,hold,passenger,carDoors,hum;
function resetLift(){
 resetJump()
 state='idle';doorGap=carY=destination=origin=elapsed=hold=0;passenger=false;
 car.position.y=0;lift.hidden=true;updateCar();
}
function nearLift(){return x>17.61&&x<19.58&&z>13.26&&z<15.4}
function inCar(){return x>=19.94&&x<21.88&&z>13.39&&z<15.25}
function inThreshold(){return x>19.24&&x<19.94&&z>13.43&&z<15.21}
function docked(){return state!=='moving'&&Math.abs(carY-level*rise)<.001}
function clearPassage(){return docked()&&doorGap>.83}
function obstructs(u,v){
 if(u<=19.24||u>=19.94||Math.abs(v-14.32)>.9)return false;
 return !clearPassage()||Math.abs(v-14.32)>.793*doorGap-.237;
}
function elevatorSound(hz,toneLength,volume,delay=0){
 if(!audio||!master||audio.state!=='running'||(!nearLift()&&!inCar()&&!inThreshold()))return;
 const t=audio.currentTime+delay,o=audio.createOscillator(),gain=audio.createGain();
 o.frequency.value=hz;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.035);
 gain.gain.exponentialRampToValueAtTime(.0001,t+toneLength);
 o.connect(gain).connect(master);o.start(t);o.stop(t+toneLength);
}
function ding(){
 elevatorSound(782,1.1,.124);elevatorSound(622,1.25,.107,.18);
}
function motor(on){
 if(!on){
  if(hum){hum.gain.gain.setTargetAtTime(0,audio.currentTime,.08);hum.osc.stop(audio.currentTime+.42);hum=null}
  return;
 }
 if(!audio||!master||hum)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 osc.type='triangle';osc.frequency.setValueAtTime(45,t);osc.frequency.linearRampToValueAtTime(86,t+.65);
 gain.gain.value=0;gain.gain.setTargetAtTime(passenger ? .105 : .042,t,.24);
 osc.connect(gain).connect(master);osc.start();hum={osc,gain};
}
function glide(){
 if(!audio||!master||!noise||audio.state!=='running'||(!nearLift()&&!inCar()&&!inThreshold()))return;
 const t=audio.currentTime,source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 source.buffer=noise;filter.type='bandpass';filter.frequency.setValueAtTime(380,t);
 filter.frequency.linearRampToValueAtTime(920,t+.76);filter.Q.value=1.6;
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.14,t+.14);
 gain.gain.linearRampToValueAtTime(.085,t+.89);gain.gain.linearRampToValueAtTime(0,t+1.11);
 source.connect(filter).connect(gain).connect(master);source.start(t);source.stop(t+1.14);
}
function openLift(){
 if(state!=='opening')glide();
 destination=Math.round(carY/rise);state='opening';hold=0;
}
function depart(){
 origin=carY;elapsed=0;duration=1.45+1.98*Math.abs(destination-origin/rise);
 state='moving';passenger=inCar();motor(true);
}
function callLift(){
 if(!game.active||state==='moving'||(!nearLift()&&!inCar()))return;
 elevatorSound(1060,.16,.068);
 if(docked()){
  if(state==='open')hold=5;
  else openLift();
 }else{
  destination=level;
  if(doorGap>0)state='closing';else depart();
 }
}
function selectStop(i){
 if(!game.active||!inCar()||!docked()||!stops.includes(i)||state==='closing')return;
 if(i===level){callLift();return}
 elevatorSound(1090,.22,.069);
 destination=i;hold=.45;state='closing';
}
callButton.onclick=controls[3].onclick=callLift;
stops.forEach((n,j)=>controls[j].onclick=()=>selectStop(n));
function advanceLift(dt){
 switch(state){
  case 'opening':
   doorGap=Math.min(1,doorGap+dt/1.14);
   if(doorGap===1){state='open';hold=5}
   break;
  case 'open':
   if(inThreshold())hold=4;
   else if((hold-=dt)<=0)state='closing';
   break;
  case 'closing':
   if(inThreshold()){openLift();break}
   if((hold-=dt)>0)break;
   if(doorGap===1)glide();
   doorGap=Math.max(0,doorGap-dt/1.32);
   if(!doorGap){
    if(destination*rise===carY)state='idle';
    else depart();
   }
   break;
  case 'moving':{
   elapsed+=dt;
   const t=Math.min(1,elapsed/duration);
   carY=origin+(destination*rise-origin)*t*t*(3-2*t);
   if(t===1){
    carY=destination*rise;motor(false);
    if(passenger){setLevel(destination);clear()}
    passenger=false;ding();openLift();
   }
  }
 }
 updateCar();
}
function liftPart(parent,x,y,z,w,h,d,color){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
 m.position.set(x,y,z);parent.add(m);return m;
}
function face(parent,x,y,z,w,h,draw){
 const cn=document.createElement('canvas');cn.width=384;cn.height=Math.round(384*h/w);
 const map=new T.CanvasTexture(cn);map.colorSpace=T.SRGBColorSpace;
 const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
 plane.rotation.y=-Math.PI/2;plane.position.set(x,y,z);parent.add(plane);
 const paint=fn=>{fn(cn.getContext('2d'),cn.width,cn.height);map.needsUpdate=true};
 if(draw)paint(draw);return {plane,paint};
}
function display(parent,x,y,z){
 const item=face(parent,x,y,z,.493,.195);displays.push(item);
}
function makeDoors(parent,px){
 const doors=[];
 for(const s of [-1,1]){
  // Panels travel behind the jambs. Clip the hidden part inside the pocket.
  const m=new T.Mesh(new T.BoxGeometry(.046,2.24,.793),new T.ShaderMaterial({
   uniforms:{dim:uniforms.dim},
   vertexShader:`varying vec3 p;varying vec2 tc;
   void main(){tc=uv;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec3 p;varying vec2 tc;uniform float dim;
   void main(){
    if(abs(p.z-14.32)>.801)discard;
    float u=p.z+.22*normalize(cameraPosition-p).z;
    float g=fract(sin(dot(floor(tc*vec2(4.,1170.)),vec2(13.3,9.7)))*3912.);
    float a=.51+.17*sin(8.*u)+.08*cos(15.*u)+.07*g;
    a*=.65+.35*smoothstep(0.,.3,tc.y);
    gl_FragColor=vec4(vec3(.94,.98,1.)*a*(1.-dim*.53),1.);
   }`}));
  m.position.set(px,1.132,14.32+s*.4);parent.add(m);doors.push(m);
 }
 return doors;
}
function landingLift(){
 // U-shaped collision shell leaves a real doorway at the west end.
 solid(21.88,14.32,.10,1.96,H,charcoal);
 for(const s of [-1,1]){
  solid(20.73,14.32+s*.935,2.24,.09,H,level===1?0xaaa49d:level===0?0xdad6d0:charcoal);
  solid(19.56,14.32+s*.878,.17,.16,2.35,steel,10);
 }
 box(19.56,2.675,14.32,.17,.85,1.94,charcoal);
 box(19.5,2.315,14.32,.15,.15,1.89,steel,10);
 box(19.59,.011,14.32,.31,.022,1.62,steel,10);
 const panel=liftPart(building,19.44,1.21,level===-1?13.45:15.19,.068,.326,.153,0x19232c);
 const button=liftPart(building,19.39,1.21,level===-1?13.45:15.19,.045,.095,.095,0xdeecf4);
 targets.push({mesh:panel,fn:callLift},{mesh:button,fn:callLift});
 display(building,19.469,2.578,14.32);
 landing[level]={doors:makeDoors(building,19.53),button};
}
function buildCar(){
 world.add(car);
 carDoors=makeDoors(car,19.62);
 const part=(...a)=>liftPart(car,...a);
 part(20.717,-.01,14.32,2.20,.062,1.78,0x878c8f);
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)
  part(19.926+i*.519,.022,13.747+j*.573,.515,.006,.57,(i+j)%2?0x707578:0x71767b);
 for(let j=0;j<3;j++)part(19.69+j*.045,.026,14.32,.021,.008,1.58,0x9a9ea1);
 part(20.717,2.396,14.32,2.22,.10,1.82,0x464e54);
 for(const side of [-1,1]){
  const z=14.32+side*.879;
  part(20.73,1.18,z,2.19,2.37,.042,0x303a40);
  for(let j=0;j<4;j++){
   part(19.94+j*.523,1.22,z-side*.032,.512,2.18,.026,j%2?0xb1b7b8:0xabb1b2);
  }
  part(20.72,.947,z-side*.099,1.86,.046,.051,0x394448);
  part(20.72,.968,z-side*.108,1.86,.012,.052,0xe3e8e8);
  for(const x of [19.91,21.55])part(x,.935,z-side*.066,.04,.056,.135,0x596368);
  part(20.72,2.331,14.32+side*.54,1.92,.031,.14,0xfff7dd);
  part(19.66,1.17,14.32+side*.843,.063,2.34,.092,0x30393c);
 }
 part(19.65,2.299,14.32,.066,.105,1.73,0x30393c);
 part(21.795,1.17,14.32,.05,2.36,1.79,0x34393c);
 face(car,21.761,1.18,14.32,1.741,2.31,(g,w,h)=>{
  const gradient=g.createLinearGradient(0,0,w,0);
  for(const [u,c] of [[0,'#596469'],[.19,'#a3acae'],[.43,'#737e82'],[.77,'#b2b7b6'],[1,'#566165']])gradient.addColorStop(u,c);
  g.fillStyle=gradient;g.fillRect(0,0,w,h);
  for(let y=0;y<h;y++){g.fillStyle='rgba(255,255,255,'+rnd()*.087+')';g.fillRect(0,y,w,1)}
  g.fillStyle='#434a4c';for(const u of [.296,.704])g.fillRect(u*w,0,1,h);
  g.fillRect(0,h-18,w,18);
 });
 part(21.74,1.399,14.32,.045,1.56,.644,0x232c31);
 display(car,21.714,1.946,14.32);
 for(const [j,i] of stops.entries()){
  const y=1.095+j*.278;
  const tile=face(car,21.707,y,14.32,.506,.218);
  targets.push({mesh:tile.plane,fn:()=>selectStop(i)});
  buttons.push(tile);
 }
 face(car,21.705,.776,14.32,.464,.105,(g,w,h)=>{
  g.fillStyle='#232c31';g.fillRect(0,0,w,h);g.fillStyle='#c5cece';g.font='26px Arial';g.textAlign='center';g.fillText('8 PERSONAS   ·   630 kg',w/2,h*.61);
 });
}
const ray=new T.Raycaster();
function aimLift(e){
 if(!nearLift()&&!inCar())return false;
 const lock=document.pointerLockElement===screen;
 ray.setFromCamera(new T.Vector2(lock?0:e.clientX/innerWidth*2-1,lock?0:1-e.clientY/innerHeight*2),eye);
 for(const target of targets){
  if(target.mesh.parent!==(inCar()?car:floors[level].building))continue;
  if(ray.intersectObject(target.mesh,false).length){target.fn();return true}
 }
 return false;
}
function updateCar(){
 car.position.y=carY;
 const delta=.4+.803*doorGap*doorGap*(3-2*doorGap);
 const slide=(pair,v)=>{pair[0].position.z=14.32-v;pair[1].position.z=14.32+v};
 slide(carDoors,delta);
 const travel=state==='moving',at=Math.round(carY/rise);
 const arrow=travel?(destination*rise>origin?'↑':'↓'):'';
 for(const i of stops){
  slide(landing[i].doors,!travel&&at===i?delta:.4);
  landing[i].button.material.color.set(i===destination&&state!=='idle'?0xffae45:0xcce5f6);
 }
 const code=floorCode(at)+' '+arrow;
 for(const d of displays)if(d.code!==code){
  d.code=code;d.paint((g,w,h)=>{
   g.fillStyle='#0b141a';g.fillRect(0,0,w,h);g.fillStyle='#a4e2ff';g.font='bold 98px sans-serif';g.textAlign='center';g.fillText(code,w/2,h*.74);
  });
 }
 buttons.forEach((tile,j)=>{
  const active=(travel||state==='closing')&&destination===j-1;
  if(tile.active===active)return;
  tile.active=active;tile.paint((g,w,h)=>{
   g.fillStyle=active?'#e9b36c':'#414e55';g.fillRect(0,0,w,h);g.fillStyle=active?'#151c21':'#eef3f3';
   g.font='bold 72px Arial';g.fillText(['−1','0','1'][j],22,108);
   g.font='bold 32px Arial';g.fillText(['SÓTANO','BAJA','PRIMERA'][j],142,96);
  });
 });
}
function showLift(){
 const inside=inCar(),near=nearLift();
 lift.hidden=!inside&&!near&&!inThreshold();
 if(lift.hidden)return;
 const traveling=state==='moving';
 const caption=traveling?(passenger?'Destino · '+floorCode(destination):'En camino · '+floorCode(Math.round(carY/rise))):
  inThreshold()?'Paso libre · Despeja la puerta':state==='closing'?'Cerrando puertas':state==='opening'?'Abriendo puertas':
  inside?'Elige planta':state==='open'?'Puertas abiertas':'Ascensor';
 if(readout.textContent!==caption)readout.textContent=caption;
 callButton.hidden=!near||traveling||state==='open'||state==='opening';
 controls.forEach((btn,j)=>{
  btn.hidden=!inside||traveling||(j===3&&state==='opening');
  btn.disabled=j<3&&(j-1===level||state==='closing');
 });
}

function stairFlights(){
 // The upper flight splits the middle twelve treads around the corner.
 const below=level<0,stone=below?0xe0d4bf:0x645e56
 function tread(x,y,z,w,d,dx,dz){
  if(below){
   box(x,y-.09,z,w,.18,d,stone,1)
   box(x+dx*w/2,y-.016,z+dz*d/2,dx?.018:w-.025,.031,dz?.018:d-.025,0xe6dccb)
   return
  }
  // Solid plinth under the first four risers. Keep the basement headroom
  // below the ground floor and the walking surface of the landing intact.
  if(x<crossStart&&y>stepHeight){
   const h=y-stepHeight
   box(x,h/2,z,w-.006,h,d,0x514f4c,12)
  }
  // Only the front riser is backlit. The soffit is seen from below.
  box(x,y-.103,z,w,.151,d,stone,12)
  box(x+dx*w/2,y-.1,z+dz*d/2,dx?.004:w-.008,.143,dz?.004:d-.008,stone,14)
  box(x+dx*(w*.5-.014),y-.09,z+dz*(d*.5-.014),dx?.024:w-.053,.039,dz?.024:d-.053,0xfffcf4,4)
  box(x,y-.014,z,w,.028,d,stone,14)
  box(x+dx*w/2,y-.045,z+dz*d/2,dx?.014:w-.04,.027,dz?.014:d-.04,0xfff7e4,4)
 }
 for(let i=0;i<4;i++){
  tread(15.26,.17*(i+1),11.65-.3*i,2.44,.3,0,1)
  if(below)tread(20.74,.17*(i+17),10.75+.3*i,2.44,.3,0,-1)
  else tread(20.25-.3*i,.17*(i+17),12.41,.3,1.82,1,0)
 }
 if(below){
  for(let i=0;i<12;i++)tread(crossStart+crossRun*(i+.5)/12,.17*(5+i),8.29,crossRun/12,1.58,-1,0)
 }else{
  box((crossStart+upperStart)/2,.594,8.29,upperStart-crossStart,.172,1.58,stone,12)
  for(let i=0;i<7;i++)tread(upperStart+(i+.5)*upperDepth,.17*(5+i),8.29,upperDepth,1.58,-1,0)
  for(let i=0;i<5;i++)tread(21.18,.17*(12+i),9.235+i*.31,1.56,.31,0,-1)
 }
 for(const [x,y] of [[15.26,.68],[20.74,2.72]]){
  if(!below&&x>18){
   box(21.18,1.784,8.29,1.56,.172,1.58,stone,12)
   box(21.18,y-.086,11.975,1.56,.172,2.69,stone,12)
   box(19.96,2.55,10.29,.88,1.7,2.42,0x99938a)
   // Seal the end of the cross flight where it meets the high return.
   box(19.96,1.483,9.102,.88,.445,.064,0x514f4c,12)
   continue
  }
  if(!below)box(x,.26,9.05,2.434,.52,3.1,0x514f4c,12)
  const d=3.1;box(x,y-.086,7.5+d/2,2.44,.172,d,stone,below?1:12)
 }
 // Wall-mounted continuous stainless handrail and return brackets.
 const path=[[14.17,.97,11.94],[14.17,1.65,10.59],[14.17,1.65,7.69],[16.48,1.65,7.69],[19.52,3.69,7.69],[21.83,3.69,7.69],[21.83,3.69,10.59],[21.83,4.37,11.94]]
 if(!below)path.splice(3,5,[upperStart,1.65,7.69],[20.4,2.84,7.69],[21.83,2.84,7.69],[21.83,2.84,9.08],[21.83,3.69,10.63],[21.83,3.69,13.18],[20.4,3.69,13.18],[19.2,4.37,13.18])
 for(let j=1;j<path.length;j++)beam(path[j-1],path[j],.034,steel)
 for(const [x,y,z] of path){
  const side=z>7.7&&(below||z<13)
  beam([x,y,z],[x,y-.115,z],.016,steel)
  beam([x,y-.115,z],[side?(x<18?14.05:21.95):x,y-.115,side?z:z>13?13.3:7.55],.018,steel)
 }
 for(const [x,y,k] of [[16.38,.17,1],[19.62,3.4,-1]]){
  if(!below&&x>18){
   beam([20.4,3.61,11.59],[19.2,4.29,11.59],.036,steel)
   continue
  }
  for(const z of [11.67,10.68]){
   const bottom=y+(11.67-z)*k*.515
   cylinder(x,bottom+.43,z,.024,.86,steel,10)
  }
  if(!below&&x<18)beam([x,y+1.365,10.67],[x,y+1.365,9.035],.034,steel)
  beam([x,y+.86-.093*k,11.85],[x,y+.86+.515*k,10.67],.036,steel)
 }
 for(const x of below?[14,22]:[22])box(x,3.245,10.25,.138,.29,5.5,below?0xc4b8ac:0x99938a)
 box(below?18:20.6,3.245,7.5,below?8:2.8,.29,.138,below?0xc4b8ac:0x99938a)
 if(below)box(18,3.225,10.505,3.04,.25,2.85,0x99938a)
 else{
  // Return the slab trim all the way around the staggered top landing.
  box(19.225,3.25,8.29,.05,.31,1.58,0xb0a899)
  box(19.234,3.25,10.29,.07,.31,2.42,0x99938a)
  box(22,3.25,13.16,.138,.31,.32,0x99938a)
  box(20.6,2.604,13.332,2.8,.208,.071,charcoal)
 }
 if(below)box(18,3.225,11.965,3.04,.25,.07,0x99938a)
}
function firePoint(x,z,angle,bottle=true){
 const s=angle? -1:1
 textPanel(bottle?'EXTINTOR':'ALARMA',x,2.13,z,.217,.217,angle,'#ab2027')
 if(!bottle){box(x,1.34,z,.115,.113,.066,0xb31322);box(x,1.34,z+.036*s,.054,.053,.01,white);return}
 part('Extintor',()=>{
  cylinder(x,.53,z,.097,.57,0xbd131c,13)
  cylinder(x,.293,z,.1,.096,black)
  cylinder(x,.625,z,.098,.14,white)
  cylinder(x,.83,z,.039,.095,steel)
  box(x,.89,z,.19,.034,.04,0xb81519)
  beam([x+.041,.86,z],[x+.131,.43,z],.014,black)
 })
}
function officeGlass(){
 // Cut-vinyl technical drawing, four ink weights. The unprinted glass stays clear:
 // an orthographic mechanism, its bolt circle and a section view, not random marks.
 const cn=document.createElement('canvas');cn.width=2048;cn.height=1024
 const g=cn.getContext('2d'),tau=Math.PI*2
 const ink='#293942',ivory='#edf2e8'
 function path(points,color=ink,w=2,dash=[]){
  g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.setLineDash(dash)
  points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.setLineDash([])
 }
 function ring(cx,cy,r,start=0,end=tau,w=2,color=ink){
  g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.arc(cx,cy,r,start,end);g.stroke()
 }
 function gear(cx,cy,r,teeth){
  let outline=[]
  for(let i=0;i<teeth;i++)for(const [f,k] of [[-.49,.93],[-.32,.93],[-.21,1.],[.16,1.],[.32,.93]]){
   const a=(i+f)*tau/teeth;outline.push([cx+r*k*Math.cos(a),cy+r*k*Math.sin(a)])
  }
  path([...outline,outline[0]],ink,2.4)
  for(const a of [.89,.66,.36,.25])ring(cx,cy,r*a,0,tau,a===.36?3:1.55)
  for(let i=0;i<6;i++){
   const a=i*tau/6;ring(cx+r*.69*Math.cos(a),cy+r*.69*Math.sin(a),r*.041,0,tau,2)
   ring(cx,cy,r*.48,a+.09,a+.76,3,ivory)
  }
  path([[cx-r*1.16,cy],[cx+r*1.16,cy]],ink,1,[16,6,3,6])
  path([[cx,cy-r*1.16],[cx,cy+r*1.16]],ink,1,[16,6,3,6])
 }
 gear(369,641,292,56);gear(1422,555,310,64);gear(1825,648,111,30)
 ring(1422,555,354,-1.34,.53,2,ivory)
 for(let j=0;j<90;j++){const a=j*Math.PI/135-1.42,l=j%5?7:16;path([[1422+353*Math.cos(a),555+353*Math.sin(a)],[1422+(353+l)*Math.cos(a),555+(353+l)*Math.sin(a)]],ink,j%5?1:2)}
 for(const [x,y,t] of [[70,225,'SECCIÓN  A-A'],[1054,178,'PROYECCIÓN  02'],[1682,369,'Ø 84']]){
  path([[x,y+8],[x+139,y+8],[x+191,y+58]],ink,1.6);g.fillStyle=ink;g.font='17px monospace';g.fillText(t,x,y)
 }
 // Dotted safety manifestation at adult and child sightlines.
 for(const y of [462,677])for(let x=0;x<2048;x+=25){g.fillStyle='#e6ece9';g.fillRect(x,y,9,3)}
 const art=new T.CanvasTexture(cn);art.minFilter=T.LinearMipmapLinearFilter;art.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const film=new T.MeshBasicMaterial({map:art,opacity:.69,transparent:true,depthWrite:false,side:T.DoubleSide})
 function panel(z,w,y,h){
  box(22,y,z,.035,h,w,0xd0d8db,6)
  const geometry=new T.PlaneGeometry(w,h),uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++){
   uv.setXY(i,(z+(uv.getX(i)-.5)*w-15.38)/7.12,(y+(uv.getY(i)-.5)*h)/H)
  }
  const panel=new T.Mesh(geometry,film)
  panel.rotation.y=-Math.PI/2;panel.position.set(21.971,y,z);panel.renderOrder=2;building.add(panel)
  if(scenery.owner){panel.breakable=scenery.owner;scenery.owner.extras.push(panel)}
 }
 for(const [z,w] of [[16.09,1.42],[20.58,3.84]]){
  part('Cristal',()=>{block(22,z,.1,w);panel(z,w,H/2,H)})
 }
 part('Cristal',()=>panel(17.73,2.02,2.713,.77))
 for(const z of [15.39,16.78,18.68,20.65,22.42]){
  // Recessed charcoal EPDM behind the brushed cap; only the real mullions are opaque.
  box(22,H/2,z,.07,H,.067,0x29302e)
  box(22,H/2,z,.102,H,.031,0xaab2b0,10)
 }
 for(const [z,w] of [[16.09,1.42],[20.58,3.84]]){
  box(22,.036,z,.074,.065,w,0x798482,10)
  box(22,H-.032,z,.074,.058,w,0x9ca5a3,10)
 }
 box(22,2.32,17.73,.09,.068,1.92,white)
 // The side of the tripod leaves an open walking lane next to it.
 part('Mueble',()=>{
 // Sensor panel on the inside of the turnstile.
 box(21.152,1.352,18.314,.091,.334,.029,black)
 box(21.152,1.376,18.296,.072,.237,.011,0xb3d4dd,4)
  block(21.54,18.43,.98,.4)
  box(21.54,.045,18.42,1.14,.08,.46,charcoal)
  for(const x of [21.075,22.005])box(x,.55,18.42,.116,.96,.26,steel,10)
  box(21.54,1.027,18.42,1.092,.14,.3,steel,10)
  box(21.54,1.103,18.42,1.1,.024,.303,black)
  cylinder(21.54,.884,18.25,.091,.11,black)
  for(const a of [.18,2.274,4.369])beam([21.54,.866,18.26],[21.54+.475*Math.cos(a),.866+.475*Math.sin(a),18.06],.021,steel)
  box(21.15,1.31,18.42,.111,.4,.196,black)
  box(21.088,1.36,18.42,.015,.23,.163,0xc4def2,4)
 })
}

function reception(){
 core();
 // A recessed worktop behind the visitor counter.
 const counter=part('Mostrador',()=>{block(20.18,17.04,3.12,.72,1.12)
 box(20.18,.59,17.37,3.08,.967,.08,0xcac5be)
 box(20.18,1.093,17.04,3.16,.052,.8,white)
 box(20.18,.096,17.337,3.04,.052,.063,0xfff5d9,4)
 for(const x of [18.669,21.689])box(x,.098,17.049,.041,.048,.654,0xfff5e3,4)
 for(let i=0;i<3;i++)box(19.41+i*.77,.59,17.413,.004,.953,.004,0xb7b7b7)
 box(20.18,.754,16.89,3.08,.052,.76,0xb4997d,8)
 for(const x of [18.666,21.69])box(x,.59,17.04,.058,.97,.72,0xe8e6e3)
 box(20.44,1.05,16.82,.62,.33,.045,black)
 })
 chair(19.96,16.19,-1,white)
 counter.children.push(part('Ordenador',()=>{
 box(21.49,1.38,17.04,.236,.52,.131,black);box(21.49,1.43,17.112,.185,.305,.009,0xc6deed,4)
 box(21.49,1.221,17.114,.042,.016,.009,0x428ccc,5)
 box(18.769,.171,16.909,.157,.21,.401,oak,8)
 box(21.3,1.196,17.15,.186,.157,.162,charcoal)
 box(21.31,1.22,17.234,.055,.028,.01,0x48cfa6,5)
 }))
 box(19.77,.137,15.729,.288,.27,.33,0xb98c5d,8)
 box(19.77,.141,15.729,.041,.276,.337,0xe6d5b6)
 cylinder(21.52,.163,15.76,.151,.325,black)
 // A single stepped sheet, with trim only on the outside contour.
 const start=mossEdge,corner=15.91,end=18.41,low=2.03
 // Backing on the meeting room side, below the glazed transom.
 part('Tabique',()=>{
  box(13.948,low/2,16.65,.046,low,end-start,white)
  box(13.948,(low+H)/2,15.4,.046,H-low,corner-start,white)
  box(14.17,low/2,16.65,.183,low,end-start,0x405616,17)
  box(14.17,(low+H)/2,15.4,.183,H-low,corner-start,0x405616,17)
  block(14.22,16.65,.30,end-start)
  box(14.272,.071,16.65,.11,.142,end-start,white)
  box(14.272,low,17.16,.11,.032,end-corner,white)
  for(const [z,y,h] of [[start,H/2,H],[end,low/2,low],[corner,(H+low)/2,H-low]])
   box(14.272,y,z,.11,h,.037,white)
  // Local seed keeps the arrangement independent of the other rooms.
  let noiseSeed=431
  const mossRand=()=>((noiseSeed=Math.imul(noiseSeed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<2700;i++){
   const z=start+.056+mossRand()*(end-start-.112)
   const y=.19+mossRand()*((z<corner-.045?H:low)-.25)
   const size=Math.min(.076+.139*mossRand()**4,1.96*(y-.134))
   const shade=Math.floor(2.2+Math.sin(z*7+y*4)*.68+1.9*(mossRand()-.5))
   box(14.26,y,z,size*.91,size*.93,size,[0x293d0c,0x3a510f,0x50661a,0x647923,0x849629][shade],0,'leaf',mossRand()*3)
  }
 })
 firePoint(13.34,corridorWall-.22,Math.PI)
 firePoint(21.91,18.927,-Math.PI/2)
 for(const z of [13.52,14.95,16.41]){
  cylinder(14.55,3.06,z,.063,.026,0xffefd7,4)
 }
 for(const x of [20.863,21.25]){
  box(x,.156,15.688,.344,.302,.249,0x232327,9,'pad')
  box(x,.349,15.69,.176,.09,.028,black,0,'pad')
 }
 firePoint(13.36,13.17,0,false)
 for(const x of [6.48,9.28,12.77])box(x,1.15,corridorWall-.091,.182,.089,.034,white)

}
function chair(x,z,dir,shade=charcoal){return part('Silla',()=>{
 const task=shade===charcoal,r=detailRand(x,z,13+level),yaw=(r-.5)*(task?.72:.17);
 const old=chairPose;chairPose={x,z,yaw,cos:Math.cos(yaw),sin:Math.sin(yaw),ox:task?(detailRand(x,z,91)-.5)*.043:0,oz:task?(detailRand(x,z,92)-.5)*.043:0,spin:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw)};
 try{return buildChair(x,z,dir,shade)}finally{chairPose=old}
})}
function buildChair(x,z,dir,c=charcoal){
 block(x,z,.455,.45,.52);
 cylinder(x,.25,z,.04,.38,black);
 for(let j=0;j<5;j++){
  let t=j*1.257;
  const X=x+.26*Math.sin(t),Z=z+.26*Math.cos(t)
  box(x+.14*Math.sin(t),.117,z+.14*Math.cos(t),.048,.043,.28,steel,10,'pad',t);
  cylinder(X,.091,Z,.027,.049,black)
  // Twin caster tires turn about horizontal axles; every contact is at floor height.
  for(const a of [-1,1]){
   const u=X+.019*a*Math.cos(t),v=Z-.019*a*Math.sin(t)
   box(u,.036,v,.072,.036,.072,0x151619,0,'caster',t,Math.PI/2,0)
  }
  box(X,.036,Z,.034,.084,.034,0x596068,13,'caster',t,Math.PI/2,0)
 }
 const seat=c===charcoal?[0x393d3f,0x454c50,0x4c5556,0x575958,0x4d4641][Math.floor(detailRand(x,z,1)*5)]:c
 box(x,.433,z,.445,.069,.419,black,0,'pad');box(x,.477,z,.509,.105,.477,seat,35,'seatPan',dir>0?0:Math.PI);
 if(c===charcoal){
  const angle=dir>0?0:Math.PI;
  box(x,.806,z+dir*.25,.505,.53,.075,0x35373a,38,'chairNet',angle,0,dir*.14);
  box(x,.806,z+dir*.256,.527,.549,.082,0x272a2a,38,'chairFrame',angle,0,dir*.14);
  if(detailRand(x,z,71+level)<.12){
   const fabric=[0x4d5e66,0x6b5750,0x59645b][Math.floor(detailRand(x,z,72)*3)];
   box(x+.023,.864,z+dir*.245,.42,.465,.17,fabric,35,'drapedCloth',angle,0,dir*.14);
  }
  // A forked yoke holds the fabric hoop independently of its suspension.
  for(const s of [-1,1])beam([x,.452,z+.16*dir],[x+s*.155,.669,z+.253*dir],.014,0x292d2e,0);
  box(x,.402,z+.012*dir,.18,.084,.162,0x28292b,0,'pad');
  beam([x+.068,.397,z],[x+.174,.384,z+.048*dir],.008,0x414446,10);
  box(x+.173,.382,z+.06*dir,.029,.017,.065,0x242628,0,'pad');
 }else box(x,.774,z+dir*.225,.458,.504,.09,c,9,'cushion',0,0,dir*.12);
 for(const side of [-1,1]){
  box(x+.244*side,.57,z+.07*dir,.023,.215,.03,steel);
  box(x+.244*side,.674,z,.056,.048,.253,black,9,'cushion');
  if(c!==charcoal)box(x+.209*side,.746,z+.262*dir,.022,.52,.032,steel,0,'cube',0,0,dir*.12);
 }
}
function table(...args){return part('Mesa',()=>buildTable(...args))}
function buildTable(x,z,w,d,work=false){
 block(x,z,w,d,.77);box(x,.744,z,w,.051,d,work?0xe1dfd6:0xf4f2ec,work?41:0,'edge');
 box(x,.719,z,w-.024,.021,d-.024,0xd3d4d0,0,'edge');
 box(x,.69,z,w-.2,.05,d-.2,steel,10);
 for(let s of [-1,1])for(let t of [-1,1])box(x+s*(w/2-.11),.37,z+t*(d/2-.11),.055,.74,.055,white);
}
function meeting(x,z,w,n,compact=false){
 part('Mesa',()=>{buildTable(x,z,w,.96);box(x,.78,z,.48,.012,.14,grey)})
 for(let j=0;j<n;j++)for(let s of [-1,1])chair(x+w*((j+.5)/n-.5),z+s*(compact ? .58:.75),s,white);
}
const workstations=[],wallpapers=[],displayPlane=new T.PlaneGeometry(.598,.332)
const pcAction=document.createElement('button')
pcAction.id='pcAction';pcAction.hidden=true;root.append(pcAction)
let focusedPC,boardReady=null,mainBoard,officeBoard
const editor=document.createElement('dialog')
editor.id='whiteInk'
editor.innerHTML=`<style>
#whiteInk{width:min(90vw,175vh,1260px);background:#15191d;color:white;border:1px solid #49515c;padding:12px}
#whiteInk::backdrop{background:#03060abf}
#whiteInk canvas{position:static;display:block;width:100%;height:auto;cursor:crosshair;touch-action:none;background:linear-gradient(155deg,#30383d,#111318 32%,#222833 80%,#141619)}
#whiteInk div{display:flex;align-items:center;justify-content:space-between;margin-top:8px;gap:6px;flex-wrap:wrap}
#whiteInk button{font:18px Bebas;background:#313941;color:white;padding:8px 14px}
#whiteInk button:last-child{background:#7d3635}
</style><canvas width="2048" height="688"></canvas><div><span>Rotulador blanco · Arrastra para escribir</span><button>Deshacer</button><button>Borrar todo</button><button>Terminar</button></div>`
document.body.append(editor)
function drawingSurface(width,height){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  canvas.setPointerCapture(e.pointerId);strokes.push([]);mark(e)
 }
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)&&strokes.length)mark(e)}
 return {ink:canvas,pen:canvas.getContext('2d'),texture:new T.CanvasTexture(canvas),strokes:[]}
}
const hallInk=drawingSurface(2048,688),officeInk=drawingSurface(1400,1000)
let {ink,pen,texture,strokes}=hallInk
function editBoard(surface){
 ;({ink,pen,texture,strokes}=surface)
 editor.querySelector('canvas').replaceWith(ink)
 editor.style.width='min(90vw,'+(surface===officeInk?100:175)+'vh,1260px)'
 editor.showModal()
}
function redrawInk(){
 pen.clearRect(0,0,ink.width,ink.height)
 pen.lineWidth=4;pen.lineCap=pen.lineJoin='round';pen.strokeStyle='#fcfcf1'
 for(const points of strokes){
  pen.beginPath();pen.moveTo(...points[0])
  for(const p of points)pen.lineTo(...p)
  pen.stroke()
 }
 texture.needsUpdate=true;lastView=''
}
function mark(e){
 const b=ink.getBoundingClientRect()
 strokes.at(-1).push([(e.clientX-b.left)*ink.width/b.width,(e.clientY-b.top)*ink.height/b.height])
 redrawInk()
}
const [undo,erase,done]=editor.querySelectorAll('button')
undo.onclick=()=>{strokes.pop();redrawInk()}
erase.onclick=()=>{strokes.length=0;redrawInk()}
done.onclick=()=>editor.close()
editor.onclose=()=>{clear();lastView=''}
function glassBoard(){
 // Single ink layer on the black glass. Drawings stay in this tab.
 mainBoard=part('Pizarra',()=>{box(22.107,1.56,11.424,.058,2.708,7.68,0x0b0c0d,22)
 for(let i=0;i<=4;i++)box(22.139,1.56,7.584+i*1.92,.008,2.71,.012,black)
 const panel=new T.Mesh(new T.PlaneGeometry(7.6,2.553),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}))
 panel.rotation.y=Math.PI/2;panel.position.set(22.149,1.56,11.424)
 panel.userData.ink=0xffffff;building.add(panel);panel.breakable=scenery.owner;scenery.owner.extras.push(panel)
 })
 for(const z of [8.53,14.61]){
  solid(22.436,z,.555,.868,.587,white)
  for(const y of [.189,.394])box(22.717,y,z,.01,.009,.846,grey)
  box(22.43,.606,z,.579,.0883,.888,white)
 }
 // Marker on the first shared table, eraser on the low cabinet.
 beam([24.37,.804,13.26],[24.46,.804,13.412],.014,white)
 beam([24.46,.804,13.412],[24.48,.804,13.446],.015,black)
 box(22.499,.68,14.66,.111,.056,.209,0x353942,9,'pad')
 box(22.499,.663,14.66,.113,.02,.211,white)
 // A few sketches at one end. Leave the central panels free.
 for(let i=0;i<4;i++){
  const u=312+i*85,v=235+Math.sin(i*1.77)*57
  const loop=[]
  for(let k=0;k<=32;k++)loop.push([u+20*Math.cos(k*.197),v+18*Math.sin(k*.197)])
  strokes.push(loop)
  if(i)strokes.push([[u-65,235+Math.sin((i-1)*1.77)*57],[u-20,v],[u-32,v-5],[u-20,v],[u-27,v+11]])
 }
 strokes.push([[294,347],[305,402],[312,366],[329,415],[345,342],[354,399],[371,356],[395,354],[448,368],[479,374],[593,376]])
 redrawInk()
}
const builderWallpaper=2
function wallpaper(brand){
 if(wallpapers[brand])return wallpapers[brand]
 const cn=document.createElement('canvas');cn.width=768;cn.height=432
 const g=cn.getContext('2d'),bg=g.createLinearGradient(0,0,768,432)
 bg.addColorStop(0,brand?'#e8f6ff':'#10143d');bg.addColorStop(1,brand?'#91b6dd':'#263da5')
 g.fillStyle=bg;g.fillRect(0,0,768,432)
 for(let i=0;i<34;i++){
  g.beginPath();g.moveTo(-20,248+i*6);g.bezierCurveTo(323,630,550,180+i*5,810,340+i*5)
  g.strokeStyle='#7adaff55';g.stroke()
 }
 if(brand===builderWallpaper){
  const photo=new Image()
  photo.onload=()=>{
   // Extend the edge colours behind the portrait, keeping the whole photo visible.
   const w=Math.round(cn.height*photo.width/photo.height)
   g.filter='blur(18px)'
   g.drawImage(photo,-48,-48,864,528)
   g.filter='none'
   g.fillStyle='#14133166';g.fillRect(0,0,768,432)
   g.drawImage(photo,(768-w)/2,0,w,432)
   map.needsUpdate=true
   lastView=''
  }
  photo.src='albanil.webp'
 }else if(brand){
  g.fillStyle='#11192b';g.beginPath();g.arc(257,201,101,0,7);g.fill()
  g.font='64px Arial';g.fillStyle='white';g.fillText('das',241,224)
  g.fillStyle='#254d96';g.fillText('·nano',362,224)
 }else{
  g.font='bold 98px Arial';g.textAlign='center';g.fillStyle='white';g.fillText('Veridas',384,239)
 }
 const map=new T.CanvasTexture(cn);map.colorSpace=T.SRGBColorSpace
 return wallpapers[brand]=new T.MeshBasicMaterial({map,toneMapped:false})
}
function registerPC(x,z,s){
 const point=quarterTurn?{x:z+s*.033,z:-x}:{x,z:z+s*.033}
 const pc={...point,sideways:quarterTurn,s,level,building,owner:scenery.owner}
 pc.owner.pc=pc;workstations.push(pc)
}
function shuffleWallpapers(){
 // Deal equal shares without tying any wallpaper to the order desks were built.
 const deck=workstations.map((_,i)=>[0,1,builderWallpaper][i%3])
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  const tmp=deck[i];deck[i]=deck[j];deck[j]=tmp
 }
 workstations.forEach((pc,i)=>{
  pc.brand=deck[i]
  if(pc.mesh){
   pc.mesh.visible=false
   pc.mesh.material=wallpaper(pc.brand)
  }
 })
}
function togglePC(){
 if(boardReady&&!boardReady.broken){
  clear()
  if(document.pointerLockElement)document.exitPointerLock()
  editBoard(boardReady===officeBoard?officeInk:hallInk);return true
 }
 if(!focusedPC||focusedPC.owner.broken)return false
 const pc=focusedPC
 if(!pc.mesh){
  pc.mesh=new T.Mesh(displayPlane,wallpaper(pc.brand))
  pc.mesh.position.set(pc.x,1.13,pc.z)
  pc.mesh.rotation.y=(pc.s===1?0:Math.PI)+(pc.sideways?Math.PI/2:0)
  pc.mesh.breakable=pc.owner;pc.building.add(pc.mesh)
 }else pc.mesh.visible=!pc.mesh.visible
 lastView=''
 return true
}
pcAction.onclick=togglePC
const gaze=new T.Vector3(),pcRay=new T.Raycaster()
function inspectPC(){
 focusedPC=null
 eye.getWorldDirection(gaze)
 if(!passenger){
  for(const pc of workstations){
   const normal=pc.sideways?gaze.x:gaze.z
   if(pc.owner.broken||pc.level!==level||pc.s*normal>=-.1)continue
   const d=(pc.sideways?pc.x-x:pc.z-z)/normal
   const offset=pc.sideways?z+d*gaze.z-pc.z:x+d*gaze.x-pc.x
   if(d<=0||d>2.35||Math.abs(offset)>.307||Math.abs(eye.position.y+d*gaze.y-level*rise-1.13)>.176)continue
   // Only cast into furniture on a potential hit. Don't switch a screen through walls.
   pcRay.set(eye.position,gaze);pcRay.far=d-.008
   if(!pcRay.intersectObjects(pc.building.children,false).some(h=>h.object.visible&&!h.object.rubble))focusedPC=pc
   break
  }
 }
 boardReady=null
 if(level===0&&!passenger){
  // The two boards have perpendicular faces and independent drawings.
  for(const [board,vertical,plane,center,half,y,halfHeight] of [
   [mainBoard,true,22.149,11.424,3.8,1.56,1.2765],
   [officeBoard,false,16.132,3.7,1.81,1.54,1.293]
  ]){
   const normal=vertical?gaze.x:gaze.z
   if(!board||board.broken||normal>=-.15)continue
   const distance=(plane-(vertical?x:z))/normal
   const along=vertical?z+distance*gaze.z:x+distance*gaze.x
   if(distance<=0||distance>2.35||Math.abs(along-center)>half||
      Math.abs(eye.position.y+distance*gaze.y-y)>halfHeight)continue
   pcRay.set(eye.position,gaze);pcRay.far=distance-.015
   if(!pcRay.intersectObjects(floors[0].building.children,false).some(h=>h.object.visible&&!h.object.rubble)){
    boardReady=board;break
   }
  }
  if(!boardReady&&!mainBoard.broken&&Math.hypot(x-24.42,z-13.35)<1.9&&gaze.y<-.12){
   const reach=(.804-eye.position.y)/gaze.y
   if(reach>0&&Math.hypot(x+reach*gaze.x-24.42,z+reach*gaze.z-13.35)<.2)boardReady=mainBoard
  }
 }
 pcAction.hidden=!focusedPC&&!boardReady
 if(boardReady){pcAction.textContent='E · Escribir en la pizarra';return}
 if(focusedPC)pcAction.textContent='E · '+(focusedPC.mesh?.visible?'Apagar':'Encender')+' ordenador'
}
let exploring=false,flyY=1.61,vertical=0,avatarStudy="off",explorationAvatar=null
function flyTo([u,h,v,a,b,fov,dark,flash,outdoor=1]){
 exteriorLighting.dim.value=outdoor;
 clear();x=u;flyY=h;z=v;yaw=a;pitch=b
 eye.fov=fov;eye.updateProjectionMatrix()
 night=!!dark;torch=!!flash;label();lastView=''
}
function photo(filename){
 drawWorld(true);
 screen.toBlob(blob=>{
  if(!blob)return
  const link=document.createElement('a')
  link.download=filename;link.href=URL.createObjectURL(blob);link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 })
}
const survey=makeExplorer(root,flyTo,photo,(control,value)=>{
 if(control==='avatar'){
  avatarStudy=value;
  if(value!=='off'&&!explorationAvatar)explorationAvatar=makeExplorationAvatar(T,status=>{
   if(status==='error')avatarStudy='off';
   if(exploring)survey.setAvatar(avatarStudy,status);
   lastView='';
  });
  explorationAvatar?.setMode(value,{reduceMotion:reduce.checked});lastView='';return;
 }
 if(control==='clean'){clear();return}
 if(control==='sun'){exteriorLighting.dim.value=1-exteriorLighting.dim.value;lastView=''}
 else if(control==='vertical')vertical=value
 else{eye.fov=value;eye.updateProjectionMatrix();lastView=''}
})
function fly(dt,f,s,key){
 const riseKey=key('Space')-key('KeyQ')+vertical
 const speed=dt*(key('ShiftLeft')||key('ShiftRight')?7:key('AltLeft')||key('AltRight')?.65:2.9)/Math.max(1,Math.hypot(s,f,riseKey))
 const forward=f*Math.cos(pitch)
 x=T.MathUtils.clamp(x+speed*(s*Math.cos(yaw)-forward*Math.sin(yaw)),-4,39)
 z=T.MathUtils.clamp(z-speed*(forward*Math.cos(yaw)+s*Math.sin(yaw)),-4,26.5)
 flyY=T.MathUtils.clamp(flyY+speed*(riseKey+f*Math.sin(pitch)),-3.34,6.45)
 setLevel(Math.floor((flyY+.15)/rise))
 survey.update([x,flyY,z,Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch,eye.fov,+night,+torch,exteriorLighting.dim.value])
}

function desk(...args){return part('Ordenador',()=>buildDesk(...args))}
function buildDesk(x,z,s){
 registerPC(x,z,s)
 block(x,z,.63,.064) // The monitor stays solid above the tabletop.
 // Cable runs stay attached to the desk, including when a row is mirrored.
 const index=workstations.length
 const bend=index%2?.13:-.13
 const cable=[[x,1.055,z-s*.051],[x+bend,.784,z-s*.16],[x+.241,.779,z-s*.26],[x+.362,.781,z-s*.197],[x+.334,.78,z+s*.11],[x+.29,.79,z+s*.24]]
 for(let j=1;j<cable.length;j++)beam(cable[j-1],cable[j],.004,0x27262a)
 if(index%3===0){
  box(x-.42,.8,z-s*.172,.217,.062,.141,0x363539)
  for(let i=0;i<3;i++)box(x-.5+i*.03,.803,z-s*.099,.018,.009,.006,steel)
 }
 const deskTop=table(x,z,1.55,.76,true)
 deskTop.children.push(scenery.owner)
 chair(x,z+s*.55,s);
 if(index%3!==0){
 box(x+.51,.34,z,.43,.68,.6,white);
 for(let i=1;i<4;i++){
  box(x+.51,i*.17,z+s*.305,.4,.008,.01,0x8c8d88);
  box(x+.51,.055+i*.17,z+s*.31,.105,.015,.013,0x656864,0,'pad');
 }
 cylinder(x+.51,.055,z,.141,.032,0x373a38,0);
 }
 // A position hash, not the row index, chooses an actual desk state. Original footprints and screens stay fixed.
 const station=detailRand(x,z,109+level),matte=detailRand(x,z,85+level);
 if(matte<.43){
  const tone=[0x505752,0x474d57,0x6e6254,0x5d5c56][Math.floor(detailRand(x,z,93)*4)];
  box(x+.033,.7725,z+s*.205,.812,.005,.300,tone,35,'pad',(detailRand(x,z,412)-.5)*.031);
 }
 if(station<.247){
  const u=x+.49,v=z-s*.093,size=.435+detailRand(x,z,114)*.073,angle=s*.32+(s<0?Math.PI:0);
  const finish=[0x4f565a,0x697568,0x977257,0x6a6d6a][Math.floor(detailRand(x,z,932)*4)];
  // The scanned arm ends in a mounting spindle: seat it in a weighted base, not the laminate.
  const fx=u+size*(.020*Math.cos(angle)-.010*Math.sin(angle)),fz=v+size*(-.020*Math.sin(angle)-.010*Math.cos(angle));
  cylinder(fx,.774,fz,.078,.006,0x303331);cylinder(fx,.783,fz,.077,.014,finish,13);
  cylinder(fx,.792,fz,.064,.006,finish,13);cylinder(fx,.798,fz,.019,.015,0x4f504c,13);
  prop('taskLamp',u,.797,v,size,angle,finish);
 }else if(station<.48){
  prop('flask',x+.47,.771,z-s*(.087+.076*detailRand(x,z,113)),.218+.054*detailRand(x,z,117),detailRand(x,z,113)*6.28);
 }else if(station<.688){
  const px=x+.49,pz=z-s*.106;
  prop('penCup',px,.771,pz,.095,.35);
  for(let i=0;i<4;i++){const size=.129+.028*detailRand(x,z,204+i),angle=.55+i*1.52;
   box(px+.015*Math.cos(angle),.860+i*.004,pz+.014*Math.sin(angle),size,size,size,0xffffff,43,(i%3?'pencil':'bluePen'),angle,1.26+.2*detailRand(x,z,293+i),0);
  }
 }else if(station<.810)prop('journalClosed',x+.477,.771,z-s*.103,.215,(station-.7)*2.1-.1);
 const metalStand=index%3===0,stem=metalStand?steel:0x44484c
 box(x,.787,z,.29,.023,.211,stem,10,'pad');box(x,.923,z-s*.024,.061,.267,.049,stem,10,'pad');
 box(x,1.13,z-s*.004,.63,.365,.047,black,0,'edge');
 box(x,1.025,z-s*.037,.31,.135,.052,charcoal,0,'pad');
 box(x,1.13,z+s*.023,.623,.356,.012,0x25292e,0,'edge');
 box(x+.263,.959,z+s*.029,.009,.004,.006,0xaadeff,5);box(x,1.13,z+s*.028,.6,.335,.006,0x141b21,40);
 // The screen plane remains at its original position for wallpaper interaction.
 for(let k=0;k<8;k++)box(x+(k-3.5)*.032,1.197,z-s*.027,.019,.004,.005,0x15191e)
 box(x,.786,z+s*.252,.39,.018,.124,index%4===0?0xb7bbb9:charcoal,0,'pad');
 box(x+.29,.798,z+s*.27,.066,.044,.105,black,0,'cushion');
 box(x+.29,.82,z+s*.28,.004,.013,.024,0x64666a,13,'pad');
 box(x+.29,.82,z+s*.259,.006,.003,.022,0x353942,0,'pad');
 rnd(); // previous mouse consumed one seeded rotation draw
 if(rnd()<.68){
  const ceramic=rnd()<.6?0xdedbcf:0x575955;
  box(x-.56,.772,z,1,1,1,ceramic,13,'mug',index*.47);
  cylinder(x-.56,.856,z,.034,.002,0x533625,13);
 }else{
  prop('journalClosed',x-.49,.771,z,.24,.18);
 }
 // One instanced card of individually separated keycaps rather than dozens of cubes.
 box(x,.798,z+s*.252,.384,.004,.119,white,37,'keyFace',s>0?0:Math.PI)
 if(index%5===1){ // notebook, pencil, or folded paper live on the existing desk top
  prop('journal',x-.475,.772,z+s*.217,.295,s*.10)
  box(x-.38,.792,z+s*.21,.011,.011,.141,0x637b86,0,'tube',0,0,Math.PI/2)
 }else if(index%9===3){ // A few closed or sleeping work laptops; never cover the interactive monitor.
  const u=x-.50,v=z+s*.17;
  box(u,.781,v,.264,.017,.155,0x858784,10,'pad');
  box(u,.792,v,.249,.003,.138,0xa3a5a2,10,'pad');
  box(u,.795,v-s*.021,.226,.003,.079,white,37,'keyFace',s>0?0:Math.PI);
  box(u,.795,v+s*.04,.081,.002,.042,0x777a79,13,'pad');
  box(u,.87,v-s*.092,.262,.16,.011,0x404547,0,'edge',0,0,-s*.2);
  box(u,.87,v-s*.086,.248,.143,.003,0x171b21,40,'cube',0,0,-s*.2)
 }else if(index%7===4){
  prop('aloe',x-.478,.771,z+s*.207,.19,index*.81);
 }else if(index%5===2){
  box(x-.28,.782,z-s*.17,.14,.012,.094,0x43494e,0,'pad',-.14)
  box(x-.28,.79,z-s*.17,.13,.005,.085,0x1c242c,19,'pad',-.14)
 }
}
function plant(x,z){part('Maceta',()=>{
 block(x,z,.43,.43);
 const angle=detailRand(x,z,41)*Math.PI*2;
 prop('arum',x,.006,z,1.04+detailRand(x,z,77)*.12,angle);
 for(let i=0;i<140;i++)rnd(); // Retain the seeded draw sequence of the old leaf generator.
})}
function officeSeat(x,z,vertical,width){
 part('Sofá',()=>{
  const put=(u,y,v,w,h,d,c,k=9,shape='pad')=>box(x+(vertical?v:u),y,z+(vertical?u:v),vertical?d:w,h,vertical?w:d,c,k,shape)
  block(x,z,vertical?.83:width,vertical?width:.83,.76)
  if(width<1){prop('visitorChair',x,.006,z,.83,vertical?-Math.PI/2:Math.PI);return}
  for(const side of [-1,1]){
   for(const v of [-.32,.32])put(side*(width/2-.09),.074,v,.035,.148,.035,steel,10,'cube')
   put(side*(width/2-.075),.439,0,.15,.61,.83,white)
  }
  put(0,.229,0,width-.28,.19,.81,white)
  put(0,.385,.079,width-.29,.155,.64,0xf5f3ec)
  put(0,.563,-.311,width-.28,.515,.195,0xf5f3ec)
 })
}
function wallTV(x,y,z,width,height,angle){
 const screen=part('Televisor',()=>{
  box(x,y,z,width,height,.074,black,0,'cube',angle)
  box(x+Math.sin(angle)*.041,y,z+Math.cos(angle)*.041,width-.046,height-.046,.012,0x10151e,19,'cube',angle)
  box(x+Math.sin(angle)*.048,y-height/2+.011,z+Math.cos(angle)*.048,.024,.006,.003,0xa52d23,5,'cube',angle)
 })
 // Detach the screen when its central mounting point is knocked out.
 const u=x-.10*Math.sin(angle),v=z-.10*Math.cos(angle)
 const support=walls.find(w=>w.owner?.kind==='Tabique'&&u>=w[0]&&u<=w[1]&&v>=w[2]&&v<=w[3])
 support?.owner.children.push(screen)
}
function furnish(){
 meeting(11.34,20.56,2.55,3);meeting(11.77,16.67,2.18,2,true);
 // Small ground-floor office with bookcase and three white chairs.
 quarterTurn=true
 part('Mesa',()=>{buildTable(-20.89,5.08,1.76,.86);box(-20.89,.79,5.1,.48,.024,.32,0x57595b,9)})
 chair(-20.89,4.16,-1,white)
 chair(-21.33,5.91,1,white);chair(-20.45,5.91,1,white)
 quarterTurn=false
 shelving(3.27,20.83,2.73,true)
 // The larger ground-floor office: meeting zone and separate work nook.
 meeting(3.8,17.59,2.76,3,true);
 shelving(2.72,21.14,1.73,true,true)
 tv(5.58,18.48,.89,-Math.PI/2)
 officeBoard=part('Pizarra',obj=>{
  box(3.7,1.54,16.085,3.7,2.7,.062,0x0b0c0d,22)
  for(const x of [2.47,3.7,4.93])box(x,1.54,16.121,.013,2.68,.012,black)
  const panel=new T.Mesh(new T.PlaneGeometry(3.62,2.586),new T.MeshBasicMaterial({map:officeInk.texture,transparent:true,depthWrite:false}))
  panel.position.set(3.7,1.54,16.132);panel.userData.ink=0xffffff
  panel.breakable=obj;obj.extras.push(panel);building.add(panel)
 })
 // Window settee and matching armchair facing across the corner.
 officeSeat(.63,17.94,true,1.69)
 officeSeat(1.35,16.57,false,.87)
 plant(.5,16.49)
 part('Mesa',()=>{
  block(1.53,17.99,.55,.92,.405)
  box(1.53,.39,17.99,.55,.03,.92,0xb6c4ca,6)
  for(const dx of [-.228,.228])for(const dz of [-.41,.41])box(1.53+dx,.19,17.99+dz,.026,.38,.026,steel,10)
 })
 
 quarterTurn=true
 desk(-20.85,1.76,-1)
 quarterTurn=false
 plant(.55,21.95);plant(8.1,21.8);
 for(let z of [1.75,5.07,8.4,18.1])meeting(33.23,z,2,2,true);desk(33.42,20.54,1);
 meeting(33,13.45,2.65,3);plant(34.4,10.9);plant(34.4,15.95);
 for(let z of [.13,3.62,6.77,10.27,16.67,19.82]){
  wallTV(33,1.57,z,1.6,.91,0);
 }
 wallTV(8.93,1.57,20.68,1.75,.94,Math.PI/2);
 wallTV(8.67,1.57,20.68,1.75,.94,-Math.PI/2);
 // Charcoal washroom lining, floating ceramic basins and light reveals.
 for(const x of [6.092,13.908])box(x,1.55,9.65,.034,3.079,4.12,0x3c3837,12)
 box(10,.007,9.65,7.83,.012,4.12,0x464342,12)
 box(10,1.55,7.589,7.83,3.09,.027,0x393939,12)
 for(const x of [7.45,11.62]){
  box(x,2.947,7.757,2.44,.052,.077,0xfff5e8,4)
  box(x,2.865,7.717,2.44,.112,.215,0x383838)
  box(x,1.721,7.658,2.09,1.28,.059,0x515353,19)
  for(const sign of [-1,1]){
   box(x+sign*1.067,1.723,7.651,.047,1.212,.037,0xfff5e8,4)
   const u=x+.563*sign
   part('Mueble',()=>{
    block(u,7.944,1.012,.64)
    box(u,.769,7.94,1.01,.137,.646,white)
    box(u,.839,8.001,.899,.014,.395,0xa6a4a0)
    cylinder(u,.851,7.968,.042,.013,steel,10)
    cylinder(u,1.002,7.742,.032,.333,steel,10)
    box(u,1.153,7.835,.056,.034,.235,steel,10)
    cylinder(u,.569,7.907,.031,.288,steel,10)
   })
  }
  part('Tabique',()=>solid(x+1.46,9.64,.16,2.96,2.28,charcoal))
  part('Mueble',()=>cylinder(x+1.91,.212,8.5,.244,.42,white))
 }
 // Open shelving with coloured binders.
 for(const [x,z] of [[1.66,15.72]]){
  part('Estantería',()=>{
   block(x,z,2.44,.39);
   for(let j=0;j<6;j++){
    box(x,.06+j*.385,z,2.44,.036,.39,white);
    if(j<5)for(let m=0;m<20;m++){
     if(rnd()<.24)continue;
     let h=.19+rnd()*.14;
     box(x-1.07+m*.112,.08+j*.385+h/2,z,.093,h,.29,[white,0x5a6879,0x856052,black,0x978763][m%5]);
    }
   }
   for(let s of [-1,1])box(x+s*1.2,1,z,.04,2,.39,white);
  })
 }
 for(const x of [1.64,3.24,4.84])for(const side of [-1,1])desk(x,11.53+.4*side,side)
 for(const x of [1.59,3.19])desk(x,14.99,-1)
 roller(.226,11.41,3.36,true,1.154)
 // Informal area with wood pallet seating, pendant lights and kitchenette
 for(let x of [2.5,6.5,10.5]){
  meeting(x,3.47,2.75,3);
  for(let j=-1;j<=1;j++){
   lampClearance(x+j*.88,3.47,.15,2.15)
   cylinder(x+j*.88,2.72,3.47,.012,.8,black);
   cylinder(x+j*.88,2.28,3.47,.15,.16,black);
   cylinder(x+j*.88,2.18,3.47,.102,.055,0xffc47e,5);
  }
 }
 part('Mostrador',()=>{solid(9.5,6.97,7.5,.85,.96,oak,8);box(9.5,.98,6.97,7.6,.07,.9,black)})
 for(let i=0;i<9;i++)box(6.2+i*.82,2,7.19,.8,.76,.46,oak,8);
 box(7.1,1.27,6.93,.5,.58,.46,black);plant(.6,6.85);
 for(let x of [2,6,10]){
  part('Sofá',()=>{
   solid(x,.69,3.6,.88,.34,oak,8);box(x,.42,.69,3.6,.16,.91,charcoal);box(x,.75,.32,3.6,.67,.16,charcoal);
   for(let j of [-1,0,1])box(x+j,.73,.53,.52,.48,.2,white,0,'cube',0,rnd()*.5-.25);
  })
 }
 // Local desk +Z becomes world +X, including keyboard, mouse and cables.
 quarterTurn=true
 for(const x of [25.02,28.55])for(const start of [2.26,12.76])
  for(let i=0;i<5;i++)for(const side of [-1,1])desk(-start-i*1.564,x+side*.39,side)
 quarterTurn=false
 glassBoard()
 for(let x of [16.8,18.4,20,21.6])for(let s of [-1,1])desk(x,3.6+s*.39,s);
 for(let z of [6.18,11.13,16.07,21]){
  cylinder(26.77,.5*H,z,.23,H,white);block(26.77,z,.46,.46);cylinder(26.77,.08,z,.24,.16,steel);
 }
 // Shared bins, charging docks and freestanding coat trees beside the columns.
 for(const [x,z] of [[26.77,6.57],[26.77,11.51],[26.77,16.48]])part('Mueble',()=>{
  block(x,z,.31,.31)
  cylinder(x,.185,z,.157,.37,0x363637)
  cylinder(x,.369,z,.166,.024,black)
  cylinder(x,.383,z,.147,.005,0x131318)
 })
 for(const [x,z] of [[29.68,21.14],[22.52,5.25]])part('Mueble',()=>{
  block(x,z,.42,.42)
  cylinder(x,.028,z,.242,.043,white)
  cylinder(x,.89,z,.026,1.77,white)
  for(let i=0;i<6;i++){
   const a=1.047*i
   beam([x,1.29+i*.064,z],[x+.26*Math.cos(a),1.62+i*.064,z+.26*Math.sin(a)],.021,white)
  }
 })
 for(const z of [2.27,6.25,10.22,15.27,19.12])roller(34.78,z,3.24,true)
 for(const x of [23.97,27.31,31.3])roller(x,22.28,3.13,false,x===27.31?.58:1.42)
 for(const x of [16.81,20.42,24.02,27.62])roller(x,.218,3.35)
 part('Mueble',()=>{
 solid(1.46,8.02,2.63,.655,1.97,white)
 for(let j=0;j<4;j++){
  box(.54+j*.601,1.01,8.354,.581,1.89,.024,0xe6e6e1)
  box(.737+j*.601,1.03,8.398,.026,.16,.049,steel,10)
 }
 })
 for(const p of [[22.55,6.81],[29.74,21.8],[22.58,21.85],[29.8,.72],[14.77,.66]])plant(...p);
}
// Instancing keeps thousands of repeated objects down to a few draw calls.
// Lighting uses a floor occlusion atlas and the same grid as the luminaires.
function padding(){
 const g=new T.BoxGeometry(1,1,1,5,5,4),p=g.attributes.position;
 const v=new T.Vector3(),u=new T.Vector3();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);u.copy(v).clampScalar(-.38,.38);
  v.sub(u).setLength(.12).add(u);p.setXYZ(i,v.x,v.y,v.z);
 }
 g.computeVertexNormals();return g;
}
function keyCaps(){
 const pos=[],ix=[]
 function key(x,z,w,d){
  const i=pos.length/3;pos.push(x-w/2,.5,z-d/2,x-w/2,.5,z+d/2,x+w/2,.5,z+d/2,x+w/2,.5,z-d/2);ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 for(let row=0;row<4;row++)for(let col=0;col<15;col++){
  if(row===3&&col>=4&&col<=9)continue
  key((col-7)*.024/.39,(.218+.023*row-.252)/.124,.019/.39,.019/.124)
 }
 key(.012/.39,(.287-.252)/.124,.142/.39,.019/.124)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g
}
function fineEdge(){
 const g=new T.BoxGeometry(1,1,1,2,2,2),p=g.attributes.position,v=new T.Vector3(),u=new T.Vector3()
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);u.copy(v).clampScalar(-.465,.465);v.sub(u).setLength(.035).add(u);p.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals();return g
}
function roundedCushion(){
 const g=new T.BoxGeometry(1,1,1,5,4,4),p=g.attributes.position,v=new T.Vector3(),u=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);u.copy(v).clampScalar(-.32,.32);v.sub(u).setLength(.18).add(u)
  p.setXYZ(i,v.x,v.y,v.z)
 }
 g.computeVertexNormals();return g
}
function bowedBack(){
 const g=new T.BoxGeometry(1,1,.23,12,8,1),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  p.setXYZ(i,x*(.92+.08*Math.cos(y*Math.PI)),y,z-.83*x*x+.16*Math.exp(-((y+.24)**2)*14.))
 }
 g.computeVertexNormals();return g
}
function moldedTub(){
 const pos=[],ix=[],n=24
 // two overlapping curved rings, bevelled near top and bottom, make one continuous upholstered back.
 const rings=[[.39,-.5],[.45,-.43],[.5,.36],[.48,.46],[.44,.50],[.35,.45],[.33,.36],[.30,-.39],[.335,-.5]]
 for(const [r,y] of rings)for(let i=0;i<=n;i++){
  const a=-1.52+3.04*i/n;pos.push(r*Math.sin(a),y-.07*Math.pow(Math.sin(a),2),r*Math.cos(a))
 }
 for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
  const a=j*(n+1)+i,b=((j+1)%rings.length)*(n+1)+i;ix.push(a,a+1,b,b,a+1,b+1)
 }
 // caps at the two front edges
 for(let j=1;j<rings.length-1;j++){ix.push(0,j*(n+1),(j+1)*(n+1));ix.push(n,(j+1)*(n+1)+n,j*(n+1)+n)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g
}
function sinkBasin(){
 // Inward-facing rounded rectangular rings with a narrowing lower bowl and actual open top.
 const pos=[],ix=[],n=32;
 for(const [r,y] of [[.5,.5],[.49,.37],[.43,-.25],[.37,-.47],[.31,-.5]])for(let i=0;i<n;i++){
  const a=i*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a),f=t=>Math.sign(t)*Math.pow(Math.abs(t),.52);pos.push(r*f(c),y,r*f(s))
 }
 for(let j=0;j<4;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n;ix.push(a,a+n,b,b,a+n,b+n)
 }
 pos.push(0,-.5,0);for(let i=0;i<n;i++)ix.push(5*n,4*n+(i+1)%n,4*n+i)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g
}
function leafBlade(){
 const pos=[],ix=[],n=12,rows=3
 for(let i=0;i<=n;i++){
  const t=i/n,w=.5*Math.pow(Math.max(.003,Math.sin(Math.PI*t)),.85),bend=.38*t*t-.22*t
  for(let j=0;j<rows;j++){const a=j-1;pos.push(a*w,t-.5,bend+(1-Math.abs(a))*.2*Math.sin(Math.PI*t))}
 }
 for(let i=0;i<n;i++)for(let j=0;j<rows-1;j++){
  const a=i*rows+j,b=a+rows;ix.push(a,b,a+1,b,b+1,a+1,a,a+1,b,b,a+1,b+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
 // Front and back nearly coincide; use stable analytic normals around the central ridge.
 const norm=g.attributes.normal;for(let i=0;i<norm.count;i++)norm.setXYZ(i,(i%3-1)*.4,0,.92)
 return g
}
function bentBranch(){
 const g=new T.CylinderGeometry(.08,.5,1,7),p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+p.getY(i)*7)
 g.computeVertexNormals();return g
}
function leafSpray(){
 // Each crown instance contains eight connected twigs bearing alternating curved leaves.
 // Unlike cloud cards, the silhouette and gaps are actual geometry.
 const pos=[],ix=[],golden=2.39996323
 function twig(a,b,r){
  const axis=b.clone().sub(a).normalize(),side=new T.Vector3(0,1,0).cross(axis).normalize(),up=new T.Vector3().crossVectors(axis,side).normalize(),k=pos.length/3;
  for(const [center,rad] of [[a,r],[b,r*.48]])for(let j=0;j<5;j++){
   const t=j*Math.PI*2/5,q=center.clone().addScaledVector(side,Math.cos(t)*rad).addScaledVector(up,Math.sin(t)*rad);pos.push(...q.toArray())
  }
  for(let j=0;j<5;j++){const v=k+j,w=k+(j+1)%5;ix.push(v,w,v+5,w,w+5,v+5)}
 }
 for(let g=0;g<8;g++){
  const a=g*golden,dy=.7*(1-2*(g+.5)/8),axis=new T.Vector3(Math.cos(a),dy,Math.sin(a)).normalize()
  const side=new T.Vector3(0,1,0).cross(axis).normalize(),up=new T.Vector3().crossVectors(axis,side).normalize()
  const reach=.26+.10*detailRand(g,3,7),tip=axis.clone().multiplyScalar(reach)
  twig(new T.Vector3(),tip,.0065)
  for(let j=0;j<4;j++){
   const t=.24+.19*j,sign=j%2?1:-1,base=tip.clone().multiplyScalar(t);
   const forward=axis.clone().multiplyScalar(.48).addScaledVector(side,sign*.77).addScaledVector(up,.17+.18*detailRand(g,j,11)).normalize()
   const center=base; // leaves begin directly on their supporting twig
   const across=new T.Vector3().crossVectors(forward,up).normalize(),normal=new T.Vector3().crossVectors(across,forward).normalize();
   const len=.09+.055*detailRand(g,j,4),w=len*.26,k=pos.length/3
   for(const [u,v,h] of [[0,0,0],[.30,-1,.12],[.67,-.72,.04],[1,0,.05],[.67,.72,.04],[.30,1,.12],[.49,0,.22]]){
    const q=center.clone().addScaledVector(forward,u*len).addScaledVector(across,v*w).addScaledVector(normal,h*len);pos.push(...q.toArray())
   }
   for(let i=0;i<6;i++)ix.push(k+6,k+i,k+(i+1)%6)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g
}
function irregularCrown(){
 const g=new T.SphereGeometry(.5,10,7),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=.87+.10*Math.sin(x*24+y*12)*Math.sin(z*19-y*14)+.035*Math.sin((x+y-z)*45)
  p.setXYZ(i,x*w,y*w,z*w)
 }
 g.computeVertexNormals();return g
}
function bronzeBlade(){
 const g=new T.BoxGeometry(1,1,1,2,12,1),p=g.attributes.position
 for(let j=0;j<p.count;j++){
  const t=p.getY(j)+.5
  p.setX(j,p.getX(j)*(.68+.46*t)+.18*Math.sin(t*Math.PI*.85))
  p.setZ(j,p.getZ(j)+.50*Math.sin(t*Math.PI))
 }
 g.computeVertexNormals();g.type='BronzeBladeGeometry';return g
}
const photometry=window.createOfficePhotometry(T,()=>{lastView=''});
function bake(){
 const map=new T.CanvasTexture(atlas);map.flipY=false;const lighting={...uniforms,...window.siteOptics(T),...photometry.volume(batches,level),...photometry.board,shade:{value:map},base:{value:level*rise}};
 for(const [key,list] of Object.entries(batches)){
  const [shape,type]=key.split(':'),k=Number(type);
  const geom=OfficeProps.geom(shape) || (shape==='bronze'?bronzeBlade():shape==='pad'?padding():shape==='edge'?fineEdge():shape==='cushion'?roundedCushion():shape==='bow'?bowedBack():shape==='tub'?moldedTub():shape==='basin'?sinkBasin():shape==='blade'?leafBlade():shape==='orb'?new T.SphereGeometry(.5,16,12):shape==='cube'?new T.BoxGeometry():shape==='keys'?keyCaps():shape==='caster'?new T.CylinderGeometry(.5,.5,1,8):shape==='tube'?new T.CylinderGeometry(.5,.5,1,16):new T.SphereGeometry(.5,7,5));
  const mat=new T.ShaderMaterial({uniforms:{...lighting,...photometry.maps(k)},defines:{K:k},transparent:k===6||k===7||k===15,depthWrite:k!==6&&k!==7&&k!==15,
   vertexShader:`varying vec3 P,N,C;
   #if (K==32 || K==43) || K==33 || K==37 || K==39
    varying vec2 assetUv;
   #endif
   void main(){
    #if (K==32 || K==43) || K==33 || K==37 || K==39
     assetUv=uv;
    #endif
    vec4 p=instanceMatrix*vec4(position,1.);
    P=p.xyz; C=instanceColor;
    mat3 m=mat3(instanceMatrix); N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
   fragmentShader:`varying vec3 P,N,C;
   #if K==12
   uniform sampler2D siteSlab;
   #endif
   #if K==6 || K==7
   ${window.siteProbeGLSL}
   #endif
   uniform sampler2D shade,irradiance;
   #if K==0 || K==1 || K==3 || K==8 || K==12 || K==18
    uniform sampler2D scanColor,scanSurface;
   #endif
   #if K==22
    uniform sampler2D boardMap;
    uniform mat4 boardVP;
    uniform float boardSide;
   #endif
   // Sample neighbouring height slices without filtering across their borders.
   vec4 incident(vec3 pos){
    vec2 h=clamp(pos.xz/vec2(35.,22.5),.5/vec2(138.,90.),1.-.5/vec2(138.,90.));
    float layer=clamp(pos.y*(9./3.12)-.5,0.,8.),a=floor(layer);
    return mix(texture2D(irradiance,vec2(h.x,(h.y+a)/9.)),texture2D(irradiance,vec2(h.x,(h.y+min(8.,a+1.))/9.)),fract(layer));
   }
   #if (K==32 || K==43) || K==33 || K==37 || K==39
    varying vec2 assetUv;
   #endif
   #if K==32 || K==43
    uniform sampler2D refPhoto,refNormal;
   #elif K==33
    uniform sampler2D ballSheet;
   #elif K==37
    uniform sampler2D keySheet;
   #elif K==39
    uniform sampler2D pinSheet;
   #elif K==42
    uniform sampler2D workStone;
   #elif K==35 || K==36
    uniform sampler2D clothWeave;
   #endif
   #if K==34 || K==40
    uniform sampler2D spaceMap;
    vec3 roomReflection(vec3 r,float room){
     vec2 e=vec2(atan(r.x,r.z)/6.2831853+.5,.5-asin(clamp(r.y,-1.,1.))/3.14159265);
     return texture2D(spaceMap,vec2(fract(e.x),clamp(e.y,.004,.996)*.5+.5*room)).rgb;
    }
   #endif
   uniform float base,dim,pulse,outdoorNight;
   ${torchGLSL}
   float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float grainField(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
   }
   float grid(vec2 p){
    vec2 f=abs(fract(p+.5)-.5)/max(fwidth(p),vec2(.0001));
    return 1.-smoothstep(0.,1.1,min(f.x,f.y));
   }
   // Material detail is measured in world metres and antialiased at distance.
   float surfaceDetail(vec2 p,float scale){
    vec2 sampleSize=fwidth(p)*scale;
    return mix(hash(floor(p*scale)),.5,smoothstep(.35,1.45,max(sampleSize.x,sampleSize.y)));
   }
   float mortar(vec2 p,float width){
    vec2 seam=abs(fract(p+.5)-.5);
    vec2 aa=max(fwidth(p)*.65,vec2(.0001));
    vec2 edge=1.-smoothstep(vec2(width)-aa,vec2(width)+aa,seam);
    return max(edge.x,edge.y);
   }
   void main(){
    vec3 n=normalize(N),v=cameraPosition-P-vec3(0.,base,0.);
    float dist=length(v);v/=dist;
    #if K==32 || K==43
     vec4 scan=texture2D(refPhoto,assetUv);if(scan.a<.42)discard;
     vec3 fine=texture2D(refNormal,assetUv).rgb;
     if(!gl_FrontFacing)n=-n;
     vec3 dp1=dFdx(P),dp2=dFdy(P),p2=cross(dp2,n),p1=cross(n,dp1);
     vec2 t1=dFdx(assetUv),t2=dFdy(assetUv);
     vec3 tanx=p2*t1.x+p1*t2.x,tany=p2*t1.y+p1*t2.y;
     float inv=inversesqrt(max(1.e-10,max(dot(tanx,tanx),dot(tany,tany))));
     n=normalize(n+(tanx*(fine.r*2.-1.)-tany*(fine.g*2.-1.))*inv*.65);
    #endif
    vec2 uv=abs(n.y)>.6?P.xz:vec2(abs(n.x)>.6?P.z:P.x,P.y);
    float grain=surfaceDetail(uv,580.);
    vec3 col=C,normalGeom=n;
    float microRough=.75;
    #if K==0 || K==1 || K==3 || K==8 || K==12 || K==18
     // Calibrated UVs in metres; the 5x5 ceramic scan spans five 60 cm tiles.
     vec2 suv=uv/(K==1?3.:K==0?2.1:K==3?1.24:K==12?2.55:1.55);
     vec3 albedo=texture2D(scanColor,suv).rgb*2.,normalRough=texture2D(scanSurface,suv).rgb;
     // Painted laminates and pale maple have almost no chroma texture. Preserve the
     // measured luminance, not chroma quantisation in nearly neutral captures.
     float measuredY=dot(albedo,vec3(.2126,.7152,.0722));
     albedo=mix(vec3(measuredY),albedo,K==0?.02:K==8||K==18?.19:K==3?.25:.63);
     col*=clamp(vec3(1.)+(albedo-1.)*(K==0?1.8:K==1?.63:K==8||K==18?2.45:K==3?.46:.79),.33,1.67);
     microRough=clamp(normalRough.b,.16,.98);
     vec2 bump=(normalRough.rg*2.-1.)*(K==8||K==18?.30:K==0?.46:K==3?.49:.66);
     vec3 du=abs(n.y)>.6?vec3(1.,0.,0.):abs(n.x)>.6?vec3(0.,0.,1.):vec3(1.,0.,0.);
     vec3 dv=abs(n.y)>.6?vec3(0.,0.,1.):vec3(0.,1.,0.);
     n=normalize(n+du*bump.x+dv*bump.y);
    #endif
    if(C.g>C.r*1.09 && C.g>C.b*1.5){
      col*=.73+.16*grain+.21*surfaceDetail(uv,108.)+.17*grainField(uv*28.);
    }
    float alpha=1.;
    vec2 tile=mod(P.xz,3.)-1.5;
    float pool=exp(-dot(tile,tile)*.89);
    float rim=pow(1.-abs(dot(v,n)),3.);
    float occ=texture2D(shade,P.xz/vec2(35.,22.5)).r;
    float up=max(0.,n.y);
    float height=smoothstep(0.,.65,P.y);
    vec4 field=incident(P+normalGeom*.19);
    vec2 lateral=(field.gb-.5)*2.;
    vec3 keyLight=normalize(vec3(lateral.x,sqrt(max(.095,1.-dot(lateral,lateral))),lateral.y));
    float lambert=max(0.,dot(n,keyLight)),trans=field.r;
    float indirectFlux=.48+.18*trans+.10*max(0.,n.y)+.07*(.5+.5*n.z);
    float direct=(.19+.57*field.a)*(.20+.80*lambert)*trans;
    float brightness=indirectFlux+direct;
    brightness+=.07*height;
    brightness*=mix(.69+.31*occ,1.,height);
    brightness*=.80+.20*smoothstep(.0,1.3,P.y+up*.62);
    float gloss=pow(max(0.,dot(reflect(-v,n),keyLight)),mix(62.,7.,microRough));
    brightness+=.038*gloss*trans;
    #if K==0 || K==1 || K==8 || K==10 || K==12 || K==18
     brightness+=gloss*(1.-microRough)*(.10+.26*field.a)*trans;
    #endif
    brightness*=.91+.09*smoothstep(0.,.28,3.1-P.y);
    vec3 lightColor=mix(vec3(.85,.862,.875),vec3(.17,.255,.375)+pool*vec3(.08,.112,.15),dim);
    vec2 entry=P.xz-vec2(20.18,17.37);
    float edge=length(vec2(max(0.,abs(entry.x)-1.58),entry.y));
    float strip=exp(-edge*4.-max(0.,P.y)*10.)*(1.-step(.5,abs(base)));
    float stair=exp(-length((P.xz-vec2(15.55,11.5))*vec2(.85,.57)));
    lightColor+=vec3(.83,.92,1.)*(strip*mix(1.05,.29,dim)+stair*.42);
    lightColor+=vec3(.38,.387,.28)*(1.-dim)*(1.-step(.5,abs(base)))*exp(-length(P-vec3(14.32,2.67,16.43))*1.55);
    float side=min(min(P.x,35.-P.x),min(P.z,22.5-P.z));
    lightColor+=vec3(.67,.82,1.)*(pulse+.29-.23*outdoorNight)*exp(-side*.54);
    float sun=1.-smoothstep(0.,.045,abs(mod(P.x+.44*P.z-.32*P.y,.22)-.11));
    lightColor+=vec3(.51,.46,.36)*(1.-dim)*(1.-outdoorNight)*(.95-.59*sun)*smoothstep(.02,.4,P.z)*exp(-.38*P.z);
    lightColor+=vec3(.52,.36,.17)*(1.-dim)*exp(-length(P-vec3(7.,2.1,3.5))*.39)*(1.-step(.5,abs(base)));
    if(abs(base)<.1&&P.z>12.){
     float hall=smoothstep(12.,13.,P.z)*(1.-smoothstep(21.89,22.,P.x))*smoothstep(5.9,6.,P.x);
     vec2 spot=vec2(mod(P.x,1.5)-.75,mod(P.z,3.)-1.5);
     lightColor+=hall*vec3(.235,.177,.124)*(.24+exp(-dot(spot,spot)*3.))*(1.-dim);
     vec2 local=vec2(P.x-14.08,mod(P.z-12.77,1.45)-.725);
     float wash=exp(-dot(local,local)*7./max(.22,3.26-P.y))*smoothstep(1.1,2.94,P.y);
     lightColor+=hall*vec3(.53,.49,.43)*wash*(1.-dim);
     lightColor+=vec3(.83,.74,.39)*(1.-dim)*exp(-length((P-vec3(14.28,2.69,16.45))*vec3(3.,2.,3.)));
     lightColor*=1.-.13*hall*smoothstep(.02,.84,P.y);
    }
    // The basement has no daylight. Local luminaires use the same coordinates as the furniture.
    if(base< -1.){
     vec2 p=P.xz;
     float normalLight=1.-dim;
     lightColor=vec3(.075,.114,.17)+normalLight*vec3(.54,.565,.585);
     if(p.x<14.&&!(p.x>10.4&&p.y>7.5&&p.y<14.65)){
      vec2 d=vec2((p.x-6.7)*.39,(mod(p.y+.65,3.3)-1.65)*.91);
      lightColor=vec3(.06,.09,.14)+normalLight*vec3(.29,.347,.381)
       +vec3(.43,.56,.62)*exp(-dot(d,d)*.53)*(.21+.79*normalLight);
      lightColor+=vec3(.57,.088,.024)*exp(-length(p-vec2(9.66,21.86))*.73);
     }else if((p.x>25.3&&p.y<17.)){
      vec2 lamps=vec2(p.x-29.36,mod(p.y-.66,1.7)-.85);
      float table=exp(-dot(lamps,lamps)*.59)*smoothstep(5.7,7.,p.y)*(1.-smoothstep(11.,13.,p.y));
      float spots=exp(-2.*pow(abs(mod(p.y-.26,1.52)-.76),2.))*exp(-.8*min(abs(p.x-25.3),35.-p.x));
      lightColor=vec3(.084,.102,.127)+normalLight*(vec3(.607,.546,.513)
       +vec3(1.,.785,.532)*(.56*table+.328*spots)+vec3(.314,.328,.375)*exp(-.45*p.y));
     }else if(p.x>=14.&&p.y>=17.){
      bool poolRoom=p.x>28.;
      float row=min(abs(p.y-21.22),abs(p.y-18.31));
      if(p.x<17.9||p.x>26.9)row=4.;
      vec2 d=poolRoom?vec2(p.x-31.94,abs(p.y-19.762)-.67):vec2(mod(p.x-.76,1.43)-.715,row);
      float glow=exp(-dot(d,d)*1.29)*(1.-smoothstep(2.,2.53,P.y));
      lightColor=vec3(.079,.094,.146)+normalLight*(poolRoom?vec3(.421,.457,.485):vec3(.553,.526,.493));
      lightColor+=normalLight*glow*(poolRoom?vec3(.55,.65,.585):vec3(.47,.431,.365));
      lightColor+=vec3(.364,.459,.514)*exp(-abs(p.y-22.4)*1.27)*(.21+.79*normalLight);
      lightColor+=normalLight*vec3(.63,.54,.43)*exp(-abs(p.x-14.41)*1.32-abs(P.y-1.49));
     }else if(p.y<4.35&&p.x<22.){
      lightColor+=vec3(.42,.53,.63)*(.17+.83*normalLight);
     }else if(p.x>22.||p.y<7.5){
      lightColor*=.7+.44*pool;
     }
     if(p.x>=14.&&p.y>=7.5&&p.y<17.&&p.x<=25.3){
      lightColor=vec3(.105,.133,.18)+normalLight*(vec3(.74,.714,.675)+.12*pool);
      if(p.y>15.3)lightColor+=vec3(.06,.09,.12)*normalLight;
     }
    }
    if(base>=0.){
     // Daylight through the external vertical fins, fading towards the interior.
     float u=P.x<side+.01||35.-P.x<side+.01?P.z:P.x;
     float line=abs(fract((u+.48*side+.26*P.y)/.22)-.5);
     float penumbra=.04+.05*side;
     float blind=mix(smoothstep(.12-penumbra,.12+penumbra,line),.52,smoothstep(.02,.10,fwidth((u+.48*side+.26*P.y)/.22)));
     float reach=max(0.,1.-smoothstep(.12,3.7,side+P.y*.78));
     lightColor+=(1.-outdoorNight)*reach*(1.-dim)*vec3(.24,.21,.16)*(blind-.48);
     lightColor*=1.-.09*exp(-3.*max(0.,side));
    }
    vec3 viewDir=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
    float cone=max(0.,dot(v,viewDir));
    vec3 viewP=(viewMatrix*vec4(P+vec3(0.,base,0.),1.)).xyz;
     // Diffuse incidence prevents the beam washing over backs and grazing surfaces.
     vec3 toTorch=normalize(cameraPosition-P-vec3(0.,base,0.));
     vec3 torchFlux=torchLightAt(viewP)*(.21+.79*max(0.,dot(n,toTorch)));
     lightColor+=torchFlux/max(.47,brightness);
    #if K==0
     // Painted walls and lacquered furniture: quiet mottling, not flat plastic.
     col*=.97+.045*grainField(uv*2.4)+.025*grain;
    #elif K==1
     // Honed stone/ceramic tiles, with a recessed 3 mm joint and bevel.
     vec2 tiles=uv/.6;
     float joint=mortar(tiles,.003);
     float bevel=max(0.,mortar(tiles,.011)-joint);
     float cloud=grainField(uv*3.1)+.38*grainField(uv*15.);
     col*=.91+.095*cloud+.045*surfaceDetail(uv,145.)+.06*hash(floor(tiles));
     col*=1.-.037*joint-.015*bevel; // Deep edges already live in the measured stone maps.
    #elif K==2
     // Separate acoustic ceiling panels from the polished floor finish.
     float pores=surfaceDetail(uv,195.);
     col*=.94+.045*grainField(uv*5.)+.065*pores;
     col*=1.-.19*mortar(uv/.6,.005);
    #elif K==3
     // Carpet tiles: alternating tuft direction, coarse and fine fibre structure.
     vec2 tiles=floor(uv/.52);
     vec2 weave=mix(uv,uv.yx,mod(tiles.x+tiles.y,2.))*vec2(7.,132.);
     float fibers=mix(grainField(weave),.5,smoothstep(.4,1.4,max(fwidth(weave.x),fwidth(weave.y))));
     col*=.79+.085*grain+.19*fibers+.095*grainField(uv*15.)+.10*hash(tiles);
     col*=1.-.095*mortar(uv/.52,.003);
    #elif K==8
     // Oak veneer: gently wavering fibres rather than a repeating stripe.
     vec2 wood=uv;
     wood.y+=.021*sin(wood.x*3.2+grainField(wood*3.)*2.)+.009*sin(wood.x*7.7);
     float streak=grainField(wood*vec2(3.,25.));
     float pores=mix(grainField(wood*vec2(3.5,145.)),.5,smoothstep(.4,1.5,max(fwidth(wood.x*3.5),fwidth(wood.y*145.))));
     col*=.70+.29*streak+.14*pores+.075*grainField(wood*vec2(.9,5.));
     // Warm wood remains material colour, not an emissive amber surface.
     col=mix(col,vec3(dot(col,vec3(.299,.587,.114))),.10);
    #elif K==9
     col*=.93+.065*grain+.055*rim;
    #elif K==10
     // Satin brushed metal has elongated scratches and broad, calmer reflections.
     vec2 brush=uv*vec2(147.,4.);
     float lines=mix(grainField(brush),.5,smoothstep(.4,1.4,max(fwidth(brush.x),fwidth(brush.y))));
     col*=.82+.17*lines+.12*grainField(uv*vec2(2.,.65))+.12*rim;
    #elif K==19
     // Smoked mirror with a view-dependent ceiling reveal and diffused light strips.
     vec3 ray=reflect(-v,n);
     vec2 projected=uv+vec2(abs(n.x)>.6?ray.z:ray.x,ray.y)*1.8/max(.15,dot(ray,n));
     float mirrorStrip=abs(mod(projected.x,2.16)-1.08);
     float cove=exp(-abs(projected.y-2.96)*10.);
     col*=.42+.6*rim+.1*grain+.26*smoothstep(.2,.22,mirrorStrip);
     col+=vec3(.69,.73,.76)*(cove+.49*exp(-mirrorStrip*21.)*(1.-smoothstep(2.,2.4,projected.y)));
    #elif K==15
     vec2 weave=uv*vec2(125.,157.);
     vec2 cell=abs(fract(weave)-.5);
     float closeUp=1.-smoothstep(.56,1.44,max(fwidth(weave.x),fwidth(weave.y)));
     if(max(cell.x,cell.y)<.34*closeUp)discard;
     col*=.92+.19*grain;
     col+=vec3(.124)*(1.-closeUp);
    #elif K==20
     vec2 brick=uv*vec2(4.5,12.);
     brick.x+=.5*mod(floor(brick.y),2.);
     float chalk=grainField(uv*1.83)+.39*grainField(uv*9.);
     float seams=mortar(brick,.012);
     col*=.75+.17*chalk+.075*surfaceDetail(uv,155.)+.10*hash(floor(brick))-.15*seams;
    #elif K==21
     vec2 flags=uv/vec2(1.19,.603);
     col*=.73+.21*grainField(uv*1.2)+.12*grainField(uv*9.)+.08*surfaceDetail(uv,150.)+.12*hash(floor(flags))-.18*mortar(flags,.005);
    #elif K==16
     float thread=mix(.5+.5*sin(uv.x*580.),.5,smoothstep(.4,1.5,fwidth(uv.x*580.)));
     col*=.84+.16*grainField(uv*4.)+.07*grain+.065*thread;
    #elif K==17
     float nap=surfaceDetail(uv*vec2(.7,1.3),220.);
      col*=.70+.25*nap+.18*grainField(uv*5.)+.13*grainField(uv*21.);
    #elif K==18
     vec2 plank=vec2(uv.x/.176,(uv.y+hash(vec2(floor(uv.x/.176),3.1))*2.)/1.55);
     vec2 wood=uv;
     wood.x+=.004*sin(wood.y*7.5+grainField(uv*2.)*3.);
     col*=.75+.18*hash(floor(plank))+.15*grainField(wood*vec2(49.,2.))+.11*grainField(wood*vec2(14.,.8));
     col*=1.-.17*mortar(plank,.005);
    #elif K==14
     col*=.82+.15*grainField(uv*5.)+.08*grain;
     col*=1.-.13*grid(uv/.6);
    #elif K==12
     float aggregate=grainField(uv*3.)*.13+grainField(uv*.73)*.23+.11*surfaceDetail(uv,110.);
     col*=.73+aggregate-.19*mortar(uv/3.,.0016);
     if(base<-1.&&P.x<10.41){
      // A continuous polished concrete scan, plus skid tracks swept around the three occupied bays.
      float castMottle=texture2D(siteSlab,uv/3.61).r;
      float overlay=texture2D(siteSlab,vec2(-uv.y,uv.x)/11.9).r;
      col*=.70+castMottle*.43+overlay*.17;
      if(n.y>.79 && P.y<.09){
       float axle=abs(abs(P.z-(9.25+3.3*floor((P.z-9.25)/3.3+.5)))-.85);
       float bend=exp(-axle*10.)*smoothstep(.85,2.,P.x)*(1.-smoothstep(4.5,6.6,P.x));
       col*=1.-bend*(.15+.09*castMottle);
      }
     }
     if(P.x<14.&&P.y<.05){
      float wear=abs(abs(P.x-7.7)-.79);
      col*=1.-.22*exp(-wear*6.);
     }
    #elif K==13
     col*=.76+.18*n.y+.32*rim;
    #elif K==11
     col*=.73+.23*grainField(uv*vec2(2.,19.))+.10*surfaceDetail(uv,82.);
    #endif
    #if K==32 || K==43
     col=C*scan.rgb;
     #if K==43
      // Only repaint the amber enamel of the articulated lamp, retaining bare metal, rubber and bulb.
      if(assetUv.y<.499){
       float enamel=smoothstep(.03,.20,scan.r-scan.g)*smoothstep(.0,.11,scan.g-scan.b);
       col=mix(scan.rgb,C*(.53+.63*scan.r),enamel);
      }
     #endif
    #elif K==33
     col=texture2D(ballSheet,assetUv).rgb*(.69+.31*smoothstep(-.8,.29,n.y));
    #elif K==34
     vec3 R=reflect(-v,n);
     float hood=smoothstep(-.42,.78,R.y),slit=exp(-abs(R.y-.33-.12*R.z)*14.);
     vec3 env=roomReflection(R,1.);
     env=mix(vec3(dot(env,vec3(.30,.59,.11))),env,.52);
     col=C*(.25+.29*hood+.08*slit+.16*rim)+env*(.39+.29*hood);
    #elif K==35 || K==36
     float weave=texture2D(clothWeave,uv*(K==35?8.:11.)).r;
     col=C*(.78+.38*weave+.07*grain+.10*rim);
     #if K==36
      if(n.y>.9){
       vec2 delta=P.xz-vec2(31.94,19.167);
       float row=clamp(floor(delta.y/.0498+.5),0.,4.);
       float slot=clamp(floor(delta.x/.0575+.5*row+.5),0.,row);
       vec2 foot=delta-vec2((slot-row*.5)*.0575,row*.0498)-vec2(.003,.004);
       vec2 cue=P.xz-vec2(32.149,20.361);
       float contact=min(dot(foot,foot),dot(cue,cue));
       col*=1.-.41*exp(-contact*3800.)-.13*exp(-contact*920.);
      }
     #endif
    #elif K==37
     col=texture2D(keySheet,assetUv).rgb;
    #elif K==39
     col=texture2D(pinSheet,assetUv).rgb;
    #elif K==40
     vec3 env=roomReflection(reflect(-v,n),0.);
     col=C*.64+env*vec3(.18,.20,.225)*(.58+rim*1.35);
    #elif K==42
     float grit=texture2D(workStone,uv*2.7).r;
     col=C*(.72+.57*grit+.035*rim);
    #elif K==41
     float lay=grainField(uv*vec2(9.,.7));
     col*=.94+.031*lay+.035*grain;
    #elif K==38
     vec2 phase=uv*vec2(95.,175.);
     float fade=1.-smoothstep(.2,1.35,max(fwidth(phase.x),fwidth(phase.y)));
     vec2 cell=abs(fract(phase)-.5);
     if(max(cell.x,cell.y)<.29*fade && C.r>.19)discard;
     col=C*(.82+.24*grain+.14*rim);
    #endif
    vec3 rgb=col*brightness*lightColor;
    #if (K==32 || K==43) || K==33 || K==34
     vec3 ray=reflect(-v,n);vec2 ceiling=P.xz+ray.xz*(3.04-P.y)/max(ray.y,.12);
     vec2 lamps=abs(mod(ceiling,vec2(2.94,2.98))-vec2(1.47,1.49));
     float reflectedPanel=(1.-smoothstep(.13,.41,max(lamps.x,lamps.y)))*smoothstep(.12,.48,ray.y);
     #if K==32 || K==43
      rgb+=fine.b*vec3(.70,.76,.81)*(reflectedPanel*.46+rim*.28+.09*max(0.,ray.y))*(1.-dim*.89);
     #else
      rgb+=vec3(.92,.93,.91)*(K==33?.72:.80)*reflectedPanel*(1.-dim*.86);
     #endif
    #endif
    #if K==14
     float halo=1.-smoothstep(.012,.167,mod(P.y+.001,.17));
     if(n.y>.6){
      float along=P.x<16.48?11.8-P.z:P.z>11.49?20.4-P.x:P.z>9.08?P.z-9.08:P.x-18.42;
      float gap=P.x<16.48||P.z>11.49?.3:(P.z>9.08?.31:1.98/7.);
      halo=pow(clamp(mod(along,gap)/gap,0.,1.),3.);
     }
     if(n.y<-.6)halo=0.;
     float stepGlow=1.-smoothstep(.0,.132,abs(mod(P.y+.197,.17)-.115));
     rgb+=vec3(1.,.977,.93)*(.035+.46*halo+.19*stepGlow*(1.-abs(n.y)))*mix(1.,.16,dim);
    #endif
    #if K==13 || K==10
     vec3 r=reflect(-v,n);
     float highlight=pow(max(0.,r.y),K==10?9.:22.);
     float metalEdge=exp(-abs(r.y-.24)*(K==10?16.:28.));
     rgb+=vec3(.53,.64,.72)*(highlight*.40+rim*.17+metalEdge*.18)*(1.-dim*.82);
    #endif
    #if K==1 || K==6
     vec3 reflected=reflect(-v,n);
     vec2 pt=P.xz+reflected.xz*(3.1-P.y)/max(.05,reflected.y);
     vec2 delta=mod(pt,3.)-1.5;
     // Diffuse-edged ceiling reflection on a satin floor, fading at grazing angles.
     float spec=exp(-dot(delta,delta)*(K==1?2.3:3.5))*smoothstep(.06,.30,reflected.y);
      spec*=smoothstep(-.2,.3,pt.x)*smoothstep(-.2,.3,pt.y)*(1.-smoothstep(34.7,35.2,pt.x))*(1.-smoothstep(22.2,22.7,pt.y));
     float roughness=.72+.28*grainField(uv*9.);
     rgb+=vec3(.98,.99,1.)*spec*roughness*(.045+rim*.15)*(.92-.75*dim);
    #endif
    #if K==12
     float bar=exp(-abs(P.x-6.7)*.95)*exp(-abs(mod(P.z+1.21,3.3)-1.65)*2.);
     rgb+=up*vec3(.17,.22,.25)*bar*(1.-dim*.85);
     if(base<-1.&&P.x<10.41&&n.y>.72&&P.y<.10){
      vec3 ray=reflect(-v,n);
      vec2 hit=P.xz+ray.xz*2.67/max(.06,ray.y);
      vec2 strip=abs(vec2(hit.x-6.7,mod(hit.y+.65,3.3)-1.65));
      float bloom=exp(-dot(strip*vec2(.8,2.4),strip*vec2(.8,2.4)));
      rgb+=vec3(.34,.38,.38)*bloom*(.18+rim*.67)*(1.-dim*.9)*smoothstep(.06,.3,ray.y);
     }
    #endif
    #if K==6
     // Reflected ceiling panels and the satin band on upstairs booths.
     vec3 bounce=reflect(-v,n);
     vec2 wallReflection=P.xz+bounce.xz*(3.08-P.y)/max(.02,bounce.y);
     vec2 square=abs(mod(wallReflection,3.)-1.5);
     float panel=(1.-smoothstep(.15,.55,max(square.x,square.y)))*smoothstep(.18,.48,bounce.y);
      panel*=smoothstep(.1,.5,wallReflection.x)*smoothstep(.1,.5,wallReflection.y)*(1.-smoothstep(34.4,35.,wallReflection.x))*(1.-smoothstep(21.9,22.5,wallReflection.y));
      panel*=1.-smoothstep(5.,11.,(3.08-P.y)/max(.02,bounce.y));
     float band=base>1.&&P.x>21.9&&P.x<30.1&&P.z>6.5&&P.z<15.?smoothstep(.58,.64,P.y)*(1.-smoothstep(1.73,1.79,P.y)):0.;
     float wipe=grainField(uv*vec2(5.,22.));
     vec3 photo=probeLight(bounce,base<-.5);
     float flashed=smoothstep(.57,.90,photo.r);
     alpha=.025+.20*rim+.18*band+.11*panel+.04*flashed;
     rgb=mix(rgb,photo, (.32+.28*rim)*(1.-.86*dim));
     rgb=mix(rgb,vec3(.74,.81,.86),(.08+.27*panel+.10*band)*(1.-.85*dim));
    #elif K==15
     alpha=.63+.37*closeUp;
    #elif K==4
     rgb=mix(C*1.25,vec3(.09,.12,.16),dim*step(.2,hash(floor(P.xz/3.))));
    #elif K==5
     rgb=C*1.21;
    #elif K==22
      // Dark glass whiteboards: actual room radiance, not an invented ceiling grid.
      vec4 projected=boardVP*vec4(P+vec3(0.,base,0.),1.);
      vec2 reflectedUV=clamp(projected.xy/max(.001,projected.w)*.5+.5,.005,.995);
      bool boardMain=abs(P.x-22.11)<.25;
      float enabled=boardMain?step(.5,boardSide)*(1.-step(1.5,boardSide)):step(1.5,boardSide);
      // Black markerboard is not a mirror: integrate a broad blurred lobe. The
      // mip bias removes sharp silhouettes; tangent offsets approximate brushed wear.
      float breadth=(1.-.33*rim)*(.87+.22*grainField(uv*1.7));
      vec2 dx=vec2(.027,0.)*breadth,dy=vec2(0.,.042)*breadth;
      vec3 room=texture2D(boardMap,reflectedUV,5.).rgb*.22;
      room+=(texture2D(boardMap,reflectedUV+dx,4.6).rgb+texture2D(boardMap,reflectedUV-dx,4.6).rgb+
       texture2D(boardMap,reflectedUV+dy,4.6).rgb+texture2D(boardMap,reflectedUV-dy,4.6).rgb)*.12;
      room+=(texture2D(boardMap,reflectedUV+dx+dy,4.2).rgb+texture2D(boardMap,reflectedUV-dx-dy,4.2).rgb+
       texture2D(boardMap,reflectedUV+dx-dy,4.2).rgb+texture2D(boardMap,reflectedUV-dx+dy,4.2).rgb)*.075;
      float roomY=dot(room,vec3(.2126,.7152,.0722));
      room=mix(vec3(roomY),room,.44)*(.61+.39*smoothstep(.22,.80,roomY));
      float arc=length((uv-vec2(10.24,1.06))*vec2(.89,1.))*.61;
      float erase=grainField(vec2(arc*65.,arc*3.1))*.42+grainField(uv*vec2(1.1,14.))*.33+grainField(uv*3.)*.25;
      float fresnel=.087+.15*pow(1.-abs(dot(v,n)),3.);
      rgb=vec3(.034,.039,.041)*(.71+.41*erase)+rgb*.41;
      rgb+=room*enabled*fresnel*(.82+.24*erase);
    #elif K==7
      float film=grainField(uv*vec2(4.,1.4));
      alpha=.035+.16*rim+(.008+.012*dim)*film;
      rgb=vec3(.43,.56,.65)*(.67-.36*dim)+vec3(pulse*.55);
      vec3 bounce=reflect(-v,n);
      float travel=(3.08-P.y)/max(.02,bounce.y);
      vec2 hit=P.xz+bounce.xz*travel;
      vec2 square=abs(mod(hit,3.)-1.5);
      float panel=(1.-smoothstep(.15,.58,max(square.x,square.y)))*smoothstep(.18,.48,bounce.y)*(1.-dim);
      panel*=smoothstep(.1,.5,hit.x)*smoothstep(.1,.5,hit.y)*(1.-smoothstep(34.4,35.,hit.x))*(1.-smoothstep(21.9,22.5,hit.y))*(1.-smoothstep(5.,11.,travel));
      alpha+=.085*panel+.025*outdoorNight;
      vec3 echo=probeLight(bounce,false);
      alpha+=.04*smoothstep(.52,.92,echo.r)*(.26+.74*rim);
      rgb=mix(rgb,echo*mix(vec3(.82,.93,.95),vec3(.25,.36,.50),outdoorNight),.47)+panel*.27;
    #endif
    rgb=mix(rgb,vec3(.12,.16,.21),smoothstep(4.,38.,dist)*.36);
    // A soft highlight shoulder preserves white/wood texture in the 8-bit target.
     float peak=max(rgb.r,max(rgb.g,rgb.b));
     // Leave headroom for bloom and the post white balance: painted surfaces
     // and wood retain colour variation below luminous fixtures.
     #if K==4 || K==5
      float shoulder=peak>.78?.78+.215*(1.-exp(-(peak-.78)/.215)):peak;
     #else
      float shoulder=peak>.73?.73+.207*(1.-exp(-(peak-.73)/.228)):peak;
     #endif
     rgb*=shoulder/max(peak,.0001);
     #if K==1
      // An opaque surface still writes RGB normally. Unused target alpha identifies
      // polished ceramic for the local reflection pass; carpet must never reflect.
      if(normalGeom.y>.88)alpha=.60+.047*microRough;
     #endif
     gl_FragColor=vec4(rgb+(grain-.5)*.005,alpha);
   }`});
  OfficeProps.material(mat,k,shape);
  // Keep repeated furniture in spatial batches for frustum culling.
  const chunks=new Map();
  for(const item of list){
   const cell=k===6||k===7?4:7;
    // Transparent panes get smaller batches by orientation and position,
    // allowing Three to sort them back-to-front without thousands of draws.
    const key=k===6||k===7?Math.floor(item[0]/cell)+','+Math.floor(item[2]/cell)+','+(item[3]<item[5]?0:1):list.length<150?'all':Math.floor(item[0]/cell)+','+Math.floor(item[2]/cell);
   if(!chunks.has(key))chunks.set(key,[]);
   chunks.get(key).push(item);
  }
  for(const chunk of chunks.values()){
  const group=new T.InstancedMesh(geom,mat,chunk.length),obj=new T.Object3D();
  chunk.forEach(([x,y,z,w,h,d,c,ry,rz,rx=0],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
   scenery.bind(group,i,chunk[i],level)
   group.setMatrixAt(i,obj.matrix);group.setColorAt(i,new T.Color(c).convertLinearToSRGB());
  });
  building.add(group);
  }
 }
}
let x,z,yaw,pitch,moving=0,joyX=0,joyY=0,drag,joyId,storm=0;
const keys=new Set();
let crouch=0
function clear(){crouch=0;strideDistance=0;vertical=0;keys.clear();drag=null;joyId=null;joyX=joyY=0;stick.firstChild.style.transform=''}
function street(u,v){return u<0||v>22.5}
function exteriorPassable(u,v){
 if(!breach.open||level!==0||u< -5.6||u>34.5||v<7||v>35.94)return false
 if(u<0&&v<22.5&&u>-.28&&v<16.66||v>22.5&&u>5.85&&v<22.78)return false
 for(const [x0,x1,z0,z1] of exterior.userData.cars)if(u>x0&&u<x1&&v>z0&&v<z1)return false
 for(const tree of [2.7,14.1,30.9,34.1])if(Math.hypot(u-tree,v-25.8)<.4)return false
 for(let post=10.2;post<35;post+=4.6)if(Math.hypot(u-post,v-25.1)<.3)return false
 return true
}
function free(u,v){
 if(street(u,v)&&!exteriorPassable(u,v))return false
 if(survival&&horde.live.some(e=>!e.health.dead&&e.p.l===level&&Math.hypot(e.p.x-u,e.p.z-v)<.57&&Math.hypot(e.p.x-u,e.p.z-v)<Math.hypot(e.p.x-x,e.p.z-z)))return false
 if(!survival){
 if(chef&&level===-1&&!chef.health.dead&&Math.hypot(chef.p.x-u,chef.p.z-v)<.65&&Math.hypot(chef.p.x-u,chef.p.z-v)<Math.hypot(chef.p.x-x,chef.p.z-z))return false;
 for(const enemy of [wanderer,strongman,victor,maria,eduardo,esteban,jeque,manitas,paco])if(enemy&&!enemy.health.dead&&enemy.p.l===level&&Math.hypot(enemy.p.x-u,enemy.p.z-v)<.6&&Math.hypot(enemy.p.x-u,enemy.p.z-v)<Math.hypot(enemy.p.x-x,enemy.p.z-z))return false;
 if(hunter&&!hunter.health.dead&&hunter.p.l===level&&Math.hypot(hunter.p.x-u,hunter.p.z-v)<.59&&Math.hypot(hunter.p.x-u,hunter.p.z-v)<Math.hypot(hunter.p.x-x,hunter.p.z-z))return false;
 }
 if(obstructs(u,v)||feet>headroom(u,v)+.001)return false
 return !blocked(u,v,walls)
}
function blocked(u,v,list){
 for(const w of list)if(w.top>feet+.0001&&overlaps(w,u,v,w.top===Infinity?.21:.19))return true
 return false
}
// View-space contact shading. Keep the direct path on older graphics hardware.
let post;
const fill=new T.HemisphereLight(0xe0ebff,0xb3a59c),key=new T.DirectionalLight(0xffe8ce),rim=new T.DirectionalLight(0xa5ceff)
key.position.set(-3,5,2);rim.position.set(2,4,-4)
// The same view-space cone for the building, actors and vehicles.
const torchGLSL=`
 uniform float flashlight,torchShadow,torchTexel;
 uniform sampler2D torchDepth;
 uniform mat4 torchProjection;
 // The flashlight sits just right and below the eye rather than at its centre.
 const vec3 torchOffset=vec3(.17,-.13,-.04);
 vec3 torchLight(float cone,float dist){
  // Lens + reflector: a warm centre, neutral transition and wide, weaker spill.
  float r=sqrt(max(0.,1.-cone*cone))/max(.12,cone);
  float core=exp(-r*r*32.),spill=(1.-smoothstep(.42,.70,r))*.29;
  float edge=(r-.235)/.081,collar=.12*exp(-edge*edge);
  float falloff=1.96/(1.+.037*dist*dist)*(1.-smoothstep(17.,25.,dist));
  return flashlight*(vec3(1.,.905,.73)*core+vec3(.86,.91,1.)*spill+vec3(1.,.92,.8)*collar)*falloff;
 }
 float torchLinearDepth(float z){return 1.44/max(.001,24.-z*23.94);}
 float torchVisibility(vec3 viewP){
  if(torchShadow<.5)return 1.;
  vec4 projected=torchProjection*vec4(viewP,1.);
  vec3 q=projected.xyz/projected.w*.5+.5;
  float depth=torchLinearDepth(q.z);
  // Receiver-plane slope compensation keeps shallow floor and ceiling angles
  // from comparing neighbouring depth texels against their own surface.
  float footprint=max(abs(dFdx(depth)),abs(dFdy(depth)));
  float texelRatio=torchTexel/max(.00012,min(length(dFdx(q.xy)),length(dFdy(q.xy))));
  float bias=.018+.006*depth+clamp(footprint*texelRatio*1.22,0.,.42);
  if(projected.w<=0.||q.z<0.||q.z>1.||any(lessThan(q.xy,vec2(.004)))||any(greaterThan(q.xy,vec2(.996))))return 1.;
  float visible=0.;
  // Deterministic 3x3 area filter, wider in the distance; the centre carries most weight.
  for(int j=0;j<9;j++){
   vec2 offset=vec2(mod(float(j),3.)-1.,floor(float(j)/3.)-1.);
   float weight=(2.-abs(offset.x))*(2.-abs(offset.y));
   float sampleDepth=torchLinearDepth(texture2D(torchDepth,q.xy+offset*torchTexel*(.82+.045*depth)).r);
   visible+=weight*smoothstep(-.041,.039,sampleDepth-depth+bias);
  }
  return mix(.117,1.,visible/16.);
 }
 vec3 torchLightAt(vec3 viewP){
  if(flashlight<=0.)return vec3(0.);
  vec3 delta=viewP-torchOffset;
  float dist=length(delta);
  float cone=max(0.,-delta.z/max(.001,dist));
  return torchLight(cone,dist)*torchVisibility(viewP);
 }`
const torchMaterials=new WeakSet();
function lightActor(actor){
 actor.traverse(o=>{
  const material=o.material;
  if(!material?.isMeshStandardMaterial||torchMaterials.has(material))return;
  torchMaterials.add(material);
  // Chain the face-animation material hook instead of dropping it.
  const previous=material.onBeforeCompile,cacheId=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>cacheId+'|torch-v69';
  material.onBeforeCompile=(shader,activeRenderer)=>{
   previous?.call(material,shader,activeRenderer);
   for(const name of ['flashlight','torchShadow','torchDepth','torchProjection','torchTexel'])shader.uniforms[name]=uniforms[name];
   shader.fragmentShader=torchGLSL+"\n"+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(flashlight>0.){
     vec3 V=normalize(vViewPosition);
     float incidence=max(0.,dot(normal,V));
     vec3 beam=torchLightAt(-vViewPosition);
     outgoingLight+=beam*(diffuseColor.rgb*(.18+.82*incidence)+vec3(.06*pow(incidence,32.)));
    }
    #include <opaque_fragment>`).replace('#include <colorspace_fragment>',
     'gl_FragColor = sRGBTransferOETF(gl_FragColor);')
  };
  material.needsUpdate=true;
 })
}
let torchTarget,torchEye,torchDepthMaterial;
const torchOffset=new T.Vector3(.17,-.13,-.04),torchWorldOffset=new T.Vector3();
function updateTorchShadow(){
 uniforms.torchShadow.value=0;
 if(!torch||!renderer.capabilities.isWebGL2||new URLSearchParams(location.search).get('shadow')==='off')return;
 const resolution=qualityTier===2?256:qualityTier===1?384:512;
 if(!torchTarget){
  torchTarget=new T.WebGLRenderTarget(resolution,resolution,{depthBuffer:true});
  torchTarget.depthTexture=new T.DepthTexture(resolution,resolution,T.UnsignedIntType);
  torchEye=new T.PerspectiveCamera(72,1,.06,24);
  torchDepthMaterial=new T.MeshDepthMaterial({side:T.DoubleSide});
  uniforms.torchDepth.value=torchTarget.depthTexture;
 }else if(torchTarget.width!==resolution)torchTarget.setSize(resolution,resolution);
 uniforms.torchTexel.value=1/resolution;
 eye.updateMatrixWorld(true);
 torchWorldOffset.copy(torchOffset).applyQuaternion(eye.quaternion);
 torchEye.position.copy(eye.position).add(torchWorldOffset);
 torchEye.quaternion.copy(eye.quaternion);torchEye.updateMatrixWorld(true);
 uniforms.torchProjection.value.multiplyMatrices(torchEye.projectionMatrix,torchEye.matrixWorldInverse).multiply(eye.matrixWorld);
 // Transparent glazing, particles, decals and the sky must not cast opaque shadows.
 const hidden=[];
 world.traverseVisible(o=>{
  if((o.isMesh||o.isLine||o.isPoints)&&o.material){
   const materials=Array.isArray(o.material)?o.material:[o.material];
   if(o.isLine||o.isPoints||materials.some(m=>m.transparent||!m.depthWrite)){o.visible=false;hidden.push(o)}
  }
 });
 const target=renderer.getRenderTarget(),oldMaterial=world.overrideMaterial;
 try{
  world.overrideMaterial=torchDepthMaterial;
  renderer.setRenderTarget(torchTarget);renderer.clear();renderer.render(world,torchEye);
  uniforms.torchShadow.value=1;
 }finally{
  renderer.setRenderTarget(target);world.overrideMaterial=oldMaterial;
  for(const o of hidden)o.visible=true;
 }
}
let lastTransportRevision=-1;
const avatarSamplePoint=new T.Vector3(),avatarProbe={},avatarLightContext={probe:null,viewQuaternion:null,night:false};
function drawWorld(capture=false){
 if(lastTransportRevision!==scenery.revision){lastTransportRevision=scenery.revision;photometry.refresh()}
 updateTorchShadow();photometry.reflect(renderer,world,eye,qualityTier,level,mainBoard,officeBoard);
 if(post)post.draw();else renderer.render(world,eye)
 // Read the committed light field below the eye. The sample is independent
 // of what is displayed in the camera-local avatar layer.
 avatarSamplePoint.set(eye.position.x,eye.position.y-level*rise-.25,eye.position.z);
 avatarLightContext.probe=photometry.sampleAt(level,avatarSamplePoint,avatarProbe);avatarLightContext.viewQuaternion=eye.quaternion;avatarLightContext.night=night;
 if(exploring&&avatarStudy!=='off')try{
  explorationAvatar?.draw(renderer,{night,torch,level,capture,reduceMotion:reduce.checked,worldView:{pitch,fov:eye.fov,position:eye.position},viewQuaternion:eye.quaternion,probe:avatarLightContext.probe,sceneLights:{fill:fill.intensity,key:key.intensity,rim:rim.intensity,skyColor:fill.color,groundColor:fill.groundColor,keyColor:key.color,rimColor:rim.color,keyDirection:key.position,rimDirection:rim.position}})
 }catch(err){console.warn('Explorer avatar render disabled',err);avatarStudy='off';explorationAvatar?.setMode('off');survey.setAvatar('off','error')}
}

function makePost(){
 if(!renderer.capabilities.isWebGL2||new URLSearchParams(location.search).get('post')==='off')return;
 const target=new T.WebGLRenderTarget(1,1,{samples:Math.min(2,renderer.capabilities.maxSamples||0)});
 target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 const aoTarget=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});
 aoTarget.texture.generateMipmaps=false;
 const aoBlurTarget=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});
 aoBlurTarget.texture.generateMipmaps=false;
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),aoScene=new T.Scene(),blurScene=new T.Scene(),finalScene=new T.Scene();
 const vertexShader=`varying vec2 st;
  void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
 const aoMat=new T.ShaderMaterial({
  uniforms:{depthMap:{value:target.depthTexture},inv:{value:eye.projectionMatrixInverse},viewport:{value:new T.Vector2(1,1)},sampleCount:{value:12}},
  depthTest:false,depthWrite:false,vertexShader,
  fragmentShader:`varying vec2 st;
   uniform sampler2D depthMap;
   uniform mat4 inv;
   uniform vec2 viewport;
   uniform int sampleCount;
   vec3 pointAt(vec2 q){
    q=clamp((floor(q*viewport)+.5)/viewport,.5/viewport,1.-.5/viewport);
    float d=texture2D(depthMap,q).x;
    vec4 p=inv*vec4(q*2.-1.,d*2.-1.,1.);
    return p.xyz/p.w;
   }
   void main(){
    vec3 p=pointAt(st);
    if(-p.z>44.){gl_FragColor=vec4(1.);return;}
    vec2 pixel=1./max(viewport,vec2(1.));
    vec3 xp=pointAt(st+vec2(pixel.x,0.))-p;
    vec3 xm=p-pointAt(st-vec2(pixel.x,0.));
    vec3 yp=pointAt(st+vec2(0.,pixel.y))-p;
    vec3 ym=p-pointAt(st-vec2(0.,pixel.y));
    vec3 raw=cross(abs(xp.z)<abs(xm.z)?xp:xm,abs(yp.z)<abs(ym.z)?yp:ym);
    vec3 n=raw*inversesqrt(max(dot(raw,raw),1.e-14));
    // The volume handles broad furniture shadows. Keep the screen pass local
    // enough that a nearby monitor never stamps its silhouette repeatedly across a desk.
    vec2 scale=vec2(1./inv[0].x,1./inv[1].y)*min(.087,.132/max(.25,-p.z));
    float phase=.34; // Fixed kernel, no screen-space checkerboard or temporal noise.
    vec2 dir=vec2(cos(phase),sin(phase));float occ=0.,count=0.;
    for(int j=0;j<12;j++){
     if(j>=sampleCount)break;
     dir=mat2(-.737,.676,-.676,-.737)*dir;
     float f=(float(j)+.8)/float(sampleCount);
     vec2 q=st+dir*scale*(.48*f*f+.52*f);
     if(any(lessThanEqual(q,vec2(0.)))||any(greaterThanEqual(q,vec2(1.))))continue;
     vec3 diff=pointAt(q)-p;float d2=dot(diff,diff);
     float reach=1.-smoothstep(.015,.083,d2);
     occ+=max(0.,dot(diff,n)-.009)*inversesqrt(.0005+d2)*reach;
     count+=1.;
    }
    float visibility=1.-min(.30,occ*.106*12./max(count,1.))*(1.-smoothstep(27.,44.,-p.z));
    gl_FragColor=vec4(vec3(visibility),1.);
   }`
 });
 const blurMat=new T.ShaderMaterial({
  uniforms:{aoMap:{value:aoTarget.texture},depthMap:{value:target.depthTexture},aoSize:{value:new T.Vector2(1,1)}},
  depthTest:false,depthWrite:false,vertexShader,
  fragmentShader:`varying vec2 st;
   uniform sampler2D aoMap,depthMap;
   uniform vec2 aoSize;
   float zAt(vec2 q){
    float z=texture2D(depthMap,q).r;
    return 6.475/max(.035,185.-z*184.965);
   }
   void main(){
    float center=zAt(st),sum=0.,total=0.;
    vec2 pixel=1./aoSize;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
     vec2 offset=vec2(float(x),float(y));
     vec2 q=clamp(st+offset*pixel,.5*pixel,1.-.5*pixel);
     // A separable Gaussian-like spatial kernel and a depth edge stop.
     float spatial=(x==0?2.:1.)*(y==0?2.:1.);
     float weight=spatial*exp(-abs(zAt(q)-center)*12./(1.+.07*center));
     sum+=texture2D(aoMap,q).r*weight;total+=weight;
    }
    gl_FragColor=vec4(vec3(sum/max(.001,total)),1.);
   }`
 });
 const finalMat=new T.ShaderMaterial({
  uniforms:{projection:{value:eye.projectionMatrix},invProj:{value:eye.projectionMatrixInverse},eyeView:{value:eye.matrixWorldInverse},reflectSteps:{value:13},colorMap:{value:target.texture},depthMap:{value:target.depthTexture},aoMap:{value:aoBlurTarget.texture},aoSize:blurMat.uniforms.aoSize,viewport:aoMat.uniforms.viewport,aoStrength:{value:new URLSearchParams(location.search).get('ao')==='off'?0:1}},
  depthTest:false,depthWrite:false,vertexShader,
  fragmentShader:`varying vec2 st;
   uniform sampler2D colorMap,depthMap,aoMap;
   uniform vec2 aoSize,viewport;
   uniform float aoStrength;
   uniform mat4 projection,invProj,eyeView;
   uniform int reflectSteps;
   float linearDepth(vec2 q){
    float z=texture2D(depthMap,clamp(q,vec2(0.),vec2(1.))).r;
    return 6.475/max(.035,185.-z*184.965);
   }
   vec3 glowAt(vec2 q){
    vec3 col=texture2D(colorMap,clamp(q,vec2(0.),vec2(1.))).rgb;
    float peak=max(col.r,max(col.g,col.b));
    return col*smoothstep(.925,.995,peak);
   }
   vec3 tileReflection(vec3 original,float tag){
    // Project a short ray from the true receiver into the already-rendered scene.
    // Once it leaves the viewport, misses or crosses a depth discontinuity, keep
    // the existing environment term. No expensive second full building render.
    if(tag<.598||tag>.656)return original;
    float z=texture2D(depthMap,st).r;
    vec4 h=invProj*vec4(st*2.-1.,2.*z-1.,1.);
    vec3 origin=h.xyz/h.w,n=vec3(eyeView[1].xyz),incoming=normalize(origin);
    float facing=dot(-incoming,n);
    if(facing<.08||facing>.96||-origin.z>18.)return original;
    vec3 ray=reflect(incoming,n);origin+=n*.032;
    float previous=0.;
    for(int k=0;k<13;k++){
     if(k>=reflectSteps)break;
     float f=(float(k)+1.)/float(reflectSteps);
     float reach=.11+f*f*4.2;
     vec3 q=origin+ray*reach;
     vec4 clip=projection*vec4(q,1.);
     if(clip.w<=0.)break;
     vec2 hit=clip.xy/clip.w*.5+.5;
     if(any(lessThan(hit,vec2(.01)))||any(greaterThan(hit,vec2(.99))))break;
     float behind=-q.z-linearDepth(hit);
     if(behind>0.&&previous<=0.){
      float valid=1.-smoothstep(.09,.47,behind);
      valid*=smoothstep(.01,.11,min(min(hit.x,hit.y),min(1.-hit.x,1.-hit.y)));
      vec2 spread=(.0023+.0014*reach)*vec2(viewport.y/max(1.,viewport.x),1.);
      vec3 r=texture2D(colorMap,hit).rgb*.4;
      r+=(texture2D(colorMap,hit+vec2(spread.x,0.)).rgb+texture2D(colorMap,hit-vec2(spread.x,0.)).rgb+
       texture2D(colorMap,hit+vec2(0.,spread.y)).rgb+texture2D(colorMap,hit-vec2(0.,spread.y)).rgb)*.15;
      float fresnel=.036+.23*pow(1.-facing,3.);
      return mix(original,r,fresnel*valid*(1.-smoothstep(2.4,4.35,reach)));
     }
     previous=behind;
    }
    return original;
   }
   void main(){
    vec4 source=texture2D(colorMap,st);
    vec3 src=tileReflection(source.rgb,source.a);
    if(aoStrength>.5){
     // Depth-aware upsampling suppresses the AO sample pattern while preventing
     // a foreground silhouette from smearing shadows into a distant surface.
     float z=linearDepth(st),sum=0.,total=0.;
     vec2 coord=st*aoSize-.5,base=floor(coord),f=fract(coord);
     for(int j=0;j<4;j++){
      vec2 k=vec2(mod(float(j),2.),floor(float(j)*.5));
      vec2 q=clamp((base+k+.5)/aoSize,.5/aoSize,1.-.5/aoSize);
      vec2 w=mix(1.-f,f,k);
      float bilateral=exp(-abs(linearDepth(q)-z)*16./(1.+.07*z));
      float weight=w.x*w.y*bilateral;
      sum+=texture2D(aoMap,q).r*weight;total+=weight;
     }
     float ao=total>.001?sum/total:1.;
     src*=mix(1.,ao,.92);
    }
    vec2 radius=vec2(viewport.y/max(viewport.x,1.),1.)*.014;
    vec3 glow=glowAt(st+vec2(radius.x,0.))+glowAt(st-vec2(radius.x,0.))+glowAt(st+vec2(0.,radius.y))+glowAt(st-vec2(0.,radius.y));
    src+=glow*.022;
    float lum=dot(src,vec3(.2126,.7152,.0722));
    src*=mix(vec3(.97,1.,1.035),vec3(1.015,1.,.98),smoothstep(.17,.8,lum));
    src*=1.-.10*dot(st-.5,st-.5);
    gl_FragColor=vec4(clamp(src,0.,1.),1.);
   }`
 });
 const quad=new T.PlaneGeometry(2,2);
 aoScene.add(new T.Mesh(quad,aoMat));blurScene.add(new T.Mesh(quad,blurMat));finalScene.add(new T.Mesh(quad,finalMat));
 post={target,aoTarget,resize(w,h){
  target.setSize(w,h);const scale=qualityTier===2?.42:.5;
  aoTarget.setSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
  aoBlurTarget.setSize(aoTarget.width,aoTarget.height);
  aoMat.uniforms.viewport.value.set(w,h);aoMat.uniforms.sampleCount.value=qualityTier===2?8:12;
  finalMat.uniforms.aoSize.value.set(aoTarget.width,aoTarget.height);finalMat.uniforms.reflectSteps.value=qualityTier===2?7:13;
 },draw(){
  renderer.setRenderTarget(target);renderer.render(world,eye);
  if(finalMat.uniforms.aoStrength.value){
   renderer.setRenderTarget(aoTarget);renderer.render(aoScene,cam);
   renderer.setRenderTarget(aoBlurTarget);renderer.render(blurScene,cam);
  }
  renderer.setRenderTarget(null);renderer.render(finalScene,cam);
 }};
}
const qualityProfiles=[1,.84,.75];
const qualitySelect=document.createElement('select');qualitySelect.id='visual-quality';
for(const [value,name] of [['auto','Automática'],['high','Alta'],['stable','Estable']])qualitySelect.add(new Option(name,value));
let visualMode='auto';
try{const saved=localStorage.getItem('pesadilla.visualQuality');if(['auto','high','stable'].includes(saved))visualMode=saved}catch{}
qualitySelect.value=visualMode;
const qualityLabel=document.createElement('label');qualityLabel.append('Calidad gráfica ',qualitySelect);
const qualityOptions=document.querySelector('#light')?.closest('section');
qualityOptions?.insertBefore(qualityLabel,qualityOptions.querySelector('#quality-diagnostic'));
let qualityTier=initialQuality(),lastView='',slowFrames=0,fastFrames=0;
function initialQuality(){return visualMode==='stable'?2:visualMode==='high'?0:matchMedia('(pointer:coarse)').matches?1:0}
const visualSamples=[],visualDrawSamples=[];
let visualMeasurement=null;
function visualStats(){
 const summary=a=>{const x=[...a].sort((a,b)=>a-b);return x.length?{samples:x.length,median:+x[Math.floor(x.length*.5)].toFixed(2),p95:+x[Math.min(x.length-1,Math.floor(x.length*.95))].toFixed(2)}:null};
 const memory=performance.memory,heap=memory&&Number.isFinite(memory.usedJSHeapSize)?{usedBytes:memory.usedJSHeapSize,totalBytes:memory.totalJSHeapSize??null,limitBytes:memory.jsHeapSizeLimit??null}:null;
 return {mode:visualMode,tier:qualityTier,scale:qualityProfiles[qualityTier],rafMs:summary(visualSamples),cpuSubmitMs:summary(visualDrawSamples),
  pixelRatio:visualMeasurement?.pixelRatio??renderer?.getPixelRatio(),canvas:visualMeasurement?.renderedAtMs?[visualMeasurement.width,visualMeasurement.height]:[screen.width,screen.height],textureCount:visualMeasurement?.textureCount??renderer?.info.memory.textures,geometryCount:visualMeasurement?.geometryCount??renderer?.info.memory.geometries,
  measurement:visualMeasurement?{...visualMeasurement}:null,jsHeapBytes:heap};
}
// The building and ring share the same local diagnostic, but the latest
// sample is labelled with its source renderer and never mixes scenes.
function beginVisualMeasurement(scene,tier,scale){
 visualSamples.length=visualDrawSamples.length=0;
 visualMeasurement={profile:visualMode,scene,initialTier:tier,initialScale:scale};
}
function sampleVisualMeasurement(frameMs,drawMs,source,canvas,tier,scale){
 if(!visualMeasurement||document.hidden)return;
 rememberSample(visualSamples,frameMs);rememberSample(visualDrawSamples,drawMs);
 Object.assign(visualMeasurement,{lastTier:tier,scale,renderedAtMs:performance.timeOrigin+performance.now(),pixelRatio:source.getPixelRatio(),width:canvas.width,height:canvas.height,viewportWidth:canvas.clientWidth,viewportHeight:canvas.clientHeight,geometryCount:source.info.memory.geometries,textureCount:source.info.memory.textures});
}
window.visualQuality={get mode(){return visualMode},get scale(){return qualityProfiles[visualMode==='stable'?2:visualMode==='high'?0:qualityTier]},stats:visualStats,beginMeasurement:beginVisualMeasurement,sampleMeasurement:sampleVisualMeasurement};
qualitySelect.onchange=()=>{
 visualMode=qualitySelect.value;qualityTier=initialQuality();slowFrames=fastFrames=0;
 try{localStorage.setItem('pesadilla.visualQuality',visualMode)}catch{}
 resizeGame()
};
function rememberSample(a,value){if(Number.isFinite(value)&&value>0){a.push(value);if(a.length>160)a.shift()}}
function resizeGame(){
 lastView='';
 if(!renderer)return;
 renderer.setPixelRatio(qualityProfiles[qualityTier]*Math.min(devicePixelRatio,1.5,1700/Math.max(innerWidth,innerHeight)));
 renderer.setSize(innerWidth,innerHeight,false);
 post?.resize(screen.width,screen.height);
 eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix();
}

function label(){
 mode.textContent='Luz';mode.setAttribute('aria-pressed',String(!night));mode.setAttribute('aria-label',night?'Encender luz':'Apagar luz');
 lamp.textContent='Linterna';lamp.setAttribute('aria-pressed',String(torch));lamp.setAttribute('aria-label',torch?'Apagar linterna':'Encender linterna');
 for(const i of [-1,0,1])for(const m of floors[i].building.children)if(m.userData.ink)m.material.color.setHex(m.userData.ink).multiplyScalar(night ? .19 : 1);
 uniforms.dim.value=+night;uniforms.flashlight.value=+torch;
}
// Brief outages change illumination only. Hostility starts at the final blackout.
const countdown=document.createElement('span')
countdown.className='hud-countdown'
root.querySelector('.hud-state').append(countdown)
// Absolute times prevent frame drops from extending the truce or a flash.
const outages=[17000,35000,49000,56000]
function powerCut(ms){
 for(const start of outages){
  const t=ms-start
  // A false start, one full second off, then an unstable return.
  if((t>=-390&&t< -220)||(t>=0&&t<1000)||(t>=1160&&t<1410))return true
 }
 // Two failed starts before the permanent blackout.
 return (ms>=58900&&ms<59100)||(ms>=59400&&ms<59700)
}
let adventureMs=0
function advanceAdventure(ms){
 const before=adventureMs
 adventureMs=Math.min(63000,adventureMs+ms)
 const dark=adventureMs>=60000
 const flicker=light.checked&&powerCut(adventureMs)
 if(night!==(dark||flicker)){
  night=dark||flicker;uniforms.pulse.value=0;label()
 }
 if(before<60000&&dark){
  countdown.style.color='#ff947c'
  fx('hit',0)
 }
 if(!ms||Math.ceil(before/1000)!==Math.ceil(adventureMs/1000)||before<60000&&dark){
  const seconds=Math.ceil((60000-adventureMs)/1000)
  countdown.textContent=dark?'¡Corre!':'Apagón · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 }
 countdown.hidden=adventureMs>=63000
}
mode.onclick=()=>{if(!exploring)return;night=!night;storm=performance.now()+3100;label()};
let everydayHands;
// The decorative wrist control only appears in the calm entry area. The
// underlying switch, players, objects, NPCs and camera stay untouched.
const everydayAtEntry=()=>game.active&&!exploring&&!survival&&level===0&&adventureMs<60000&&Math.hypot(x-17.28,z-21.51)<2.1;
lamp.onclick=()=>{torch=!torch;label();if(everydayAtEntry())everydayHands?.play(torch,{reduceMotion:reduce.checked})};
let survival=false,horde,axe,zombieMode,rescue
let victor,maria,eduardo,esteban,jeque,manitas,paco
const duoLoads={}
let strongman,strongmanLoad,wanderer, wandererLoad, chef, chefLoad, hunter, loading, combat
floors.actors=()=>survival?(horde?.live||[]):[hunter,strongman,wanderer,chef,victor,maria,eduardo,esteban,jeque,manitas,paco].filter(Boolean)
floors.occupants=()=>[...floors.actors().filter(e=>e.body().active).map(e=>e.p),{x,z,l:level}]
const bruise=document.createElement('div')
bruise.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse,transparent 23%,#9c0c06b8 100%)'
root.append(bruise)
// Carmelomike, Real shotgun (shot & reload), CC BY 4.0. See in-game credits.
// One mono buffer, in seconds: three reports, action, cartridge.
let shotgunBuffer, loadingShotgun=false, lastReport=-1
async function prepareShotgun(){
 if(!audio||loadingShotgun||shotgunBuffer)return
 loadingShotgun=true
 try{
  const response=await fetch('shotgun.wav')
  if(!response.ok)throw Error(response.status)
  shotgunBuffer=await audio.decodeAudioData(await response.arrayBuffer())
 }catch(error){console.warn('Escopeta sin muestra de audio',error)}
 finally{loadingShotgun=false}
}
prepareShotgun()
function playShotgun(kind){
 if(!shotgunBuffer)return false
 const source=audio.createBufferSource()
 source.buffer=shotgunBuffer
 source.connect(master)
 if(kind==='blast'){
  lastReport=lastReport<0?Math.floor(Math.random()*3):(lastReport+1+Math.floor(Math.random()*2))%3
  source.start(0,lastReport*.8,.8)
 }else if(kind==='pump')source.start(0,2.4,.42)
 else source.start(0,2.82,.34)
 return true
}
// Short, cached mono samples so nearby footsteps can be panned independently.
const sounds=new Map()
function sampleEffect(kind,gain,pan=0){
 if(!audio||audio.state!=='running'||gain<=0||muted)return
 const shot=kind==='suppressed',rate=audio.sampleRate
 let buffer=sounds.get(kind)
 if(!buffer){
  buffer=audio.createBuffer(1,Math.ceil(rate*(shot?.42:.24)),rate)
  const out=buffer.getChannelData(0)
  let low=0,mid=0
  for(let i=0;i<out.length;i++){
   const t=i/rate,n=Math.random()*2-1
   low+=(n-low)*(1-Math.exp(-1800/rate))
   mid+=(n-mid)*(1-Math.exp(-13000/rate))
   const env=(start,decay)=>t<start?0:Math.min(1,(t-start)*1500)*Math.exp(-(t-start)*decay)
   // Short gas burst, falling pitch, then the slide opening and closing.
   const v=shot?
    (1.7*mid+.32*n)*env(0,66)+(.88*Math.sin(6.283*(130*t+7*(1-Math.exp(-44*t))))+2.6*low)*env(.001,22)
    +(.54*n+.43*mid)*(env(.043,145)+.87*env(.103,135))+.64*low*env(.06,11):
    (.72*Math.sin(6.283*(94*t+.9*(1-Math.exp(-67*t))))+2.9*low)*env(0,35)
    +(.67*mid+.16*n)*env(.038,27)+.6*low*env(.085,31)
   out[i]=Math.tanh(v)
  }
  sounds.set(kind,buffer)
 }
 const source=audio.createBufferSource(),volume=audio.createGain()
 source.buffer=buffer;volume.gain.value=gain
 if(!shot)source.playbackRate.value=.9+Math.random()*.2
 source.connect(volume)
 if(pan&&audio.createStereoPanner){
  const balance=audio.createStereoPanner();balance.pan.value=pan
  volume.connect(balance).connect(master)
 }else volume.connect(master)
 source.start()
}
// Short excerpts edited from the audio reference supplied for the power glove.
let gloveBuffer,gloveLoading,gloveVoice
async function prepareGlove(){
 if(!audio||gloveBuffer||gloveLoading)return
 gloveLoading=true
 try{
  const res=await fetch('gauntlet.mp3');if(!res.ok)throw Error(res.status)
  gloveBuffer=await audio.decodeAudioData(await res.arrayBuffer())
 }catch(e){console.warn('Guantelete sin audio',e)}
 finally{gloveLoading=false}
}
function playGlove(kind){
 if(!gloveBuffer){prepareGlove();return}
 if(!audio||audio.state!=='running'||muted)return
 if(gloveVoice){
  const t=audio.currentTime
  gloveVoice.g.gain.setTargetAtTime(0,t,.022)
  try{gloveVoice.s.stop(t+.075)}catch{}
 }
 const s=audio.createBufferSource(),g=audio.createGain()
 const voice={s,g};gloveVoice=voice;s.onended=()=>{if(gloveVoice===voice)gloveVoice=null}
 s.buffer=gloveBuffer;g.gain.value=.82;s.connect(g).connect(master)
 const clips={gloveCharge:[0,1.8],gloveFull:[1.8,2.4],gloveBurst:[4.2,2.4]}
 s.start(0,...clips[kind])
}
let strideDistance=0
function fx(kind,d,source){
 if(kind.startsWith('glove'))return playGlove(kind)
 if(kind==='suppressed')return sampleEffect(kind,1.22)
 if(kind==='step'){
  const side=source?((source.x-x)*Math.cos(yaw)-(source.z-z)*Math.sin(yaw))/Math.max(.01,d):0
  return sampleEffect(kind,.69*Math.max(0,1-d/9)**1.5,Math.min(.94,Math.max(-.94,side)))
 }
 if(!audio||!noise||audio.state!=='running'||d>14)return
 // Retain a procedural fallback if the recording is unavailable.
 if((kind==='blast'||kind==='pump'||kind==='shell')&&playShotgun(kind))return
 const vol=Math.min(1,2.3/(d+.1))
 if(kind==='burst'){layer(620,.82,audio.currentTime+.05,.27);layer(2500,.22,audio.currentTime+.1,.32)}
 if(kind==='blast'){
  const t=audio.currentTime
  layer(4100,.62,t,.095);layer(390,1.35,t,.42);layer(105,1.5,t,.68);layer(870,.22,t+.089,.39)
 }
 if(kind==='shell')layer(2100,.18,audio.currentTime,.12)
 if(kind==='pump'){layer(2800,.22,audio.currentTime,.11);layer(950,.33,audio.currentTime+.105,.086)}
 if(kind==='swing')layer(1700,.18*vol,audio.currentTime,.24)
 if(kind==='victor'){layer(4100,.78*vol,audio.currentTime,.065);layer(920,.48*vol,audio.currentTime+.012,.14)}
 if(kind==='paco'||kind==="manitas"||kind==="jeque"||kind==="eduardo"||kind==='esteban'){layer(580,.6*vol,audio.currentTime,.11);layer(2820,.28*vol,audio.currentTime+.04,.17)}
 if(kind==='maria'){layer(175,.94*vol,audio.currentTime,.22);layer(2250,.22*vol,audio.currentTime+.045,.12)}
 if(kind==='bottle'){layer(91,.95*vol,audio.currentTime,.37);layer(390,.42*vol,audio.currentTime+.072,.19)}
 if(kind==='hit'){layer(230,.84,audio.currentTime,.31);layer(840,.28,audio.currentTime,.14)}
}
function struck(){
 fx('hit',0)
 bruise.animate([{opacity:1},{opacity:0}],{duration:reduce.checked?350:670,easing:'ease-out'})
}
let ciegoImages
function loadCiego(){
 return ciegoImages??=Promise.all(['ciego','jersey','sleeves','limbs'].map(name=>fetch(name+'.json').then(r=>r.json()))).then(data=>Promise.all(data.flat().map(async url=>{
  const im=new Image();im.src=url;await im.decode();return im
 }))).catch(err=>{ciegoImages=null;throw err})
}
let chefImages
function loadChef(){
 return chefImages??=fetch('chef.json').then(r=>r.json()).then(data=>Promise.all(data.map(async url=>{
  const im=new Image();im.src=url;await im.decode();return im
 }))).catch(err=>{chefImages=null;throw err})
}
function spawn(){
 for(const [id,current] of Object.entries({victor,maria,eduardo,esteban,jeque,manitas,paco})){
  const load=id==='paco'?loadPaco:id==="manitas"?loadHandyman:id==="jeque"?loadSheikh:id==='eduardo'||id==='esteban'?loadWind:loadDuo
  if(current)current.reset()
  else if(!duoLoads[id])duoLoads[id]=load(id).then(factory=>{
   const npc=makeHunt(T,world,floors,rise,factory(),struck,fx,lightActor)
   if(id==='victor')victor=npc
   else if(id==='maria')maria=npc
   else if(id==='eduardo')eduardo=npc
   else if(id==="esteban")esteban=npc
   else if(id==="manitas")manitas=npc
   else if(id==='paco')paco=npc
   else jeque=npc
  }).catch(err=>{delete duoLoads[id];console.error(err)})
 }
 if(strongman)strongman.reset()
 else if(!strongmanLoad)strongmanLoad=loadForzudo().then(actor=>{
  strongman=makeHunt(T,world,floors,rise,actor,()=>{fx('bottle',0);struck()},fx,lightActor)
 }).catch(e=>{strongmanLoad=null;console.error(e)})
 if(wanderer)wanderer.reset()
 else if(!wandererLoad)wandererLoad=loadCiego().then(images=>{wanderer=makeHunt(T,world,floors,rise,makeCiego(images),struck,fx,lightActor)}).catch(e=>{wandererLoad=null;console.error(e)})
 if(chef)chef.reset()
 else if(!chefLoad)chefLoad=loadChef().then(images=>{chef=makeHunt(T,world,floors,rise,makeChef(images),struck,fx,lightActor)}).catch(e=>{chefLoad=null;console.error(e)})
 if(hunter){hunter.reset();return}
 if(!loading)loading=gonzaloImages().then(images=>{
   hunter=makeHunt(T,world,floors,rise,makeGonzalo(images),struck,fx,lightActor)
 }).catch(err=>{
   console.error(err);loading=null;hint.textContent='No se pudo cargar a Gonzalo. Vuelve al menú y reintenta.';hint.style.opacity=1
 })
}
document.addEventListener('visibilitychange',()=>{
 if(game.active)lastTime=performance.now()
})
function tick(t){
 if(!game.active)return;
 requestAnimationFrame(tick);
 const dtLift=Math.max(0,(t-lastTime)/1000);
 const dt=Math.min(.05,dtLift);lastTime=t;
 if(document.hidden||editor.open||survival&&horde.over)return
 if(!survival&&!exploring&&adventureMs<63000)advanceAdventure(dtLift*1000)
 const weather=breach.update(dtLift,x,z,level,!exploring&&!(survival&&horde.intro))
 swing(dt);
 advanceLift(Math.min(.25,dtLift));
 const key=c=>+keys.has(c);
 if(!(survival&&horde.intro))yaw+=dt*1.84*(key('ArrowLeft')-key('ArrowRight'));
 const f=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')-joyY;
 const s=key('KeyD')-key('KeyA')+joyX;
 const low=!exploring&&!(survival&&horde.intro)&&(key('ShiftLeft')||key('ShiftRight'))
 crouch=T.MathUtils.clamp(crouch+(low?1:-1)*dt*6,0,1)
 const sprint=key('KeyC')||Math.hypot(joyX,joyY)>.94
 const speed=(low?1.12:sprint?4.1:2.24)*dt/Math.max(1,Math.hypot(f,s));
 const dx=(s*Math.cos(yaw)-f*Math.sin(yaw))*speed,dz=(-f*Math.cos(yaw)-s*Math.sin(yaw))*speed;
 if(exploring)fly(dt,f,s,key);else if(!passenger&&!(survival&&horde.intro)){
  const oldX=x,oldZ=z
  movePlayer(dx,dz,dt);
  const distance=Math.hypot(x-oldX,z-oldZ)
  if(grounded&&distance>dt*2.7&&distance<.32){
   strideDistance+=distance
   if(strideDistance>=1.05){strideDistance-=1.05;sampleEffect('step',.46)}
  }else strideDistance=0
 }
 if(!exploring&&!(survival&&horde.intro))moving+=(f||s)?dt*(low?4.5:9):0;
 for(const i of [-1,0,1])floors[i].building.visible=showStorey(i);
 car.visible=passenger||docked();
 eye.position.set(x,exploring?flyY:(passenger?carY:elevation()+feet)+1.61-.64*crouch+(reduce.checked?0:(.017-.011*crouch)*Math.sin(moving)),z);
 eye.rotation.set(pitch,yaw,0,'YXZ');
 const name=rooms.find(([,l,a,r,b])=>x>=l&&x<=r&&z>=a&&z<=b)?.[0];
 const place=level===0&&street(x,z)&&!exploring?'Exterior · Calle M':passenger?'Ascensor · '+floorCode(Math.round(carY/rise)):inCar()?floorCode(level)+' · Ascensor':floorCode(level)+' · '+(onStairs()?'Escalera':name||'Distribuidor');
 if(!exploring&&!survival)showLift();
 if(root.querySelector('b').textContent!==place)root.querySelector('b').textContent=place;
 if(t>storm){
  storm=t+12000+rnd()*14000
  if(exteriorLighting.dim.value&&!exploring){thunder();uniforms.pulse.value=light.checked?1:0}
 }
 if(exploring||(!survival&&adventureMs<60000&&night))uniforms.pulse.value=0;
 uniforms.pulse.value*=Math.exp(-dt*3.2);
 const flash=uniforms.pulse.value+(survival?horde.flash:0)
 fill.intensity=(night?.14:1.12)+flash
 key.intensity=night?.10:1.49
 rim.intensity=(night?.30:.94)+flash*2
 if(!exploring&&!survival){
 const player={x,z,l:level,feet,grounded,crouch},safe=passenger||inCar()||inThreshold()
 for(const npc of floors.actors()){
  npc.tick(dt,player,npc===chef?passenger:safe,openAngle,adventureMs<60000,true)
  if(passenger)npc.root.visible=false
 }
 }
 // A still viewpoint doesn't need to redraw the full scene between lightning strikes.
 scenery.tick(dt);
 const view=[scenery.revision,floors.changeLog.length,feet,flyY,crouch,paco?.root.visible,manitas?.root.visible,jeque?.root.visible,eduardo?.root.visible,esteban?.root.visible,victor?.root.visible,maria?.root.visible,strongman?.root.visible,wanderer?.root.visible,chef?.root.visible,hunter?.root.visible,state,destination,carY,doorGap,openAngle,serverGap,x,z,yaw,pitch,level,night,torch,moving,uniforms.pulse.value.toFixed(3)].join('/');
 const swinging=!exploring&&combat.tick(dt,eye,[hunter,chef,wanderer,strongman,victor,maria,eduardo,esteban,jeque,manitas,paco].filter(Boolean),{x,z,l:level,feet,grounded,crouch},openAngle,passenger||inCar()||inThreshold(),night,torch,moving,uniforms.pulse.value)
 if(everydayHands?.needsFrame()&&!everydayAtEntry())everydayHands.reset();
 const rainFrame=raining()&&!breach.open&&t-lastRainFrame>41;
 if(!everydayHands?.needsFrame()&&!(exploring&&explorationAvatar?.needsFrame())&&!rainFrame&&!weather&&view===lastView&&!paco?.root.visible&&!manitas?.root.visible&&!jeque?.root.visible&&!eduardo?.root.visible&&!esteban?.root.visible&&!victor?.root.visible&&!maria?.root.visible&&!strongman?.root.visible&&!wanderer?.root.visible&&!chef?.root.visible&&!hunter?.root.visible&&!swinging)return;
 if(!survival&&lastView!==view)inspectPC();
 lastView=view;
 // Automatic mode steps resolution and AO sample density down, never removes the
  // complete post process. Explorer controls do not trigger a slow-down at rest.
  if(visualMode==='auto'&&(!exploring||f||s)){
   if(dtLift>.043)slowFrames++;else slowFrames=Math.max(0,slowFrames-2);
   if(dtLift<.022)fastFrames++;else fastFrames=Math.max(0,fastFrames-12);
   if(slowFrames>=36&&qualityTier<2){qualityTier++;slowFrames=fastFrames=0;resizeGame()}
   else if(fastFrames>=270&&qualityTier>0){qualityTier--;slowFrames=fastFrames=0;resizeGame()}
  }
  updateOutside(t);
  const drawStart=performance.now();
  drawWorld();if(!exploring){
   const drawOrdinary=()=>HumanSkin.withSurfaceProbe(T,avatarLightContext,()=>combat.draw(renderer));
   // An everyday switch animation is decorative and never delays the F input.
   if(survival||!everydayHands?.draw(renderer,t,{night,torch,level,probe:avatarLightContext.probe,viewQuaternion:eye.quaternion,reduceMotion:reduce.checked},drawOrdinary))drawOrdinary()
  }
  sampleVisualMeasurement(dtLift*1000,performance.now()-drawStart,renderer,screen,qualityTier,qualityProfiles[qualityTier]);
}
function look(dx,dy){if(survival&&(horde.intro||horde.over))return;yaw-=dx*.0031;pitch=Math.max(-1.43,Math.min(1.43,pitch-dy*.0031))}
function bind(){
 root.querySelector('#jump').onpointerdown=e=>{e.preventDefault();jump()}
 addEventListener('resize',resizeGame);
 addEventListener('blur',clear);
 addEventListener('keydown',e=>{
  if(!game.active)return;
  if(survival&&horde.over){
   if(['KeyM','Escape'].includes(e.code))leave()
   if(!e.repeat&&e.code==='Enter')restart()
   return
  }
  if(survival&&e.code==='KeyR'&&!e.repeat)horde.reload()
  if(editor.open||e.target.matches?.('select,input'))return
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='Escape'||e.code==='KeyM')leave();
  if(e.code==='KeyE'&&breach.arm())return
  if(survival&&horde===rescue&&e.code==='KeyE')rescue.interact()
  if(!survival&&e.code==='KeyE'&&!togglePC()&&!exploring)callLift()
  if(e.code==='KeyF')lamp.click()
  if(e.code==='KeyI')toggleHint()
  if(e.code==='KeyL')mode.click()
  if(exploring){
   if(e.code==='Space')e.preventDefault()
   if(e.code==='KeyH'){clear();survey.setClean(!root.classList.contains('clean'))}
   return
  }
  if(e.code==='Space'){e.preventDefault();if(survival&&horde.intro)combat.strike();else jump()}
  if(e.code==='KeyQ'&&!survival)axe.toggle()
  if(e.code==='KeyX')combat.strike()
  if(inCar()){
   if(['Digit0','Numpad0'].includes(e.code))selectStop(0);
   if(['Digit1','Numpad1'].includes(e.code))selectStop(1);
   if(['Minus','NumpadSubtract','KeyB'].includes(e.code))selectStop(-1);
  }

 });
 addEventListener('keyup',e=>keys.delete(e.code));
 document.addEventListener('mousemove',e=>{if(game.active&&document.pointerLockElement===screen)look(e.movementX,e.movementY)});
 screen.onpointerdown=e=>{
  if(document.pointerLockElement)return;
  screen.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};
 };
 screen.onpointermove=e=>{
  if(freeAim&&game.active&&!document.pointerLockElement&&e.pointerType==='mouse')return look(e.movementX,e.movementY);
  if(drag?.id!==e.pointerId||document.pointerLockElement)return;
  look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
 };
 screen.onlostpointercapture=()=>drag=null;
 screen.onclick=e=>{
  if(exploring||survival&&horde.over||!survival&&aimLift(e))return;
  if(e.pointerType!=='touch'&&e.button===0)combat.strike();
  if(e.pointerType==='mouse')captureMouse();
 };
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joyId=e.pointerId;stick.onpointermove(e)};
 stick.onpointermove=e=>{
  if(joyId!==e.pointerId)return;
  const b=stick.getBoundingClientRect(),radius=b.width/2,dx=e.clientX-b.left-radius,dy=e.clientY-b.top-radius,d=Math.max(b.width*39/112,Math.hypot(dx,dy));
  joyX=dx/d;joyY=dy/d;stick.firstChild.style.transform='translate('+joyX*b.width*36/112+'px,'+joyY*b.width*36/112+'px)';
 };
 stick.onlostpointercapture=()=>{joyId=null;joyX=joyY=0;stick.firstChild.style.transform=''};
}
// Local axes: the entrance and Calle M are at +Z. The south car park is at +X.
// Geometry is deliberately coarse beyond the surrounding industrial estate.
let exterior,sky,breach,stormRain,lastRainFrame=-Infinity;
const fleet=makeFleet(T,uniforms,torchGLSL)
// Exterior luminance is independent of switches inside the building.
const exteriorLighting={...uniforms,dim:{value:1},seed:{value:0},rainClock:{value:0}}
uniforms.outdoorNight=exteriorLighting.dim
function makeOutside(){
 Object.assign(exteriorLighting,window.siteOptics(T))
 const parked=[]
 exterior=new T.Group();world.add(exterior);
 const parts=new Map();
 function put(key,x,y,z,w,h,d,color,ry=0){
  if(!parts.has(key))parts.set(key,[]);
  parts.get(key).push([x,y,z,w,h,d,color,ry]);
 }
 const rect=(...args)=>put('box',...args),lit=(...args)=>put('lit',...args);
 const asphalt=0x52585b,pavement=0xb3ae9f,ink=0x252c32,paint=0xeeeadd;
 // Pavements, loading yard, perpendicular parking and the divided road.
 // Leave the building footprint clear, including the basement stairwell.
 function ground(l,r,t,b,y,h,color){
  for(const [x0,x1,z0,z1] of [[l,r,t,0],[l,r,22.5,b],[l,0,0,22.5],[35,r,0,22.5]])
   rect((x0+x1)/2,y,(z0+z1)/2,x1-x0,h,z1-z0,color);
 }
 ground(-84,116,-65,117,-.38,.24,0x767963);
 ground(-57,91,-36,47.5,-.245,.14,asphalt);
 // Calle M runs along X. Talluntxe P branches towards negative Z.
 rect(17,-.182,32.75,145,.1,12,0x43494c);
 rect(45,-.18,-2.25,17,.094,59.5,asphalt);
 rect(17.5,-.114,24.6,35,.19,4.2,pavement);
 rect(36,-.114,11.5,2,.18,30,pavement);
 rect(17.5,-.074,26.68,35,.24,.15,0xd4cfbf);
 rect(18,-.16,39.2,145,.2,1.6,pavement);
 rect(18,-.2,42.75,145,.22,5.5,0x848450);
 rect(14,-.22,55,196,.14,19,asphalt);
 rect(14,-.154,55,196,.18,1.23,0x777e65);
 for(const z of [45.9,54.25,55.75,64.2])rect(18,-.119,z,145,.009,.092,paint);
 for(let i=-50;i<90;i+=5){
  for(const z of [32,50.2,59.8])rect(i,-.11,z,2.5,.02,.112,paint);
  rect(i,-.11,36.2,1.1,.02,.09,paint);
  rect(i,-.09,55,2,.012,.16,paint,.59);
 }
 for(let i=-26;i<23;i+=5)rect(45,-.115,i,.106,.01,2,paint);
 for(let i=0;i<18;i++){
  const a=Math.PI*(i+.5)/36
  rect(36+9*Math.cos(a),-.11,23+9*Math.sin(a),.11,.02,.82,paint,-a)
 }
 for(let i=0;i<9;i++)rect(42.2+i*.7,-.108,-29,.34,.015,3,paint);
 for(let i=0;i<550;i++)put('foliage',rnd()*106-36,.03,40.1+5.2*rnd(),.31,.19+rnd()*.48,.25,0xa09959);
 function sign(text,x,y,z,w,h,angle,bg,fg='#fff'){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,192);
  ctx.fillStyle=fg;ctx.font='bold italic 125px Arial';ctx.textAlign='center';ctx.fillText(text,384,141,730);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
  panel.rotation.y=angle;panel.position.set(x,y,z);exterior.add(panel)
 }
 function car(x,z,turn=0){
  const color=[0x424d60,0x9c3935,0xced2d4,0x303538,0xe3e1dd,0x737f89][Math.floor(rnd()*6)];
  const type=['estate','saloon','estate','van','saloon','estate','saloon'][parked.length%7]
  parked.push([type,x,-.13,z,turn,type==='van'&&color===0x9c3935?0xdedfde:color])

 }
 // The long axis of each car is local X, with headlights at +X.
 const pi=Math.PI;
 for(let i=-27;i<76;i+=4.95)if(i<35||i>46)car(i,37.28,0)
 for(const x of [4.4,9.5,49,54])car(x,27.92,pi)
 for(const x of [-14,-11,-8,-5,58,61,64,67,70])car(x,28.62,pi/2)
 function bays(x,z,count,step,turn,reverse=false){
  for(let i=0;i<=count;i++){
   const v=z-i*step
   rect(x,-.109,v,5.02,.013,.075,paint,turn)
   if(i<count&&i%8!==5)car(x,v-step/2,turn+((i%4===2)!==reverse?pi:0))
  }
 }
 bays(39.42,16,5,2.93,.52)
 bays(39.42,-7.6,7,2.91,.52,true)
 bays(50.38,26.6,4,2.65,0,true)
 bays(50.38,16,10,2.78,.32,true)
 bays(50.38,-11.8,6,2.65,0,true)
 for(const x of [-22,6,37,59])car(x,48.3)
 for(const x of [-35,-3,24,66])car(x,61.8,pi)
 // Canopy, columns, street corner and motorcycle spaces.
 rect(20.535,3.1,23.89,28.93,.17,2.8,0xaaa8a0)
 const awning=new T.Group();exterior.add(awning);exterior.userData.awning=awning
 const lip=new T.Mesh(new T.BoxGeometry(6.07,.17,2.8),new T.MeshStandardMaterial({color:0xaaa8a0}))
 lip.position.set(3.035,3.1,23.89);awning.add(lip)
 for(let i=1;i<35;i+=4.6){
  if(i<6.07){
   const column=new T.Mesh(new T.CylinderGeometry(.075,.075,3.1,12),new T.MeshStandardMaterial({color:steel}))
   column.position.set(i,1.51,25.1);awning.add(column);continue
  }
  put('trunk',i,1.51,25.1,.143,3.09,.143,steel)
  lit(i,2.99,23.92,.2,.07,.2,0xfff3cf)
 }
 put('trunk',37,1.53,22.3,.065,3.22,.065,steel)
 sign('CALLE   M',37,2.75,22.36,1.06,.47,0,'#23539a')
 sign('P    MOTO',37.06,2.28,22.3,1,.42,pi/2,'#23539a')
 for(let i=0;i<4;i++){
  const z=21.35-i*1.17
  parked.push(['bike',38.4,-.132,z,Math.PI+.17*(i%3-1),[0xba2921,0x222729,0x204273,0x262628][i]])

  rect(38.44,-.106,z+.55,2.61,.015,.053,0xe3ad3d)
 }
 // Gated rear service court and the parked cars behind the fins.
 for(let j=0;j<=41;j++)rect(35,1.64,-j*.22,.085,3.55,.074,0x414951)
 for(const y of [.18,1.24,3.23])rect(35,y,-4.52,.084,.083,9.1,0x515861)
 for(let x=5;x<33;x+=3.2)car(x,-2.61,pi/2)
 car(37.65,-3.3,0);car(37.65,-5.7,pi)
 // Three depth slices per tree. Eight orthographic views are baked from the CC0 source,
 // including views above/below for the flying explorer. The 95 MB mesh never ships.
 const streetTrees=[]
 function tree(x,z,h){
  rect(x,-.025,z,1.56,.11,1.42,0x514c3e)
  const turn=detailRand(x,z,173)*2*Math.PI
  streetTrees.push([x,z,h,turn,detailRand(x,z,61)])
  // Preserve the estate generator sequence used for the surrounding buildings.
  for(let k=0;k<100;k++)rnd()
 }
 for(const x of [2.7,14.1,30.9,34.1])tree(x,25.8,5.35+rnd()*1.31);
 for(let x=-42;x<81;x+=9.75)tree(x,41,4.5+rnd()*3.2);
 for(const z of [1,16.2,22.95])tree(36.1,z,5.15);
 for(let i=0;i<12;i++)tree(4+i*5.8,71,4+rnd()*6);
 {
  const pos=[],uv=[],layers=[],ix=[]
  for(let l=0;l<3;l++){const k=4*l;for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){pos.push(x,y,0);uv.push(x,y);layers.push(l)}ix.push(k,k+1,k+2,k,k+2,k+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('stratum',new T.Float32BufferAttribute(layers,1));g.setIndex(ix)
  const tex=new T.TextureLoader().load('assets/exterior/canopy.webp')
  const mat=new T.ShaderMaterial({uniforms:{...exteriorLighting,trees:{value:tex}},side:T.DoubleSide,
   vertexShader:`attribute float stratum;varying vec2 tile;varying vec3 worldP,tint;
   void main(){
    vec3 cam=cameraPosition-instanceMatrix[3].xyz;float s=length(instanceMatrix[1].xyz);
    vec3 dir=vec3(dot(cam,normalize(instanceMatrix[0].xyz)),cam.y-2.65*s,dot(cam,normalize(instanceMatrix[2].xyz)));
    float a=atan(dir.x,dir.z);float sector=mod(floor(a*.95492966+.5)+6.,6.);
    // Use the nearest photographic direction; keep actual strata in world space so they have parallax.
    float snap=sector*1.04719755,cs=cos(snap),sn=sin(snap),x=(uv.x-.5)*5.28,z=(stratum-1.)*1.00;
    vec3 local=vec3(cs*x+sn*z,uv.y*4.81-.18,-sn*x+cs*z);
    if(abs(dir.y)>.94*length(dir.xz)){
     sector=dir.y<0.?6.:7.;local=vec3(x,2.65+(sector<6.5?-1.:1.)*z,(.5-uv.y)*5.28);
    }
    vec2 inset=clamp(uv,vec2(.002),vec2(.998));
    tile=vec2((mod(sector,4.)+inset.x)*.25,1.-(floor(sector*.25)*3.+stratum+1.-inset.y)/6.);
    worldP=(instanceMatrix*vec4(local,1.)).xyz;tint=instanceColor;
    gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
   }`,
   fragmentShader:`uniform float dim,pulse;uniform sampler2D trees;varying vec2 tile;varying vec3 worldP,tint;
   ${torchGLSL}
   void main(){
    vec4 leaf=texture2D(trees,tile);if(leaf.a<.32)discard;
    vec3 c=leaf.rgb*tint*(mix(vec3(1.),vec3(.13,.21,.26),dim)+vec3(.72,.86,1.)*pulse);
    c+=leaf.rgb*torchLightAt((viewMatrix*vec4(worldP,1.)).xyz)*.44;
    float fog=smoothstep(12.,133.,distance(worldP,cameraPosition))*.88;
    gl_FragColor=vec4(mix(c,mix(vec3(.74,.805,.85),vec3(.042,.077,.115),dim),fog),1.);
   }`})
  const mesh=new T.InstancedMesh(g,mat,streetTrees.length),t=new T.Object3D()
  const poses=streetTrees.map(([x,z,h,turn,variant])=>{
   t.position.set(x,-.11,z);t.rotation.y=turn;t.scale.set(h/4.5*.85,h/4.5,h/4.5*.85);t.updateMatrix()
   return {x,z,h,matrix:t.matrix.clone(),tint:new T.Color(.89+.14*variant,.90+.09*variant,.78+.14*variant)}
  })
  let nearTrees,lastSelection='',close=new Set()
  function placeTrees(positions,mesh){
   mesh.count=positions.length;
   positions.forEach((v,i)=>{mesh.setMatrixAt(i,v.matrix);mesh.setColorAt(i,v.tint)})
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
  mesh.frustumCulled=false;placeTrees(poses,mesh);exterior.add(mesh)
  // 3D leaves and bark in the near field. Card fallback is instant, and older browsers
  // without gzip streams may continue using the six-direction atlas.
  window.sitePackedMesh('tree-near').then(bytes=>{
   const data=new DataView(bytes),n=data.getUint32(0,true),m=data.getUint32(4,true)
   if(n<100||n>65535||8+n*14+m*2!==bytes.byteLength)return null
   const position=new Float32Array(n*3),normal=new Float32Array(n*3),pigment=new Uint8Array(n*3),leaf=new Uint8Array(n)
   for(let i=0;i<n;i++){
    const at=8+i*14
    for(let k=0;k<3;k++){
     position[i*3+k]=data.getInt16(at+k*2,true)*.001
     normal[i*3+k]=data.getInt8(at+6+k)/127
     pigment[i*3+k]=data.getUint8(at+9+k)
    }
    leaf[i]=data.getUint8(at+12)*255
   }
   const model=new T.BufferGeometry()
   model.setAttribute('position',new T.BufferAttribute(position,3))
   model.setAttribute('normal',new T.BufferAttribute(normal,3))
   model.setAttribute('pigment',new T.BufferAttribute(pigment,3,true))
   model.setAttribute('leaf',new T.BufferAttribute(leaf,1,true))
   model.setIndex(new T.BufferAttribute(new Uint16Array(bytes,8+n*14,m),1))
   model.computeBoundingSphere()
   const material=new T.ShaderMaterial({uniforms:exteriorLighting,side:T.DoubleSide,
    vertexShader:`attribute vec3 pigment;attribute float leaf;uniform float dim,rainClock;
      varying vec3 wp,wn,col;varying float softLeaf;
      void main(){
       vec3 p=position;
       float bend=leaf*smoothstep(1.40,4.52,p.y);
       p.x+=dim*bend*(sin(2.8*p.y+rainClock*2.9+instanceMatrix[3].x)*.021 + sin(rainClock*.75+instanceMatrix[3].z)*.055);
       p.z+=dim*bend*.028*cos(rainClock*3.1+3.*p.x);
       wp=(instanceMatrix*vec4(p,1.)).xyz;
       wn=normalize(mat3(instanceMatrix)*normal);
       col=pigment*instanceColor;softLeaf=leaf;
       gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`uniform float dim,pulse;varying vec3 wp,wn,col;varying float softLeaf;
     ${torchGLSL}
     void main(){
      vec3 N=normalize(wn);if(!gl_FrontFacing)N=-N;
      float sun=max(0.,dot(N,normalize(vec3(.33,.90,-.20))));
      float bounce=max(0.,dot(-N,vec3(0.,1.,0.)))*softLeaf*.20;
      float height=clamp(wp.y/6.,0.,1.);
      float occ=mix(.66,1.,smoothstep(.2,.8,height));
      vec3 c=col*(.68+.46*sun+bounce)*occ;
      c*=mix(vec3(1.),vec3(.13,.21,.26),dim)+vec3(.65,.82,1.)*pulse;
      c+=col*torchLightAt((viewMatrix*vec4(wp,1.)).xyz)*(.35+sun*.4);
      float fog=smoothstep(12.,133.,distance(wp,cameraPosition))*.88;
      gl_FragColor=vec4(mix(c,mix(vec3(.74,.805,.85),vec3(.042,.077,.115),dim),fog),1.);
     }`})
   nearTrees=new T.InstancedMesh(model,material,3);nearTrees.count=0;nearTrees.frustumCulled=false;exterior.add(nearTrees)
   lastSelection='ready'
  }).catch(()=>{}) // nonessential asset; far geometry remains available
  exterior.userData.updateTrees=p=>{
   if(!nearTrees)return
   const n=qualityTier===2?1:qualityTier===1?2:3
   const list=poses.map((v,i)=>({i,d:Math.hypot(v.x-p.x,v.z-p.z,Math.max(0,Math.abs((v.h*.5)-p.y)-v.h*.5))})).filter(o=>o.d<(close.has(o.i)?10.5:8.5)).sort((a,b)=>a.d-b.d).slice(0,n).map(o=>o.i).sort((a,b)=>a-b)
   const key=list.join(',');if(key===lastSelection)return
   lastSelection=key;close=new Set(list)
   placeTrees(list.map(i=>poses[i]),nearTrees);placeTrees(poses.filter((_,i)=>!close.has(i)),mesh)
  }

 }
 for(let i=-22;i<70;i+=16){
  put('trunk',i,3.6,40.61,.126,7.45,.126,ink);
  rect(i,7.26,39.73,.125,.1,1.98,ink);
  lit(i,7.19,38.89,.37,.117,.71,0xffd799);
 }
 // Industrial halls. Facades face the office, with glazing, bays and roof lights.
 function shed(x,z,w,d,h,turn,tint,accent){
  function part(u,y,v,a,b,c,col,kind='box'){
   put(kind,x+u*Math.cos(turn)+v*Math.sin(turn),y,z-u*Math.sin(turn)+v*Math.cos(turn),a,b,c,col,turn);
  }
  part(0,h/2-.13,0,w,h,d,tint,'wall');
  part(0,h-.076,0,w+.33,.24,d+.38,0xd5d6cf);
  part(0,h-.61,d/2+.06,w,.49,.09,accent);
  part(0,.53,d/2+.065,w,1.37,.1,0x898e8c);
  for(let u=-w/2+2.51;u<w/2-1;u+=5){
   part(u,h+.25,0,2.02,.54,d*.43,0x99a2a3);
   part(u-2.34,h*.48,d/2+.085,.14,h-.32,.18,0x686e71);
   for(let k=-1;k<=1;k++)part(u+1.29*k,h-2.07,d/2+.108,1.18,1.16,.064,0x485d6a,rnd()<.11?'lit':'box');
   if(rnd()<.58){
    part(u,1.72,d/2+.125,3.59,3.65,.101,0x62696c,'wall');
    for(let k=0;k<8;k++)part(u,.24+k*.43,d/2+.19,3.51,.034,.05,0x9b9d9c);
   }else part(u,1.7,d/2+.086,3.51,1.31,.13,0x374956);
  }
 }
 shed(-12,-9,64,12,8,pi/2,0xdddcd6,0x757d82)
 shed(15,-16,40,13,8,0,0xd1d1c8,0x788084)
 shed(26,-22,18,21,9.5,0,0xba9160,0x927047)
 sign('grupo bilbu',35.03,6.25,-14.8,3.5,1.47,pi/2,'#efeee6','#354879')
 shed(29,-48,17,23,9,-0.02,0x47494a,0x993435)
 sign('WÜRTH',33,7,-36.21,6,1.47,0,'#242933')
 // Taller and tyre warehouse facing the diagonal parking.
 shed(63,-2,62,19,9.5,-pi/2,0xd4d2c9,0xbabfc2)
 rect(53.255,7.09,-2,.058,4.54,62,0x959da4)
 for(let z=-30;z<28;z+=6){
  rect(53.18,5.97,z,.11,1.58,5.25,0x334353)
  for(let i=-2;i<=2;i++)rect(53.115,5.97,z+i,.04,1.61,.054,steel)
 }
 for(const z of [24,8,-8,-24]){
  put('trunk',48.5,3.25,z,.132,6.82,.132,steel)
  for(let j=0;j<11;j++){
   const a=(j+.5)*pi/22
   put('ball',46.7+1.8*Math.cos(a),6.5+1.8*Math.sin(a),z,.29,.29,.112,steel)
  }
  lit(46.6,8.28,z,.92,.11,.32,0xffe8cf)
 }
 // Two fuel canopies seen along Calle M and across the PA-31.
 function station(x,z,rot){
  rect(x,4.88,z,18,.71,12,0x202531,rot)
  rect(x,4.47,z,17.95,.14,11.98,0xd8dada,rot)
  for(const side of [-1,1]){
   const X=x+side*5*Math.cos(rot),Z=z-side*5*Math.sin(rot)
   rect(X,2.13,Z,.81,4.6,.81,steel)
   for(const k of [-1,1]){
    rect(X+k*2*Math.sin(rot),.83,Z+k*2*Math.cos(rot),1,1.94,.7,0xe1e2da)
    lit(X+k*2*Math.sin(rot),4.32,Z+k*2*Math.cos(rot),2,.09,1,0xedfeff)
   }
  }
  sign('REPSOL',x+6.05*Math.sin(rot),4.88,z+6.05*Math.cos(rot),6.8,.72,rot,'#121426')
  put('ball',x+6.05*Math.sin(rot)+4.31*Math.cos(rot),4.92,z+6.05*Math.cos(rot)-4.31*Math.sin(rot),1.15,1.15,1.15,0xf46619)
 }
 station(-23,78,pi);station(-34,30,pi/2)
 for(let i=0;i<6;i++)shed(-29+i*19,103,18.9,18,7+i%3,pi,[0xbbb9ad,0x46505b,0xc3a488][i%3],0x64707d)
 sign('Ferretería Irigaray',28,6,93.67,15,2.4,pi,'#ecece0','#376458')
 for(let j=0;j<36;j++){
  const a=j*6.283/36;
  put('ball',17+Math.cos(a)*113,-4,12+Math.sin(a)*113,47,23+12*rnd(),42,0x65726a);
 }
 exterior.userData.cars=[]
 for(const [type,x,,z,angle] of parked){
  if(x< -9||x>38||z<5||z>39)continue
  const length=type==='van'?2.74:2.52
  const [dx,dz]=angle===pi/2?[1.21,length]:[length,1.21]
  exterior.userData.cars.push([x-dx,x+dx,z-dz,z+dz])
 }
 makeFleet(T,exteriorLighting,torchGLSL)(exterior,parked)
 for(const [kind,list] of parts){
  const geom=kind==='trunk'?new T.CylinderGeometry(.35,.5,1,14):kind==='branch'?bentBranch():kind==='foliage'?irregularCrown():kind==='spray'?leafSpray():kind==='ball'?new T.SphereGeometry(.5,9,7):kind==='round'?padding():new T.BoxGeometry();
  const mat=new T.ShaderMaterial({uniforms:exteriorLighting,side:kind==='spray'?T.DoubleSide:T.FrontSide,defines:{STYLE:({lit:1,wall:2,foliage:3,spray:3,round:4})[kind]||0},
   vertexShader:`varying vec3 p,n,c;
    void main(){p=(instanceMatrix*vec4(position,1.)).xyz;
     mat3 m=mat3(instanceMatrix);n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    c=instanceColor;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec3 p,n,c;uniform float dim,pulse,rainClock;uniform sampler2D siteRoad,siteSlab;
     ${window.siteProbeGLSL}
     ${torchGLSL}
    float hash(vec2 a){vec3 f=fract(a.xyx*.1031);f+=dot(f,f.zyx+33.33);return fract((f.x+f.y)*f.z);}
    float surface(vec2 q,float scale){
      return mix(hash(floor(q*scale)),.5,smoothstep(.35,1.5,max(fwidth(q.x*scale),fwidth(q.y*scale))));
     }
     float field(vec2 q){
      vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
     }
     void main(){
     vec3 v=normalize(cameraPosition-p),norm=normalize(n);
     float d=length(cameraPosition-p);
     float r=max(0.,dot(norm,normalize(vec3(-.3,.87,.39))));
     float grain=surface(p.xz+vec2(.73,.41)*p.y,33.);
     vec3 col=c*(.64+.55*r+.079*grain);
     #if STYLE==2
      float str=(p.x+p.z)*46.;col*=.94+.045*cos(str)*(1.-smoothstep(.5,2.,fwidth(str)));
     #elif STYLE==3
      vec2 canopy=vec2(p.x+p.z*.53+p.y*.24,p.y-p.z*.67);
      col*=.67+.27*surface(canopy,34.)+.25*field(canopy*8.);
     #elif STYLE==4
      col+=pow(max(0.,reflect(-v,norm).y),18.)*.28;
     #endif
     vec3 haze=mix(vec3(.74,.805,.85),vec3(.042,.077,.115),dim);
     col*=mix(vec3(1.),vec3(.123,.204,.32),dim)+pulse*vec3(.74,.89,1.);
     // Link practical lamps to the surface underneath them. Ground colour
      // does not decide whether a pavement can receive light.
      float groundMask=(1.-smoothstep(.03,.09,p.y))*smoothstep(-.75,-.45,p.y)*smoothstep(.65,.97,norm.y);
      if(groundMask>.001){
       float treeD=min(min(abs(p.x-2.7),abs(p.x-14.1)),min(abs(p.x-30.9),abs(p.x-36.1)));
       col*=1.-groundMask*(.30+.13*grain)*exp(-.26*(treeD*treeD+pow(abs(p.z-25.8),2.)));
       col*=1.-groundMask*.19*exp(-.72*abs(p.z-22.5));
       // Tiled scan is filtered by mipmaps at oblique distance; decorative white markings retain their paint.
       float baseLuma=dot(c,vec3(.2126,.7152,.0722));
       float road=1.-smoothstep(.45,.65,baseLuma);
       vec3 grainMap=texture2D(siteRoad,p.xz/3.21).rgb;
       float slab=texture2D(siteSlab,p.xz/3.68).r;
       col*=mix(mix(.86,1.13,slab),.68+.62*grainMap.r,road);
       vec2 mainLamp=vec2(mod(p.x+30.,16.)-8.,p.z-38.89);
       vec2 sideLamp=vec2(p.x-46.6,mod(p.z+16.,16.)-8.);
       vec2 canopyLamp=vec2(mod(p.x+1.3,4.6)-2.3,p.z-23.92);
       float streetPool=exp(-dot(mainLamp*vec2(.37,.32),mainLamp*vec2(.37,.32)));
       float sidePool=exp(-dot(sideLamp*vec2(.32,.43),sideLamp*vec2(.32,.43)));
       float canopyPool=exp(-dot(canopyLamp*vec2(.66,.54),canopyLamp*vec2(.66,.54)))*smoothstep(7.,10.,p.x)*(1.-smoothstep(33.,36.,p.x));
       float doorPool=exp(-pow((p.x-17.5)*.51,2.)-pow((p.z-23.15)*.59,2.));
       vec3 pools=vec3(.39,.25,.115)*streetPool+vec3(.33,.25,.15)*sidePool+vec3(.46,.29,.135)*canopyPool+vec3(.34,.21,.10)*doorPool;
       col+=dim*groundMask*pools*(.86+.14*grain);
       float patches=field(p.xz*vec2(.31,.53)+vec2(4.21,-.57))*.53+field(p.xz*.93)*.31+grainMap.r*.16;
       float puddle=smoothstep(.38,.67,patches);
       float asphalt=1.-smoothstep(.29,.70,dot(c,vec3(.2126,.7152,.0722)));
       float wet=groundMask*(.32+.68*asphalt)*(.27+.73*puddle)*mix(.26,1.,dim);
       col*=1.-wet*.17;
       float grazing=pow(1.-max(0.,dot(v,norm)),3.);
       float sheen1=pow(max(0.,dot(reflect(-normalize(vec3(-mainLamp.x,7.2,-mainLamp.y)),norm),v)),10.);
       float sheen2=pow(max(0.,dot(reflect(-normalize(vec3(-canopyLamp.x,3.,-canopyLamp.y)),norm),v)),8.);
       float broken=.19+.81*smoothstep(.27,.75,field(p.xz*vec2(6.7,1.45))*.73+grainMap.r*.27);
       vec2 cell=p.xz*2.8,idx=floor(cell);
       vec2 centre=vec2(hash(idx),hash(idx+11.7))*.55+.21,delta=fract(cell)-centre;
       float rad=length(delta),phase=fract(rainClock*.95+hash(idx+5.4));
       float ring=sin((rad-phase*.53)*59.)*exp(-abs(rad-phase*.53)*28.)*(1.-phase)*(1.-smoothstep(.03,.16,max(fwidth(cell.x),fwidth(cell.y))));
       vec2 lowSlope=vec2(field(p.xz*3.2)-.5,field(p.xz*3.2+vec2(15.2,38.63))-.5);
       vec2 slope=(grainMap.gb-.5)*(.32-puddle*.27)+lowSlope*(.14-.09*puddle)+dim*ring*delta/max(rad,.02)*.036;
       vec3 nWet=normalize(vec3(slope.x,1.,slope.y));
       vec3 rr=reflect(-v,nWet);
       vec3 probe=probeLight(rr,false);
       float cover=smoothstep(.29,.64,patches)*groundMask;
       float poolWet=(.36+.64*cover)*wet;
       col=mix(col,probe*mix(vec3(.69,.78,.85),vec3(.115,.19,.29),dim),cover*mix(.10,.48,dim)*(.16+.84*grazing));
       // Irregular standing-water reflections evaluated at the real fixtures, not a row
       // of repeated floor bands. Microfacets broaden the projected fixture on rough asphalt.
       vec2 strike=p.xz+rr.xz*7.18/max(.04,rr.y);
       float lampId=floor((strike.x+30.)/16.);
       vec2 lampHit=vec2(strike.x-(16.*lampId-22.),strike.y-38.89);
       float trail=exp(-dot(lampHit*vec2(.89,.38),lampHit*vec2(.89,.38)))*smoothstep(.04,.18,rr.y);
       float lampTint=.74+.25*hash(vec2(lampId,42.));
       vec2 under=p.xz+rr.xz*2.99/max(.04,rr.y);
       float canopyId=floor((under.x+1.3)/4.6);
       vec2 underHit=vec2(under.x-(4.6*canopyId+1.),under.y-23.92);
       float windowBand=exp(-dot(underHit*vec2(1.35,.61),underHit*vec2(1.35,.61)))*smoothstep(.09,.25,rr.y)*smoothstep(8.,10.,under.x)*(1.-smoothstep(33.,36.,under.x));
       col+=vec3(.98,.63,.29)*dim*poolWet*trail*(.17+.83*broken)*lampTint;
       col+=vec3(.93,.65,.38)*dim*poolWet*windowBand*(.25+.75*broken);
       col+=dim*poolWet*vec3(.066,.099,.138)*abs(ring)*smoothstep(.06,.30,grazing);
       col+=wet*(mix(vec3(.20,.24,.29),vec3(.085,.15,.23),dim)*grazing*.73+
        dim*broken*(vec3(.47,.31,.16)*sheen1*exp(-dot(mainLamp,mainLamp)*.013)+vec3(.55,.35,.17)*sheen2*canopyPool+.30*pools));

      }
      vec3 toLamp=normalize(cameraPosition-p);
      col+=c*torchLightAt((viewMatrix*vec4(p,1.)).xyz)*(.22+.55*max(0.,dot(norm,toLamp)));
      #if STYLE==1
      col=mix(col,vec3(1.,.794,.48),dim);
     #endif
     gl_FragColor=vec4(mix(col,haze+vec3(.42,.54,.67)*pulse,smoothstep(12.,133.,d)*.88),1.);
    }`});
  const mesh=new T.InstancedMesh(geom,mat,list.length),o=new T.Object3D();
  list.forEach(([x,y,z,w,h,d,c,ry],i)=>{
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=ry;o.updateMatrix();
   mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c).convertLinearToSRGB());
  });
  exterior.add(mesh);
 }
 sky=new T.Mesh(new T.SphereGeometry(155,42,28),new T.ShaderMaterial({
  uniforms:exteriorLighting,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;uniform float dim,pulse,seed;uniform sampler2D siteSky;
   float h(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float noise(vec2 p){
    vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
    return mix(mix(h(i),h(i+vec2(1,0)),t.x),mix(h(i+vec2(0,1)),h(i+1.),t.x),t.y);
   }
   void main(){
    vec3 v=normalize(ray);
    vec2 q=v.xz/(.15+max(0.,v.y));
    float cloud=.55*noise(q*1.7)+.28*noise(q*4.)+.13*noise(q*10.)+.06*noise(q*28.);
    vec3 overcast=mix(vec3(.815,.85,.86),vec3(.35,.495,.645),smoothstep(0.,.66,v.y));
    vec3 stormSky=mix(vec3(.081,.123,.175),vec3(.034,.064,.108),smoothstep(0.,.65,v.y));
     float layers=.69*cloud+.31*noise(q*2.7+vec2(4.5,-1.7));
     vec3 col=mix(overcast+(.5-cloud)*.42,stormSky*(1.46-layers*1.42),dim);
    // Only the sky hemisphere is carried over: Tajonar keeps its own buildings and horizon.
    vec2 sUV=vec2(atan(v.z,v.x)*.15915494+.53,.5+asin(clamp(v.y,.013,1.))*.31830989);
    vec3 plate=texture2D(siteSky,sUV).rgb;
    float lum=dot(plate,vec3(.2126,.7152,.0722)),cloudMass=clamp((lum-.647)*4.0,0.,1.);
    vec3 dayPlate=mix(vec3(.29,.375,.44),vec3(.90,.93,.945),cloudMass);
    vec3 nightPlate=mix(vec3(.020,.034,.054),vec3(.133,.171,.218),cloudMass);
    col=mix(col,mix(dayPlate,nightPlate,dim),smoothstep(-.018,.12,v.y)*.86);
    float az=atan(v.x,v.z);
    float f=fract(az*.79577472+seed)-.5;
    float y=v.y;
    float zig=.13*(noise(vec2(y*19.,seed))-.5)+.052*(noise(vec2(y*85.,seed))-.5)+.021*(noise(vec2(y*260.,seed))-.5);
    float bolt=abs(f+zig*.61-.18*y);
    float branch=abs(f-zig*.28+.34*(y-.29)-.047);
    float glow=exp(-bolt*34.)*.23+exp(-bolt*458.)+exp(-branch*565.)*.58*(1.-smoothstep(.21,.29,y));
    col+=pulse*vec3(.66,.81,1.)*(.75-cloud*.58+glow*2.1);
    gl_FragColor=vec4(col,1.);
   }`
 }));

 sky.renderOrder=5;exterior.add(sky);makeStormRain();
}
function makeStormRain(){
 // Camera-facing, tapered sub-centimetre streaks in world space. Concentrate drops
 // above the actual sidewalk and street rather than scattering most behind the estate.
 const vertices=[],corners=[],seeds=[],count=3100;
 let state=7429,pick=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<count;i++){
  const side=i%10;
  let x,z;
  if(side<5){x=-3+44*pick();z=26.23+12.8*pick()}
  else if(side<7){x=35.8+9.4*pick();z=-3+30*pick()}
  else if(side<8){x=-7+51*pick();z=-7+6*pick()}
  else if(side<9){x=-8+7.5*pick();z=-4+41*pick()}
  else{x=-12+59*pick();z=39.+11.*pick()}
  const y=pick()*10.4,r=pick()
  for(const [a,b] of [[-1,0],[1,0],[1,1],[1,1],[-1,1],[-1,0]]){vertices.push(x,y,z);corners.push(a,b);seeds.push(r)}
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('dropCorner',new T.Float32BufferAttribute(corners,2))
 geo.setAttribute('rainSeed',new T.Float32BufferAttribute(seeds,1))
 const mat=new T.ShaderMaterial({uniforms:exteriorLighting,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,vertexShader:`
  uniform float rainClock;
  attribute vec2 dropCorner;attribute float rainSeed;
  varying float fade,warm;varying vec2 shape;
  void main(){
   float y=mod(position.y-rainClock*(5.2+rainSeed*6.3),10.4);
   float swing=.90+.15*sin(rainClock*.81+position.z*.043);
   vec3 p=vec3(position.x+y*.032*swing,y,position.z);
   vec3 streak=vec3(.045,.15+.30*rainSeed,.012)*swing;
   vec2 nearLamp=vec2(mod(p.x+30.,16.)-8.,p.z-38.89);
   float falloff=max(.72,(7.3-y)*.85);
   warm=exp(-dot(nearLamp,nearLamp)/(falloff*falloff))*smoothstep(-.2,.7,7.4-y);
   vec2 sideLamp=vec2(p.x-46.6,mod(p.z+16.,16.)-8.);
   warm=max(warm,exp(-dot(sideLamp,sideLamp)*.09)*smoothstep(-.2,1.2,7.4-y));
   float d=distance(cameraPosition,p);
   // Smooth footage-like separation: fine distant rain, sharper near backlit glints.
   fade=(.59+.41*rainSeed)*(1.-smoothstep(10.,35.,d))*smoothstep(.28,1.2,d)*smoothstep(0.,.26,y);
   vec4 vp=viewMatrix*vec4(p+dropCorner.y*streak,1.);
   vec2 axis=normalize((viewMatrix*vec4(streak,0.)).xy);
   vp.xy+=vec2(axis.y,-axis.x)*(dropCorner.x*(.004+.006*rainSeed+clamp(d*.00038,0.,.009)));
   shape=dropCorner;
   gl_Position=projectionMatrix*vp;
  }`,fragmentShader:`
   uniform float dim,pulse;varying float fade,warm;varying vec2 shape;
   void main(){
    float rim=max(0.,1.-shape.x*shape.x);
    float taper=smoothstep(0.,.18,shape.y)*(1.-smoothstep(.52,1.,shape.y));
    float opacity=dim*fade*rim*taper*(.50+.32*warm+.29*pulse);
    gl_FragColor=vec4(mix(vec3(.63,.75,.86),vec3(.97,.79,.53),warm)+pulse*.45,opacity);
   }`
 })
 stormRain=new T.Mesh(geo,mat);stormRain.frustumCulled=false;stormRain.renderOrder=4;exterior.add(stormRain)
}

function raining(){return !!stormRain&&exteriorLighting.dim.value>.5&&level>=0&&!passenger&&!reduce.checked}

function updateOutside(t){
 exterior.userData.awning.visible=!breach.open
 exterior.visible=!passenger&&level>=0;
 if(exterior.visible){exterior.userData.updateFleet?.(eye.position);exterior.userData.updateTrees?.(eye.position)}
 sky.position.copy(eye.position);
 exteriorLighting.seed.value=(storm%999)*.041;
 if(stormRain){
  stormRain.visible=raining()&&!breach.open;
  if(stormRain.visible){
   lastRainFrame=t;exteriorLighting.rainClock.value=t*.001;
   stormRain.geometry.setDrawRange(0,qualityTier===2?9000:qualityTier===1?13800:18600);
  }
 }
}

function restart(){
 captureMouse();
 breach.reset();scenery.reset();shuffleWallpapers()
 clear();setLevel(0);x=17.28;z=21.51;yaw=-.135;pitch=-.046;moving=0
 torch=true;label();resetLift();horde.reset(true);lastTime=performance.now()
}
function enter(explore=false,zombies=false,enemy='gonzalo'){
 if(game.active)return;
 if(!explore)captureMouse();else freeAim=false;
 if(zombies&&enemy!=="rescue")prepareShotgun()
 if(!zombies)prepareGlove()
 root.hidden=false;
 if(!renderer){
  try{
   renderer=new T.WebGLRenderer({canvas:screen,antialias:true,powerPreference:'high-performance'});
   world=new T.Scene();world.add(fill,key,rim);
   eye=new T.PerspectiveCamera(72,1,.035,185);
   beginFloor(0);architecture();reception();furnish();bake();
   beginFloor(1);upper();bake();
   beginFloor(-1);basement();bake();setLevel(0);makePost();makeOutside();buildCar();axe=makeAxe(T,root,screen,fx,floors)
   breach=makeBreach(T,world,root,floors,scenery,rise,reduce,()=>{
    if(light.checked&&!reduce.checked)uniforms.pulse.value=3
   })
   zombieMode=makeSurvival({loadCiego,loadChef,T,world,root,eye,floors,rise,fx,struck,lightActor,restart,leave,reduce,uniforms})
   bind();
  }catch(err){
   console.error(err);hint.textContent='No se pudo iniciar el entorno 3D. Comprueba que WebGL esté disponible.';return;
  }
 }
 breach.reset();scenery.reset()
 survival=zombies
 if(survival&&enemy==='rescue'){
  rescue??=makeRescue({T,world,root,eye,floors,rise,fx,struck,lightActor,restart,leave,reduce,uniforms})
  horde=rescue
 }else horde=zombieMode
 if(survival)horde.enemy=enemy
 combat=survival?horde:axe
 axe.ui.hidden=survival||explore
 exploring=!!explore
 mode.hidden=!exploring
 adventureMs=0
 countdown.hidden=survival||exploring
 countdown.style.color='#ffe1a3'
 root.classList.toggle('exploring',exploring);avatarStudy='off';explorationAvatar?.setMode('off');survey.setAvatar('off');survey.setClean(false)
 shuffleWallpapers()
 focusedPC=null;boardReady=null;pcAction.hidden=true
 flyY=1.61;eye.fov=72;moving=0;slowFrames=0
 game.active=true;$('main').inert=true;scene.classList.remove('haunt');
 lastView="";setLevel(0);resetLift();clear();x=17.28;z=21.51;yaw=-.135;pitch=-.046;
 exteriorLighting.dim.value=1;night=survival;torch=survival;label();qualityTier=initialQuality();visualSamples.length=visualDrawSamples.length=0;resizeGame();combat.reset()
 if(survival){
  for(const npc of [hunter,chef,wanderer,strongman,victor,maria,eduardo,esteban,jeque,manitas,paco])npc?.reset()
 }else if(exploring){
  if(!post){makePost();resizeGame()}
  for(const npc of [hunter,chef,wanderer,strongman,victor,maria,eduardo,esteban,jeque,manitas,paco])npc?.reset()
  const saved=survey.fromURL()
  if(saved)flyTo(saved)
 }else{advanceAdventure(0);spawn();
  if(!reduce.checked){everydayHands??=makeOfficeTouchArt(T,()=>{lastView=''});everydayHands.prepare()}
 }
 const tipMode=exploring?'explore':!survival?'adventure':horde===rescue?'rescue':'survival';
 beginVisualMeasurement(tipMode,qualityTier,qualityProfiles[qualityTier]);
 renderCompactControlTip(hint,tipMode,matchMedia('(pointer:coarse)').matches);
 const showTip=()=>{clearTimeout(tip);setHint($('#hud-hints').checked);if($('#hud-hints').checked)tip=setTimeout(()=>setHint(false),4300)};
 if(survival&&horde.intro){setHint(false);horde.ready=showTip}else showTip()
 lastTime=performance.now();storm=lastTime+6500;requestAnimationFrame(tick);
}
function leave(){
 everydayHands?.reset();
 if(exploring){avatarStudy='off';explorationAvatar?.setMode('off');survey.setAvatar('off')}
 if(survival)horde.stop()
 game.active=false;root.hidden=true;motor(false);clear();clearTimeout(tip);
 if(document.pointerLockElement)document.exitPointerLock();
 if(exploring&&survey.fromURL())history.replaceState(null,'',location.pathname+location.search)
 $('main').inert=false;items[selected].focus();
}
exit.onclick=leave
function openView(){
 if(!survey.fromURL())return
 if(!game.active)enter(true)
 else if(exploring)flyTo(survey.fromURL())
}
addEventListener('hashchange',openView)
queueMicrotask(openView)
return game;
})();
