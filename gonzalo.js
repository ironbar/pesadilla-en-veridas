'use strict';
// Gonzalo V3. The mesh is built in millimetres, with +Z facing forward.
window.makeGonzalo=(images,cache)=>makeOfficeRig(images,cache)
window.makeOfficeRig=function(images,cache,variant){
const strong=!!variant
let texIndex=0;
function cloth(rgb){return mat(new THREE.Color(...rgb.map(x=>(x/255)**2.2)))}
function mapped(p,n,h,W,H,fn,rough=.86){
 if(strong)return grid(p,p.name.startsWith('Brazo')?sleeve:pants,n,h,fn)
 const image=images[texIndex++]
 // Share rigid meshes and maps across the horde. Joint deformation needs private buffers.
 const moving=/^(Brazo|Pierna)/.test(p.name)
 if(cache?.has(image)){
  const src=cache.get(image),o=mesh(p,moving?src.geometry.clone():src.geometry,src.material)
  o.userData.rings=src.userData.rings
  return o
 }
 const map=new T.Texture(image);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.needsUpdate=true
 const o=grid(p,mat(0xffffff,rough,0,map),n,h,fn)
 if(cache)cache.set(image,{geometry:moving?o.geometry.clone():o.geometry,material:o.material,userData:o.userData})
 return o
}
const T=THREE,pi=Math.PI,{sin,cos,abs,pow,sqrt,exp,max,min}=Math,V=(...a)=>new T.Vector3(...a),mix=(a,b,t)=>a+(b-a)*t,cl=t=>max(0,min(1,t)),g=(x,s)=>exp(-(x*x)/(s*s))
const root=new T.Group();root.name=variant?.name||"Gonzalo";root.scale.setScalar(strong?.00108:.001)
function part(name,p=root,x=0,y=0,z=0){let a=new T.Group();a.name=name;p.add(a);a.position.set(x,y,z);return a}
let seed=759,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
function mat(color,roughness=.8,metalness=0,map=null){const material=new T.MeshStandardMaterial({color,roughness,metalness,map,side:T.DoubleSide})
 // The office shader and its AO pass both expect display-space RGB.
 material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',
  'gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.0)),vec3(0.454545));')}
 return material}
