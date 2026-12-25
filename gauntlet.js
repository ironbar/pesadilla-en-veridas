// Art only: a padded left glove, an overlapping bracer and five articulated digits.
// The rig's local +Y points to the fingertips, +X to the thumb, +Z to the dorsum.
window.makePowerGlove=function(T){
 const root=new T.Group(),stones=[],hinges=[],colors=[0x3c9bff,0xd66bff,0xff4245,0xffac32,0x52e897,0xffde55]
 // Use the existing measured finish as subtle micro-surface, not as the whole
 // roughness: multiplying roughness by a dark map made every ridge look polished.
 const grain=fpsFinish(T,'metal-finish')
 const metal=(color,roughness)=>{
  // One measured surface drives reflectance as well as tiny changes in the
  // finish. Lift its mean so brushed gold is not turned into black chrome.
  const m=new T.MeshStandardMaterial({color,map:grain,roughnessMap:grain,roughness:Math.min(.86,roughness*1.27),metalness:.90,bumpMap:grain,bumpScale:.00017})
  m.color.multiplyScalar(1.23);return m
 }
 const gold=metal(0xbf9659,.43),pale=metal(0xcdaf75,.32),bronze=metal(0x93724b,.48),darkBrass=metal(0x62503d,.54)
 const finish=fpsFinish(T,'weave')
 const loadHide=name=>{const t=new T.TextureLoader().load('assets/actors/'+name+'.webp',()=>{fpsArtRevision++});t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
 const hide=loadHide('leather');hide.colorSpace=T.SRGBColorSpace
 const leather=new T.MeshStandardMaterial({map:hide,color:0x60534b,metalness:.025,roughness:.72,normalMap:loadHide('leather-n'),normalScale:new T.Vector2(1.45,1.45)})
 const binding=new T.MeshStandardMaterial({color:0x615246,roughness:.82,bumpMap:finish,bumpScale:.00023})
 const fabric=new T.MeshStandardMaterial({color:0x3a424c,roughness:.90,bumpMap:finish,bumpScale:.00032})
 const recess=darkBrass
 function add(g,m,x=0,y=0,z=0,parent=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 function oval(x,y,z,rx,ry,rz,m,parent=root){const o=add(new T.SphereGeometry(1,16,10),m,x,y,z,parent);o.scale.set(rx,ry,rz);return o}
 function line(points,m,r,parent=root){const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));return add(new T.TubeGeometry(curve,Math.max(7,points.length*3),r,5,false),m,0,0,0,parent)}
 function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
 // Swept glove and raised shell sections. Each row gives the changing elliptical
 // cross-section and its local centre. Optional arch lifts the edge at mid-back.
 // Metal arcs have a second inner surface and side/end faces, not a hollow decal.
 function loft(rows,mat,parent=root,arc=Math.PI,N=24,power=.87){
  const closed=arc>=Math.PI-.0001,sz=N+1,P=[],uv=[],I=[],layers=closed?1:2
  for(let k=0;k<layers;k++)for(let j=0;j<rows.length;j++){
   const [y,w,d,x=0,z=0,arch=0,slope=0]=rows[j],t=k?.91:1
   for(let i=0;i<sz;i++){
    const a=arc*(2*i/N-1),s=Math.sin(a),c=Math.cos(a),e=Math.max(0,c)
    P.push(x+t*w*Math.sign(s)*Math.pow(Math.abs(s),power),y+arch*e**2+s*slope,z+t*d*Math.sign(c)*Math.pow(Math.abs(c),power)-k*.0015)
    uv.push(i/N*(closed?2:1),j/(rows.length-1))
   }
  }
  const M=rows.length*sz
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<N;i++){const a=j*sz+i,b=a+sz;I.push(a,a+1,b,a+1,b+1,b);if(!closed)I.push(a+M,b+M,a+M+1,a+M+1,b+M,b+M+1)}
  if(closed){for(let i=1;i<N-1;i++){I.push(0,i+1,i);const b=M-sz;I.push(b,b+i,b+i+1)}}
  else{
   for(let i=0;i<N;i++){I.push(i,i+M,i+1,i+1,i+M,i+M+1);let a=M-sz+i;I.push(a,a+1,a+M,a+1,a+M+1,a+M)}
   for(let j=0;j<rows.length-1;j++){let a=j*sz,b=a+sz;I.push(a,b,a+M,a+M,b,b+M);a+=N;b+=N;I.push(a,a+M,b,a+M,b+M,b)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals()
  if(closed){const n=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3();for(let j=0;j<rows.length;j++){let i=j*sz;a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,i+N)).normalize();n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(i+N,a.x,a.y,a.z)}}
  return add(g,mat,0,0,0,parent)
 }
 // Sleeved forearm, then a forged taper with two lames and real negative space
 // between their boundaries. Wrist insert continues under the articulated hand.
 loft([[-.72,.092,.072,-.015],[-.56,.100,.080,-.014],[-.41,.091,.073,-.009],[-.29,.073,.060,-.004],[-.19,.065,.052]],fabric)
 loft([[-.398,.091,.074,-.008],[-.385,.097,.079,-.008],[-.36,.097,.078,-.007],[-.31,.092,.072,-.004],[-.24,.080,.067],[-.17,.064,.051],[-.122,.058,.049],[-.077,.059,.047]],leather)
 loft([[-.352,.098,.080,-.006,0,-.015],[-.348,.104,.085,-.006,0,-.015],[-.333,.102,.084,-.006,0,-.013],[-.279,.094,.079,-.004],[-.217,.080,.069,0,0,.009],[-.169,.067,.058,0,0,.011],[-.160,.064,.055,0,0,.011]],bronze)
 loft([[-.346,.105,.086,-.006,0,-.015],[-.343,.106,.088,-.006,0,-.015],[-.338,.105,.087,-.006,0,-.014]],pale)
 loft([[-.324,.100,.083,-.005,0,-.008],[-.316,.099,.085,-.005,0,-.008],[-.257,.090,.079,-.003,0,.003],[-.197,.074,.065,0,0,.014],[-.186,.071,.061,0,0,.016]],gold,root,1.15)
 for(const [y,w,d] of [[-.175,.070,.060],[-.144,.064,.056],[-.117,.062,.054]]){
  loft([[y-.008,w-.002,d-.001,0,0,-.006],[y-.004,w+.003,d+.003,0,0,-.006],[y+.008,w+.002,d+.003,0,0,.001],[y+.014,w,d,0,0,.004]],bronze,root,2.77)
 }
 for(const s of [-1,1]){
  line([[s*.067,-.318,.067],[s*.060,-.284,.073],[s*.048,-.240,.072],[s*.029,-.201,.067]],darkBrass,.0019)
  line([[s*.061,-.316,.071],[s*.054,-.281,.076],[s*.044,-.241,.074],[s*.025,-.199,.068]],pale,.0014)
 }
 const pivot=group(root,0,-.095),hand=group(pivot,0,.095)
 // Narrow wrist; broad metacarpals; sloping ulnar edge. The leather remains
 // visible as a continuous surface between the plates and around the thumb web.
 loft([[-.119,.053,.045,-.001],[-.093,.055,.046],[-.068,.060,.045,.001],[-.036,.070,.048,.004],[.001,.080,.049,.004],[.033,.083,.045,.002],[.052,.085,.039,.001,0,.005,.009],[.065,.078,.032,.002,0,.006,.014],[.074,.065,.022,.005,0,.005,.015],[.081,.039,.016,.009,0,.001,.010]],leather,hand)
 loft([[-.083,.045,.047,0,0,-.004],[-.072,.053,.050,0,0,-.004],[-.034,.066,.054,.001],[-.003,.075,.057,.003],[.022,.075,.054,.003],[.035,.069,.050,.003,0,.004,.007],[.044,.053,.045,.003,0,.005,.007]],bronze,hand,1.79)
 loft([[-.079,.039,.051,0,0,-.007],[-.072,.043,.053,0,0,-.007],[-.045,.055,.058,.002],[-.011,.064,.062,.003],[.009,.061,.061,.003],[.020,.052,.059,.003,0,.004,.005],[.025,.035,.057,.003,0,.006,.004]],gold,hand,1.26)
 // Subdued, chased edges instead of a separate convex medallion over the whole palm.
 for(const s of [-1,1]){
  line([[s*.021,-.077,.046],[s*.042,-.057,.044],[s*.054,-.028,.046],[s*.054,.001,.047],[s*.047,.018,.048],[s*.035,.029,.047]],pale,.0017,hand)
  line([[s*.012,-.066,.053],[s*.032,-.049,.054],[s*.044,-.026,.053],[s*.047,-.004,.055]],darkBrass,.0019,hand)
  for(const [x,y,z] of [[.047,-.048,.047],[.061,.014,.042]])oval(s*x,y,z,.0031,.0031,.0017,pale,hand)
 }
 const mounts=[]
 const digits=[
 // Little through index: staggered MCP arch, length, thickness, splay, resting curl.
 [-.065,.067,-.008,.0165,.045,.030,.023,.18,-.16,-.52,-.43],
 [-.027,.085,-.003,.0194,.058,.039,.028,.072,-.09,-.40,-.33],
 [.015,.099,0,.0206,.062,.043,.031,-.018,-.05,-.27,-.23],
 [.057,.095,-.004,.0196,.058,.038,.028,-.095,-.08,-.21,-.19]]
 function digitLink(joint,L,w,j,base,extra,tip=false){
  const d=w*(j===0?.97:.88)
  loft([[-.009,w*.84,d*.84],[-.002,w*.97,d], [L*.14,w,d], [L*.48,w*.91,d*.90], [L*.74,w*.86,d*.87],[L*.92,w*(tip?.71:.88),d*(tip?.71:.88)],[L*(tip?1.02:.98),w*(tip?.28:.78),d*(tip?.30:.76)]],leather,joint,Math.PI,18,.84)
  // Flexion folds are on the palm side. The outer skin of the knuckle is
  // protected by a broad cap that overlaps the previous link when bent.
  const metalMat=j===0?bronze:gold
  loft([[-.005,w*.89,d*.95,0,.001,-.002],[.001,w*1.03,d*1.09,0,.002,-.001],[L*.15,w*1.07,d*1.18,0,.002],[L*.29,w*1.00,d*1.10,0,.002],[L*(tip?.71:.65),w*.91,d*.99,0,.002],[L*(tip?.90:.76),w*(tip?.75:.85),d*(tip?.79:.94),0,.002,tip?0:-.003],[L*(tip?.99:.79),w*(tip?.38:.77),d*(tip?.45:.88),0,.001,tip?0:-.003]],metalMat,joint,tip?2.54:2.08,18,.85)
  const q=L*.24
  line([[-w*.91,q+.001,d*.67],[-w*.60,q-.0005,d*1.12],[0,q-.0025,d*1.22+.002],[w*.60,q-.0005,d*1.12],[w*.91,q+.001,d*.67]],pale,.00115,joint)
  if(!tip){
   const b=L*.87
   line([[-w*.78,b,d*.50],[0,b+.001,d*.92],[w*.78,b,d*.50]],binding,.00130,joint)
  }
  hinges.push({node:joint,base,factor:extra})
 }
 for(const [i,s] of digits.entries()){
  const [x,y,z,w,L1,L2,L3,spread,b1,b2,b3]=s
  // The hand fans out from the carpus into four separate MCP saddles:
  // leather web rises between fingers, and the backplate has no straight sill.
  // Distal knuckle tracks wrap onto the glove instead of projecting as knobs.
  const pad=group(hand,x*.91,y-.037,z-.002)
  loft([[-.017,w*1.10,w*.78],[-.001,w*1.23,w*1.09],[.018,w*1.13,w*1.20],[.035,w*.99,w*1.02],[.044,w*.73,w*.75]],leather,pad,Math.PI,20)
  const rows=[[-.056,.004,x*.22],[ -.034,w*.43,x*.41],[-.002,w*.69,x*.58],[.025,w*.88,x*.74],[y-.026,w*.96,x*.92],[y-.009,w*.86,x*.98],[y+.001,w*.53,x]]
  const backHeight=(xx,yy)=>.063*(1-.58*(Math.abs(xx)/.089)**2)-Math.max(0,yy-.021)*.43
  const trail=rows.map(([yy,ww,xx],n)=>[yy,ww,n===0?.002:.0065,xx,backHeight(xx,yy),n===5?.002:0])
  loft(trail,i%2?gold:bronze,hand,1.86,16,.91)
  const ridge=rows.slice(2,6).map(([yy,ww,xx])=>[xx-.40*ww,yy,backHeight(xx,yy)+.0065]);line(ridge,pale,.00105,hand)
  const m=group(hand,x,y,z),p=group(m,0,L1,-.001),d=group(p,0,L2,-.0005)
  m.rotation.order='ZXY';m.rotation.z=spread;p.rotation.z=(1.5-i)*-.014;d.rotation.z=(1.5-i)*-.014
  digitLink(m,L1,w,0,b1,[.85,.84,.83,.80][i]);digitLink(p,L2,w*.89,1,b2,[.81,.85,.96,.93][i]);digitLink(d,L3,w*.79,2,b3,[.50,.54,.60,.65][i],true)
  mounts.push([m,0,.007,w*1.07+.004,w*.65])
 }
 // Thenar eminence grows from the radial palm; a triangular thumb web joins
 // the metacarpal rather than leaving a round peg floating beside the hand.
 const thenar=group(hand,.046,-.032,-.009);thenar.rotation.set(-.20,.12,-.61,'ZXY')
 loft([[-.028,.024,.021],[0,.033,.031],[.032,.036,.034],[.057,.034,.031],[.074,.029,.026],[.093,.020,.020]],leather,thenar)
 loft([[-.006,.030,.030],[.005,.034,.035],[.032,.037,.036],[.061,.035,.032],[.074,.029,.026]],bronze,thenar,1.87)
 const thumb=group(thenar,0,.070,.001),end=group(thumb,0,.053,-.002);thumb.rotation.order='ZYX';end.rotation.order='ZYX'
 thumb.rotation.z=-.49;thumb.rotation.y=.46;end.rotation.z=.16
 digitLink(thumb,.053,.0237,0,-.32,.56);digitLink(end,.040,.0210,2,-.48,.63,true)
 // Jewel facets with an angular crown, girdle, pavilion and inset dark backing.
 function cutGem(r,sx,sy){
  const p=[],ix=[],N=10,rings=[[.12,-.011,0],[.95,-.002,0],[1,.001,0],[.72,.010,.5],[.49,.015,.1]]
  for(const [s,z,twist] of rings)for(let i=0;i<N;i++){const a=(i+twist)/N*Math.PI*2+Math.PI/8;p.push(r*s*Math.cos(a)*sx,r*s*Math.sin(a)*sy,z)}
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){
   const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;ix.push(a,b,c,b,d,c)
  }
  for(let i=1;i<N-1;i++)ix.push((rings.length-1)*N,(rings.length-1)*N+i,(rings.length-1)*N+i+1)
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g=g.toNonIndexed();g.computeVertexNormals();
  // Light returns from different internal facets, even when the stone is lit.
  const cc=[];for(let i=0;i<g.attributes.position.count/3;i++){const t=[.42,.84,.60,1,.70,.48,.91][(i*5+Math.floor(i/N))%7];for(let j=0;j<3;j++)cc.push(t,.91*t+.07,.80*t+.15)}
  g.setAttribute('color',new T.Float32BufferAttribute(cc,3));return g
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32)
 g.addColorStop(0,'rgba(255,255,255,.82)');g.addColorStop(.24,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)')
 c.fillStyle=g;c.fillRect(0,0,64,64);const glow=new T.CanvasTexture(canvas)
 function gem(i,x,y,z,r,sx=1,sy=1,parent=hand){
  const mount=new T.Group();mount.position.set(x,y,z);parent.add(mount)
  oval(0,0,0,r*1.22*sx,r*1.22*sy,.010,recess,mount)
  const frame=add(new T.TorusGeometry(r*.99,r*.16,10,40),pale,0,0,.004,mount);frame.scale.set(sx,sy,1)
  const mat=new T.MeshPhysicalMaterial({color:colors[i],emissive:colors[i],emissiveIntensity:.13,vertexColors:true,ior:1.75,roughness:.105,metalness:.23,clearcoat:1,clearcoatRoughness:.085})
  mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=vColor*vColor;')};
  add(cutGem(r*.91,sx,sy),mat,0,0,.005,mount)
  for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;oval(Math.cos(a)*r*sx,Math.sin(a)*r*sy,.006,.003,.003,.003,pale,mount)}
  const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color:colors[i],transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
  sprite.position.set(0,0,.023);sprite.scale.setScalar(r*3.1);mount.add(sprite)
  stones.push({mat,sprite,color:new T.Color(colors[i])})
 }
 for(const [i,[node,x,y,z,r]] of mounts.entries())gem(i,x,y,z,r,.92,1.02,node)
 gem(4,0,.046,.039,.014,.89,1.08,thenar);gem(5,.003,-.003,.068,.024,.84,1.19)
 const radiance=new T.PointLight(0xffcc66,0,.34,2);radiance.position.set(0,.015,.15);hand.add(radiance)
 function update(charge,pulse,flex=0){
  pivot.rotation.x=-.07-.14*flex;pivot.rotation.z=.035*flex
  thumb.rotation.z=-.49+.46*flex;end.rotation.z=.16+.18*flex
  for(const h of hinges)h.node.rotation.x=h.base-h.factor*flex
  for(const [i,s] of stones.entries()){
   const active=i<charge
   s.mat.color.copy(s.color).multiplyScalar(active?1:.58)
   s.mat.emissiveIntensity=active?.92+pulse*.92:.075
   s.sprite.material.opacity=active?.32+pulse*.38:0
  }
  radiance.intensity=(charge/6)*.022+pulse*.018
 }
 update(0,0)
 return {root,update}
}
