// Sculpted fantasy armour for the first-person view model. Gold plates wrap a
// continuous padded glove and move with its fingers; gemstones retain six charges.
window.makePowerGlove=function(T){
 const root=new T.Group(),stones=[],hinges=[],colors=[0x3c9bff,0xd66bff,0xff4245,0xffac32,0x52e897,0xffde55]
 const metal=(color,metalness=.93,roughness=.39)=>new T.MeshStandardMaterial({color,metalness,roughness,roughnessMap:metalness>.45?fpsFinish(T,'metal-finish'):null})
 const gold=metal(0xe0a44c),pale=metal(0xf1d890,.96,.29),burnished=metal(0x8e572b,.83,.44)
 const recess=metal(0x3f2618,.30,.70),leather=metal(0x302a2b,.03,.87),fabric=metal(0x303b4b,.02,.94)
 function add(g,m,x=0,y=0,z=0,parent=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 function oval(x,y,z,rx,ry,rz,m,parent=root){const o=add(new T.SphereGeometry(1,28,18),m,x,y,z,parent);o.scale.set(rx,ry,rz);return o}
 function lathe(profile,m,parent=root,depth=.78){
  const o=add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),40),m,0,0,0,parent);o.scale.z=depth;return o
 }
 function line(points,m,r=.0026,parent=root){
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  return add(new T.TubeGeometry(curve,Math.max(12,points.length*5),r,8,false),m,0,0,0,parent)
 }
 // Closed domed plate: a broad curved surface, side walls and a fine bevel.
 // Every boundary is shaded in 3D rather than a flat extruded shield.
 function panel(points,base,dome,m,parent=root,trim=true){
  const center=points.reduce((s,p)=>[s[0]+p[0]/points.length,s[1]+p[1]/points.length], [0,0])
  const verts=[],idx=[],N=points.length,rings=[[1.02,-.008],[1,.001],[.90,.006],[.56,dome*.88],[.045,dome]]
  for(let j=0;j<rings.length;j++){
   const [r,h]=rings[j]
   for(let i=0;i<N;i++){const p=points[i];verts.push(center[0]+(p[0]-center[0])*r,center[1]+(p[1]-center[1])*r,base+h+(p[2]||0)*r)}
  }
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){
   const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;idx.push(a,b,d,a,d,c)
  }
  for(let i=1;i<N-1;i++){idx.push((rings.length-1)*N,(rings.length-1)*N+i,(rings.length-1)*N+i+1);idx.push(0,i+1,i)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(verts.filter((v,i)=>i%3!==2).map(v=>v*5.),2));geo.setIndex(idx);geo.computeVertexNormals()
  // Point order may vary between mirrored plate motifs. Render both sides for
  // the solid bevel while keeping outward-facing normals on the sculpted face.
  const test=new T.Vector3().fromBufferAttribute(geo.attributes.normal,(rings.length-2)*N)
  if(test.z<0){const ix=geo.index.array;for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];geo.computeVertexNormals()}
  const mesh=add(geo,m,0,0,0,parent)
  if(trim)line([...points,points[0]].map(([x,y,z=0])=>[x,y,base+.003+z]),pale,.0016,parent)
  return mesh
 }
 // A visible sleeve tapers under a solid inner cuff; no hollow floating glove.
 lathe([[.090,-.71],[.094,-.65],[.087,-.53],[.080,-.43],[.075,-.33],[.073,-.26]],fabric)
 lathe([[.089,-.48],[.092,-.44],[.085,-.39],[.100,-.36],[.105,-.33],[.093,-.31],[.071,-.19],[.068,-.10]],leather)
 lathe([[.108,-.345],[.113,-.335],[.112,-.318],[.106,-.303],[.096,-.25],[.088,-.192],[.077,-.122],[.078,-.103],[.068,-.092]],gold)
 for(const [y,r] of [[-.335,.114],[-.313,.110],[-.126,.079],[-.104,.080]])lathe([[r-.004,y-.006],[r,y-.002],[r,y+.003],[r-.004,y+.006]],pale)
 // Recessed cuff panels, staggered layered facets and forged grooves.
 const cuff=[[-.089,-.305,-.016],[.089,-.305,-.016],[.063,-.174,-.009],[.034,-.111,-.013],[-.034,-.111,-.013],[-.063,-.174,-.009]]
 panel(cuff,.073,.018,burnished)
 panel([[-.069,-.287,-.012],[.069,-.287,-.012],[.048,-.187,-.008],[0,-.139],[-.048,-.187,-.008]],.089,.018,gold)
 for(const s of [-1,1]){
  line([[s*.075,-.302,.069],[s*.060,-.236,.091],[s*.044,-.172,.092],[s*.031,-.132,.080]],pale,.0026)
  for(let i=0;i<4;i++){const y=-.273+i*.026;line([[s*.047,y,.105],[s*.026,y+.012,.112],[s*.018,y+.022,.112]],recess,.0018)}
  oval(s*.057,-.267,.101,.004,.004,.003,pale)
 }
 const pivot=new T.Group(),hand=new T.Group();root.add(pivot);pivot.position.y=-.095;pivot.add(hand);hand.position.y=.095
 // Continuous glove padding under individual curved hand and knuckle plates.
 oval(0,-.055,0,.068,.094,.051,leather,hand)
 oval(0,.026,-.008,.086,.099,.056,leather,hand)
 oval(0,.045,-.002,.084,.085,.057,burnished,hand)
 panel([[-.078,-.035,-.011],[-.061,-.078,-.015],[0,-.094,-.010],[.061,-.078,-.015],[.078,-.035,-.011],[.082,.055,-.014],[.054,.088,-.016],[-.054,.088,-.016],[-.082,.055,-.014]],.051,.032,gold,hand)
 panel([[-.054,-.032,-.004],[0,-.058],[.054,-.032,-.004],[.046,.043,-.004],[0,.063],[-.046,.043,-.004]],.074,.020,burnished,hand)
 for(const s of [-1,1]){
  line([[s*.071,-.036,.058],[s*.061,.005,.075],[s*.063,.044,.070],[s*.044,.070,.055]],pale,.003,hand)
  line([[s*.060,-.053,.052],[s*.042,-.030,.088],[s*.027,-.004,.095]],recess,.002,hand)
 }
 // Deeply chased paired pauldrons. Polished relief sits above the shaded
 // bed and converges on the central stone; decorative, not a painted icon.
 for(const s of [-1,1]){
  const wing=([x,y,z=0])=>[x*s,y,z], makeWing=(poly,b,d,m)=>panel(poly.map(wing),b,d,m,hand,false);
  makeWing([[.019,-.082,-.010],[.057,-.063,-.004],[.081,-.035,-.009],[.080,.029,-.007],[.069,.048],[.050,.032,.006],[.046,.005,.012],[.035,-.030,.015],[.008,-.064]],.061,.014,burnished);
  for(let n=0;n<3;n++){
   const x=.069-.007*n,y=.025-.020*n;
   makeWing([[x-.012,y-.052,.009],[x+.003,y-.023,.004],[x+.009,y+.011,-.003],[x+.001,y+.005,.004],[x-.006,y-.011,.009],[x-.023,y-.048,.014]],.071,.009,n===1?gold:pale)
  }
  for(const [x,y,z] of [[.073,-.038,.064],[.063,.041,.070],[.033,-.071,.072]])oval(s*x,y,z,.0039,.0039,.0030,pale,hand)
 }
 // Each finger has padded links, nested curved metal shells and a real hinge.
 function finger(i){
  const x=-.059+i*.039,y=.102+[.003,.011,.008,-.007][i],w=[.020,.021,.020,.017][i]
  const knuckle=new T.Group();knuckle.position.set(x,y,-.002);hand.add(knuckle)
  let joint=knuckle
  const lengths=[.047,.034,.027]
  for(let j=0;j<3;j++){
   const L=lengths[j]*[.96,1.10,1.01,.79][i],ww=w*(1-.09*j)
   oval(0,L*.43,0,ww,L*.61,.021-.0015*j,leather,joint)
   oval(0,L*.51,.011,ww*.96,L*.50,.016,burnished,joint)
   panel([[-ww*.88,L*.60,-.003],[-ww*.63,L*.20],[0,L*.05],[ww*.63,L*.20],[ww*.88,L*.60,-.003],[ww*.68,L*.86,-.003],[0,L*.99],[-ww*.68,L*.86,-.003]],.022,.010,j===1?pale:gold,joint,false)
   line([[-ww*.70,L*.19,.027],[0,L*.09,.033],[ww*.70,L*.19,.027]],pale,.0018,joint)
   if(j===0)oval(0,L*.77,.029,.008,.003,.0015,gold,joint)
   const next=new T.Group();next.position.set(0,L*.82,-.006);joint.add(next)
   hinges.push({node:joint,base:[.04,-.35,-.65][j]-.03*i,factor:[.27,.50,.28][j]*(.94+.08*i)})
   joint=next
  }
  knuckle.rotation.z=(i-1.5)*.045
 }
 for(let i=0;i<4;i++)finger(i)
 const thumbJoint=new T.Group();thumbJoint.position.set(.072,-.018,-.003);hand.add(thumbJoint);thumbJoint.rotation.z=-.66
 oval(0,.035,0,.025,.048,.023,leather,thumbJoint)
 oval(0,.03,.011,.023,.042,.022,gold,thumbJoint)
 const tip=new T.Group();thumbJoint.add(tip);tip.position.set(.003,.060,-.008)
 oval(0,.018,0,.021,.031,.019,leather,tip);oval(0,.019,.012,.018,.026,.015,pale,tip)
 hinges.push({node:thumbJoint,base:-.32,factor:.18},{node:tip,base:-.73,factor:.19})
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
 function gem(i,x,y,z,r,sx=1,sy=1){
  const mount=new T.Group();mount.position.set(x,y,z);hand.add(mount)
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
 gem(0,-.058,.064,.071,.016,.86,1.08);gem(1,-.019,.083,.073,.016,.88,1.04);gem(2,.021,.083,.073,.016,.88,1.05);gem(3,.058,.064,.070,.016,.87,1.08)
 gem(4,.080,-.008,.055,.017,.84,1.10);gem(5,0,-.013,.100,.027,.91,1.08)
 const radiance=new T.PointLight(0xffcc66,0,.34,2);radiance.position.set(0,.015,.15);hand.add(radiance)
 function update(charge,pulse,flex=0){
  pivot.rotation.x=-.07-.14*flex;pivot.rotation.z=.035*flex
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
