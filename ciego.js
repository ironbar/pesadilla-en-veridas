'use strict'
window.makeCiego=function(images,grip){
let cursor=0
function tex(){
 const t=new THREE.Texture(images[cursor++]);t.flipY=false;t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t
}
const T=THREE,pi=Math.PI,{sin,cos,abs,pow,sqrt,exp,max,min}=Math,V=(...a)=>new T.Vector3(...a),mix=(a,b,t)=>a+(b-a)*t,cl=t=>max(0,min(1,t)),g=(x,s)=>exp(-(x*x)/(s*s))
const root=new T.Group();root.name="El Ciego";root.scale.setScalar(.001)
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
const head=part('Cabeza',root,0,1486,28),scale=.286
const rows=[[937,0,1360,1360],[926,86,1406,1230],[891,138,1442,1100],[838,196,1450,978],[780,230,1440,915],[718,247,1421,873],[669,250,1425,852],[613,250,1400,831],[574,252,1390,806],[510,255,1386,775],[462,259,1396,759],[408,271,1427,742],[324,272,1403,748],[243,267,1388,786],[166,241,1342,824],[106,211,1336,909],[60,143,1294,995],[29,70,1253,1070],[18,0,1170,1170]]
function face(u,v,col){
 let a=(2*u-1)*pi,c=cos(a),[y,w,f,b]=sample(rows,18*v),x=w*sin(a),q=abs(x)
 let G=(X,Y,W,H)=>g(q-X,W)*g(y-Y,H)
 let z=(f+b)/2+(f-b)/2*Math.sign(c)*pow(abs(c),.72)
 z+=cl(c*3)*(97*G(0,585,48,50)+49*G(0,518,37,85)+26*G(48,609,20,21)-9*G(39,620,9,7)-21*G(115,464,73,34)+22*G(151,545,84,67)+46*G(0,673,134,37)+24*G(0,730,66,13)-8*G(0,718,56,6)+13*G(0,854,99,65))
 let lift=cl((y-644)/265)*cl((1300-z)/350)*75
 return [x*scale,(937-y+lift)*scale,(z-1050)*scale]
}
mapped(head,160,144,2304,1100,face)
const facePose=makeFacePerformance(T,head.children[0],'blind')
for(let s of [-1,1]){
 mapped(head,42,36,256,256,(u,v,col)=>{
 let a=(u-.5)*2*pi,t=(v-.5)*pi,z=994+64*sin(a)*cos(t)-15*sin(t),y=539-100*sin(t)
 return [s*(74+11*cos(a)*cos(t)-.11*(z-997)-7*g(z-990,36)*g(y-501,54)),(937-y)*scale,(z-1050)*scale]
 })
}
const neck=mapped(root,60,40,640,256,(u,v,col)=>{
 let a=(u-.5)*2*pi,c=cos(a)
 return [(65+14*g(v,.27)-20*v**4)*sin(a),1400+185*v,6+v*8+(70-28*v**4)*c]
})
// Sample the baked facial atlas for the beard and hair distribution.
const sampleFace=(()=>{
 const c=document.createElement('canvas'),image=images[0]
 c.width=image.width;c.height=image.height
 const ctx=c.getContext('2d');ctx.translate(0,c.height);ctx.scale(1,-1);ctx.drawImage(image,0,0)
 const pixels=ctx.getImageData(0,0,c.width,c.height).data
 return (u,v)=>{const i=4*(Math.round(u*(c.width-1))+c.width*Math.round((1-v)*(c.height-1)));return pixels.subarray(i,i+3)}
})()
function thread(points,width,m,n=12){
 let path=new T.CatmullRomCurve3(points.map(a=>V(...a))),pts=path.getPoints(n)
 grid(head,m,1,n,(u,v)=>{
 let j=Math.round(v*n),dir=pts[min(j+1,n)].clone().sub(pts[max(j-1,0)])
 let cross=dir.cross(V(0,0,1)).normalize().multiplyScalar(width*(u-.5)*pow(sin(pi*v),.45))
 return pts[j].clone().add(cross).toArray()
 },false)
}
const beard=[0x171618,0x302827,0x4d4443,0xb4aaa2,0xe1dbd7,0x777273].map(k=>mat(k))
for(let i=0;i<2250;i++){
 let u=.5+(rnd()-.5)*.48,v=rnd()*.35
 let [x,y,z]=face(u,v),[R,G,Bb]=sampleFace(u,v)
 if(R-G>33||R>142&&y>35||y>85&&abs(x)<47)continue
 let m=beard[(y<33&&abs(x)<37?3:0)+Math.floor(3*rnd())],l=2+rnd()*5
 thread([[x,y,z-1],[x+.6,y-1,z+1.4],[x+rnd()*3-1,y-l,z+1]],.16+.28*rnd(),m,4)
}
for(let i=0;i<1100;i++){
 let u=.31+rnd()*.38,v=.85+rnd()*.125,[x,y,z]=face(u,v)
 if(sampleFace(u,v)[0]>97)continue
 thread([[x,y-2,z],[x+4,y+2,z+2],[x+5,y+rnd()*2,z+.7],[x+7,y-4,z-6]],.4,beard[i%36===0?5:i%2],6)
}
const strands=new T.Group();head.add(strands)
for(const m of beard){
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
const glasses=part('Gafas de sol',head,0,133,109),frame=mat(0x101117,.24,.25)
const lens=mat(0xffffff,.16,.42,tex())
for(let s of [-1,1]){
 let half=part('Montura',glasses,s*37,0,-6);half.rotation.y=s*.28
 function oval(a,k){
 let x=Math.sign(cos(a))*abs(cos(a))**.52,y=Math.sign(sin(a))*abs(sin(a))**.52
 return [k*x*(29+2*y),k*y*20,2.6*(1-k*k)]
 }
 grid(half,lens,72,12,(u,v)=>oval(-u*2*pi,v))
 const path=new T.CatmullRomCurve3(Array.from({length:60},(_,j)=>V(...oval(2*pi*j/60,1))),true)
 mesh(half,new T.TubeGeometry(path,96,2.4,10,true),frame)
 rod(half,frame,[-25,18,0],[25,18,0],3.2)
 let arm=new T.CatmullRomCurve3([[s*65,12,-14],[s*75,11,-22],[s*79,8,-88],[s*78,6,-114],[s*78,-12,-138]].map(p=>V(...p)))
 mesh(glasses,new T.TubeGeometry(arm,40,2.8,10,false),frame)
 ball(glasses,mat(0x969498,.24,.6),s*68,12,-12,2,1,1)
}
rod(glasses,frame,[-12,12,6],[12,12,6],3.8)
const H=y=>(1490-y)*1.21,blue=mat(0x233047),flesh=mat(0xd89874,.85),brown=mat(0x483128,.66),stitch=mat(0xc4a284),steel=mat(0xa6a6a5,.26,.65)
function garment(group,rows,s=0,fold=1){
 mapped(group,96,104,1312,896,(u,v,col)=>{
 let a=2*pi*(u-.5),c=cos(a),q=sin(a),[Y,w,d,x,z,r]=sample(rows,v*(rows.length-1))
 let X=x*s+q*r
 let k=fold*(1.3*sin(a*12+Y*.01)+sin(a*6+Y*.075)+2.6*sin(Y*.166+3*sin(3*a+Y*.01))*g(Y-656,95))
 return [s*x*1.21+q*(w+k),H(Y),z+c*(d+k)]
 })
}
let pullover=part('Jersey')
garment(pullover,[[759,151,110,0,8,133],[755,182,132,0,8,146],[741,185,139,0,8,146],[729,190,146,0,11,146],[714,186,145,0,14,144],[681,179,148,0,17,140],[662,184,151,0,18,141],[646,177,146,0,18,138],[603,174,143,0,16,135],[560,168,137,0,12,130],[504,168,128,0,5,129],[434,177,135,0,6,137],[380,190,127,0,2,142],[332,211,106,0,2,150],[308,188,93,0,2,143],[285,129,83,0,2,101],[264,74,67,0,2,60]])
grid(pullover,blue,72,12,(u,v)=>{
 let a=pi*(2*u-1),c=cos(a)
 return [(85-7*v)*sin(a),1421+v*(62-52*max(c,0)**2),4+(85-9*v)*c]
})
garment(part('Bermudas'),[[869,77,62,0,3,86],[850,172,97,0,1,146],[806,190,126,0,0,152],[776,191,120,0,0,149],[733,162,103,0,0,124]])
for(let s of [-1,1]){
 const leg=part('Pierna '+s)
 garment(leg,[[1027,74,81,96,0,58],[1019,81,92,96,0,60],[1001,78,92,95,1,59],[930,85,102,88,4,65],[864,96,113,80,0,72],[817,95,117,79,0,72],[764,83,96,75,0,64]],s)
 garment(leg,[[1432,30,43,117,0,18],[1360,33,41,117,-3,22],[1318,32,39,117,0,21],[1230,53,57,114,-8,36],[1170,60,66,110,-7,42],[1118,54,54,104,0,36],[1081,55,60,99,13,38],[1036,60,65,94,9,43],[1030,59,64,94,9,43]],s,.14)
 rod(leg,flesh,[112*s,536,8],[114*s,582,8],59,61)
 let foot=part('Sandalia',leg,s*142,0,0);foot.rotation.y=s*.14
 suit(foot,brown,[[0,0,0,0,48],[2,51,123,0,48],[8,57,135,0,48],[20,57,135,0,48],[24,53,129,0,48],[25,0,0,0,48]])
 suit(foot,flesh,[[22,49,114,0,44],[43,52,108,0,45],[58,49,91,0,28],[79,39,61,0,12],[105,32,42,0,0]])
 for(let j=0;j<5;j++)ball(foot,flesh,s*(-37+j*19),37,151-j*4,12-j*.85,14-j*.9,24-j*2)
 for(let z of [24,114]){
  function band(u,v){let a=(u-.5)*pi;return [57*sin(a),21+(z===24?94:52)*cos(a),z+(v-.5)*39+12*s*sin(a)]}
  grid(foot,brown,40,12,band,false)
  for(let v of [.09,.91])mesh(foot,new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:31},(_,i)=>V(...band(i/30,v)))),36,1,6),stitch)
 }
 let arm=part('Brazo '+s),hold=s<0
 garment(arm,[[576,43,191,193,0,32],[568,45,192,192,0,32],[551,45,190,190,-3,33],[541,56,188,188,-5,36],[530,51,187,187,-6,35],[517,56,185,185,-7,35],[501,49,182,182,-7,34],[488,54,180,180,-7,35],[462,49,174,174,-6,34],[415,52,162,162,-2,34],[370,54,148,148,1,33],[338,50,137,137,1,30],[314,26,127,127,0,15],[310,0,120,120,0,0]].map(([y,w,d,x,z,r])=>[y,w,w*1.19,x,z,r]),s)
 let fore=part('Antebrazo',arm,s*233,H(555),0)
 fore.rotation.x=hold?-1.07:-.21;fore.rotation.z=hold?.24:-.05
 let foreRows=[[757,26,31,0],[716,28,32,1],[669,36,40,3],[614,45,47,3],[582,41,44,1],[565,36,39,0],[554,0,0,0]]
 const tint=[]
 const forearm=mapped(fore,52,52,512,512,(u,v,col)=>{
 let [y,w,d,x]=sample(foreRows,v*6),a=pi*(2*u-1)
 if(grip){
  // Axial distance from the wrist. Model the radius, ulna and extensor tendons.
  const t=(757-y)/202,bone=g(t-.062,.061),muscle=g(t-.62,.22)
  const crest=cos(a*2-.45*s)
  const vein=g(sin(a+.28*sin(t*9)+s*.53),.102)*g(t-.43,.32)
  const tendon=g(sin(3*a+.6*t),.31)*g(t-.15,.19)
  const fold=g(t-.092,.012)
  const relief=bone*(1.9-1.6*crest)+muscle*(1.6+2*sin(a*s+t*2))+.87*tendon+.56*vein-.65*fold
  w+=relief-2*g(t-.17,.13);d+=relief
  x+=s*(2.5*muscle-1.5*bone)
  // Round the end into the heel of the hand even at full recoil.
  const end=pow(cl(1-v/.115),2)
  w-=end*9;d-=end*10;y+=end*10
  const shade=1-.09*fold+.022*tendon
  tint.push(shade-.105*vein,shade-.022*vein,shade)
 }
 return [x+w*sin(a),(555-y)*1.21,d*cos(a)]
 })
 if(grip){
  forearm.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  forearm.material.vertexColors=true;forearm.material.roughness=.69
 }
 if(!hold){
 rod(fore,steel,[0,-240,0],[0,-219,0],33);rod(fore,steel,[29,-230,0],[38,-230,0],21);rod(fore,black,[38,-230,0],[39,-230,0],18)
 }
 if(hold)ball(arm,flesh,s*233,H(577),19,40,37,41)
 const hand=part('Mano',fore,0,-290,0)
