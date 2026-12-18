'use strict';
window.office=(()=>{
const T=window.THREE,game={active:false,enter},root=document.createElement('div');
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
</style><header><b>00 · Recepción</b><button>Luz</button><button>Linterna</button><button>Menú</button></header><aside><i></i></aside><footer><small></small></footer>`;
const [mode,lamp,exit]=root.querySelectorAll('button'),hint=root.querySelector('small'),stick=root.querySelector('aside');
let renderer,world,eye,screen,lastTime,night=false,torch=false,seed=78,tip;
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const H=3.1, rise=3.4, floors=[];
let walls,batches,rooms,level=0,atlas,a,building;
function beginFloor(index){
 level=index;
 building=new T.Group();building.position.y=index*rise;world.add(building);
 walls=[];batches={};rooms=[];floors[index]={walls,rooms,building};
 atlas=document.createElement('canvas');atlas.width=1792;atlas.height=1152;
 a=atlas.getContext('2d');a.scale(51.2,51.2);a.fillStyle='white';a.fillRect(0,0,35,22.5);
}
const uniforms={dim:{value:0},flashlight:{value:0},pulse:{value:0},shade:{value:null}};
const charcoal=0x333943,black=0x161a21,white=0xe2e3df,steel=0x939ba4,grey=0x74767a,oak=0xba8f64;
function shadow(x,z,w,d,p=.34){
 a.fillStyle='rgba(0,0,0,'+p+')';a.shadowColor='#000';a.shadowBlur=25;a.fillRect(x-w/2,z-d/2,w,d);
}
function block(x,z,w,d){walls.push([x-w/2,x+w/2,z-d/2,z+d/2]);shadow(x,z,w,d)}
function box(x,y,z,w,h,d,c,k=0,shape='cube',ry=0,rz=0,rx=0){
 if(w<=0||h<=0||d<=0)return;
 (batches[shape+':'+k]??=[]).push([x,y,z,w,h,d,c,ry,rz,rx]);
}
function solid(x,z,w,d,h,c,k=0){box(x,h/2,z,w,h,d,c,k);block(x,z,w,d)}
function cylinder(x,y,z,r,h,c,k=0){box(x,y,z,r*2,h,r*2,c,k,'tube')}
function ball(x,y,z,w,h,d,c,tilt=0){box(x,y,z,w,h,d,c,0,'leaf',rnd()*3,tilt)}
function textPanel(text,x,y,z,w,h,angle=0,bg='#20242b',fg='white'){
 const cn=document.createElement('canvas');cn.width=512;cn.height=Math.round(512*h/w);
 const g=cn.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,cn.height);
 if(text==='das·nano'){
  g.fillStyle='#131a2a';g.beginPath();g.arc(128,cn.height/2,119,0,7);g.fill();
  g.font='100px Arial';g.fillStyle='white';g.fillText('das',72,cn.height/2+36);
  g.fillStyle='#47699d';g.fillText('·nano',244,cn.height/2+36);
 }else{
 g.textBaseline='middle';g.textAlign='center';g.fillStyle=fg;g.font='bold '+Math.min(cn.height*.55,420/text.length*1.6)+'px Arial';g.fillText(text,256,cn.height*.51,475)}
 const map=new T.CanvasTexture(cn);map.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.1}));
 mesh.position.set(x,y,z);mesh.rotation.y=angle;mesh.userData.ink=true;building.add(mesh);
}
// Coordinates in metres. Front entrance at z=22.5, looking toward -Z.
function partition(vertical,fixed,start,end,doors=[],style='wall'){
 function piece(u,l,y,h,t,c,k=0,offset=0){
  box(vertical?fixed+offset:u,y,vertical?u:fixed+offset,vertical?t:l,h,vertical?l:t,c,k);
 }
 function run(lo,hi){
  let u=(lo+hi)/2,l=hi-lo;if(l<.01)return;
  block(vertical?fixed:u,vertical?u:fixed,vertical?.14:l,vertical?l:.14);
  if(style==='glass'){
   piece(u,l,1.55,H,.035,0xbcd7e5,6);piece(u,l,1.17,.12,.04,0xbccace,6);
   for(let j=lo;j<hi;j+=1.32)piece(j,.035,1.55,H,.08,black);
   piece(u,l,3,.2,.12,black);
  }else if(style==='window'){
   piece(u,l,.44,.88,.2,grey);piece(u,l,2.83,.54,.2,grey);
   piece(u,l,1.72,1.68,.04,0xa4bfd8,7);
   for(let j=lo;j<hi;j+=1.26)piece(j,.085,1.72,1.75,.21,black);
   for(let j=lo;j<hi;j+=.22)piece(j,.031,1.72,1.72,.055,0x485261);
   piece(u,l,.87,.08,.36,black);piece(u,l,2.55,.1,.23,black);
  }else piece(u,l,H/2,H,.14,style==='dark'?charcoal:0xb5b6b6,style==='dark'?3:0);
  piece(u,l,.06,.12,.17,steel);
 }
 let from=start;
 for(const [u,name,width=1.24] of doors){
  const lo=u-width/2,hi=u+width/2;run(from,lo);from=hi;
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
 slab(-.06,.12,0xb5b3af,1);
 slab(H+.075,.15,0xd8d8d3,2);
 function carpet(x,z,r,b,c=0x585960){box((x+r)/2,.002,(z+b)/2,r-x,.004,b-z,c,3)}
 carpet(0,7.5,14,22.5);carpet(14,12,22,22.5);carpet(30.8,0,35,22.5);
 X(0,0,35,[],'window');Z(0,0,22.5,[],'window');Z(35,0,22.5,[],'window');
 X(22.5,0,14,[],'window');X(22.5,14,22,[],'dark');X(22.5,22,35,[],'window');
 box(17.6,1.3,22.39,2.8,2.6,.07,0x243448);for(let x of [16.2,17.6,19])box(x,1.3,22.32,.06,2.6,.08,steel);
 textPanel('SALIDA',17.6,2.76,22.4,.68,.21,Math.PI,'#157252');
 X(19.7,14,22,[[17.6,'',2.5]],'glass');Z(22,13,22.5,[[18.11,'SALA GRANDE',1.65]],'glass');
 Z(14,16,22.5,[[18.98,'SALA 1',1.16]],'glass');X(16,8.8,14,[[10.1,'SALA 2']],'glass');X(18.32,8.8,14);
 Z(8.8,16,22.5);X(16,0,8.8,[[7.36,'']]);Z(5.95,16,19,[[17.55,'DESPACHO']]);
 X(19,3,8.8,[[7.4,'DESPACHO']]);Z(3,19,22.5);
 room('Sala 1',8.8,18.32,14,22.5);room('Sala 2',8.8,16,14,18.32);
 room('Despacho',3,19,8.8,22.5);room('Despacho',0,16,5.95,22.5);
 X(7.5,0,14,[[4.4,'']]);Z(14,0,7.5,[[3.9,'SALA GRANDE',1.6]],'glass');
 Z(6,7.5,16,[[14.45,'SALA']]);X(13,6,14,[[8.15,'ASEOS',2.65]],'dark');
 Z(10,7.5,11.8,[],'dark');X(11.8,6,10,[[8.2,'WC']],'dark');
 Z(10,11.8,13,[[12.4,'WC',1.02]],'dark');
 room('Aseos',6,7.5,14,13);room('Sala',0,7.5,6,16);room('Sala multiusos',0,0,14,7.5);
 room('Pasillo',6,13,14,16);room('Vestíbulo',14,19.7,22,22.5);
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
  if(x>14&&x<22&&z>7&&z<13)continue;
  if((x+z)%6===0){
   box(x+1.2,3.086,z,.56,.022,.54,steel);
   for(let k=0;k<8;k++)box(x+1.2,3.073,z-.21+.06*k,.46,.007,.022,charcoal);
  }
  box(x,3.085,z,.68,.028,.68,steel);box(x,3.065,z,.61,.025,.61,0xfffdf2,4);
 }
}
// The void is shared by three storeys. Each flight rises ten 17 cm steps.
function slab(y,h,c,k){
 for(const [l,t,r,b] of [[0,0,35,7.5],[0,12,35,22.5],[0,7.5,14,12],[22,7.5,35,12]])
  box((l+r)/2,y,(t+b)/2,r-l,h,b-t,c,k);
}
let leaf,openAngle=0;
function basementDoor(){
 // The opening faces west and is directly beside the lift.
 Z(19.44,12,13.34,[[12.67,'SÓTANO  ↓',1.20]],'dark');
 X(13.32,19.44,22,[],'dark');
 Z(22,13,13.32,[],'dark');
 leaf=new T.Group();leaf.position.set(19.43,0,12.11);building.add(leaf);
 function panel(x,y,z,w,h,d,color){
  const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
  part.position.set(x,y,z);leaf.add(part);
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
 const near=[hunter,wanderer].some(hunter=>hunter&&!hunter.health.dead&&hunter.p.l===0&&Math.abs(hunter.p.x-19.44)<1.65&&hunter.p.z>11.1&&hunter.p.z<13.52)||level===0&&Math.abs(x-19.44)<1.95&&z>11.1&&z<13.52;
 const target=near?Math.PI*.5:0;
 openAngle+=Math.sign(target-openAngle)*Math.min(dt*3.65,Math.abs(target-openAngle));
 leaf.rotation.y=openAngle;
 leaf.children.forEach(part=>part.material.color.copy(part.userData.day??=part.material.color.clone()).multiplyScalar(night?(torch ? .54:.11):1));
}
function core(){
 X(7.5,14,22,[],'dark');Z(14,7.5,13,[],'dark');Z(22,7.5,13,[],'dark');
 const openings=[];
 if(level<1)openings.push([15.27,'',2.34]);
 if(level>-1)openings.push([20.73,'',2.34]);
 X(12,14,22,openings,'dark');
 if(level===0)basementDoor();
 solid(18,10.54,3.04,2.92,H,charcoal);
 if(level!==0)block(level===1?15.26:20.74,10.54,2.5,2.92);
 if(level>-1)box(20.75,-.08,11.9,2.46,.16,.2,grey);
 if(level<1)box(15.26,-.08,11.9,2.46,.16,.2,grey);
 // Lift opens towards the staircase, on the west face of the shaft.
 landingLift();
 textPanel(floorCode(level),18,1.75,12.09,1.3,1.1,0,'transparent');
 if(level===0){
  for(let j=0;j<23;j++)box(19.67+j*.098,1.55,15.34,.073,H,.095,white);
  textPanel('das·nano',20.76,1.98,15.41,2.06,1.04,0,'transparent');
 }else textPanel('ASCENSOR   ←',20.78,1.63,15.38,1.46,.32);
 if(level===1)return;
 box(18,1.61,8.25,7.9,.18,1.5,grey);
 for(let j=0;j<10;j++){
  const h=(j+1)*.17,t=11.66-j*.28;
  for(const [cx,cy,cz,dir] of [[15.26,h,t,1],[20.74,1.7+h,20.8-t,-1]]){
   // The riser ends at the underside of the tread.
   box(cx,cy-.124,cz,2.42,.192,.28,charcoal);
   box(cx,cy-.014,cz,2.43,.028,.28,grey);
   box(cx,cy-.046,cz+dir*.143,2.38,.033,.012,0xfff8e8,5);
   if(j%2===0)for(const side of [-1,1])cylinder(cx+side*1.08,cy+.45,cz,.024,.9,steel,10);
  }
 }
 for(const side of [-1,1])for(const [cx,cy,dir] of [[15.26,1.835,1],[20.74,3.535,-1]])
  box(cx+side*1.08,cy,10.4,.062,.06,3.26,steel,10,'cube',0,0,dir*.546);
 textPanel(floorCode(level+1)+'  →',15.48,2.8,7.59,1.06,.42);
 textPanel('←  '+floorCode(level),20.55,2.8,7.59,1.06,.42);
 for(const x of [14,22])box(x,3.25,10.25,.14,.3,5.5,charcoal);
 box(18,3.25,7.5,8,.3,.14,charcoal);box(18,3.25,10.5,3.1,.3,3,charcoal);
 box(18,3.25,12,8,.3,.14,charcoal);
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
 X(14.82,22,28,[[26.7,'ALMACÉN 2']]);
 Z(28,0,17,[[15.93,'ACTOS',1.47]],'dark');
 X(17,14,28,[[17.15,'COCINA',1.53]]);
 X(17,28,35,[],'dark');Z(28,17,22.5,[[19.87,'BILLAR',1.35]]);
 room('Aseo',10.4,7.5,14,14.65);room('Garaje',0,0,14,22.5);
 room('Laboratorio',14,0,22,4.35);room('Almacén 1',14,4.35,22,7.5);
 room('Almacén 2',22,0,28,14.82);room('Salón de actos',28,0,35,17);
 room('Cocina · Comedor',14,17,28,22.5);room('Billar',28,17,35,22.5);
 room('Distribuidor',14,7.5,28,17);
 for(const x of [12.1,15.8,20.1,24.9,27.3])for(const z of [2.15,5.77,9.6,12.74,15.93]){
  if(x<14&&z<7.5||x>14&&x<22&&z>7.5&&z<12.4)continue;
  box(x,3.04,z,1.19,.09,.32,steel);box(x,2.984,z,1.12,.028,.245,0xe5f4ff,4);
 }
 // Washroom
 solid(11.21,8.92,1.45,.13,2.26,charcoal);
 cylinder(11.28,.23,8.29,.31,.45,white);block(11.28,8.28,.61,.85);
 solid(12.16,10.92,.16,3.92,2.18,charcoal);
 box(11.2,.54,9.52,.58,.92,.27,white);cylinder(11.2,.24,10,.31,.46,white);block(11.2,9.8,.63,1.16);
 solid(13.58,10.96,.62,2.45,.82,white);box(13.88,1.64,10.96,.07,1.36,2.4,steel,10);
 for(const z of [10.35,11.51]){cylinder(13.55,.84,z,.248,.08,steel);cylinder(13.76,.962,z,.03,.23,steel)}
 garage();laboratory();auditorium();canteen();billiards();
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
  cylinder(.65,.42,z,.087,.84,yellow);block(.65,z,.18,.18);
  for(const y of [.28,.58])cylinder(.65,y,z,.089,.14,black);
 }
 box(.18,2.72,4.33,.26,.19,4.92,black);
 textPanel('ACCESO VEHÍCULOS',.324,2.72,4.33,1.84,.19,Math.PI/2,'#1b3735');
 for(const z of [2.08,6.58])box(3.44,.009,z,6.15,.016,.073,yellow);
 for(const side of [-1,1])box(4.56,.009,4.33+side*.25,.84,.015,.103,white,0,'cube',-side*.67);
 box(5.22,.009,4.33,1.88,.015,.103,white);
 // Parked cars facing the aisle
 for(const [z,paint] of [[15.85,0x405166],[9.25,0xaeb2b0],[19.15,0x713436]]){
  const x=3;block(x,z,4.21,1.86);
  box(x,.63,z,4.24,.81,1.86,paint,13,'pad');
  box(x-.24,1.04,z,2.64,.84,1.68,0x1e303d,13,'pad');
  box(x-.29,1.445,z,2.16,.086,1.52,paint,13,'pad');
  for(const s of [-1,1]){
   box(x-.42,1.19,z+s*.847,.093,.53,.052,paint);
   box(x+1,1.08,z+s*.76,.103,.85,.094,paint,0,'cube',0,.41);
   box(x+1.97,.844,z+s*.625,.306,.156,.46,0xb9c5c9,10,'pad');
   box(x+.86,1.055,z+s*.964,.24,.14,.2,paint,13,'pad');
   for(const end of [-1,1]){
    box(x+end*1.31,.349,z+s*.86,.69,.223,.69,0x151619,0,'tube',0,0,Math.PI/2);
    box(x+end*1.31,.349,z+s*.976,.454,.027,.454,steel,10,'tube',0,0,Math.PI/2);
   }
  }
  box(x+2.116,.63,z,.037,.295,1.01,black);
  box(x+2.147,.55,z,.019,.138,.49,white);
 }
}
function laboratory(){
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
 desk(15.84,3.77,-1);desk(20.28,3.77,-1);
 function rack(x,z,angle){
  const dx=angle ? .7:2.43,dz=angle?2.43:.7;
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
 }
 for(const x of [15.74,18.35,20.94])rack(x,6.99,false);
 for(const z of [1.68,4.5,7.32,10.14,12.96]){rack(27.46,z,true);if(z>3)rack(22.59,z,true)}
 for(const z of [5.55,8.31])rack(25,z,true);
}
function auditorium(){
 box(31.52,.009,8.5,6.89,.017,16.82,0x39383e,3);
 solid(31.5,1.21,6.54,2.18,.27,0x422e25,8);
 box(31.5,1.69,.18,4.53,2.36,.144,black);
 box(31.5,1.69,.26,4.32,2.13,.025,0xf0efde);
 textPanel('das·nano',31.5,1.72,.28,2,1,0,'transparent');
 for(const s of [-1,1]){
  for(let j=0;j<9;j++)cylinder(31.5+s*(2.38+j*.127),1.59,.36,.093,2.93,0x5d2026);
  for(let j=0;j<31;j++)box(31.5+s*3.38,1.54,1.03+j*.495,.055,2.9,.425,0x473f3d,9);
  for(let j=0;j<6;j++){
   box(31.5+s*3.32,.31,2.2+j*2.48,.054,.1,.32,0xffbe75,5);
   box(31.5+s*2.76,3,1.16+j*2.56,.18,.09,1.69,0xffdeaa,5);
  }
 }
 box(29.53,.77,1.81,.57,1,.43,oak,8);box(29.53,1.325,1.81,.69,.104,.51,black);
 for(let row=0;row<9;row++)for(const s of [-1,1]){
  const z=4.12+row*1.19;
  block(31.5+s*1.69,z,2.15,.62);
  for(let j=0;j<4;j++){
   const x=31.5+s*(.88+j*.535);
   box(x,.274,z,.129,.52,.33,black);
   box(x,.49,z,.492,.147,.48,0x83343b,9,'pad');
   box(x,.793,z+.252,.498,.725,.138,0x722931,9,'pad',0,0,.116);
   box(x+s*.25,.66,z,.052,.084,.47,black);
  }
 }
 box(31.5,2.85,10.5,.6,.31,.46,white,0,'pad');
 box(31.5,2.84,10.24,.15,.08,.15,black,0,'tube',0,0,Math.PI/2);
}
// Draw the two wall boards at texture resolution, keeping lettering sharp.
function board(x,z,yaw,title,items,w){
 const c=document.createElement('canvas');c.width=1024;c.height=512;
 const g=c.getContext('2d');
 g.fillStyle='#1b2626';g.fillRect(0,0,1024,512);
 g.lineWidth=3;g.strokeStyle='#a6b3a0';g.strokeRect(23,23,978,466);
 g.textAlign='center';g.fillStyle='#e2d7b0';g.font='bold 63px serif';g.fillText(title,512,117);
 g.font='italic 40px serif';g.fillStyle='#afbdb3';
 for(let i=0;i<items.length;i++){
  const y=206+i*73;g.fillText(items[i],512,y);
  g.fillRect(126,y+22,772,1);
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(w,w/2),new T.MeshBasicMaterial({map}));
 mesh.position.set(x,1.74,z);mesh.rotation.y=yaw;mesh.userData.ink=true;building.add(mesh);
}
function beam(a,b,r,color){
 const start=new T.Vector3(...a),end=new T.Vector3(...b),mid=start.clone().lerp(end,.5);
 const delta=end.sub(start),height=delta.length();
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 const rot=new T.Euler().setFromQuaternion(q);
 box(mid.x,mid.y,mid.z,r*2,height,r*2,color,10,'tube',rot.y,rot.z,rot.x);
}
function pendant(x,z){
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
function canteen(){
 board(19.98,17.09,0,'CAFÉ   /   BAR',['Espresso     ·     Cortado     ·     Latte','Té verde     ·     Infusiones','Cacao     ·     Chocolate','Tostadas     ·     Fruta'],2.79);
 for(let j=0;j<19;j++)box(23.34+.214*j,1.55,17.105,.14,3.07,.061,0x805f3e,8);
 for(const px of [24,25.34,26.55]){
  box(px,1.46,17.238,1.03,.057,.295,black);
  for(let k=0;k<3;k++){
   const cx=px+(k-1)*.313;
   cylinder(cx,1.594,17.246,.106,.22,0xb4ab8c);
   for(let l=0;l<7;l++)ball(cx+rnd()*.19-.095,1.793,17.23+rnd()*.14-.07,.088,.365,.092,0x4a7338,rnd()*2-1);
  }
 }
 box(21,.009,19.75,13.83,.017,5.34,0x876446,8);
 box(21,3.041,19.75,13.86,.1,5.34,0x252425);
 solid(14.61,19.8,.94,4.86,.877,0x765039,8);
 box(14.61,.92,19.8,1.05,.085,4.91,steel,10);
 for(let i=0;i<6;i++){
  const z=17.83+i*.78;
  box(14.43,2.08,z,.612,.85,.758,oak,8);
  box(14.73,1.62,z,.037,.036,.76,0xffdd96,5);
  box(15.095,.47,z,.05,.756,.749,oak,8);box(15.13,.68,z,.04,.027,.33,steel);
 }
 box(14.74,.978,19.55,.54,.043,.77,0x485153);
 cylinder(14.45,1.13,19.55,.027,.396,steel);box(14.62,1.318,19.55,.37,.048,.05,steel);
 solid(15.78,21.97,1.01,.86,2.21,steel,10);
 box(15.78,.73,21.529,.98,.032,.035,black);
 box(16.14,1.39,21.47,.046,.52,.059,black);
 solid(19.29,21.99,5.22,.78,.96,0x865d3e,8);
 box(19.29,1,21.99,5.32,.08,.88,black);
 for(const x of [17.52,18.43,19.34]){
  box(x,1.28,21.94,.79,.48,.54,steel,10);
  box(x-.05,1.28,21.659,.59,.36,.028,black);
 }
 box(20.93,1.38,21.95,.58,.7,.59,black,0,'pad');
 box(20.93,1.37,21.64,.44,.42,.06,steel);
 cylinder(20.93,1.143,21.55,.07,.18,white);
 textPanel('das·nano   /   BAR',19.46,2.19,22.41,4.68,.665,Math.PI,'transparent');
 for(const x of [18.84,24.63]){
  table(x,19.36,3.42,.91);box(x,.8,19.36,3.49,.055,.99,oak,8);
  for(let j=0;j<5;j++)for(const s of [-1,1])chair(x+(j-2)*.672,19.36+s*.797,s,black);
  for(let j=-1;j<=1;j++)pendant(x+j*1.147,19.36);
  for(const j of [-1,1]){cylinder(x+j*.8,.92,19.36,.106,.2,white);for(let q=0;q<9;q++)ball(x+j*.8+rnd()*.18-.09,1.08,19.36+rnd()*.14-.07,.07,.25,.076,0x547637,rnd()*2-1)}
 }
 for(let j=0;j<3;j++){
  const x=23.5+j*1.41;
  box(x,.091,21.93,1.4,.164,.81,oak,8);block(x,21.93,1.4,.81);
  box(x,.339,21.93,1.392,.214,.81,charcoal,9,'pad');box(x,.677,22.24,1.39,.65,.2,charcoal,9,'pad');
  box(x,.655,22.02,.44,.429,.18,0xcfc0a2,9,'pad',0,.26);
 }
 plant(27.34,21.74);plant(27.37,17.64);
}
function billiards(){
 board(32.2,22.413,Math.PI,'BOLA  8',['LOCAL              /              VISITANTE','04                  ·                  03','●     ●     ●     ●     ●     ●     ●'],2.24);
 plant(34.4,21.84);plant(28.61,17.6);
 const x=31.64,z=19.82;
 box(31.5,.01,19.75,6.86,.019,5.36,0x59504b,3);
 block(x,z,3.01,1.68);
 for(const s of [-1,1])for(const t of [-1,1])cylinder(x+s*1.132,.34,z+t*.531,.119,.67,0x45271c);
 box(x,.636,z,2.97,.242,1.65,0x58301d,8);
 box(x,.767,z,2.862,.044,1.527,0x177958,9);
 for(const s of [-1,1]){
  box(x,.797,z+s*.788,3.04,.111,.128,0x75412a,8);
  box(x+s*1.46,.797,z,.124,.111,1.48,0x75412a,8);
  for(let j=-1;j<=1;j++)cylinder(x+j*1.4,.859,z+s*.73,.079,.018,black);
  for(let j=-5;j<=5;j++)if(j)cylinder(x+j*.235,.858,z+s*.788,.012,.009,white);
  cylinder(x+s*.76,2.764,z,.013,.68,black);
 }
 box(x,2.377,z,2.15,.162,.382,0x18332e);box(x,2.286,z,2.07,.036,.336,0xffebbc,5);
 const colors=[0xfacc35,0x2b4e93,0xb32e25,0x6c358e,0xe47025,0x208052,0x7e1d25,black];
 for(let i=0;i<5;i++)for(let j=0;j<=i;j++){
  const px=x+.42+i*.066,pz=z+(j-i*.5)*.074;
  ball(px,.826,pz,.074,.074,.074,colors[(i*3+j)%8]);
  if(i>=3)cylinder(px,.826,pz,.0374,.018,white);
 }
 ball(x-.827,.826,z-.12,.074,.074,.074,white);
 for(let i=0;i<6;i++)cylinder(34.78,1.11,19.21+i*.184,.017,1.59,oak);
 for(let y of [.3,1.63])box(34.77,y,19.68,.243,.072,1.36,0x5b3723,8);
 textPanel('BILLAR',31.56,1.69,17.09,1.9,.48,0,'#15352e','#f1ddab');
}

function upper(){
 slab(-.08,.16,0xacaeae,1);
 box(17.5,H+.05,11.25,35,.1,22.5,0xd8d8d3,2);
 X(0,0,35,[],'window');X(22.5,0,35,[],'window');
 Z(0,0,22.5,[],'window');Z(35,0,22.5,[],'window');
 core();lights();
 function rug(l,t,r,b){box((l+r)/2,.002,(t+b)/2,r-l,.004,b-t,0x575a61,3)}
 rug(0,17.15,14.7,22.5);rug(13,0,22,4.62);rug(22,6.63,30,14.85);
 // Two work areas, connected through the central lobby.
 Z(8.1,6.32,17.15,[[15.5,'OESTE',1.5]],'glass');
 Z(12.55,0,13.64,[[5.37,'OESTE',1.47],[8.14,'SERVIDORES']]);
 X(6.32,8.1,12.55);X(9.27,8.1,12.55,[],'dark');
 Z(10.36,9.27,13.64,[],'dark');
 X(13.64,8.1,12.55,[[9.52,'WC',1.04],[11.24,'WC',1.04]],'dark');
 room('Servidores',8.1,6.32,12.55,9.27);
 room('Aseos',8.1,9.27,12.55,13.64);
 room('Sala oeste',0,0,8.1,17.15);room('Sala oeste',8.1,0,12.55,6.32);
 for(let j=0;j<3;j++){
  const cx=8.83+j*.94;
  solid(cx,7.04,.88,1.03,2.18,black);
  for(let n=0;n<16;n++){
   box(cx,.19+n*.12,7.57,.8,.103,.055,0x33383e);
   box(cx-.1,.19+n*.12,7.605,.52,.046,.016,black);
   for(let k=0;k<3;k++)box(cx+.18+k*.047,.19+n*.12,7.606,.018,.014,.012,rnd()<.87?0x7affa1:0xffb746,5);
  }
 }
 for(const cx of [9.2,11.42]){
  cylinder(cx,.24,10,.305,.46,white);
  box(cx,.57,9.57,.61,.74,.27,white);
  block(cx,9.92,.65,1);
  const sx=cx+(cx<10?-.75:.75);
  solid(sx,12.16,.55,1,.8,white);
  cylinder(sx,.82,12.16,.24,.08,steel);
  box(sx+(cx<10?-.15:.15),1.62,12.16,.04,1.05,.95,steel,10);
 }
 Z(22,0,6.63,[[5.57,'ESTE',1.54]],'glass');
 X(4.62,12.55,22,[[20.27,'REUNIÓN',1.37]],'glass');
 meeting(16.9,2.32,5.36,6);
 box(12.66,1.58,2.42,.1,1.28,2.32,black);
 plant(21.27,.77);room('Reunión',12.55,0,22,4.62);
 const cuts=[0,3.32,6.07,10.53,14.7],titles=['RR. HH.','Reunión','Despacho','Contabilidad'];
 const holes=[];
 for(let j=0;j<4;j++){
  const l=cuts[j],r=cuts[j+1],cx=(l+r)/2;
  holes.push([cx,titles[j].toUpperCase(),1.18]);
  Z(r,17.15,22.5);room(titles[j],l,17.15,r,22.5);
  if(j===1)meeting(cx,19.92,1.73,2);
  else{desk(cx,20.1,1);plant(l+.48,21.91);solid(r-.32,21.13,.43,1.91,1.33,white)}
 }
 X(17.15,0,14.7,holes,'glass');
 Z(22,14.85,22.5,[[15.98,'ESTE',1.63]],'glass');
 Z(22,6.63,7.5,[],'dark');Z(22,13,14.85,[],'dark');Z(30,6.63,14.85,[[10.87,'REUNIÓN']],'glass');
 X(6.63,22,30,[[23.07,'A'],[25.72,'B'],[28.36,'C']],'glass');
 X(9.31,22,30);X(11.99,22,30);
 X(14.85,22,30,[[25.04,'D'],[26.96,'E']],'glass');
 for(let j=0;j<3;j++){
  const l=22+j*8/3;if(j)Z(l,6.63,9.31);
  room('Cabina '+'ABC'[j],l,6.63,l+8/3,9.31);
  desk(l+1.47,8.65,-1);
 }
 Z(26,11.99,14.85);
 for(let j=0;j<2;j++){
  meeting(23.63+j*4.74,13.42,1.94,2,true);
  room('Reunión '+'DE'[j],22+j*4,11.99,26+j*4,14.85);
 }
 room('Reuniones',22,9.31,30,11.99);
 meeting(25.64,10.65,4.83,5,true);box(22.12,1.52,10.65,.07,1.08,1.94,black);
 room('Sala este',22,0,35,22.5);room('Distribuidor',0,0,35,22.5);
 for(const z of [2.61,7.1,11.59,15.12]){
  for(const x of [1.86,3.46,5.06])for(const side of [-1,1])desk(x,z+.4*side,side);
 }
 for(let cx of [8.16,9.76])for(let side of [-1,1])desk(cx,2.61+.4*side,side);
 for(let cx of [24.49,26.09,27.69,29.29,30.89,32.49])for(let cz of [2.85,19.37])for(let side of [-1,1])desk(cx,cz+.4*side,side);
 for(const cz of [7.48,10.77,14.06])desk(33.49,cz,1);
 for(const [cx,cz] of [[.62,.68],[7.44,6.89],[13.16,6.98],[21.16,21.71],[30.67,14.32],[34.34,.68],[34.4,21.79]])plant(cx,cz);
 solid(18.25,21.89,4.85,.84,.36,oak,8);
 box(18.25,.46,21.89,4.85,.22,.81,charcoal,9,'pad');
 box(18.25,.81,22.22,4.85,.71,.17,charcoal,9,'pad');
}
function floorCode(i){return i===-1?'−1':'0'+i}
function setLevel(i){level=i;walls=floors[i].walls;rooms=floors[i].rooms}
function onStairs(){return x>14&&x<22&&z<12&&z>7.5}
function nearStairDoors(){return x>13&&x<23&&z>=12&&z<16}
function elevation(){
 if(!onStairs())return level*rise;
 const slope=Math.max(0,Math.min(1,(11.8-z)/2.8));
 return (level+(x<18?1:-1)*slope*.5)*rise;
}
function walk(dx,dz){
 const old=x;
 if(level===0&&z>12&&z<13.34&&openAngle<1.28&&Math.abs(x+dx-19.44)<.27)dx=0;
 if(free(x+dx,z))x+=dx;
 if(free(x,z+dz))z+=dz;
 // Only crossing the centre of the landing changes floors.
 if(onStairs()&&z<9.1&&(old<18)!==(x<18))setLevel(level+(x>old?1:-1));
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
  solid(20.73,14.32+s*.935,2.24,.09,H,charcoal);
  solid(19.56,14.32+s*.878,.17,.16,2.35,steel,10);
 }
 box(19.56,2.675,14.32,.17,.85,1.94,charcoal);
 box(19.5,2.315,14.32,.15,.15,1.89,steel,10);
 box(19.59,.011,14.32,.31,.022,1.62,steel,10);
 const panel=liftPart(building,19.44,1.21,15.19,.068,.326,.153,0x19232c);
 const button=liftPart(building,19.39,1.21,15.19,.045,.095,.095,0xdeecf4);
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

function reception(){
 core();
 solid(19.95,16.14,3.18,.69,1.04,white);
 box(19.95,1.067,16.14,3.31,.06,.79,white);
 box(19.95,.076,16.494,3.17,.076,.03,0xfffaf2,5);
 solid(21.25,15.65,.59,.48,1.04,white);
 box(20.5,1.22,15.90,.59,.32,.045,black);
 // Reception countertop, trim and a pair of visitor passes.
 box(19.95,.57,16.49,3.15,.013,.01,steel);
 box(19.01,1.111,16.25,.36,.03,.24,charcoal);
 box(19.01,1.132,16.25,.315,.012,.21,white);
 cylinder(21.22,1.18,16.12,.068,.18,steel);
 for(let j=0;j<5;j++)cylinder(21.18+j*.016,1.3,16.12,.007,.145,black);
 // Moss panels on the glass partition beside the lobby
 for(let j=0;j<2;j++){
  let z=j?17.82:16.65,h=j?2.94:1.86,d=j ? .91 : 1.43;
  solid(14.58,z,1.03,d,h,0x3c541c);
  box(15.1,.087,z,.12,.17,d,white);
  for(let n=0;n<830;n++){
   const s=.048+rnd()*.154;
   ball(15.09,.22+rnd()*(h-.3),z+(rnd()-.5)*(d-.08),s,s*.91,s,[0x425615,0x61751d,0x77942e,0x2e490d,0x5d762a][n%5],rnd());
  }
 }
}
function chair(x,z,dir,c=charcoal){
 block(x,z,.5,.52);
 cylinder(x,.25,z,.04,.38,steel);
 for(let j=0;j<5;j++){
  let t=j*1.257;
  box(x+.14*Math.sin(t),.105,z+.14*Math.cos(t),.043,.045,.28,steel,0,'cube',t);
  cylinder(x+.26*Math.sin(t),.052,z+.26*Math.cos(t),.047,.087,black);
 }
 box(x,.47,z,.49,.098,.46,c,9,'pad');
 box(x,.774,z+dir*.225,.458,.504,.06,c,9,'pad',0,0,dir*.12);
 for(const side of [-1,1]){
  box(x+.244*side,.57,z+.07*dir,.023,.215,.03,steel);
  box(x+.244*side,.676,z,.047,.036,.26,black,0,'pad');
  box(x+.209*side,.746,z+.262*dir,.022,.52,.032,steel,0,'cube',0,0,dir*.12);
 }
}
function table(x,z,w,d){
 block(x,z,w,d);box(x,.744,z,w,.06,d,0xd8d6d1);
 box(x,.69,z,w-.2,.05,d-.2,steel,10);
 for(let s of [-1,1])for(let t of [-1,1])box(x+s*(w/2-.11),.37,z+t*(d/2-.11),.053,.74,.053,steel);
}
function meeting(x,z,w,n,compact=false){
 table(x,z,w,.96);box(x,.78,z,.48,.012,.14,grey);
 for(let j=0;j<n;j++)for(let s of [-1,1])chair(x+w*((j+.5)/n-.5),z+s*(compact ? .65:.79),s,white);
}
function desk(x,z,s){
 table(x,z,1.55,.76);chair(x,z+s*.65,s);
 box(x+.51,.34,z,.43,.68,.6,white);
 for(let i=1;i<4;i++)box(x+.51,i*.17,z+s*.305,.4,.01,.01,grey);
 box(x,.79,z,.27,.03,.21,steel);box(x,.92,z,.06,.28,.04,steel);
 box(x,1.13,z,.63,.365,.052,black);
 box(x,.99,z-s*.029,.31,.13,.046,charcoal);
 box(x+.263,.959,z+s*.028,.009,.004,.006,0xaadeff,5);box(x,1.13,z+s*.028,.6,.335,.006,rnd()<.16?0x42617c:0x202932);
 box(x,.789,z+s*.252,.39,.023,.124,charcoal);ball(x+.29,.8,z+s*.27,.062,.04,.105,black);
 if(rnd()<.68){
  cylinder(x-.56,.83,z,.045,.11,rnd()<.6?white:charcoal);
  cylinder(x-.56,.887,z,.039,.003,0x392516);
  box(x-.616,.832,z,.026,.05,.023,white);
 }else{
  box(x-.49,.789,z,.21,.028,.26,0x5b6368,0,'cube',.18);
  box(x-.49,.806,z,.17,.008,.245,white,0,'cube',.18);
 }
 for(let row=0;row<4;row++)for(let col=0;col<3;col++)
  box(x+(col-1)*.124,.804,z+s*(.21+.028*row),.118,.009,.021,0x484b4d);
}
function plant(x,z){
 cylinder(x,.25,z,.235,.5,white);block(x,z,.43,.43);
 for(let i=0;i<28;i++)ball(x+rnd()*.43-.2,.74+rnd()*.49,z+rnd()*.43-.2,.13,.84,.085,i%2?0x44752d:0x264928,rnd()*1.6-.8);
}
function furnish(){
 meeting(11.34,20.56,2.55,3);meeting(12.08,17.14,2.18,2,true);
 desk(5.05,20.96,1);desk(2.99,17.39,1);plant(.65,21.8);plant(8.1,21.8);
 for(let z of [1.75,5.07,8.4,18.1])meeting(33.23,z,2,2,true);desk(33.42,20.54,1);
 meeting(33,13.45,2.65,3);plant(34.4,10.9);plant(34.4,15.95);
 for(let z of [.13,3.62,6.77,10.27,16.67,19.82]){
  box(33,1.57,z,1.6,.91,.06,black);
 }
 box(8.93,1.57,20.68,.1,.94,1.75,black);
 box(8.67,1.57,20.68,.1,.94,1.75,black);
 for(let x of [7.45,11.62]){
  solid(x,8.14,2.28,.65,.81,charcoal);
  box(x,1.62,7.61,2.29,1.47,.09,0x93a3ac);
  for(let s of [-.55,.55]){
   box(x+s,.844,8.13,.85,.09,.48,white);box(x+s,.895,8.13,.65,.012,.34,grey);
   cylinder(x+s,1,7.91,.033,.3,steel);box(x+s,1.15,8,.05,.05,.21,steel);
  }
  solid(x+1.46,9.64,.16,2.96,2.28,charcoal);cylinder(x+1.91,.212,8.5,.244,.42,white);
 }
 // Open shelving with coloured binders.
 for(const [x,z] of [[1.66,15.72],[4.37,19.32],[2.16,7.82]]){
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
 }
 meeting(2.9,11.34,3.65,4);plant(.55,8.16);
 // Informal area with wood pallet seating, pendant lights and kitchenette
 for(let x of [2.5,6.5,10.5]){
  meeting(x,3.47,2.75,3);
  for(let j=-1;j<=1;j++){
   cylinder(x+j*.88,2.72,3.47,.012,.8,black);
   cylinder(x+j*.88,2.28,3.47,.15,.16,black);
   cylinder(x+j*.88,2.18,3.47,.102,.055,0xffc47e,5);
  }
 }
 solid(9.5,6.97,7.5,.85,.96,oak,8);box(9.5,.98,6.97,7.6,.07,.9,black);
 for(let i=0;i<9;i++)box(6.2+i*.82,2,7.19,.8,.76,.46,oak,8);
 box(7.1,1.27,6.93,.5,.58,.46,black);plant(.6,6.85);
 for(let x of [2,6,10]){
  solid(x,.69,3.6,.88,.34,oak,8);box(x,.42,.69,3.6,.16,.91,charcoal);box(x,.75,.32,3.6,.67,.16,charcoal);
  for(let j of [-1,0,1])box(x+j,.73,.53,.52,.48,.2,white,0,'cube',0,rnd()*.5-.25);
 }
 for(let z of [3.6,8.7,13.45,18.65])for(let x of [24.47,26.06,27.65])for(let s of [-1,1])desk(x,z+s*.39,s);
 for(let x of [16.8,18.4,20,21.6])for(let s of [-1,1])desk(x,3.6+s*.39,s);
 for(let z of [6.18,11.13,16.07,21]){
  cylinder(26,.5*H,z,.25,H,0xbbbdbe);block(26,z,.48,.48);cylinder(26,.08,z,.27,.16,steel);
 }
 for(const p of [[22.55,7.86],[29.74,21.8],[22.58,21.85],[29.8,.72],[14.77,.66],[6.52,15.4]])plant(...p);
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
function bake(){
 const map=new T.CanvasTexture(atlas);map.flipY=false;const lighting={...uniforms,shade:{value:map},base:{value:level*rise}};
 for(const [key,list] of Object.entries(batches)){
  const [shape,type]=key.split(':'),k=Number(type);
  const geom=shape==='pad'?padding():shape==='cube'?new T.BoxGeometry():shape==='tube'?new T.CylinderGeometry(.5,.5,1,16):new T.SphereGeometry(.5,7,5);
  const mat=new T.ShaderMaterial({uniforms:lighting,defines:{K:k},transparent:k===6||k===7,depthWrite:k!==6&&k!==7,
   vertexShader:`varying vec3 P,N,C;
   void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    P=p.xyz; C=instanceColor;
    mat3 m=mat3(instanceMatrix); N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
   fragmentShader:`varying vec3 P,N,C;
   uniform sampler2D shade;
   uniform float base,dim,flashlight,pulse;
   float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float grainField(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
   }
   float grid(vec2 p){
    vec2 f=abs(fract(p+.5)-.5)/max(fwidth(p),vec2(.0001));
    return 1.-smoothstep(0.,1.1,min(f.x,f.y));
   }
   void main(){
    vec3 n=normalize(N),v=cameraPosition-P-vec3(0.,base,0.);
    float dist=length(v);v/=dist;
    vec2 uv=abs(n.y)>.6?P.xz:vec2(abs(n.x)>.6?P.z:P.x,P.y);
    float grain=hash(floor(uv*580.));
    vec3 col=C;
    if(C.g>C.r*1.09 && C.g>C.b*1.5){
      col*=.66+.29*grain+.28*hash(floor(uv*108.))+.11*hash(floor(uv*28.));
    }
    float alpha=1.;
    vec2 tile=mod(P.xz,3.)-1.5;
    float pool=exp(-dot(tile,tile)*.89);
    float rim=pow(1.-abs(dot(v,n)),3.);
    float occ=texture2D(shade,P.xz/vec2(35.,22.5)).r;
    float up=max(0.,n.y);
    float height=smoothstep(0.,.65,P.y);
    float brightness=.73+.15*n.y+.08*n.x+.09*n.z+.13*height;
    brightness+=pool*(.13+.15*height);
    brightness*=mix(.45+.55*occ,1.,height);
    brightness*=.80+.20*smoothstep(.0,1.3,P.y+up*.62);
    brightness+=.09*pow(max(0.,dot(reflect(-v,n),normalize(vec3(.38,.85,.32)))),24.);
    brightness*=.91+.09*smoothstep(0.,.28,3.1-P.y);
    vec3 lightColor=mix(vec3(.914,.918,.92),vec3(.17,.255,.375)+pool*vec3(.08,.112,.15),dim);
    vec2 entry=P.xz-vec2(19.95,16.49);
    float edge=length(vec2(max(0.,abs(entry.x)-1.58),entry.y));
    float strip=exp(-edge*4.-max(0.,P.y)*4.)*(1.-step(.5,abs(base)));
    float stair=exp(-length((P.xz-vec2(15.55,11.5))*vec2(.85,.57)));
    lightColor+=vec3(.83,.92,1.)*(strip*mix(.24,1.,dim)+stair*.58);
    lightColor+=vec3(.59,.61,.48)*exp(-length(P-vec3(15.12,2.68,17.82))*1.55);
    float side=min(min(P.x,35.-P.x),min(P.z,22.5-P.z));
    lightColor+=vec3(.67,.82,1.)*(pulse+.29)*exp(-side*.54);
    float sun=1.-smoothstep(0.,.045,abs(mod(P.x+.44*P.z-.32*P.y,.22)-.11));
    lightColor+=vec3(.51,.46,.36)*(1.-dim)*(.95-.59*sun)*smoothstep(.02,.4,P.z)*exp(-.38*P.z);
    lightColor+=vec3(.52,.36,.17)*(1.-dim)*exp(-length(P-vec3(7.,2.1,3.5))*.39)*(1.-step(.5,abs(base)));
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
     }else if(p.x>28.&&p.y<17.){
      float aisle=exp(-abs(p.x-31.5)*2.);
      float foot=exp(-length(vec2(abs(p.x-31.5)-3.32,mod(p.y-.96,2.48)-1.24))*2.5);
      lightColor=vec3(.092,.094,.127)+normalLight*vec3(.56,.435,.36);
      lightColor+=vec3(.55,.43,.28)*foot+vec3(.26,.29,.35)*exp(-p.y*.54)+.074*aisle;
      lightColor+=vec3(.48,.46,.42)*exp(-length((p-vec2(31.5,1.))*.38));
     }else if(p.x>=14.&&p.y>=17.){
      float tableDist=p.x>28.?abs(p.x-31.64):min(abs(p.x-18.84),abs(p.x-24.63));
      float along=p.x>28.?19.82:19.36;
      vec2 d=vec2(max(0.,tableDist-1.09),p.y-along);
      float glow=exp(-dot(d,d)*.69)*(1.-smoothstep(2.14,3.08,P.y));
      lightColor=vec3(.115,.097,.094)+normalLight*vec3(.495,.38,.28);
      lightColor+=vec3(.65,.51,.365)*glow*(.33+.67*normalLight);
      lightColor+=vec3(.72,.48,.28)*exp(-abs(p.x-14.66)*1.4);
     }else if(p.y<4.35&&p.x<22.){
      lightColor+=vec3(.42,.53,.63)*(.17+.83*normalLight);
     }else if(p.x>22.||p.y<7.5){
      lightColor*=.7+.44*pool;
     }
     lightColor+=vec3(.57,.7,.89)*stair;
    }
    if(base>=0.){
     // Daylight through the external vertical fins, fading towards the interior.
     float u=P.x<side+.01||35.-P.x<side+.01?P.z:P.x;
     float line=abs(fract((u+.48*side+.26*P.y)/.22)-.5);
     float penumbra=.04+.05*side;
     float blind=smoothstep(.12-penumbra,.12+penumbra,line);
     float reach=max(0.,1.-smoothstep(.12,3.7,side+P.y*.78));
     lightColor+=reach*(1.-dim)*vec3(.24,.21,.16)*(blind-.48);
     lightColor*=1.-.09*exp(-3.*max(0.,side));
    }
    vec3 viewDir=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
    float cone=max(0.,dot(v,viewDir));
    lightColor+=flashlight*(pow(cone,21.)+.44*pow(cone,100.))*vec3(1.,.945,.81)*min(1.2,6./(1.+dist));
    #if K==1 || K==2
     col*=1.-grid(uv/.6)*.106;
     col*=.96+.055*grainField(uv*4.)+.028*grain;
     col*=.975+.05*hash(floor(uv/.6));
    #elif K==3
     vec2 weave=uv*vec2(6.,185.);
     float fibers=grainField(weave);
     col*=.83+.085*grain+.19*fibers+.055*grainField(uv*23.)+.05*hash(floor(uv/.52));
     col*=1.-.052*grid(uv/.52);
    #elif K==8
     vec2 wood=uv;
     wood.y+=.019*sin(wood.x*2.8+grainField(wood*4.)*2.)+.011*sin(wood.x*6.1);
     col*=.69+.22*grainField(wood*vec2(2.,98.))+.23*grainField(wood*vec2(2.,18.))+.059*sin(wood.y*104.+sin(wood.x*4.));
     col*=1.-.084*grid(uv/vec2(1.57,.184));
    #elif K==9
     col*=.89+.14*grain+.07*rim;
    #elif K==10
     float u=uv.x+v.x*.41;
     col*=.72+.11*sin(4.1*u)+.22*cos(8.5*u)+.11*hash(floor(vec2(uv.y*600.,u*1.4)))+.22*rim;
     col+=.24*pow(abs(sin(u*2.6)),17.);
    #elif K==12
     float aggregate=grainField(uv*3.)*.13+grainField(uv*.73)*.23+.095*grain;
     col*=.75+aggregate-.12*grid(uv/3.);
     if(P.x<14.&&P.y<.05){
      float wear=abs(abs(P.x-7.7)-.79);
      col*=1.-.22*exp(-wear*6.);
     }
    #elif K==13
     col*=.76+.18*n.y+.32*rim;
    #elif K==11
     col*=.67+.29*grainField(uv*vec2(2.,19.))+.11*grain;
    #endif
    vec3 rgb=col*brightness*lightColor;
    #if K==13 || K==10
     vec3 r=reflect(-v,n);
     float highlight=pow(max(0.,r.y),14.);
     rgb+=vec3(.53,.64,.72)*(highlight*.53+rim*.22+exp(-abs(r.y-.24)*23.)*.29)*(1.-dim*.82);
    #endif
    #if K==1 || K==6
     vec3 reflected=reflect(-v,n);
     vec2 pt=P.xz+reflected.xz*(3.1-P.y)/max(.02,reflected.y);
     vec2 delta=mod(pt,3.)-1.5;
     float spec=exp(-dot(delta,delta)*3.5);
     rgb+=vec3(.98,.99,1.)*spec*(.1+rim*.29)*(.92-.75*dim);
    #endif
    #if K==12
     float bar=exp(-abs(P.x-6.7)*.95)*exp(-abs(mod(P.z+1.21,3.3)-1.65)*2.);
     rgb+=up*vec3(.17,.22,.25)*bar*(1.-dim*.85);
    #endif
    #if K==6
     alpha=.14+.37*rim;rgb+=.12;
    #elif K==4
     rgb=mix(C*1.25,vec3(.09,.12,.16),dim*step(.2,hash(floor(P.xz/3.))));
    #elif K==5
     rgb=C*1.21;
    #elif K==7
     float film=grainField(uv*vec2(120.,4.));
     alpha=.065+.27*rim+dim*.034*film;
     rgb=vec3(.42,.56,.64)*(.8-.52*dim)+vec3(pulse*.72);
    #endif
    rgb=mix(rgb,vec3(.12,.16,.21),smoothstep(4.,38.,dist)*.44);
    gl_FragColor=vec4(rgb+(grain-.5)*.022,alpha);
   }`});
  // Keep repeated furniture in spatial batches for frustum culling.
  const chunks=new Map();
  for(const item of list){
   const key=list.length<150?'all':Math.floor(item[0]/7)+','+Math.floor(item[2]/7);
   if(!chunks.has(key))chunks.set(key,[]);
   chunks.get(key).push(item);
  }
  for(const chunk of chunks.values()){
  const group=new T.InstancedMesh(geom,mat,chunk.length),obj=new T.Object3D();
  chunk.forEach(([x,y,z,w,h,d,c,ry,rz,rx=0],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
   group.setMatrixAt(i,obj.matrix);group.setColorAt(i,new T.Color(c).convertLinearToSRGB());
  });
  building.add(group);
  }
 }
}
let x,z,yaw,pitch,moving=0,joyX=0,joyY=0,drag,joyId,storm=0;
const keys=new Set();
function clear(){keys.clear();drag=null;joyId=null;joyX=joyY=0;stick.firstChild.style.transform=''}
function free(u,v){
 if(chef&&level===-1&&!chef.health.dead&&Math.hypot(chef.p.x-u,chef.p.z-v)<.65&&Math.hypot(chef.p.x-u,chef.p.z-v)<Math.hypot(chef.p.x-x,chef.p.z-z))return false;
 for(const enemy of [wanderer])if(enemy&&!enemy.health.dead&&enemy.p.l===level&&Math.hypot(enemy.p.x-u,enemy.p.z-v)<.6&&Math.hypot(enemy.p.x-u,enemy.p.z-v)<Math.hypot(enemy.p.x-x,enemy.p.z-z))return false;
 if(hunter&&!hunter.health.dead&&hunter.p.l===level&&Math.hypot(hunter.p.x-u,hunter.p.z-v)<.59&&Math.hypot(hunter.p.x-u,hunter.p.z-v)<Math.hypot(hunter.p.x-x,hunter.p.z-z))return false;
 if(obstructs(u,v))return false;
 for(const [l,r,t,b] of walls){
  if(u>l-.235&&u<r+.235&&v>t-.235&&v<b+.235)return false;
 }
 return true;
}
// View-space contact shading. Keep the direct path on older graphics hardware.
let post;
function makePost(){
 if(!renderer.capabilities.isWebGL2||!renderer.capabilities.maxSamples)return;
 const target=new T.WebGLRenderTarget(1,1,{samples:Math.min(4,renderer.capabilities.maxSamples)});
 target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
 const plane=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const mat=new T.ShaderMaterial({
  uniforms:{colorMap:{value:target.texture},depthMap:{value:target.depthTexture},inv:{value:eye.projectionMatrixInverse}},
  vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 st;
   uniform sampler2D colorMap,depthMap;
   uniform mat4 inv;
   vec3 pointAt(vec2 q){
    float d=texture2D(depthMap,q).x;
    vec4 p=inv*vec4(q*2.-1.,d*2.-1.,1.);
    return p.xyz/p.w;
   }
   void main(){
    vec3 p=pointAt(st),n=normalize(cross(dFdx(p),dFdy(p)));
    vec2 scale=vec2(1./inv[0].x,1./inv[1].y)*min(.17,.34/max(.25,-p.z));
    float occ=0.;
    vec3 src=texture2D(colorMap,st).rgb,glow=vec3(0.);
    float a=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    vec2 dir=vec2(cos(a),sin(a));
    for(int j=0;j<14;j++){
     dir=mat2(-.737,.676,-.676,-.737)*dir;
     float f=(float(j)+.65)/14.;
     vec2 q=st+dir*scale*(.65*f*f+.35*f);
     vec3 diff=pointAt(q)-p;
     float d2=dot(diff,diff);
     occ+=max(0.,dot(diff,n)-.002)*inversesqrt(.0002+d2)*max(0.,1.-d2*2.);
     vec3 s=texture2D(colorMap,st+dir*f*vec2(.024,.04)).rgb;
     glow+=max(vec3(0.),s-.88);
    }
    src*=1.-min(.57,occ*.135);
    src+=glow*.035;
    src=(src-.42)*1.075+.415;
    src*=1.-.23*dot(st-.5,st-.5);
    gl_FragColor=vec4(src,1.);
   }`
 });
 plane.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
 post={target,draw(){
  renderer.setRenderTarget(target);renderer.render(world,eye);
  renderer.setRenderTarget(null);renderer.render(plane,cam);
 }};
}

let lastView='',slowFrames=0,quality=1;
function resizeGame(){
 lastView='';
 if(!renderer)return;
 renderer.setPixelRatio(quality*Math.min(devicePixelRatio,1.5,1700/Math.max(innerWidth,innerHeight)));
 renderer.setSize(innerWidth,innerHeight,false);
 post?.target.setSize(screen.width,screen.height);
 eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix();
}
function label(){
 mode.textContent=night?'Encender luz':'Apagar luz';
 lamp.textContent=torch?'Apagar linterna':'Linterna';
 for(const i of [-1,0,1])for(const m of floors[i].building.children)if(m.userData.ink)m.material.color.setScalar(night ? .19 : 1);
 uniforms.dim.value=+night;uniforms.flashlight.value=+torch;
}
mode.onclick=()=>{night=!night;storm=performance.now()+3100;label()};
lamp.onclick=()=>{torch=!torch;label()};
let wanderer, wandererLoad, chef, chefLoad, hunter, loading, combat
const bruise=document.createElement('div')
bruise.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse,transparent 23%,#9c0c06b8 100%)'
root.append(bruise)
function fx(kind,d){
 if(!audio||!noise||audio.state!=='running'||d>14)return
 const vol=Math.min(1,2.3/(d+.1))
 if(kind==='step')layer(145,.39*vol,audio.currentTime,.18)
 if(kind==='swing')layer(1700,.18*vol,audio.currentTime,.24)
 if(kind==='hit'){layer(230,.84,audio.currentTime,.31);layer(840,.28,audio.currentTime,.14)}
}
function struck(){
 fx('hit',0)
 bruise.animate([{opacity:1},{opacity:0}],{duration:reduce.checked?350:670,easing:'ease-out'})
}
function spawn(){
 if(wanderer)wanderer.reset()
 else if(!wandererLoad)wandererLoad=Promise.all(['ciego','jersey','sleeves','limbs'].map(name=>fetch(name+'.json').then(r=>r.json()))).then(data=>Promise.all(data.flat().map(async url=>{
  const im=new Image();im.src=url;await im.decode();return im
 }))).then(images=>{wanderer=makeHunt(T,world,floors,rise,makeCiego(images),struck,fx,post)}).catch(e=>{wandererLoad=null;console.error(e)})
 if(chef)chef.reset()
 else if(!chefLoad)chefLoad=fetch("chef.json").then(r=>r.json()).then(data=>Promise.all(data.map(async url=>{
  const im=new Image();im.src=url;await im.decode();return im
 }))).then(images=>{chef=makeHunt(T,world,floors,rise,makeChef(images),struck,fx,post)}).catch(e=>{chefLoad=null;console.error(e)})
 if(hunter){hunter.reset();return}
 if(!loading)loading=gonzaloImages().then(images=>{
   hunter=makeHunt(T,world,floors,rise,makeGonzalo(images),struck,fx,post)
 }).catch(err=>{
   console.error(err);loading=null;hint.textContent='No se pudo cargar a Gonzalo. Vuelve al menú y reintenta.';hint.style.opacity=1
 })
}
function tick(t){
 if(!game.active)return;
 requestAnimationFrame(tick);
 const dtLift=Math.max(0,(t-lastTime)/1000);
 const dt=Math.min(.05,dtLift);lastTime=t;
 swing(dt);
 advanceLift(Math.min(.25,dtLift));
 const key=c=>+keys.has(c);
 yaw+=dt*1.84*(key('ArrowLeft')-key('ArrowRight'));
 const f=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')-joyY;
 const s=key('KeyD')-key('KeyA')+joyX;
 const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(joyX,joyY)>.94?4.1:2.24)*dt/Math.max(1,Math.hypot(f,s));
 const dx=(s*Math.cos(yaw)-f*Math.sin(yaw))*speed,dz=(-f*Math.cos(yaw)-s*Math.sin(yaw))*speed;
 if(!passenger){
  walk(dx,dz);
 }
 moving+=(f||s)?dt*9:0;
 for(const i of [-1,0,1])floors[i].building.visible=!passenger&&(i===level||((onStairs()||nearStairDoors())&&Math.abs(i-level)===1));
 car.visible=passenger||docked();
 eye.position.set(x,(passenger?carY:elevation())+1.61+(reduce.checked?0:.017*Math.sin(moving)),z);
 eye.rotation.set(pitch,yaw,0,'YXZ');
 const name=rooms.find(([,l,a,r,b])=>x>=l&&x<=r&&z>=a&&z<=b)?.[0];
 const place=passenger?'Ascensor · '+floorCode(Math.round(carY/rise)):inCar()?floorCode(level)+' · Ascensor':floorCode(level)+' · '+(onStairs()?'Escalera':name||'Distribuidor');
 showLift();
 if(root.querySelector('b').textContent!==place)root.querySelector('b').textContent=place;
 if(t>storm){storm=t+12000+rnd()*14000;thunder();uniforms.pulse.value=light.checked&&night?1:0}
 uniforms.pulse.value*=Math.exp(-dt*3.2);
 const enemy=hunter?.p
 const direction=enemy?Math.atan2(x-enemy.x,z-enemy.z):0
 const beam=torch&&enemy?Math.max(0,Math.cos(direction-yaw)*Math.cos(pitch))**22:0
 hunter?.tick(dt,{x,z,l:level},passenger||inCar()||inThreshold(),openAngle,night,beam,uniforms.pulse.value)
 wanderer?.tick(dt,{x,z,l:level},passenger||inCar()||inThreshold(),openAngle,night,beam,uniforms.pulse.value)
 if(passenger&&wanderer)wanderer.root.visible=false
 chef?.tick(dt,{x,z,l:level},passenger,openAngle,night,beam,uniforms.pulse.value)
 if(passenger&&chef)chef.root.visible=false
 if(passenger&&hunter)hunter.root.visible=false;
 // A still viewpoint doesn't need to redraw the full scene between lightning strikes.
 const view=[wanderer?.root.visible,chef?.root.visible,hunter?.root.visible,state,destination,carY,doorGap,openAngle,x,z,yaw,pitch,level,night,torch,moving,uniforms.pulse.value.toFixed(3)].join('/');
 const swinging=combat.tick(dt,eye,[hunter,chef,wanderer].filter(Boolean),{x,z,l:level},openAngle,passenger||inCar()||inThreshold(),night,torch,moving)
 if(view===lastView&&!wanderer?.root.visible&&!chef?.root.visible&&!hunter?.root.visible&&!swinging)return;
 lastView=view;
 if(post&&dt>.04)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);
 if(slowFrames>=18){
  if(quality>.76){quality=.75;resizeGame()}
  else{post.target.dispose();post=null;resizeGame()}
  slowFrames=0;
 }
 updateOutside(t);
 if(post)post.draw();else renderer.render(world,eye);combat.draw(renderer);
}
function look(dx,dy){yaw-=dx*.0031;pitch=Math.max(-1.43,Math.min(1.43,pitch-dy*.0031))}
function bind(){
 addEventListener('resize',resizeGame);
 addEventListener('blur',clear);
 addEventListener('keydown',e=>{
  if(!game.active)return;
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='Escape'||e.code==='KeyM')leave();
  if(e.code==='KeyE')callLift();
  if(e.code==='Space'){e.preventDefault();combat.strike()}
  if(inCar()){
   if(['Digit0','Numpad0'].includes(e.code))selectStop(0);
   if(['Digit1','Numpad1'].includes(e.code))selectStop(1);
   if(['Minus','NumpadSubtract','KeyB'].includes(e.code))selectStop(-1);
  }
  if(e.code==='KeyF')lamp.click();
  if(e.code==='KeyL')mode.click();
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 document.addEventListener('mousemove',e=>{if(game.active&&document.pointerLockElement===screen)look(e.movementX,e.movementY)});
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)clear()});
 screen.onpointerdown=e=>{
  if(document.pointerLockElement)return;
  screen.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,id:e.pointerId};
 };
 screen.onpointermove=e=>{
  if(drag?.id!==e.pointerId||document.pointerLockElement)return;
  look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
 };
 screen.onlostpointercapture=()=>drag=null;
 screen.onclick=e=>{
  if(aimLift(e))return;
  if(e.pointerType!=='touch'&&e.button===0)combat.strike();
  if(e.pointerType==='mouse'&&screen.requestPointerLock&&!document.pointerLockElement){
    try{screen.requestPointerLock()?.catch(()=>{})}catch{}
  }
 };
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joyId=e.pointerId;stick.onpointermove(e)};
 stick.onpointermove=e=>{
  if(joyId!==e.pointerId)return;
  const b=stick.getBoundingClientRect(),dx=e.clientX-b.left-56,dy=e.clientY-b.top-56,d=Math.max(39,Math.hypot(dx,dy));
  joyX=dx/d;joyY=dy/d;stick.firstChild.style.transform='translate('+joyX*36+'px,'+joyY*36+'px)';
 };
 stick.onlostpointercapture=()=>{joyId=null;joyX=joyY=0;stick.firstChild.style.transform=''};
}
// Local axes: the entrance and Calle M are at +Z. The south car park is at +X.
// Geometry is deliberately coarse beyond the surrounding industrial estate.
let exterior,sky;
function makeOutside(){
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
  const s=Math.sin(turn),c=Math.cos(turn);
  function piece(dx,y,dz,w,h,d,col,key='round'){
   put(key,x+dx*c+dz*s,y,z-dx*s+dz*c,w,h,d,col,turn);
  }
  piece(0,-.113,0,4.46,.025,1.96,0x222727);
  piece(0,.418,0,4.18,.75,1.82,color);
  piece(-.17,.885,0,2.83,.85,1.65,0x22303a);
  piece(-.17,1.27,0,2.28,.13,1.49,color);
  for(const j of [-1,1]){
   piece(-.21,1,j*.819,.098,.54,.03,color,'box');
   piece(1.92,.61,j*.6,.36,.136,.46,0xd7e0e3);
   piece(-2.057,.586,j*.58,.093,.163,.46,0x8d2823);
   for(const k of [-1,1]){
    piece(k*1.31,.184,j*.85,.66,.66,.23,ink,'ball');
    piece(k*1.31,.184,j*.96,.38,.38,.064,0x8f9290,'ball');
   }
  }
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
 rect(17.5,3.1,23.89,35,.17,2.8,0xaaa8a0)
 for(let i=1;i<35;i+=4.6){
  put('trunk',i,1.51,25.1,.143,3.09,.143,steel)
  lit(i,2.99,23.92,.2,.07,.2,0xfff3cf)
 }
 put('trunk',37,1.53,22.3,.065,3.22,.065,steel)
 sign('CALLE   M',37,2.75,22.36,1.06,.47,0,'#23539a')
 sign('P    MOTO',37.06,2.28,22.3,1,.42,pi/2,'#23539a')
 for(let i=0;i<4;i++){
  const z=21.35-i*1.17
  for(const x of [37.66,39.08])put('ball',x,.16,z,.62,.62,.16,ink)
  put('round',38.4,.55,z,1.32,.59,.54,[0xae2722,0x222729,0x204273,0x262628][i])
  rect(38.85,.89,z,.91,.15,.5,ink);rect(37.8,1,z,.1,.076,.83,steel)
  rect(38.44,-.106,z+.55,2.61,.015,.053,0xe3ad3d)
 }
 // Gated rear service court and the parked cars behind the fins.
 for(let j=0;j<=41;j++)rect(35,1.64,-j*.22,.085,3.55,.074,0x414951)
 for(const y of [.18,1.24,3.23])rect(35,y,-4.52,.084,.083,9.1,0x515861)
 for(let x=5;x<33;x+=3.2)car(x,-2.61,pi/2)
 car(37.65,-3.3,0);car(37.65,-5.7,pi)
 function tree(x,z,h){
  rect(x,-.025,z,1.56,.11,1.42,0x514c3e);
  put('trunk',x,h*.29,z,.32,h*.63,.32,0x4c4237);
  for(let k=0;k<25;k++){
   const a=rnd()*6.28,r=rnd()*h*.29,size=h*(.24+rnd()*.24);
   put('foliage',x+Math.cos(a)*r,h*(.664+rnd()*.23),z+Math.sin(a)*r,size,size*.93,size,
    [0x364d25,0x4e612d,0x5b7037,0x627647,0x304725][k%5],a);
  }
 }
 for(const x of [2.7,14.1,30.9,34.1])tree(x,25.8,5.35+rnd()*1.31);
 for(let x=-42;x<81;x+=9.75)tree(x,41,4.5+rnd()*3.2);
 for(const z of [1,16.2,22.95])tree(36.1,z,5.15);
 for(let i=0;i<12;i++)tree(4+i*5.8,71,4+rnd()*6);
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
 for(const [kind,list] of parts){
  const geom=kind==='trunk'?new T.CylinderGeometry(.41,.5,1,9):kind==='ball'||kind==='foliage'?new T.SphereGeometry(.5,9,7):kind==='round'?padding():new T.BoxGeometry();
  const mat=new T.ShaderMaterial({uniforms,defines:{STYLE:({lit:1,wall:2,foliage:3,round:4})[kind]||0},
   vertexShader:`varying vec3 p,n,c;
    void main(){p=(instanceMatrix*vec4(position,1.)).xyz;n=normalize(mat3(instanceMatrix)*normal);
    c=instanceColor;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec3 p,n,c;uniform float dim,pulse;
    float hash(vec2 a){vec3 f=fract(a.xyx*.1031);f+=dot(f,f.zyx+33.33);return fract((f.x+f.y)*f.z);}
    void main(){
     vec3 v=normalize(cameraPosition-p),norm=normalize(n);
     float d=length(cameraPosition-p);
     float r=max(0.,dot(norm,normalize(vec3(-.3,.87,.39))));
     float grain=hash(floor(p.xz*33.+p.y*49.));
     vec3 col=c*(.64+.55*r+.079*grain);
     #if STYLE==2
      col*=.912+.08*cos((p.x+p.z)*46.);
     #elif STYLE==3
      vec2 canopy=vec2(p.x+p.z*.53+p.y*.24,p.y-p.z*.67);
      col*=.57+.48*hash(floor(canopy*34.))+.34*hash(floor(canopy*8.));
     #elif STYLE==4
      col+=pow(max(0.,reflect(-v,norm).y),18.)*.28;
     #endif
     vec3 haze=mix(vec3(.74,.805,.85),vec3(.042,.077,.115),dim);
     col*=mix(vec3(1.),vec3(.123,.204,.32),dim)+pulse*vec3(.74,.89,1.);
     if(p.y<.03){
      float treeD=min(min(abs(p.x-2.7),abs(p.x-14.1)),min(abs(p.x-30.9),abs(p.x-36.1)));
      col*=1.-(.4+.23*grain)*exp(-.26*(treeD*treeD+pow(abs(p.z-25.8),2.)));
      col*=1.-.28*exp(-.72*abs(p.z-22.5));
      vec2 lamp=vec2(mod(p.x+30.,16.)-8.,p.z-38.89);
      col+=dim*vec3(.39,.268,.112)*exp(-dot(lamp,lamp)*.043)*(.67+.33*grain);
     }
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
  uniforms,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ray;uniform float dim,pulse,seed;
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
    vec3 col=mix(overcast+(.5-cloud)*.42,vec3(.088,.14,.204)*(1.32-cloud*1.55),dim);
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
 uniforms.seed={value:0};
 sky.renderOrder=5;exterior.add(sky);
}
function updateOutside(t){
 exterior.visible=!passenger&&level>=0;
 sky.position.copy(eye.position);
 uniforms.seed.value=(storm%999)*.041;
}

function enter(){
 if(game.active)return;
 root.hidden=false;
 if(!renderer){
  try{
   renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
   screen=renderer.domElement;root.prepend(screen);world=new T.Scene();
   eye=new T.PerspectiveCamera(72,1,.035,185);
   beginFloor(0);architecture();reception();furnish();bake();
   beginFloor(1);upper();bake();
   beginFloor(-1);basement();bake();setLevel(0);makePost();makeOutside();buildCar();combat=makeAxe(T,root,screen,fx);bind();
  }catch(err){
   console.error(err);hint.textContent='No se pudo iniciar el entorno 3D. Comprueba que WebGL esté disponible.';return;
  }
 }
 game.active=true;$('main').inert=true;scene.classList.remove('haunt');
 lastView="";setLevel(0);resetLift();clear();x=17.28;z=19.14;yaw=-.012;pitch=-.046;
 night=false;torch=false;label();resizeGame();combat.reset();spawn();
 hint.textContent=matchMedia('(pointer:coarse)').matches?'Lleva el círculo al borde para correr · Arrastra para mirar':'WASD · Moverse   /   Shift · Correr   /   Clic o espacio · Hacha   /   M · Menú';
 hint.style.opacity=1;tip=setTimeout(()=>hint.style.opacity=0,4300);
 lastTime=performance.now();storm=lastTime+6500;requestAnimationFrame(tick);
}
function leave(){
 game.active=false;root.hidden=true;motor(false);clear();clearTimeout(tip);
 if(document.pointerLockElement)document.exitPointerLock();
 $('main').inert=false;items[0].focus();
}
exit.onclick=leave;
return game;
})();
