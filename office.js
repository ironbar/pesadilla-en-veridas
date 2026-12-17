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
const walls=[],batches={},rooms=[],H=3.1;
const uniforms={dim:{value:0},flashlight:{value:0},pulse:{value:0},shade:{value:null}};
const charcoal=0x333943,black=0x161a21,white=0xe2e3df,steel=0x939ba4,grey=0x74767a,oak=0xba8f64;
const atlas=document.createElement('canvas');atlas.width=1792;atlas.height=1152;
const a=atlas.getContext('2d');a.scale(51.2,51.2);a.fillStyle='white';a.fillRect(0,0,35,22.5);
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
 mesh.position.set(x,y,z);mesh.rotation.y=angle;world.add(mesh);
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
   for(let j=lo;j<hi;j+=.22)piece(j,.037,1.72,1.72,.06,0x485261);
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
 box(17.5,-.06,11.25,35,.12,22.5,0xb5b3af,1);
 box(17.5,H+.05,11.25,35,.1,22.5,0xd8d8d3,2);
 function carpet(x,z,r,b,c=0x585960){box((x+r)/2,.002,(z+b)/2,r-x,.004,b-z,c,3)}
 carpet(0,7.5,22,22.5);carpet(30.8,0,35,22.5);
 X(0,0,35,[],'window');Z(0,0,22.5,[],'window');Z(35,0,22.5,[],'window');
 X(22.5,0,14,[],'window');X(22.5,14,22,[],'dark');X(22.5,22,35,[],'window');
 box(17.6,1.3,22.39,2.8,2.6,.07,0x243448);for(let x of [16.2,17.6,19])box(x,1.3,22.32,.06,2.6,.08,steel);
 textPanel('SALIDA',17.6,2.76,22.4,.68,.21,Math.PI,'#157252');
 X(19.7,14,22,[[17.6,'',2.5]],'glass');Z(22,13,22.5,[[16.15,'SALA GRANDE',1.8]],'glass');
 Z(14,16,22.5,[[20.9,'SALA 1']],'glass');X(16,8.8,14,[[10.1,'SALA 2']],'glass');X(19,8.8,14);
 Z(8.8,16,22.5);X(16,0,8.8,[[7.36,'']]);Z(5.95,16,19,[[17.55,'DESPACHO']]);
 X(19,3,8.8,[[7.4,'DESPACHO']]);Z(3,19,22.5);
 room('Sala 1',8.8,19,14,22.5);room('Sala 2',8.8,16,14,19);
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
 for(let x=1.5;x<35;x+=3)for(let z=1.5;z<22.5;z+=3){
  if(x>14&&x<22&&z>7&&z<13)continue;
  box(x,3.085,z,.68,.028,.68,steel);box(x,3.065,z,.61,.025,.61,0xfffdf2,4);
 }
}
function reception(){
 // Central core, stair flights and handrails
 X(7.5,14,22,[],'dark');Z(14,7.5,13,[],'dark');Z(22,7.5,13,[],'dark');
 X(13,14,22,[[15.56,'',2.94]],'dark');
 solid(19.58,11.25,4.82,3.42,H,black);
 for(let j=0;j<48;j++)box(17.28+j*.098,1.55,13.11,.052,H,.11,white);
 textPanel('das·nano',19.51,1.97,13.18,2.5,1.25,0,'transparent');
 for(let j=0;j<9;j++){
  const h=(j+1)*.168,z=11.46-j*.305;
  box(15.59,h/2,z,2.94,h,.31,charcoal);
  box(15.59,h-.035,z+.158,2.93,.052,.034,0xfff9e9,5);
  if(!(j%2))for(const x of [14.26,16.94])cylinder(x,h+.45,z,.025,.9,steel);
  box(17.23+j*.312,.78+h/2,8.55,.32,1.56+h,1.93,grey);
 }
 for(const x of [14.26,16.94]){
  box(x,1.74,10.23,.065,.062,3.18,steel,0,"cube",0,0,.5);
 }
 solid(15.6,9.55,2.94,4.15,.015,charcoal);
 box(15.59,.75,8.1,2.96,1.51,1.14,grey);
 textPanel('01  ↑',15.55,2.26,7.59,.84,.44);
 solid(19.95,14.88,3.18,.69,1.04,white);
 box(19.95,1.067,14.88,3.31,.06,.79,white);
 box(19.95,.076,15.234,3.17,.076,.03,0xfffaf2,5);
 solid(21.25,14.06,.59,1,1.04,white);
 box(20.5,1.22,14.64,.59,.32,.045,black);
 // Reception countertop, trim and a pair of visitor passes.
 box(19.95,.57,15.23,3.15,.013,.01,steel);
 box(19.01,1.111,14.99,.36,.03,.24,charcoal);
 box(19.01,1.132,14.99,.315,.012,.21,white);
 cylinder(21.22,1.18,14.86,.068,.18,steel);
 for(let j=0;j<5;j++)cylinder(21.18+j*.016,1.3,14.86,.007,.145,black);
 // Moss panels on the glass partition beside the lobby
 for(let j=0;j<2;j++){
  let z=j?18.75:17,h=j?2.94:1.86,d=j?1.35:2.15;
  solid(14.58,z,1.03,d,h,0x34511b);
  box(15.1,.087,z,.12,.17,d,white);
  for(let n=0;n<830;n++){
   const s=.056+rnd()*.19;
   ball(15.09,.22+rnd()*(h-.3),z+(rnd()-.5)*(d-.08),s,s*.91,s,[0x425615,0x61751d,0x899c2b,0x2e490d,0x68852b][n%5],rnd());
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
 box(x,.48,z,.51,.09,.49,c);box(x,.75,z+dir*.235,.49,.56,.064,c);
 for(let side of [-1,1])box(x+.255*side,.665,z,.035,.044,.31,steel);
}
function table(x,z,w,d){
 block(x,z,w,d);box(x,.744,z,w,.06,d,white);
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
 box(x,1.13,z,.63,.365,.052,black);box(x,1.13,z+s*.028,.6,.335,.006,rnd()<.16?0x42617c:0x202932);
 box(x,.789,z+s*.252,.39,.023,.124,charcoal);ball(x+.29,.8,z+s*.27,.062,.04,.105,black);
 cylinder(x-.56,.843,z,.051,.14,white);
}
function plant(x,z){
 cylinder(x,.25,z,.235,.5,white);block(x,z,.43,.43);
 for(let i=0;i<28;i++)ball(x+rnd()*.43-.2,.74+rnd()*.49,z+rnd()*.43-.2,.13,.84,.085,i%2?0x44752d:0x264928,rnd()*1.6-.8);
}
function furnish(){
 meeting(11.65,20.94,2.55,3);meeting(12.08,17.57,2.18,2,true);
 desk(5.05,20.96,1);desk(2.99,17.39,1);plant(.65,21.8);plant(8.1,21.8);
 for(let z of [1.75,5.07,8.4,18.1])meeting(33.23,z,2,2,true);desk(33.42,20.54,1);
 meeting(33,13.45,2.65,3);plant(34.4,10.9);plant(34.4,15.95);
 for(let z of [.13,3.62,6.77,10.27,16.67,19.82]){
  box(33,1.57,z,1.6,.91,.06,black);
 }
 for(let x of [11.5,5.6])box(x,1.57,22.32,1.75,.94,.1,black);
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
function bake(){
 const map=new T.CanvasTexture(atlas);map.flipY=false;uniforms.shade.value=map;
 for(const [key,list] of Object.entries(batches)){
  const [shape,type]=key.split(':'),k=Number(type);
  const geom=shape==='cube'?new T.BoxGeometry():shape==='tube'?new T.CylinderGeometry(.5,.5,20):new T.SphereGeometry(.5,9,7);
  const mat=new T.ShaderMaterial({uniforms,defines:{K:k},transparent:k===6,depthWrite:k!==6,
   vertexShader:`varying vec3 P,N,C;
   void main(){
    vec4 p=instanceMatrix*vec4(position,1.);
    P=p.xyz; C=instanceColor;
    N=normalize(mat3(instanceMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
   fragmentShader:`varying vec3 P,N,C;
   uniform sampler2D shade;
   uniform float dim,flashlight,pulse;
   float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float grid(vec2 p){
    vec2 f=abs(fract(p+.5)-.5)/max(fwidth(p),vec2(.0001));
    return 1.-smoothstep(0.,1.1,min(f.x,f.y));
   }
   void main(){
    vec3 n=normalize(N),v=cameraPosition-P;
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
    brightness*=mix(.61+.39*occ,1.,height);
    brightness*=.91+.09*smoothstep(0.,.28,3.1-P.y);
    vec3 lightColor=mix(vec3(.914,.918,.92),vec3(.17,.255,.375)+pool*vec3(.08,.112,.15),dim);
    vec2 entry=P.xz-vec2(19.95,15.23);
    float edge=length(vec2(max(0.,abs(entry.x)-1.58),entry.y));
    float strip=exp(-edge*4.-P.y*4.);
    float stair=exp(-length((P.xz-vec2(15.55,11.5))*vec2(.85,.57)));
    lightColor+=vec3(.83,.92,1.)*(strip*mix(.24,1.,dim)+stair*.58);
    lightColor+=vec3(.59,.61,.48)*exp(-length(P-vec3(14.58,2.68,18.63))*1.55);
    float side=min(min(P.x,35.-P.x),min(P.z,22.5-P.z));
    lightColor+=vec3(.67,.82,1.)*(pulse+.23)*exp(-side*.54);
    vec3 viewDir=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
    float cone=max(0.,dot(v,viewDir));
    lightColor+=flashlight*(pow(cone,21.)+.44*pow(cone,100.))*vec3(1.,.945,.81)*min(1.2,6./(1.+dist));
    #if K==1 || K==2
     col*=1.-grid(uv/.6)*.145;
     col*=.975+.05*hash(floor(uv/.6));
    #elif K==3
     col*=.89+.16*grain+.09*hash(floor(uv*vec2(6.,480.)));
    #elif K==8
     col*=.9+.13*hash(floor(uv*vec2(2.,98.)))+.06*sin(uv.y*104.+sin(uv.x*4.));
    #endif
    vec3 rgb=col*brightness*lightColor;
    #if K==1 || K==6
     vec3 reflected=reflect(-v,n);
     vec2 pt=P.xz+reflected.xz*(3.1-P.y)/max(.02,reflected.y);
     vec2 delta=mod(pt,3.)-1.5;
     float spec=exp(-dot(delta,delta)*3.5);
     rgb+=vec3(.98,.99,1.)*spec*(.1+rim*.29)*(.92-.75*dim);
    #endif
    #if K==6
     alpha=.14+.37*rim;rgb+=.12;
    #elif K==4
     rgb=mix(C*1.25,vec3(.09,.12,.16),dim*step(.2,hash(floor(P.xz/3.))));
    #elif K==5
     rgb=C*1.21;
    #elif K==7
     rgb=C*(1.22-dim*1.07+pulse)*(1.+.12*P.y);
    #endif
    rgb=mix(rgb,vec3(.12,.16,.21),smoothstep(4.,38.,dist)*.44);
    gl_FragColor=vec4(rgb+(grain-.5)*.022,alpha);
   }`});
  const group=new T.InstancedMesh(geom,mat,list.length),obj=new T.Object3D();
  list.forEach(([x,y,z,w,h,d,c,ry,rz,rx=0],i)=>{
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
   group.setMatrixAt(i,obj.matrix);group.setColorAt(i,new T.Color(c).convertLinearToSRGB());
  });
  world.add(group);
 }
}
let x,z,yaw,pitch,moving=0,joyX=0,joyY=0,drag,joyId,storm=0;
const keys=new Set();
function clear(){keys.clear();drag=null;joyId=null;joyX=joyY=0;stick.firstChild.style.transform=''}
function free(u,v){
 for(const [l,r,t,b] of walls){
  if(u>l-.235&&u<r+.235&&v>t-.235&&v<b+.235)return false;
 }
 return true;
}
function resizeGame(){
 if(!renderer)return;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,1700/Math.max(innerWidth,innerHeight)));
 renderer.setSize(innerWidth,innerHeight,false);
 eye.aspect=innerWidth/innerHeight;eye.updateProjectionMatrix();
}
function label(){
 mode.textContent=night?'Encender luz':'Apagar luz';
 lamp.textContent=torch?'Apagar linterna':'Linterna';
 uniforms.dim.value=+night;uniforms.flashlight.value=+torch;
}
mode.onclick=()=>{night=!night;label()};
lamp.onclick=()=>{torch=!torch;label()};
function tick(t){
 if(!game.active)return;
 requestAnimationFrame(tick);
 const dt=Math.max(0,Math.min(.05,(t-lastTime)/1000));lastTime=t;
 const key=c=>+keys.has(c);
 yaw+=dt*1.84*(key('ArrowLeft')-key('ArrowRight'));
 const f=key('KeyW')+key('ArrowUp')-key('KeyS')-key('ArrowDown')-joyY;
 const s=key('KeyD')-key('KeyA')+joyX;
 const speed=(keys.has('ShiftLeft')?4.1:2.24)*dt/Math.max(1,Math.hypot(f,s));
 const dx=(s*Math.cos(yaw)-f*Math.sin(yaw))*speed,dz=(-f*Math.cos(yaw)-s*Math.sin(yaw))*speed;
 if(free(x+dx,z))x+=dx;if(free(x,z+dz))z+=dz;
 moving+=(f||s)?dt*9:0;
 eye.position.set(x,1.61+(reduce.checked?0:.017*Math.sin(moving)),z);
 eye.rotation.set(pitch,yaw,0,'YXZ');
 const name=rooms.find(([,l,a,r,b])=>x>=l&&x<=r&&z>=a&&z<=b)?.[0];
 const place='00 · '+name;
 if(root.querySelector('b').textContent!==place)root.querySelector('b').textContent=place;
 if(t>storm){storm=t+12000+rnd()*14000;thunder();uniforms.pulse.value=light.checked&&night?1:0}
 uniforms.pulse.value*=Math.exp(-dt*4);
 renderer.render(world,eye);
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
function enter(){
 if(game.active)return;
 root.hidden=false;
 if(!renderer){
  try{
   renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
   screen=renderer.domElement;root.prepend(screen);world=new T.Scene();
   eye=new T.PerspectiveCamera(72,1,.035,70);
   architecture();reception();furnish();bake();bind();
  }catch(err){
   console.error(err);hint.textContent='No se pudo iniciar el entorno 3D. Comprueba que WebGL esté disponible.';return;
  }
 }
 game.active=true;$('main').inert=true;scene.classList.remove('haunt');
 clear();x=17.2;z=19.31;yaw=-.012;pitch=-.046;
 night=false;torch=false;label();resizeGame();
 hint.textContent=matchMedia('(pointer:coarse)').matches?'Muévete con el círculo y arrastra para mirar':'WASD · Moverse    /    Clic o arrastrar · Mirar    /    L · Luz    /    F · Linterna    /    M · Menú';
 hint.style.opacity=1;tip=setTimeout(()=>hint.style.opacity=0,7800);
 lastTime=performance.now();storm=lastTime+6500;requestAnimationFrame(tick);
}
function leave(){
 game.active=false;root.hidden=true;clear();clearTimeout(tip);
 if(document.pointerLockElement)document.exitPointerLock();
 $('main').inert=false;items[0].focus();
}
exit.onclick=leave;
return game;
})();