function digit(points,radii){
 let path=new T.CatmullRomCurve3(points.map(a=>V(...a)))
 let frames=path.computeFrenetFrames(16,false)
 return grid(hand,flesh,12,16,(u,v)=>{
 let i=Math.round(16*v),r=sample(radii.map(x=>[x]),v*(radii.length-1))[0],a=pi*2*u
 return path.getPointAt(v).addScaledVector(frames.normals[i],r*cos(a)).addScaledVector(frames.binormals[i],r*sin(a)).toArray()
 })
}
 if(grip){
  suit(hand,flesh,[[65,0,0],[58,19,21],[46,24,27],[34,25,31],[21,26,36],[4,26,39],[-17,24,36],[-34,15,27],[-42,0,0]])
  grip(hand,s,digit);continue
 }
 rod(hand,flesh,[0,54,0],[0,0,0],27,25)
 ball(hand,flesh,0,0,0,26,49,39)
 if(!hold){
 for(let i=0;i<4;i++){let z=27-i*18,y=-82+abs(i-1)*9;digit([[3,-24,z],[0,-51,z],[-6,y,z],[-16,y-17,z-2],[-22,y-21,z-3]],[11,10,9,8,0])}
 digit([[-3,8,23],[-10,-10,41],[-23,-29,51],[-32,-42,52],[-38,-44,52]],[17,16,12,10,0])
 }else{
 hand.rotation.x=.29
 for(let i=0;i<4;i++){let z=27-i*18;digit([[0,-24,z],[6,-43,z],[26,-46,z],[37,-30,z],[32,-14,z]],[11,11,10,9,0])}
 digit([[4,12,23],[22,7,33],[37,-8,28],[40,-19,11],[38,-24,5]],[16,15,13,11,0])
 root.updateMatrixWorld(true)
 let cane=part('Bastón blanco',hand,21,-27,0)
 let end=cane.worldToLocal(V(.23,.014,1.13)),L=end.length()
 cane.quaternion.setFromUnitVectors(V(0,-1,0),end.normalize())
 const red=mat(0xc81e29,.36),white=mat(0xf8f8f5,.32)
 for(let [a,b,r,m] of [[-106,106,15,black],[106,115,12,steel],[115,L-292,8,white],[L-292,L-288,8.3,steel],[L-288,L-40,8,red],[L-40,L-24,9,black],[L-24,L,13,white]])rod(cane,m,[0,-a,0],[0,-b,0],r)
 for(let i=1;i<4;i++)rod(cane,steel,[0,-L*i/4,0],[0,-L*i/4-5,0],8.4)
 ball(cane,white,0,-L,0,13,13,13)
 }
}
const cane=root.getObjectByName('Bastón blanco')
cane?.traverse(o=>o.userData.decoration=true)
const anatomy=[{node:head,type:'head',label:'Cabeza'},{node:neck,surface:neck,distal:head,upper:true,type:'neck',label:'Cuello'}]
const limbs=[]
for(const node of [...root.children]){
 if(node===head||node===neck)continue
 const arm=node.name.startsWith('Brazo'),leg=node.name.startsWith('Pierna')
 if(!arm&&!leg){anatomy.push({node,type:'torso',label:'Torso'});continue}
 const side=node.name.endsWith('-1')?-1:1,y=arm?1380:886
 node.position.y=y
 for(const child of node.children)child.position.y-=y
 limbs.push({node,arm,side,y})
 if(leg){
  const distal=new T.Group()
  distal.add(...node.children.slice(1));node.add(distal)
  anatomy.push({node,side,surface:node.children[0],distal,type:'leg',label:side<0?'Pierna derecha':'Pierna izquierda'});continue}
 const fore=node.getObjectByName('Antebrazo'),hand=fore.getObjectByName('Mano')
 const info={type:'arm',side,endpoint:0,weapon:side<0?cane:null,label:side<0?'Brazo derecho':'Brazo izquierdo'}
 anatomy.push({...info,node,surface:node.children[0],distal:fore},
  {...info,node:fore,surface:fore.children[0],distal:hand,secondary:true})
}
const right=root.getObjectByName('Brazo -1'),fore=right.getObjectByName('Antebrazo')
const ease=x=>cl(x)**2*(3-2*cl(x))
function pose(t,phase,move,run,attack,distance){
 strands.visible=distance<6
 const ready=ease(attack/.43)-ease((attack-.81)/.48)
 const sweep=ease((attack-.44)/.32)
 facePose(t,{effort:Math.max(move*.2,ready*.8),look:0})
 head.rotation.set(.065+.019*cos(phase*2),.2*sin(t*1.16),.035*sin(t*.7))
 for(const {node,arm,side,y} of limbs){
  const stride=.305*side*cos(phase)*move
  const holding=arm&&node===cane.parent.parent.parent
  node.rotation.x=arm?(holding?stride*.12-.48*ready:stride): -stride
  node.position.y=(arm?0:36*move*max(0,side*sin(phase)))
 }
 cane.parent.parent.rotation.y=ready*(sweep-.5)*1.35
 // Aim in body coordinates, keeping the tip at floor height between swings.
 root.updateMatrixWorld(true)
 const grip=root.worldToLocal(cane.getWorldPosition(V()))
 const down=cl((grip.y-14)/1350)*(1-ready)
 const a=mix(.18+.48*sin(phase+.4),mix(-1.01,1.32,sweep),ready)
 const k=sqrt(1-down*down)
 const dir=V(k*sin(a),-down,k*cos(a))
 dir.applyQuaternion(root.getWorldQuaternion(new T.Quaternion()))
 dir.applyQuaternion(cane.parent.getWorldQuaternion(new T.Quaternion()).invert())
 cane.quaternion.setFromUnitVectors(V(0,-1,0),dir)
}
function rest(u){
 fore.rotation.x=-1.07+.88*u
 for(const {node,arm} of limbs)node.rotation.x+=(arm?.21:.052)*u
}
const animateHand=!grip?actorHandArt.install(T,'blind',anatomy):null;
let motionDraw=null;
if(!grip){
 const walkingLegs=anatomy.filter(p=>p.type==='leg').map(p=>actorMotion.legacyLeg(T,root,p.node,p.node.getObjectByName('Sandalia'),886,H(1030),p.side,p.distal));
 const bodyNodes=anatomy.filter(p=>p.type!=='leg'&&!p.secondary).map(p=>p.node);
 motionDraw=actorMotion.track(root,[...bodyNodes,...walkingLegs.flatMap(l=>l.nodes)],[],(t,phase,move,run)=>{
  const gait=actorMotion.gait(t,phase,move,run,root.scale.x/.001,'blind',walkingLegs);
  for(const node of bodyNodes){node.position.y+=gait.y+(node.parent===root&&node.name.startsWith('Brazo')?1380:0);node.position.x+=gait.x}
  pullover.rotation.x+=gait.torsoPitch;pullover.rotation.z+=gait.torsoRoll;
  walkingLegs.forEach((leg,i)=>leg.apply(gait.legs[i],gait));
 });
}

