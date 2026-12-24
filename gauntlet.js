// Original articulated-looking gold power glove. All gems are independently charged.
window.makePowerGlove=function(T){
 const root=new T.Group(),stones=[],colors=[0x37a9ff,0xd947ff,0xff483a,0xffae24,0x53ff8f,0xffe26b]
 const metal=(color,metalness=.67,roughness=.32)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const gold=metal(0xc58a32,.68),light=metal(0xffda83,.59),dark=metal(0x86501c,.63),joint=metal(0x33231b,.25,.71)
 function add(g,m,x,y,z,parent=root){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
 }
 function armor(points,z,depth,m){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  return add(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:3}),m,0,0,z)
 }
 function oval(r1,r2,h,x,y,z,m,s=.75){
  const o=add(new T.CylinderGeometry(r1,r2,h,32),m,x,y,z);o.scale.z=s;return o
 }
 function orb(x,y,z,rx,ry,rz,m){
  const o=add(new T.SphereGeometry(1,24,16),m,x,y,z);o.scale.set(rx,ry,rz);return o
 }
 function line(points,m,r=.0026){
  const p=points.map(v=>new T.Vector3(...v))
  add(new T.TubeGeometry(new T.CatmullRomCurve3(p),Math.max(8,p.length*5),r,6,false),m,0,0,0)
 }
 // Flared cuff, recessed wrist, inset armor and raised metal trim.
 oval(.075,.118,.24,0,-.213,0,gold,.78)
 for(const [y,r] of [[-.335,.12],[-.316,.116],[-.107,.083],[-.088,.079]]){
  oval(r,r,.012,0,y,0,light,.79)
 }
 armor([[-.089,-.303],[.089,-.303],[.061,-.125],[.037,-.102],[-.037,-.102],[-.061,-.125]],.055,.019,dark)
 armor([[-.067,-.287],[.067,-.287],[.042,-.133],[0,-.111],[-.042,-.133]],.077,.014,gold)
 for(const s of [-1,1]){
  line([[s*.067,-.288,.097],[s*.045,-.21,.105],[s*.039,-.14,.097]],light)
  for(let i=0;i<5;i++){
   const y=-.27+i*.027
   line([[s*.052,y,.099],[s*.022,y+.015,.105],[s*.018,y+.028,.105]],dark,.002)
  }
 }
 orb(0,-.065,0,.073,.085,.057,joint)
 orb(0,.027,0,.093,.122,.058,gold)
 armor([[-.082,-.034],[-.056,-.081],[0,-.094],[.056,-.081],[.082,-.034],[.093,.055],[.074,.095],[-.074,.095],[-.093,.055]],.041,.025,gold)
 for(const s of [-1,1])line([[s*.069,-.041,.077],[s*.077,.01,.079],[s*.077,.048,.077],[s*.054,.084,.078]],light,.003)
 // Closed fist: four individual knuckle shells and three plates per finger.
 for(let i=0;i<4;i++){
  const x=-.063+i*.042,y=.147+[0,.017,.013,-.009][i]
  orb(x,y,-.025,.023,.055,.047,joint)
  for(let j=0;j<3;j++){
   const o=orb(x,y+.033-Math.pow(j,.9)*.026,.018-j*.034,.020,.027,.027,j%2?dark:gold)
   o.rotation.x=-j*.55
  }
  line([[x-.012,y+.044,.039],[x,y+.054,.041],[x+.012,y+.044,.039]],light)
 }
 const thumb=orb(.087,.009,-.018,.032,.072,.036,gold);thumb.rotation.z=.49
 orb(.107,.044,-.039,.028,.041,.032,dark).rotation.z=.77
 // Asymmetric constellation of six faceted gems with raised bezels.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const c=canvas.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32)
 g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.24,'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(255,255,255,0)')
 c.fillStyle=g;c.fillRect(0,0,64,64)
 const glow=new T.CanvasTexture(canvas)
 function gem(i,x,y,z,r){
  const o=add(new T.TorusGeometry(r*.93,r*.19,10,26),light,x,y,z)
  o.scale.y=1.15
  const mat=new T.MeshStandardMaterial({color:colors[i],emissive:colors[i],emissiveIntensity:.13,roughness:.19,metalness:.18})
  const stone=add(new T.IcosahedronGeometry(r,1),mat,x,y,z+.004);stone.scale.set(.83,1.08,.54)
  const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color:colors[i],transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
  sprite.position.set(x,y,z+.019);sprite.scale.setScalar(r*5);root.add(sprite)
  stones.push({mat,sprite,color:new T.Color(colors[i])})
 }
 gem(0,-.06,.077,.075,.016);gem(1,-.02,.087,.078,.016);gem(2,.022,.087,.078,.016);gem(3,.061,.071,.075,.016)
 gem(4,.086,-.007,.065,.016);gem(5,-.009,-.016,.079,.031)
 function update(charge,pulse){
  for(const [i,s] of stones.entries()){
   const active=i<charge
   s.mat.color.copy(s.color).multiplyScalar(active?1:.27)
   s.mat.emissiveIntensity=active?2.1+pulse*1.6:.035
   s.sprite.material.opacity=active?.48+pulse*.45:0
  }
 }
 update(0,0)
 return {root,update}
}