const pants=mat(variant?.id==='paco'?0x344961:variant?.id==='jeque'?0xeeeae0:variant?.id==='victor'?0x786052:0x292832),black=mat(0x141216,.42),skin=cloth(strong?[217,151,134]:[184,125,103],97,.02),ivory=mat(0xeee0bc,.35),gold=mat(0xc79557,.29,.77)
function mesh(p,geo,m){let o=new T.Mesh(geo,m);p.add(o);return o}
function ball(p,m,x,y,z,w,h,d,r=0){let o=mesh(p,new T.SphereGeometry(1,20,14),m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=r;return o}
function rod(p,m,a,b,r,s=r,n=16){let A=V(...a),B=V(...b),o=mesh(p,new T.CylinderGeometry(s,r,A.distanceTo(B),n),m);o.position.lerpVectors(A,B,.5);o.quaternion.setFromUnitVectors(V(0,1,0),B.sub(A).normalize());return o}
function grid(p,m,n,h,fn,closed=true){
 let pts=[],uv=[],idx=[],geo=new T.BufferGeometry()
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){let u=i/n,v=j/h,[x,y,z]=fn(u,v);pts.push(x,y,z);uv.push(u,v);let a=j*(n+1)+i,b=a+n+1;if(i<n&&j<h)idx.push(a,a+1,b,b,a+1,b+1)}
 for(let [key,data,k] of [['position',pts,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,k));geo.setIndex(idx);geo.computeVertexNormals()
 if(closed){let N=geo.attributes.normal;for(let i=0;i<=h*(n+1);i+=n+1){let v=V().fromBufferAttribute(N,i).add(V().fromBufferAttribute(N,i+n)).normalize();for(let k of [i,i+n])N.setXYZ(k,...v.toArray())}}
 const surface=mesh(p,geo,m);surface.userData.rings={columns:n,rows:h};return surface
}
function sample(rows,t){let i=min(rows.length-2,Math.floor(t)),f=t-i;return rows[i].map((a,k)=>{let b=rows[i+1][k],l=rows[max(i-1,0)][k],r=rows[min(i+2,rows.length-1)][k];return mix(a,b,f*f*(3-2*f))+.5*f*(1-f)*((1-f)*(b-l)-f*(r-a))})}
function suit(p,m,rows,wr=0,n=52){
 return grid(p,m,n,(rows.length-1)*5,(u,v)=>{let a=(2*u-1)*pi,[y,w,d,x=0,z=0]=sample(rows,v*(rows.length-1)),b=wr*(.59*sin(a*13+y*.006)+.35*sin(a*7+y*.031)+sin(y*.108+2.8*sin(3*a+y*.01))*pow(.5+.5*sin(y*.037+3*a),2));// Long oblique tension folds originate under the arm; looser cloth gathers
  // above the waistband. Restrict relief to garments, never collision geometry.
  let drape=0;
  if(wr&&y>845&&y<1450){const side=abs(sin(a)),height=cl((y-845)/605),tension=cl(1-abs(height-.61)*2.1)*side;
   const crease=(c,s)=>exp(-(((y-c)/s)**2));
   drape=wr*((2.1*crease(1110+105*side,25)-1.5*crease(1143+105*side,18))*tension+
    (1.25*crease(930+32*sin(a*2+.4),19)-.9*crease(950+32*sin(a*2+.4),13))*(1-.5*side));}
  return [x+(w+b+drape)*sin(a),y,z+(d+b+drape)*cos(a)]})}
let head=part('Cabeza',root,0,1496,30)
const H=y=>(1500-y)*1.2
const api={T,root,head,part,mat,ball,rod,grid,suit,mesh,sample,skin,black,rnd}
const {body,neck,threads,shirt}=strong?variant.build(api):original()
const faceId=variant?.id||(strong?'strong':'gonzalo');
const actorFace=fitPortraitBust(T,head.children.find(o=>o.isMesh&&o.material.map),neck,faceId);
const facePose=makeFacePerformance(T,actorFace,faceId,skin)
let sleeve;
if(strong){
 if(!neck.userData.actorProxy)shadePortraitNeck(T,neck);
 sleeve=shirt.clone();sleeve.onBeforeCompile=shirt.onBeforeCompile;
 actorSurfaceMaps.dress(T,shirt,variant.id==='victor'?'leather':'jersey',.52);
 actorSurfaceMaps.dress(T,sleeve,variant.id==='victor'?'leather':'sleeve',.46);
 actorSurfaceMaps.dress(T,pants,'trouser',.46);
 // Dress accessory garments that previously had no textile response, leaving
 // enamel buttons, jewelry, and skin untouched.
 body.traverse(o=>{const m=o.material;if(o.isMesh&&m!==shirt&&m!==skin&&m?.roughness>=.73&&m.metalness<.08)actorSurfaceMaps.dress(T,m,'jersey',.30)});
 for(const m of threads)actorSurfaceMaps.dress(T,m,'hair',.39);
}
skin.userData.portraitSkin=true;actorSurfaceMaps.dress(T,skin,'skin',.15);
function original(){
// image Y, half width, front plane, back of skull
let rings=[[871,0,1370,1370],[862,77,1425,1310],[839,138,1452,1220],[800,180,1455,1150],[757,209,1451,1040],[720,220,1455,930],[670,231,1460,875],[620,240,1451,836],[545,248,1446,812],[490,252,1442,793],[430,260,1456,783],[352,262,1434,789],[296,255,1414,812],[254,248,1391,837],[219,238,1373,861],[164,200,1318,908],[110,142,1241,952],[83,0,1120,1120]]
function skull(u,v,color){
 let a=pi*(2*u-1),c=cos(a),[y,w,f,b]=sample(rings,v*(rings.length-1)),x=w*sin(a),q=abs(x),z=(f+b)/2+(f-b)/2*Math.sign(c)*pow(abs(c),.78)
 if(c>0){
 let G=(X,Y,S,D)=>g(q-X,S)*g(y-Y,D)
 z+=cl(c*3)*(72*G(0,603,43,59)+43*G(0,541,36,65)+13*G(0,487,26,52)+30*G(41,620,21,22)-7*G(0,651,38,7)-9*G(32,633,12,6)+6*G(0,640,13,10)-32*G(107,488,69,38)+12*G(108,484,45,22)-3*G(106,467,45,4)+3*G(108,498,39,4)+7*G(120,435,75,27)+17*G(146,557,92,62)+14*G(0,706,89,51)+21*G(0,705,61,22)+20*G(0,738,55,19)-5*G(0,724,77,4)-6*G(0,766,64,13)+5*G(0,811,90,31)-10*G(98,712,20,46))
 }
 let lift=cl((y-596)/231)*(7*g(q-173,48)+22*cl((1300-z)/360))
 return [x/3.35,(871-y+lift)/3.33,(z-1100)/3.5]
}
mapped(head,196,152,2560,1152,skull,.9)
for(let s of [-1,1]){
 mapped(head,42,38,256,256,(u,v,col)=>{
 let a=2*pi*(u-.5),t=(v-.5)*pi,Z=1082+65*sin(a)*cos(t)-24*sin(t),Y=561-106*sin(t),r=exp(-((Z-1084)**2/1300+(Y-544)**2/3600))
 return [s*(74+9*cos(a)*cos(t)-.127*(Z-1090)-7*r+3*g(r-.27,.16)+2*g(Y-493,43)), (871-Y)/3.33,(Z-1100)/3.5]
 })
}
let locks=[[874,57,982,875],[848,68,1020,825],[779,74,1040,797],[666,81,1025,776],[554,84,1040,752],[470,90,1110,752],[410,97,1230,761],[349,97,1280,779],[287,93,1331,800],[239,89,1432,834],[188,82,1480,884],[150,75,1475,911],[115,64,1400,953],[84,51,1320,1010],[59,29,1235,1079],[46,0,1150,1150]]
function coiffure(u,v,col){
 let a=(u*2-1)*pi,q=abs(a),c=cos(a)
 let edge=9.17-.225*g(q,.16)-4.58*cl((q-.64)/.66)-5.2*cl((q-1.31)/.35)
 let [y,w,f,b]=sample(locks,mix(max(.03,edge),15,v)),x=w*sin(a),z=(f+b)/2+(f-b)/2*Math.sign(c)*pow(abs(c),.90)
 let n=cl((y-468)/210),t=cl((q-1.25)/.58)
 z+=n*118*cl((2.34-q)/.7)+63*g(y-602,131)*g(q-1.57,.42)
 z+=22*g(y-510,111)*g(q-1.46,.25)
 x*=1-.159*g(y-558,102)*g(q-1.54,.36)
 z-=63*g(y-574,100)*g(q-1.57,.31)
 let tip=cl((y-715)/154)
 y+=tip*(22-70*g(q-1.55,.42)+11*sin(11*a)+5*cos(17*a))
 z-=tip*(82*g(q-1.59,.38)+10*sin(12*a))
 x-=Math.sign(x)*tip*(11*g(q-1.76,.32)+4*sin(8*a))
 
 x*=1-.10*cl((y-757)/120)
 
 
 let hairline=1105+302*pow(max(0,c),.78)
 z=mix(z,min(z,hairline-41),g(v,.155)*cl((1.53-q)/.62))
 z+=6*g(y-258,40)*g(q-.66,.32)
 x*=1-.18*g(v,.11)*g(q-.92,.4)
 x*=1+.022*sin(a*4+v*8)+.017*sin(a*8-v*5)
 let strand=.48*sin(a*18+v*9)+.24*sin(a*51+v*21)
 y+=(7*g(a,.16)*cl((230-y)/105)+5*sin(3*a+v*6)*sin(pi*v)+8*sin(4*a)*cl((200-y)/85))*cl((1-v)*6)
 return [x+strand*sin(a)*sin(v*pi),(871-y)/3.33+strand*sin(v*pi),(z-1100)/3.5+strand*c]
}
mapped(head,152,86,1536,768,coiffure,.96)
head.rotation.x=.023
const neck=mapped(root,52,30,512,256,(u,v,col)=>{let a=(2*u-1)*pi,y=1355+v*213
 return [(61+12*g(y-1425,50))*sin(a),y,-3+v*10+67*cos(a)+10*g(y-1443,42)*max(0,cos(a))+2*g(y-1410,32)*max(0,cos(a))]})
const threads=[0x140f10,0x221916,0x342824,0x483a31,0x211c1c,0x55463c].map(c=>mat(c,.72))
if(!cache?.has("hair")){
function fiber(curve,r,m){
 const points=curve.getPoints(16),axis=V(0,0,1)
 grid(head,m,1,16,(u,v)=>{
 let j=Math.round(v*16),d=points[min(j+1,16)].clone().sub(points[max(0,j-1)])
 let z=d.cross(axis).normalize().multiplyScalar((u-.5)*r*pow(sin(v*pi),.5))
 return points[j].clone().add(z).toArray()
 },false)
}
function tuft(s,from,to,arch,count,width){
 let base=[]
 for(let j=0;j<=8;j++){
 let t=j/8,q=mix(from[0],to[0],t),v=cl(mix(from[1],to[1],t)+sin(pi*t)*arch)
 let p=V(...coiffure(.5+s*q/(2*pi),v,false))
 base.push(p)
 }
 for(let i=0;i<count;i++){
 let a=rnd()*2-1,b=rnd()*2-1,c=rnd()*2-1,h=(rnd()-.22)*width,loose=rnd()<.035
 let points=base.map((p,j)=>{let t=j/8,w=sin(t*pi),normal=p.clone().sub(V(0,136,0)).normalize()
 return p.clone().addScaledVector(normal,(h+(loose?5:0))*w-1.1+1.2*rnd()).add(V(a*width,b*width*(1+w),c*width))})
 fiber(new T.CatmullRomCurve3(points),loose?.20:.16+.43*rnd(),threads[Math.floor(rnd()**1.55*6)])
 }
}
for(let s of [-1,1]){
 for(let i=0;i<18;i++)tuft(s,[.04*rnd(),.016+i*.046],[1.02+.42*rnd(),.22+i*.026],.12+rnd()*.08,13,2.35)
 for(let i=0;i<15;i++)tuft(s,[.71+rnd()*.44,.28+i*.038],[1.9+rnd()*.6,.08+i*.022],.075,10,1.9)
 for(let i=0;i<14;i++)tuft(s,[1.7+i*.094,.46],[1.69+i*.093,.003],.025,12,5)
}
for(let s of [-1,1]){
 for(let i=0;i<14;i++)tuft(s,[.02+rnd()*.13,-.024+i*.013],[.69+.43*rnd(),.19+i*.013],.092,7,1.45)
 for(let i=0;i<11;i++)tuft(s,[.77+.22*rnd(),.18+i*.034],[1.28+.14*rnd(),.02+i*.028],.041,8,1.52)
}
// taper at temples, flow back over the ear
for(let s of [-1,1]){
 for(let i=0;i<158;i++){
 let t=rnd(),b=rnd()*3,p=V(...coiffure(.5+s*(.45+.28*t)/(pi*2),.13+.25*t,false))
 let path=[p,V(s*(59+13*t),185+20*t,76-21*t),V(s*(71+9*t+b),158+21*t+3*rnd(),50-20*t),V(s*(72+10*t+b*.5),133+13*t+3*rnd(),36-26*t),V(s*(71+9*t),107+19*t+5*rnd(),33-25*t)]
 fiber(new T.CatmullRomCurve3(path),.16+.53*rnd(),threads[i%5])
 }
}
for(let s of [-1,1]){
 for(let i=0;i<42;i++){
 let t=rnd(),a=V(...coiffure(.5+s*.01,.022+t*.48,false)),b=V(...coiffure(.5+s*.126,.3+.39*t,false))
 let path=[a,a.clone().add(V(s*(4+11*rnd()),5+7*rnd(),3*rnd())),a.clone().lerp(b,.47).add(V(0,3+7*rnd(),rnd()*9)),b]
 fiber(new T.CatmullRomCurve3(path),.11+.13*rnd(),threads[i%6])
 }
}
}
let body=part("Punto de lana")
let chest=[[764,125,88],[757,162,110],[750,169,116],[715,163,116],[701,161,113],[686,171,124],[672,173,122],[657,166,116],[639,170,123],[621,165,119],[595,151,109],[540,157,111],[480,161,113],[422,176,121],[378,192,122],[350,201,115],[333,193,108],[314,163,95],[293,112,81],[281,82,75],[259,71,70],[255,53,51]]
mapped(body,108,106,1280,768,(u,v,col)=>{
 let [Y,w,d]=sample(chest,v*(chest.length-1)),a=pi*(2*u-1),c=cos(a),e=sin(a),x=e*w,edge=abs(e)
 let y=Y+40*max(0,c)**6*cl((370-Y)/115)-edge**2*10*g(Y-753,35)+2*sin(a*3)*g(Y-660,49)
 let xx=e*min(w*.78,118+42*cl((471-Y)/121)),yy=min(749,y)
 let fold=(1.8*sin(12*a+Y*.015)+1.3*sin(19*a+Y*.008)+3*sin(.165*Y+3*sin(a*4+Y*.03))*g(Y-657,50))
 let z=c*(d+fold)+max(0,c)*(6*g(x,13)*g(y-403,45)+6*g(abs(x)-77,42)*g(y-405,43)-7*g(x,39)*g(y-331,35))
 return [x+e*fold,H(y),z]
})
for(let [x,y,z] of [[3,397,130],[3,426,127]]){
 ball(body,mat(0x41271a,.48),x,H(y),z,7,8,3)
 for(let t of [-2,2])ball(body,black,x+t,H(y),z+3,1.3,1.3,1)
}
for(let s of [-1,1]){
 mapped(body,32,22,256,192,(u,v,col)=>{
 let [X,Y,Z,A,C,D]=sample([[0,372,123,0,372,123],[44,332,114,90,350,104],[56,295,85,88,303,68],[55,260,35,67,281,20]],3*v)
 let x=mix(X,A,u),y=mix(Y,C,u)
 return [x*s*1.2,H(y),mix(Z,D,u)+sin(pi*u)*5]
 })
}
return {body,neck,threads}
}
mapped(root,64,20,640,168,(u,v,col)=>{let a=(u*2-1)*pi,c=cos(a),[y,w,d]=sample([[805,0,0],[816,54,62],[851,151,91],[881,168,108],[930,156,94]],v*4);return [w*sin(a),y,d*c]})
for(let s of [-1,1]){
 let p=part(s<0?'Pierna derecha':'Pierna izquierda',root,0,0,-s*39)
 let legs=[[1423,39,51,99],[1410,42,58,99],[1386,43,58,99],[1364,46,62,99],[1337,49,64,100],[1319,48,65,101],[1201,48,61,99],[1151,47,62,99],[1128,45,63,97],[1107,49,64,95],[1080,49,65,92],[1041,51,68,88],[980,63,78,84],[900,70,92,76],[842,76,99,71],[788,74,100,69],[758,67,90,69]]
 mapped(p,54,72,512,768,(u,v,col)=>{
 let [y,w,d,x]=sample(legs,v*(legs.length-1)),a=pi*(2*u-1),e=sin(a),c=cos(a)
 let f=2.6*sin(7*a+y*.008)+2*cos(12*a-y*.006)+3*sin(y*.135+2*sin(a*2))*(g(y-1110,50)+g(y-1340,57))
 return [s*x*1.26+e*(w*1.17+f),H(y),c*(d+f)+18*g(y-1103,75)+s*39*cl((1100-y)/230)]
 })
 let shoe=part("Zapato",p,s*125,0,0);shoe.rotation.y=s*.12
 suit(shoe,black,[[0,0,0,0,50],[2,54,141,0,50],[15,54,141,0,50],[20,52,139,0,50],[38,51,136,0,50],[55,48,117,0,42],[71,47,92,0,24],[104,44,61,0,-10],[127,43,56,0,-10],[128,0,0,0,-10]])
 for(let i=0;i<5;i++)for(let t of [-1,1])rod(shoe,black,[-25,77+i*6,99-i*11],[25,79+i*6,99-i*11+t*9],2.2)
 let arm=part(s<0?'Brazo derecho':'Brazo izquierdo'),grip=s<0
 let sleeve=[[784,23,205,66],[777,26,205,65],[738,26,204,55],[723,33,204,48],[708,32,204,46],[698,39,201,45],[687,33,201,43],[674,37,199,41],[654,38,196,33],[634,36,193,21],[603,39,188,14],[576,43,184,6],[552,42,181,-5],[517,42,177,-9],[456,40,166,-6],[395,41,157,0],[360,36,148,0],[335,27,139,0],[315,0,124,0]]
 mapped(arm,58,88,512,640,(u,v,col)=>{
 let [y,w,x,z]=sample(sleeve,v*(sleeve.length-1)),a=pi*(2*u-1),e=sin(a),c=cos(a),f=cl((y-535)/249)
 let fold=(1.7*sin(7*a+y*.017)+3*sin(y*.23+3*sin(a*2+y*.02))*g(y-675,64)+1.8*sin(4*a+.03*y))*cl((742-y)/25)
 if(variant?.id==='victor')fold+=2.4*g(y-378-16*cos(a),3)+3.6*sin(a*9)*g(y-371,49)
 let r=w*(variant?.id==='victor'?1.39:variant?.id?1.23:strong?1.55:1.23)+fold,rot=grip?.75*cl(f*2):.16
 return [s*x*1.26+(strong&&!variant?.id?s*43*(1-f):0)+e*r,H(y)+(grip?93*f:0)+c*r*sin(rot),z+(grip?159*f:0)+c*r*cos(rot)]
 })
 if(s<0)texIndex++ // the baked hand map is replaced by skin material
 let hand=part("Mano",arm,s*258,grip?910:823,grip?267:74)
function digit(points,radii){
 let path=new T.CatmullRomCurve3(points.map(a=>V(...a)))
 let frames=path.computeFrenetFrames(16,false)
 grid(hand,skin,12,16,(u,v)=>{
 let i=Math.round(16*v),r=sample(radii.map(x=>[x]),v*(radii.length-1))[0],a=pi*2*u
 return path.getPointAt(v).addScaledVector(frames.normals[i],r*cos(a)).addScaledVector(frames.binormals[i],r*sin(a)).toArray()
 })
}
 rod(hand,skin,[0,51,grip?-54:-12],[0,-2,0],27,25)
 if(grip){
 ball(hand,skin,-10,-6,-2,29,47,41,.09)
 for(let i=0;i<4;i++){let y=19-i*19,z=-.17*y
 let a=[-25,y,z+8],b=[-12,y,z+34],c=[15,y-2,z+30],d=[20,y-6,z+7]
 digit([a,b,c,d,[18,y-7,z+1]],[11,10,9.3,8,0])}
 rod(hand,skin,[7,26,-23],[32,17,9],16,13);rod(hand,skin,[32,17,9],[21,2,27],13,11);ball(hand,skin,21,2,27,11,11,11)
 if(strong)variant.weapon(api,hand)
 else{
 let cue=part("Taco de billar",hand,6,0,7);cue.rotation.x=-.10;cue.rotation.z=.044
 let maple=mat(0xdeb47c,.42),rose=mat(0x49201b,.33)
 for(let [y,Y,w,W,m] of [[-927,-913,16,16,black],[-913,-825,16,15,rose],[-825,-817,15,15,gold],[-817,-487,15,13,black],[-487,-480,13,13,gold],[-480,-235,13,11,rose],[-235,-226,11,11,ivory],[-226,-205,11,11,black],[-205,-201,11,11,gold],[-201,522,11,6,maple],[522,541,6,6,ivory],[541,548,6,6,mat(0x44676e)]])rod(cue,m,[0,y+220,0],[0,Y+220,0],w,W,32)
 }
 }else{
 ball(hand,skin,0,-10,0,26,53,41,.08)
 for(let i=0;i<4;i++){let z=27-i*18,y=-86+abs(i-1)*10;digit([[3,-28,z],[0,-53,z],[-6,y,z],[-16,y-17,z-2],[-22,y-21,z-3]],[11,10,8.6,7.7,0])}
 digit([[-3,8,23],[-10,-10,41],[-23,-29,51],[-32,-42,52],[-38,-44,52]],[17,16,12,10,0])
 }
}
// Batch the hair into six meshes. Keep a lower-detail scalp beyond close range.
const strands=cache?.get("hair")?.clone()||new T.Group();head.add(strands)
if(!strands.children.length)
for(const m of threads){
 const xyz=[],uv=[],norm=[],indices=[]
 for(const o of [...head.children])if(o.material===m){
  const geo=o.geometry,offset=xyz.length/3
  for(const i of geo.index.array)indices.push(i+offset)
  xyz.push(...geo.attributes.position.array);uv.push(...geo.attributes.uv.array)
  norm.push(...geo.attributes.normal.array);head.remove(o);geo.dispose()
 }
 const geo=new T.BufferGeometry()
 for(const [k,a,n] of [['position',xyz,3],['uv',uv,2],['normal',norm,3]])geo.setAttribute(k,new T.Float32BufferAttribute(a,n))
 geo.setIndex(indices);mesh(strands,geo,m)
}
if(cache&&!cache.has('hair'))cache.set('hair',strands)
const hips=part('Cadera'),spine=part('Columna',hips,0,940,0)
function parentAt(child,parent,y){
 parent.add(child);child.position.y-=y
}
parentAt(head,spine,940);parentAt(body,spine,940)
for(const o of [...root.children])if(o.isMesh){
 o.geometry.computeBoundingBox()
 if(o.geometry.boundingBox.max.y>1100)parentAt(o,spine,940)
 else hips.add(o)
}
// Blend both positions and normals over each joint, leaving the hand and shoe rigid.
function limb(group,parent,pivot,y,z,end,base){
 const turn=part('Articulación',parent,0,pivot-base,group.position.z)
 turn.add(group);group.position.set(0,-pivot,0)
 const lower=part('Flexión',group,0,y,z)
 lower.add(end);end.position.sub(lower.position)
 const geo=group.children.find(o=>o.isMesh).geometry
 const P=geo.attributes.position,N=geo.attributes.normal
 const pos=P.array.slice(),norm=N.array.slice()
 const animate=(a,b)=>{
  turn.rotation.x=a;lower.rotation.x=b
  const C=cos(b),S=sin(b)
  for(let j=0;j<pos.length;j+=3){
   const Y=pos[j+1]-y,Z=pos[j+2]-z,k=cl(.5-Y/135)
   if(!k)continue
   P.array[j+1]=pos[j+1]+k*((C-1)*Y-S*Z);P.array[j+2]=pos[j+2]+k*(S*Y+(C-1)*Z)
   N.array[j+1]=norm[j+1]+k*((C-1)*norm[j+1]-S*norm[j+2]);N.array[j+2]=norm[j+2]+k*(S*norm[j+1]+(C-1)*norm[j+2])
  }
  P.needsUpdate=N.needsUpdate=true;geo.computeBoundingSphere()
 }
 window.FloorRise?.bind(group,{animate,turn,lower,P,N,geo});
 return animate
}
const sides=['derecha','izquierda'].map((name,i)=>{
 const leg=root.getObjectByName('Pierna '+name),arm=root.getObjectByName(i?'Brazo izquierdo':'Brazo derecho')
 const foot=leg.getObjectByName('Zapato'),hand=arm.getObjectByName('Mano')
 return {foot,hand,armGroup:arm,legGroup:leg,leg:limb(leg,hips,861,482,14,foot,0),arm:limb(arm,spine,1380,1150,5,hand,940)}
})
const cue=root.getObjectByName(variant?.weaponName||'Taco de billar')
const smooth=x=>cl(x)**2*(3-2*cl(x))
function pose(t,phase,move,run,attack,distance,look){
 strands.visible=variant?.id==='maria'||distance<5.6
 const wind=smooth(attack/.44),hit=smooth((attack-.44)/.23),recover=smooth((attack-.74)/.58)
 const ready=wind-hit,follow=hit-recover
 facePose(t,{effort:Math.max(move*.22,run*.43,ready*.87,follow*.7),alarm:0,look:look*.7});
 const sway=sin(phase)*move
 hips.position.y=-move*(24+run*28+(22+31*run)*cos(2*phase))-12*follow
 hips.position.x=24*sway
 spine.rotation.set(.02+.06*move+.17*run+.23*follow-.1*ready+.012*sin(t*2),.14*sway-.38*ready+.36*follow,.032*sway)
 head.rotation.set(.055-spine.rotation.x*.75+.025*cos(t*2),look-spine.rotation.y*.76,.025*sin(t))
 for(const [i,side] of sides.entries()){
  side.armGroup.parent.rotation.z=0;side.hand.rotation.z=0
  const p=phase+i*pi
  const stride=(.35+.19*run)*cos(p)*move, lift=max(0,-sin(p))*move
  const knee=move*.16+lift*(.64+run*.75)
  side.leg(-stride-knee*.55,knee)
  side.foot.rotation.order='XYZ';side.foot.rotation.x=stride-.45*knee+.54*lift
  if(i!==Number(cue.parent===sides[1].hand)){side.hand.rotation.x=0;side.arm(.09+stride*1.26+.48*ready,-.18-.64*run-.22*move)}
  else{
   if(strong){
    variant.swing(side,cue,spine,ready,follow,stride,run,t,distance)
    continue
   }
   const shoulder=.03+stride*.55-.83*ready-.46*follow
   const elbow=-.05-.09*run-.56*ready-.12*follow
   side.arm(shoulder,elbow)
   side.hand.rotation.x=-shoulder-elbow+.12-.52*ready+1.38*follow
   cue.rotation.z=.06+.12*ready-.23*follow
  }
 }
}
// Asset bindings: the combat engine never assumes a character height or girth.
if(variant?.id!=='maria')strands.traverse(o=>o.userData.decoration=true)
cue.traverse(o=>o.userData.decoration=true)
const anatomy=[
 {node:body,type:'torso',label:'Torso'},
 {node:neck,surface:neck,upper:true,distal:head,type:'neck',label:'Cuello'},
 {node:head,type:'head',label:'Cabeza'}
]
for(const [i,s] of sides.entries()){
 anatomy.push({node:s.armGroup,surface:s.armGroup.children.find(o=>o.isMesh),endpoint:0,
  distal:s.hand,side:i?1:-1,weapon:i?null:cue,type:'arm',label:i?'Brazo izquierdo':'Brazo derecho'})
 anatomy.push({node:s.legGroup,side:i?1:-1,surface:s.legGroup.children[0],distal:s.foot,type:'leg',label:i?'Pierna izquierda':'Pierna derecha'})
}
for(const o of hips.children)if(o.isMesh)anatomy.push({node:o,type:'torso',label:'Torso'})
function rest(u,bend){
 hips.position.y-=105*bend
 spine.rotation.x+=.18*bend
 for(const [i,s] of sides.entries()){
  const knee=(i?.16:.77)*u+.89*bend
  s.leg(-knee*.47+(i?.01:.08)*u,knee)
  s.foot.rotation.x=-.52*knee
  s.arm(.22*u,(i?-.03:.66)*u)
  s.hand.rotation.x=i?0:-.48*u
 }
}
function kneel(u){
 // Flex both knees while keeping the soles level as the hips sink.
 const a=1.27*u,b=Math.asin(379*Math.sin(a)/482)
 hips.position.y-=861-379*Math.cos(a)-482*Math.cos(b)
 spine.rotation.x+=1.17*u
 for(const s of sides){
  s.leg(-a,a+b)
  s.foot.rotation.x=-b
 }
}
function actingArms(left,right){
 // Cinematic arm direction, through the existing smoothly deformed sleeve mesh.
 for(const [i,p] of [right,left].entries())if(p){
  sides[i].arm(p[0],p[1]);sides[i].armGroup.parent.rotation.z=p[2]||0;
  sides[i].hand.rotation.x=p[3]||0;sides[i].hand.rotation.z=p[4]||0;
 }
}
const animateHand=true?actorHandArt.install(T,variant?.id||(strong?'strong':'gonzalo'),anatomy):null;
const walkingLegs=sides.map(s=>actorMotion.hingedLeg(T,s.legGroup,s.foot));
const motionDraw=actorMotion.track(root,[hips,spine,head,...walkingLegs.flatMap(l=>l.nodes)],walkingLegs.flatMap(l=>l.meshes),(t,phase,move,run)=>{
 const gait=actorMotion.gait(t,phase,move,run,root.scale.x/.001,faceId,walkingLegs);
 hips.position.y=gait.y;hips.position.x=gait.x;
 spine.rotation.x+=gait.torsoPitch-.012*sin(t*2);spine.rotation.z=gait.torsoRoll;
 walkingLegs.forEach((leg,i)=>leg.apply(gait.legs[i]));
});

return {root,pose:(...args)=>{motionDraw?.restore();pose(...args);animateHand?.(args[0],args[1],args[2]);motionDraw(args[4]===0?args.slice(0,4):null)},facePose,actingArms,anatomy,rest,kneel,strong:strong&&!variant.id,id:variant?.id}
}