return {root,pose:(...args)=>{motionDraw?.restore();pose(...args);animateHand?.(args[0],args[1],args[2]);motionDraw?.(args[4]===0?args.slice(0,4):null)},facePose,rest,anatomy,blind:true}
}

// Use El Ciego's actual palms, digit lofts, watch, forearms and sleeves.
// Grip landmarks are millimetres in weapon space, not screen coordinates.
window.equipCiego=function(images,scene,gun,pump=null,axe=false){
 const T=THREE,V=(...a)=>new T.Vector3(...a),arms=[]
 const nail=new T.MeshStandardMaterial({color:axe?0xd3a189:0xe1ad94,roughness:.48})
 const body=makeCiego(images,(hand,s,digit)=>{
  const support=s===1,front=support&&pump
  if(axe&&support)return
  const base=axe?[38,58,8]:front?[-14,-92,-503]:pump?[44,-97,-65]:support?[-51,-113,-368]:[43,-99,-344]
  hand.position.fromArray(base).multiplyScalar(.001)
  hand.rotation.x=Math.PI/2
  hand.scale.set(s*.001,.001,.001)
  if(front)hand.rotation.set(Math.PI/2,Math.PI/2,0)
  hand.updateMatrix()
  const inv=hand.matrix.clone().invert()
  // Sample the wrist end of the forearm texture for continuous skin tone.
  const palm=hand.parent.children[0].material.clone()
  palm.vertexColors=false;palm.map=palm.map.clone();palm.map.repeat.set(.56,.14);palm.map.offset.set(.2,.015)
  palm.map.needsUpdate=true
  for(const o of hand.children)o.material=palm
  function bend(points,r,thumb=false){
   const local=points.map(p=>V(...p).multiplyScalar(.001).applyMatrix4(inv).toArray())
   const radii=axe?(thumb?[0,1.87,1.5,1.13,1.07,1,.95,.8,0]:[0,1.12,1.05,1,1.05,.99,.97,1,.97,.92,.82,0]):thumb&&!support?[2.32,2.52,2.3,1.93,1.52,1.17,.98,.89,.73,0]:thumb?[1.3,1.18,1,.87,.82,.65,0]:[1.13,1.06,.96,.98,.91,.87,.79,.64,0]
   const mesh=digit(local,radii.map(v=>v*r))
   // Darken the folds between neighbouring fingers.
   const geo=mesh.geometry,colors=[]
   for(let j=0;j<=16;j++)for(let k=0;k<=12;k++){
    const v=(j===6||j===11)?.83:j<4?.76:1
    colors.push(v,v,v)
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   mesh.material=palm.clone();mesh.material.vertexColors=true
  }
  if(axe){
   // Curl the pads around the oval grip, with a shorter ring and little finger.
   function fingertip(x,y,z,w,angle){
    const tip=new T.Mesh(new T.SphereGeometry(1,16,10),nail)
    tip.position.copy(V(x,y,z).multiplyScalar(.001).applyMatrix4(inv))
    tip.scale.set(w,1.4,w*.78);tip.rotation.z=angle;hand.add(tip)
   }
   for(let i=0;i<4;i++){
    const y=[89,68,48,30][i],end=[9,12,8,2][i],r=[11.5,11.4,10.6,9.5][i]
    bend([[37,y-6,9],[32,y,-9],[24,y,-18],[6,y,-25],[-15,y-2,-22],[-27,y-4,-9],
     [-28,y-5,8],[-18,y-6,21],[-6,y-6,25],[end,y-5,23]],r)
    fingertip(end-7,y-5,24+r*.87,r*.51,.1)
   }
   bend([[39,55,14],[32,72,30],[24,78,40],[7,81,39],[-13,85,34],[-29,83,27],[-36,75,18],[-37,68,12]],12,true)
   fingertip(-39,76,26,6.6,-.65)
  }else if(front){
   for(let i=0;i<4;i++){
    const z=-547+i*21,y=-24-i*5
    bend([[-13,-89,z+10],[10,-83,z],[33,-67,z],[43,-46,z],[38,y,z]],10.7-i*.5)
   }
   bend([[-32,-84,-477],[-43,-67,-478],[-45,-44,-499],[-39,-27,-529]],13,true)
   const tip=new T.Mesh(new T.SphereGeometry(1,16,10),nail)
   tip.position.copy(V(-49,-32,-520).multiplyScalar(.001).applyMatrix4(inv))
   tip.scale.set(7,9,2);hand.add(tip)
  }else if(support){
   for(let i=0;i<4;i++){
    const y=-86-19*i
    bend([[-48,y,-385],[-38,y,-413],[-14,y,-422],[16,y,-420],[36,y,-404]],10.4-.45*i)
   }
   bend([[-51,-98,-344],[-55,-79,-371],[-49,-62,-406],[-40,-55,-449]],13,true)
  }else{
   const z=pump?-90:-370
   for(let i=0;i<3;i++){
    const y=-94-i*20,k=z+i*5
    bend([[44,y,k+10],[34,y,k-19],[10,y,k-32],[-16,y,k-31],[-34,y,k-11]],10.8-.5*i)
   }
   bend([[44,-74,z],[39,-70,z-26],[29,-69,z-58],[9,-68,z-69],[-6,-68,z-61]],10)
   bend([[43,-94,z+56],[24,-90,z+55],[1,-81,z+54],[-21,-71,z+47],[-36,-64,z+24],[-37,-63,z-10]],12,true)
  }
 }).root
 body.position.set(0,-1.61,.09);body.rotation.y=Math.PI
 if(pump)scene.add(body)
 for(const s of [-1,1]){
  if(axe&&s===1)continue
  const sleeve=body.getObjectByName('Brazo '+s),fore=sleeve.getObjectByName('Antebrazo')
  const hand=fore.getObjectByName('Mano'),upper=sleeve.children[0]
  ;(s===1&&pump||gun).add(hand)
  if(s===1){
   // Keep the original strap and dial. Add hour indices and two hands.
   const bezel=new T.Mesh(new T.TorusGeometry(19,1.55,8,40),new T.MeshStandardMaterial({color:0xb8babe,metalness:.68,roughness:.27}))
   bezel.rotation.y=Math.PI/2;bezel.position.set(39,-230,0);fore.add(bezel)
   const paint=new T.MeshBasicMaterial({color:0xeee7d9})
   const stroke=(angle,len,r,x)=>{
    const line=new T.Mesh(new T.BoxGeometry(.8,1.3,len),paint)
    line.position.set(x,-230+Math.sin(angle)*r,Math.cos(angle)*r)
    line.rotation.x=-angle;fore.add(line);return line
   }
   for(let i=0;i<12;i++)stroke(i*Math.PI/6,3,15,39.3)
   stroke(.8,13,6,39.6);stroke(2.9,10,5,39.9)
   const second=stroke(-1.3,17,6,40.5)
   second.material=new T.MeshBasicMaterial({color:0xce4633});second.scale.y=.54
  }
  upper.geometry.translate(-s*169,-1380,0)
  scene.add(upper,fore);sleeve.removeFromParent()
  upper.position.set(-s*.18,-.229,.09-s*.058)
  const roll=new T.Quaternion().setFromAxisAngle(V(0,1,0),s===1?Math.PI*.46:Math.PI)
  const source=V(s*64,-249,0),axis=source.clone().applyQuaternion(roll).normalize()
  const joint=new T.Mesh(new T.SphereGeometry(.042,16,12),hand.children[0].material)
  scene.add(joint)
  const wrist=V(),delta=V(),elbow=joint.position,out=V(),a=V(),b=V(),down=V(0,-1,0)
  // Blend the distal rings towards the palm axis instead of pivoting two rigid
  // meshes at the wrist. Reuse buffers through swings, pumping and recoil.
  const skin=fore.children[0].geometry,pos=skin.attributes.position,norm=skin.attributes.normal
  const rest=pos.array.slice(),restN=norm.array.slice(),axisHand=V(),point=V()
  const bendQ=new T.Quaternion(),mixQ=new T.Quaternion()
  function flex(){
   axisHand.set(0,-1,0).transformDirection(hand.matrixWorld).applyQuaternion(mixQ.copy(fore.quaternion).invert())
   bendQ.setFromUnitVectors(down,axisHand)
   const limit=Math.min(1,.95/Math.max(.001,2*Math.acos(Math.min(1,bendQ.w))))
   for(let j=0;j<11;j++){
    const t=1-j/11
    mixQ.identity().slerp(bendQ,limit*t*t*(3-2*t))
    for(let i=j*53;i<(j+1)*53;i++){
     point.fromArray(rest,3*i);point.y+=237;point.applyQuaternion(mixQ)
     pos.setXYZ(i,point.x,point.y-237,point.z)
     point.fromArray(restN,3*i).applyQuaternion(mixQ)
     norm.setXYZ(i,point.x,point.y,point.z)
    }
   }
   pos.needsUpdate=norm.needsUpdate=true
  }
  arms.push(()=>{
   hand.localToWorld(wrist.set(0,38,0))
   delta.subVectors(wrist,upper.position)
   const d=delta.length();delta.normalize()
   out.set(-s*.62,-1,.38).projectOnPlane(delta).normalize()
   const along=(d*d+.272**2-.252**2)/(2*d)
   elbow.copy(upper.position).addScaledVector(delta,along).addScaledVector(out,Math.sqrt(Math.max(.002,.272**2-along**2)))
   a.subVectors(elbow,upper.position);b.subVectors(wrist,elbow)
   upper.scale.setScalar(a.length()/source.length())
   upper.quaternion.setFromUnitVectors(axis,a.normalize()).multiply(roll)
   fore.position.copy(elbow);fore.scale.set(.001,b.length()/237,.001)
   fore.quaternion.setFromUnitVectors(down,b.normalize()).multiply(roll)
   flex()
  })
 }
 return {body,solve(){for(const solve of arms)solve()}}
}
