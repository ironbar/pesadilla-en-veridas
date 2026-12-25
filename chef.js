'use strict'
window.makeChef=function(images){
let cursor=0
function tex(){
 const t=new THREE.Texture(images[cursor++]);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t
}
const T=THREE,pi=Math.PI,{sin,cos,abs,pow,sqrt,exp,max,min}=Math,V=(...a)=>new T.Vector3(...a),mix=(a,b,t)=>a+(b-a)*t,cl=t=>max(0,min(1,t)),g=(x,s)=>exp(-(x*x)/(s*s))
const root=new T.Group();root.name="El cocinero";root.scale.setScalar(.001)
function part(name,p=root,x=0,y=0,z=0){let a=new T.Group();a.name=name;p.add(a);a.position.set(x,y,z);return a}
let seed=759,rnd=()=>((seed=seed*16807%2147483647)/2147483647)
function mat(color,roughness=.8,metalness=0,map=null){return new T.MeshStandardMaterial({color,roughness,metalness,map,side:T.DoubleSide})}
const pants=mat(0x242327),black=mat(0x141216,.42),skin=mat(0x242327,.54)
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
function sample(rows,t){let i=min(rows.length-2,Math.floor(t)),f=t-i;return rows[i].map((a,k)=>{let b=rows[i+1][k]??0,l=rows[max(i-1,0)][k]??0,r=rows[min(i+2,rows.length-1)][k]??0;return mix(a,b,f*f*(3-2*f))+.5*f*(1-f)*((1-f)*(b-l)-f*(r-a))})}
function suit(p,m,rows,wr=0,n=52){
 return grid(p,m,n,(rows.length-1)*5,(u,v)=>{let a=(2*u-1)*pi,[y,w,d,x=0,z=0]=sample(rows,v*(rows.length-1)),b=wr*(.59*sin(a*13+y*.006)+.35*sin(a*7+y*.031)+sin(y*.108+2.8*sin(3*a+y*.01))*pow(.5+.5*sin(y*.037+3*a),2));return [x+(w+b)*sin(a),y,z+(d+b)*cos(a)]})}
function mapped(p,n,h,W,H,fn,rough=.86){
 let material=mat(0xffffff,rough,0,tex(W,H,(x,y)=>fn(x/(W-1),1-y/(H-1),true)))
 return grid(p,material,n,h,fn)
}
const head=part('Cabeza',root,0,1478,40)
const rings=[[931,0,1300,1300],[924,82,1370,1190],[901,139,1406,1060],[863,183,1440,947],[823,215,1474,885],[770,238,1483,853],[717,254,1460,842],[678,263,1450,835],[627,273,1445,814],[575,277,1435,792],[527,278,1432,786],[458,273,1427,789],[396,268,1440,795],[329,266,1420,807],[251,254,1392,823],[182,222,1350,864],[123,175,1296,911],[75,116,1210,983],[54,0,1095,1095]]
const scale=.302
function face(u,v,col){
 let a=(u*2-1)*pi,c=cos(a),[Y,w,f,b]=sample(rings,v*(rings.length-1)),x=w*sin(a),q=abs(x),z=(f+b)/2+(f-b)/2*Math.sign(c)*pow(abs(c),.74)
 let G=(X,y,W,h)=>g(q-X,W)*g(Y-y,h)
 z+=cl(c*3)*(74*G(0,569,44,43)+39*G(0,521,32,66)+10*G(0,476,27,53)+27*G(43,579,24,22)-8*G(29,597,12,7)-9*G(0,613,43,7)-28*G(112,462,76,39)+14*G(112,458,39,20)+12*G(105,400,90,27)+19*G(158,549,94,78)+19*G(0,636,98,44)+14*G(0,669,69,15)-6*G(0,681,60,4)+17*G(0,694,54,15)-12*G(0,721,68,19)+15*G(0,790,102,52)-14*G(0,868,143,18)-8*G(108,672,15,42))
 let lift=cl((Y-582)/276)*(52*cl((1300-z)/385)+28*g(q-172,63))
 if(!col)return [x*scale,(931-Y+lift)*scale,(z-1060)*scale]
 let X=384+x+3*g(Y-568,132)
 let p=F(max(113,min(647,X)),min(926,Y))
 let zz=max(804,min(1340,z)),yy=Y-14*g(Y-485,120)-lift
 let s=F(zz,yy)
 if(zz<1122&&yy>408&&yy<623)s=blend(F(1125+.36*(1122-zz),yy),F(913+.5*(zz-900),yy),(1110-zz)/117)
 let rgb=blend(p,s,(abs(a)-.83)/.52)
 return rgb.map(k=>k*(1.05+.15*G(112,458,50,18)))
}
mapped(head,108,90,2560,1152,face,.88)
const facePose=makeFacePerformance(T,head.children[0],'chef')
for(let side of [-1,1]){
 mapped(head,42,32,256,256,(u,v,col)=>{
 let a=(u-.5)*2*pi,t=(v-.5)*pi,z=1046+62*sin(a)*cos(t)-14*sin(t),y=516-100*sin(t)
 if(col)return F(z,y)
 let r=g(z-1049,36)*g(y-503,54)
 return [side*(78+10*cos(a)*cos(t)-.115*(z-1057)-7*r+3*g(r-.28,.13)),(922-y)*scale,(z-1060)*scale]
 })
}
const cap=[[660,43,944,865],[591,66,991,815],[505,78,1022,793],[437,86,1137,779],[357,87,1192,790],[299,86,1216,800],[245,82,1198,824],[192,75,1323,864],[145,66,1359,906],[105,58,1340,961],[76,48,1319,998],[46,35,1250,1023],[30,20,1180,1050],[21,0,1110,1110]]
function hairShape(u,v,col){
 let a=pi*(u*2-1),q=abs(a),c=cos(a)
 let edge=7.41+.2*sin(9*a)+.085*sin(35*a)-4.24*cl((q-.63)/.68)-3.19*cl((q-1.44)/.81)
 let [y,w,f,b]=sample(cap,mix(max(0,edge),13,v)),x=w*sin(a),z=(f+b)/2+(f-b)/2*Math.sign(c)*pow(abs(c),.76)
 let n=sin(a*14+v*6)*1.5+sin(a*37+v*14)*.55
 if(!col)return [x+n*sin(a),scale*(931-y)+n*sin(v*pi),scale*(z-1060)+n*c]
 let front=F(370+x*3.08,max(24,y)),side=F(max(812,min(1360,z)),max(58,y))
 let back=B(764+x*.64,112+127*cl((y-36)/581))
 function dark(k){return max(...k)>85||k[0]>k[2]*1.75?[25+3*n,20+3*n,20+3*n]:k}
 return blend(blend(dark(front),dark(side),(q-.58)/.49),dark(back),(q-1.93)/.8)
}
mapped(head,126,64,1280,768,hairShape,.96)
const hairs=[0x100c0b,0x191311,0x2f2523,0x41312b,0x211a19].map(k=>mat(k,.85))
function thread(points,width,m,n=12){
 let path=new T.CatmullRomCurve3(points.map(a=>V(...a))),pts=path.getPoints(n)
 grid(head,m,1,n,(u,v)=>{
 let j=Math.round(v*n),dir=pts[min(j+1,n)].clone().sub(pts[max(j-1,0)])
 let cross=dir.cross(V(0,0,1)).normalize().multiplyScalar(width*(u-.5)*pow(sin(pi*v),.45))
 return pts[j].clone().add(cross).toArray()
 },false)
}
const hm=()=>hairs[Math.floor(rnd()**1.6*5)]
for(let i=0;i<85;i++){
 let t=rnd(),x=(rnd()-.5)*14,z=5*rnd(),k=-6+rnd()*10
 thread([[17+x,261,64],[12+x,255+8*t,88+z],[4+.69*x,243,94+z],[-2+x*.5,229+9*t,94+z],[-15+k,218+t*13,93+z]],.18+.59*rnd(),hm())
}
for(let i=0;i<100;i++){
 let a=rnd()*.45+.28,v=rnd()*.63+.1,b=(rnd()-.42)*.16
 let pts=Array.from({length:6},(_,j)=>{
  let k=j/5,[x,y,z]=hairShape(a+k*b,cl(v+.23*k),false)
  return [x+2*sin(k*3),y+sin(k*pi)*(2+rnd()*5),z+sin(k*pi)*4]})
 thread(pts,.16+.42*rnd(),hm(),8)
}
for(let i=0;i<240;i++){
 let x=(rnd()-.5)*307,y=730+154*rnd()
 if(y<765&&abs(x)>31||abs(x)>100&&rnd()<.62)continue
 let t=0
 while(rings[t+1][0]>y)t++
 let v=(t+(rings[t][0]-y)/(rings[t][0]-rings[t+1][0]))/(rings.length-1),u=.5+Math.asin(x/sample(rings,v*(rings.length-1))[1])/(2*pi)
 let [X,Y,Z]=face(u,v,false),h=2+5*rnd()
 thread([[X,Y,Z-1],[X+.8,Y-h/2,Z+1.6],[X+2*rnd()-1,Y-h,Z+1]],.13+rnd()*.28,hm(),4)
}
const neck=mapped(root,52,30,768,256,(u,v,col)=>{
 let a=(u-.5)*2*pi,y=1401+v*198
 if(col)return blend(F(387+143*sin(a),974-62*v),F(1024+132*cos(a),801-150*v),.4-cos(a)*.7).map(k=>k*(.93-.25*g(y-1500,40)))
 return [(80+19*g(y-1412,58)-31*cl((v-.57)*2.32))*sin(a),y,19+v*14+(91-48*cl((v-.49)*2))*cos(a)]
})
for(let i=0;i<140;i++){
 let u=.5+.29*(rnd()-.5),[x,y,z]=hairShape(u,0,false),j=3+7*rnd()
 thread([[x+1,y-j,z-1.8],[x,y-2,z+.6],[x+1,y+3,z+1],[x+3,y+8,z-2]],.20+.48*rnd(),hm(),5)
}
const H=y=>(1458-y)*1.30, torso=part('Camiseta y peto')
let trunk=[[806,195,147,6,146],[761,205,179,16,150],[704,214,193,25,150],[650,212,202,27,150],[589,206,195,24,148],[524,192,172,14,140],[469,195,158,9,139],[415,209,148,3,142],[365,215,132,0,143],[338,192,110,0,132],[316,135,94,0,98],[300,82,80,6,61],[295,50,52,8,38]]
mapped(torso,128,96,1792,1024,(u,v,col)=>{
 let a=pi*(2*u-1),c=cos(a),s=sin(a),[y,w,d,z,r]=sample(trunk,v*12)
 y+=cl((v-.75)*5)*max(0,c)**3*42
 if(col){let b=blend(B(766-s*r,y),B(262+s*r,y),.5+c*3);return y<358&&abs(s*r)<63&&b[0]>77?[29,26,30]:b}
 let k=(sin(a*14+y*.01)+sin(y*.19+sin(3*a)*6)*.8)*2
 return [(w+k)*s,H(y),z+(d+k)*c]
})
const apron=part('Delantal')
let skirt=[[1034,247,158,44],[996,244,161,44],[918,237,170,38],[819,229,183,33],[749,221,192,28],[690,215,198,26]]
let canvas=mat(0xffffff,.94,0,tex(1280,768,(x,y)=>{
 let a=(x/1279-.5)*3.98,[Y,w]=sample(skirt,5*(1-y/767))
 return B(262+sin(a)*min((w-5)/1.39,(Y-690)*.063+149),Y)
}))
grid(apron,canvas,96,72,(u,v)=>{
 let a=(u-.5)*3.98,[Y,w,d,z]=sample(skirt,v*5),k=(sin(15*a+v*2)*3+cos(23*a+v*4)*1.3)*(1-v)
 return [(w+k)*sin(a),H(Y)+k,z+(d+k)*cos(a)]
},false)
suit(root,pants,[[798,34,79],[821,148,105],[889,201,155],[978,193,137]])
for(let s of [-1,1]){
 let side=s<0?'derecha':'izquierda',leg=part('Pierna '+side)
 let rows=[[1412,51,52,114,0],[1384,66,71,113,1],[1357,73,79,112,1],[1343,81,84,111,0],[1324,73,78,109,0],[1263,87,85,106,-3],[1181,89,93,101,0],[1122,86,90,98,7],[1045,90,104,87,6],[951,98,117,81,4],[865,104,127,78,0],[771,96,118,76,0]]
 mapped(leg,64,92,768,896,(u,v,col)=>{
 let a=(2*u-1)*pi,[y,w,d,x,z]=sample(rows,v*11),q=sin(a),c=cos(a)
 if(col){let b=B(766-s*x-q*w*.62,y);return blend(b,B(262+x*s+q*w*.59,y),cl(.5+c*3)*cl((y-1040)/12))}
 let k=2*sin(y*.146+3*sin(3*a+y*.021))+2*cos(10*a+y*.008)+1.5*sin(y*.29+2*sin(a*3))*g(y-1342,53)
 return [x*s*1.3+q*(w+k),H(y),z+c*(d+k)]
 })
 let foot=part('Zapato '+side,leg,s*146,0,0);foot.rotation.y=s*.16
 suit(foot,black,[[0,0,0,0,51],[1,61,135,0,51],[9,66,140,0,51],[28,67,142,0,51],[33,63,139,0,51]])
 suit(foot,mat(0x242224,.54),[[29,64,141,0,51],[46,65,139,0,50],[65,62,129,0,46],[77,59,98,0,22],[101,59,73,0,0],[125,53,60],[132,0,0,0,0]])
 let arm=part('Brazo '+side)
 let sleeve=[[749,30,224,38],[711,34,223,31],[661,42,217,19],[610,49,210,6],[568,47,201,-4],[532,46,193,-10],[507,48,188,-8],[504,58,188,-8],[480,61,180,-7],[423,61,163,0],[384,55,147,1],[352,40,134,0],[336,17,125,0],[333,0,110,0]]
 mapped(arm,64,85,768,768,(u,v,col)=>{
 let a=pi*(2*u-1),q=sin(a),c=cos(a),[y,w,x,z]=sample(sleeve,v*13)
 let Y=y-q*s*19*g(y-501,40),X=x*s+q*w*.57
 if(col){
 let rgb=blend(B(764-X,Y),B(261+X,Y),.5+c*3)
 if(y<506&&rgb[0]>77)return [30,27,33]
 if(y>=506&&y<729&&(rgb[0]<93||rgb[0]-rgb[2]<10))return B(261+x*s,y+9)
 return rgb
 }
 return [x*s*1.3+q*w,H(Y),z+c*w*1.17]
 })
 let hand=part('Guante '+side,arm,s*291,H(742)-49,45)
function digit(points,radii){
 let path=new T.CatmullRomCurve3(points.map(a=>V(...a)))
 let frames=path.computeFrenetFrames(16,false)
 grid(hand,skin,12,16,(u,v)=>{
 let i=Math.round(16*v),r=sample(radii.map(x=>[x]),v*(radii.length-1))[0],a=pi*2*u
 return path.getPointAt(v).addScaledVector(frames.normals[i],r*cos(a)).addScaledVector(frames.binormals[i],r*sin(a)).toArray()
 })
}
 suit(hand,skin,[[-44,10,28],[-31,26,45],[1,28,47,0,0],[28,26,37,0,-3],[45,29,36,0,-5],[51,32,38,0,-6],[56,30,37,0,-6],[62,32,37,0,-7],[65,28,35,0,-7]],1)
 for(let i=0;i<4;i++){let z=29-i*20,y=-84+abs(i-1)*10;digit([[s*3,-26,z],[0,-53,z],[-8*s,y,z],[-18*s,y-17,z-2],[-26*s,y-22,z-3]],[12,11,10,9,0])}
 digit([[-3*s,8,23],[-10*s,-10,41],[-23*s,-29,51],[-32*s,-42,52],[-38*s,-44,52]],[17,16,12,10,0])
}
const anatomy=[{node:head,type:'head',label:'Cabeza'},{node:neck,surface:neck,upper:true,distal:head,type:'neck',label:'Cuello'}]
const strands=new T.Group();head.add(strands)
for(const m of hairs){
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
strands.traverse(o=>o.userData.decoration=true)
const limbs=[]
for(const o of root.children){
 if(o===head||o===neck)continue
 const arm=o.name.startsWith('Brazo'),leg=o.name.startsWith('Pierna')
 if(!arm&&!leg){anatomy.push({node:o,type:'torso',label:'Torso'});continue}
 const side=o.name.endsWith('derecha')?-1:1
 const pivot=arm?1360:908
 o.position.y=pivot
 for(const child of o.children)child.position.y-=pivot
 limbs.push({o,side,arm})
 if(leg){anatomy.push({node:o,side,surface:o.children[0],distal:o.children[1],type:'leg',label:o.name});continue}
 const hand=o.children[1]
 let weapon
 if(side<0){
  // Fingers curl over the walnut handle.
  hand.children.splice(1)
  for(let j=0;j<4;j++)ball(hand,skin,14,-30+j*18,19,19,11,17)
  ball(hand,skin,14,12,34,15,17,24)
  weapon=part('Cuchilla',hand,12,0,20)
  rod(weapon,mat(0x49271c),[0,0,-102],[0,0,100],16)
  const blade=mesh(weapon,new T.BoxGeometry(8,126,295),mat(0xaab6bf,.32,.31))
  blade.position.set(0,-45,230)
  const edge=mesh(weapon,new T.BoxGeometry(5,12,295),mat(0xeaf7ff,.23))
  edge.position.set(0,-111,230)
  weapon.traverse(m=>m.userData.decoration=true)
 }
 anatomy.push({node:o,surface:o.children[0],distal:hand,endpoint:0,side,weapon,type:'arm',label:side<0?'Brazo derecho':'Brazo izquierdo'})
}
const bladeOwner=anatomy.find(a=>a.weapon).weapon
function pose(t,phase,move,run,attack,range,look){
 const ease=x=>.5-.5*cos(pi*cl(x))
 const lift=ease(attack/.45),strike=ease((attack-.45)/.18),rest=ease((attack-.68)/.64)
 facePose(t,{effort:Math.max(move*.24,lift*.8,strike*.8),look:look*.7})
 strands.visible=range<5.6
 head.rotation.y=look;head.rotation.x=.09+.025*sin(t*2)
 for(const {o,side,arm} of limbs){
  const stride=side*.29*cos(phase)*move
  const armed=arm&&bladeOwner.parent===o.children[1]
  o.rotation.x=arm?stride-.12-(armed?2.45*lift-1.59*strike-.86*rest:0):-stride
  if(arm)o.children[1].rotation.x=armed?.48*lift+.72*strike-1.2*rest:0
  if(!arm)o.position.y=34*move*max(0,side*sin(phase))
 }
}
function rest(u){
 for(const {o,arm,side} of limbs){
  o.rotation.x+=(arm?(side<0?.34:.26):.082)*u
 }
}
const animateHand=true?actorHandArt.install(T,'chef',anatomy):null;
const walkingLegs=anatomy.filter(p=>p.type==='leg').map(p=>actorMotion.legacyLeg(T,root,p.node,p.distal,908,H(1122),p.side));
const bodyNodes=anatomy.filter(p=>p.type!=='leg').map(p=>p.node);
const motionDraw=actorMotion.track(root,[...bodyNodes,...walkingLegs.flatMap(l=>l.nodes)],walkingLegs.flatMap(l=>l.meshes),(t,phase,move,run)=>{
 const gait=actorMotion.gait(t,phase,move,run,root.scale.x/.001,'chef',walkingLegs);
 for(const node of bodyNodes){node.position.y+=gait.y;node.position.x+=gait.x}
 torso.rotation.x+=gait.torsoPitch;torso.rotation.z+=gait.torsoRoll;
 walkingLegs.forEach((leg,i)=>leg.apply(gait.legs[i],gait));
});

return {root,pose:(...args)=>{motionDraw?.restore();pose(...args);animateHand?.(args[0],args[1],args[2]);motionDraw(args[4]===0?args.slice(0,4):null)},facePose,anatomy,kitchen:true,rest}
}
