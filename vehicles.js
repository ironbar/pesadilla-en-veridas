'use strict';
// Shared, local photographic probes. No external requests or render targets.
// Keep the menu light: TextureLoader starts only when a playable scene is entered.
window.siteOptics=(()=>{
 let maps
 return T=>{
  if(maps)return maps
  const loader=new T.TextureLoader()
  maps={}
  for(const [name,file,surface] of [['siteSky','clouds'],['siteYard','overcast'],['siteGarage','parking'],['siteRoad','road',true],['siteSlab','concrete',true]]){
   const t=loader.load('assets/exterior/'+file+'.webp')
   t.wrapS=T.RepeatWrapping;t.wrapT=surface?T.RepeatWrapping:T.ClampToEdgeWrapping
   t.anisotropy=surface?2:1;maps[name]={value:t}
  }
  return maps
 }
})()
window.siteProbeGLSL=`
 uniform sampler2D siteYard,siteGarage;
 vec2 siteDir(vec3 dir){
  return vec2(atan(dir.z,dir.x)*.15915494+.54,asin(clamp(dir.y,-1.,1.))*.31830989+.5);
 }
 vec3 probeLight(vec3 dir,bool indoor){
  vec2 uv=siteDir(dir);
  return indoor?texture2D(siteGarage,uv).rgb:texture2D(siteYard,uv).rgb;
 }
`
// Two quantized mesh LODs from the original CC BY designs (see docs/exterior-fotografia.md).
// Decode an optional model once, sharing geometry across all parked cars.
window.sitePackedMesh=async file=>{
 const response=await fetch('assets/exterior/'+file+'.bin.gz')
 if(!response.ok)throw Error('Asset not available')
 let bytes=await response.arrayBuffer()
 if(new Uint8Array(bytes,0,2)[0]===31&&new Uint8Array(bytes,0,2)[1]===139){
  if(typeof DecompressionStream!=='function')throw Error('Gzip not available')
  bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 }
 return bytes
}
window.siteCarModel=(()=>{
 const pending=new Map()
 return (T,type)=>{
  if(type==='bike')return Promise.resolve(null)
  if(pending.has(type))return pending.get(type)
  const promise=window.sitePackedMesh(type+'-car').then(bytes=>{
   const data=new DataView(bytes)
   let cursor=0
   function mesh(){
    const n=data.getUint32(cursor,true),m=data.getUint32(cursor+4,true);cursor+=8
    if(!n||n>65535||m>300000||cursor+n*14+m*2>bytes.byteLength)throw Error('Invalid vehicle mesh')
    const p=new Float32Array(n*3),normal=new Float32Array(n*3),tone=new Float32Array(n*4)
    for(let i=0;i<n;i++){
     const a=cursor+i*14
     for(let k=0;k<3;k++){
      p[i*3+k]=data.getInt16(a+k*2,true)*.001
      normal[i*3+k]=data.getInt8(a+6+k)/127
      tone[i*4+k]=data.getUint8(a+9+k)/255
     }
     tone[i*4+3]=data.getInt8(a+12)/127
    }
    const idx=new Uint16Array(bytes,cursor+n*14,m);cursor+=n*14+m*2
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('tone',new T.BufferAttribute(tone,4));g.setIndex(new T.BufferAttribute(idx,1))
    g.computeBoundingSphere();return g
   }
   const result={high:mesh(),low:mesh()};if(cursor!==bytes.byteLength)throw Error('Invalid LOD boundary')
   return result
  }).catch(()=>null)
  pending.set(type,promise);return promise
 }
})()
// Metres, nose along +X. Bake each design once, then instance by paint and pose.
window.makeFleet=function(T,uniforms,torchGLSL){
 const V=(...a)=>new T.Vector3(...a),pi=Math.PI
 const paint=-1,glass=0x172635,trim=0x15191e,rubber=0x19191b,alloy=0xb4bac0,red=0xb21620
 const designs=new Map()
 function design(type,high=true){
  const key=type+':'+Number(high)
  if(designs.has(key))return designs.get(key)
  const pos=[],norm=[],tone=[],indices=[]
  function add(g,c,x=0,y=0,z=0,rotation){
   const color=new T.Color(c===paint?0xffffff:c).convertLinearToSRGB()
   const gloss=c===glass?1:c===paint?.55:c===alloy?.44:c===rubber?.015:c===trim?.08:.28
   if(rotation)g.applyQuaternion(rotation)
   const k=pos.length/3
   g.translate(x,y,z)
   const a=g.attributes
   pos.push(...a.position.array);norm.push(...a.normal.array)
   for(let i=0;i<a.position.count;i++)tone.push(color.r,color.g,color.b,c===paint?-gloss:gloss)
   for(const i of g.index.array)indices.push(k+i)
   g.dispose()
  }
  const spin=(a,axis=V(0,0,1))=>new T.Quaternion().setFromAxisAngle(axis,a)
  const box=(c,x,y,z,w,h,d,a=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,spin(a))
  function soft(c,x,y,z,w,h,d,a=0){
   if(!high)return box(c,x,y,z,w,h,d,a)
   const g=new T.BoxGeometry(1,1,1,2,2,2),p=g.attributes.position,v=V(),u=V();
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);u.copy(v).clampScalar(-.36,.36);v.sub(u).setLength(.14).add(u);p.setXYZ(i,v.x*w,v.y*h,v.z*d)}
   g.computeVertexNormals();add(g,c,x,y,z,spin(a))
  }
  const bulb=(c,x,y,z,w,h,d,a=0)=>add(new T.SphereGeometry(.5,high?14:8,high?9:5).scale(w,h,d),c,x,y,z,spin(a))
  function bar(c,a,b,r,n=8){
   const v=V(...b).sub(V(...a)),mid=V(...a).lerp(V(...b),.5)
   add(new T.CylinderGeometry(r,r,v.length(),high?n:Math.min(n,12)),c,...mid.toArray(),new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))
  }
  // Cross sections share normals along the body, with creases at the beltline.
  function skin(c,rows){
   const g=new T.BufferGeometry(),ix=[],w=rows[0].length
   for(let j=1;j<rows.length;j++)for(let i=1;i<w;i++){
    const b=j*w+i
    ix.push(b-w-1,b-w,b,b,b-1,b-w-1)
   }
   g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
   g.setIndex(ix);g.computeVertexNormals();add(g,c)
  }
  // Densify long body curves within the existing design envelope. Adjacent extrema
  // clamp interpolation, so the model never grows beyond the original cross sections.
  function smoothCurve(points,steps=2){
   const out=[]
   for(let i=0;i<points.length-1;i++){
    const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)]
    for(let j=0;j<steps;j++){
     const t=j/steps,t2=t*t,t3=t2*t
     out.push(p1.map((v,k)=>T.MathUtils.clamp(.5*((2*v)+(-p0[k]+p2[k])*t+(2*p0[k]-5*v+4*p2[k]-p3[k])*t2+(-p0[k]+3*v-3*p2[k]+p3[k])*t3),Math.min(v,p2[k]),Math.max(v,p2[k]))))
    }
   }
   out.push(points.at(-1));return out
  }
  function smoothShell(rows){
   const columns=rows[0].map((_,i)=>smoothCurve(rows.map(row=>row[i]),2))
   return columns[0].map((_,i)=>smoothCurve(columns.map(col=>col[i]),2))
  }
  function wheel(x,z,bike){
   const y=bike?.309:.335,r=bike?.242:.221
   const sides=bike?[-1,1]:[Math.sign(z)]
   if(bike)add(new T.TorusGeometry(.24,.07,9,32),rubber,x,y,z)
   else if(high){
    // Rounded tread shoulders and tucked sidewall rather than flat cylinder ends.
    const profile=[[.213,-.087],[.303,-.111],[.333,-.079],[.335,.079],[.303,.111],[.213,.087]]
    add(new T.LatheGeometry(profile.map(([r,a])=>new T.Vector2(r,a)),24).rotateX(Math.PI/2),rubber,x,y,z)
   }else bar(rubber,[x,y,z-.111],[x,y,z+.111],.335,24)
   bar(0x34383c,[x,y,z-.04],[x,y,z+.04],bike?.105:.215,24)
   for(const s of sides){
    const Z=z+s*(bike?.036:.115)
    add(new T.TorusGeometry(r,.014,high?5:4,high?26:14),alloy,x,y,Z)
    bar(0x41454a,[x,y,z],[x,y,Z],bike?.114:.205,24)
    bar(alloy,[x,y,Z],[x,y,Z+s*.018],.059,12)
    for(let i=0;i<(high?8:5);i++){
     const a=2*pi*i/(high?8:5)
     box(alloy,x+.13*Math.cos(a),y+.13*Math.sin(a),Z+s*.008,bike?.205:.19,bike?.014:.034,.016,a)
    }
    if(high)for(let i=0;i<5;i++){
     const a=i*pi*2/5
     bar(trim,[x+.041*Math.cos(a),y+.041*Math.sin(a),Z+s*.016],[x+.041*Math.cos(a),y+.041*Math.sin(a),Z+s*.023],.007,7)
    }
   }
  }
  const signs=[-1,1]
  if(type==='bike'){
   for(const x of [-.71,.71])wheel(x,0,true)
   bulb(paint,.16,.77,0,.76,.42,.51,.11)
   bulb(trim,-.4,.815,0,.81,.18,.47,-.17)
   bulb(paint,-.6,.74,0,.59,.24,.41,-.26)
   bulb(red,-.88,.815,0,.1,.095,.31)
   bulb(0x373c41,.04,.455,0,.61,.43,.414)
   bulb(paint,.72,.593,0,.58,.115,.197,-.14)
   bulb(paint,.631,.881,0,.32,.348,.44,.34)
   bulb(0xe0eaf1,.759,.868,0,.099,.177,.314,.28)
   bulb(glass,.56,1.052,0,.102,.381,.362,.49)
   bar(trim,[.41,1,-.425],[.41,1,.425],.029)
   bar(trim,[-.16,.4,.11],[-.28,.008,.41],.021)
   for(const s of signs){
    const z=.111*s
    bar(alloy,[.71,.31,z],[.442,1.025,z],.033)
    bar(trim,[-.71,.31,z],[.1,.36,z],.047)
    bar(trim,[-.71,.32,z],[-.39,.78,z],.029)
    bar(alloy,[.415,1,.27*s],[.45,1.216,.42*s],.012)
    bulb(trim,.465,1.22,.439*s,.087,.108,.202)
    bulb(0xe8902a,.601,.84,.264*s,.12,.06,.086)
    for(let i=0;i<6;i++)box(alloy,.12,.43+i*.036,s*.201,.234,.012,.024,-.13)
    bar(trim,[-.32,.7,z],[.42,.63,z],.045)
   }
   if(high){
    // Separate side frames, header pipes, drilled brake discs and rear spring.
    for(const side of signs){
     const Z=side*.216
     for(const [a,b] of [[[.42,.84,Z],[-.19,.60,Z]],[[-.19,.60,Z],[-.36,.40,Z]],[[-.36,.40,Z],[.23,.32,Z]],[[.23,.32,Z],[.42,.84,Z]],[[-.36,.40,Z],[-.68,.74,Z]]])bar(0x343c42,a,b,.018,8)
     for(const x of [-.71,.71]){
      bar(0x747c80,[x,.309,side*.063],[x,.309,side*.076],.143,24)
      for(let j=0;j<12;j++){const a=j*Math.PI/6;bar(trim,[x+.116*Math.cos(a),.309+.116*Math.sin(a),side*.077],[x+.116*Math.cos(a),.309+.116*Math.sin(a),side*.08],.009,6)}
      soft(0x544d42,x+.113,.357,side*.083,.059,.077,.054,.11)
     }
     // Carbon-steel exhaust header leaving the cylinder block, not a floating pipe.
     bar(0x8e887d,[.21,.48,side*.14],[.30,.29,side*.17],.026)
     bar(0x8e887d,[.30,.29,side*.17],[.13,.254,side*.20],.028)
    }
    const turns=28;for(let i=1;i<=turns;i++){
     const pt=k=>{let t=k/turns,a=t*Math.PI*8;return [-.57+t*.18+.032*Math.cos(a),.39+t*.27,.157+.032*Math.sin(a)]}
     bar(0xb47c42,pt(i-1),pt(i),.009,6)
    }
    soft(trim,.43,1.012,0,.09,.062,.23,-.27)
   }
   bar(alloy,[.16,.27,.2],[-.81,.518,.275],.068)
   bar(trim,[-.81,.518,.275],[-.84,.526,.276],.048)
   box(0xe9e6d6,-.9,.67,0,.023,.145,.192,.26)
  }else{
   const saloon=type==='saloon',van=type==='van'
   const h=van?1.84:saloon?1.405:1.505,back=van?-1.87:saloon?-.97:-1.54
   const rear=saloon?-1.69:-1.995,front=van?.64:.35,nose=van?1.27:1.145
   const sections=[[-2.105,.71,.78],[-2.04,.864,.912],[-1.83,.905,.96],[-1.3,.912,.96],[-.4,.898,.93],[.6,.904,.90],[1.32,.91,.873],[1.8,.884,.80],[2.04,.809,.703],[2.105,.67,.631]]
   const shell=sections.map(([x,w,y])=>{
    return [[x,y-.13,-w],[x,y-.04,-w*.96],[x,y,-w*.78],[x,y+.02,0],
     [x,y,w*.78],[x,y-.04,w*.96],[x,y-.13,w]]
   })
   skin(paint,high?smoothShell(shell):shell)
   box(trim,0,.426,0,4.17,.46,1.49)
   for(const s of signs){
    const x=s*1.32
    wheel(x,-.853,false);wheel(x,.853,false)
    soft(paint,2.058*s,.445,0,.112,.42,1.54)
    soft(trim,2.114*s,.314,0,.019,.134,1.396)
    box(0xeceee7,s*2.132,.462,0,.023,.123,.517)
    box(0x264989,s*2.145,.462,-.23,.012,.12,.047)
    for(let i=0;i<7;i++)box(trim,s*2.145,.462,-.159+.055*i,.012,.067,.027)
    for(const t of signs){
     const arch=[]
     const seg=high?18:10
     for(let i=0;i<=seg;i++){
      let a=pi*i/seg,X=x+.366*Math.cos(a),Y=.335+.366*Math.sin(a)
      arch.push([[X,Y,t*.915],[X,Y,t*.853],[X,.736,t*.847]])
     }
     skin(trim,arch)
    }
   }
   // Wheel wells cut through the lower door panels.
   for(const s of signs){
    let side=[]
    const seg=high?108:54
    for(let i=0;i<=seg;i++){
     const x=-2.05+i*4.1/seg,d=Math.abs(Math.abs(x)-1.32)
     const j=sections.findIndex(r=>r[0]>x),[X,W,Y]=sections[j-1],[A,B,C]=sections[j],u=(x-X)/(A-X)
     const z=s*(W+(B-W)*u+.002),top=Y+(C-Y)*u-.122
     const low=d<.368?.335+Math.sqrt(.368**2-d*d):.19
     // Six pressed-steel shoulder sections, pinched at the sill and curved across the doors.
     const bow=.018+.009*Math.cos(x*1.6),span=Math.max(0,top-low);
     side.push([[x,low,z-s*.047],[x,low+span*.17,z-s*.017],[x,low+span*.44,z+s*bow],[x,low+span*.69,z+s*(bow+.009)],[x,low+span*.85,z+s*.012],[x,top,z]])
    }
    skin(paint,side)
    box(trim,0,.192,.899*s,1.89,.063,.048)
    box(paint,0,.334,.908*s,1.84,.039,.012)
    for(const a of [-.06,.875,-.9]){
     const z=.909*s
     const seam=[[a-.07,.216,z-s*.033],[a-.015,.34,z+s*.001],[a,.49,z+s*.027],[a+.013,.63,z+s*.03],[a+.02,.753,z+s*.015],[a+.02,.822,z]]
     for(let k=1;k<seam.length;k++)bar(trim,seam[k-1],seam[k],.005,5)
    }
    for(const a of [-.75,.061]){soft(trim,a,.779,.921*s,.206,.042,.022);soft(alloy,a,.779,.939*s,.174,.022,.021)}
    bulb(paint,.827,1.036,s*.967,.252,.135,.22)
    soft(alloy,.697,1.039,s*.967,.019,.073,.146)
    bulb(trim,.75,1.021,s*.973,.103,.108,.211)
    bar(trim,[.86,.95,s*.765],[.827,1.035,s*.967],.032)
    // Tapered lenses wrap around the front corners.
    skin(0x8496a6,[[2.122,.399,.55,.684],[2.128,.626,.564,.684],[2.086,.789,.583,.708],[1.824,.89,.654,.748]]
     .map(([x,z,b,t])=>[[x,b,s*z],[x+.008,(b+t)/2,s*z],[x,t,s*z]]))
    for(const z of [.493,.65])bulb(0xd8e1e7,2.131,.622,s*z,.031,.099,.126)
    bar(0xf0ede6,[2.138,.669,s*.412],[2.138,.671,s*.698],.011)
    bar(0xf0ede6,[2.138,.671,s*.698],[1.885,.72,s*.878],.011)
    box(paint,2.103,.512,s*.618,.052,.073,.454)
    box(trim,2.113,.213,s*.486,.044,.043,.62)
    bulb(red,-2.031,.699,s*.64,.207,.196,.487)
    box(0xf49d49,-2.118,.724,s*.637,.035,.034,.246)
    box(trim,2.121,.307,s*.553,.027,.103,.226)
    bulb(0xd6dadc,2.141,.305,s*.554,.041,.068,.124)
    bar(paint,[rear,.94,s*.813],[back,h-.038,s*.706],.046)
    if(type==='estate'){
     bar(trim,[-1.44,h+.063,s*.55],[.182,h+.063,s*.55],.023)
     for(const x of [-1.44,.182])bar(trim,[x,h,s*.55],[x,h+.063,s*.55],.027)
    }
    bar(trim,[nose-.083,van?1.053:.999,s*.718],[nose-.08,van?1.063:1.012,s*.074],.013)
    bar(trim,[nose-.083,van?1.053:.999,s*.718],[nose-.01,.939,s*.362],.011)
    bar(trim,[nose,.865,s*.813],[nose,.935,0],.016)
    bar(trim,[rear,.917,s*.813],[rear,.974,0],.012)
    bar(trim,[front,h-.032,s*.71],[front,h+.014,0],.019)
    bar(trim,[back,h-.032,s*.71],[back,h+.014,0],.019)
    bar(trim,[-1.11,.92,s*.824],[-1.05,h-.025,s*.712],saloon?.001:.025)
    bar(paint,[nose,.87,s*.821],[front,h-.04,s*.704],.044)
    bar(trim,[-.235,.89,s*.824],[-.285,h-.025,s*.709],.046)
    bar(alloy,[rear,.917,s*.833],[nose,.87,s*.823],.013)
    bar(paint,[back,h-.025,s*.703],[front,h-.025,s*.703],.038)
    if(!saloon)box(paint,back-.068,h+.021,s*.35,.166,.04,.70)
   }
   // Upholstered cockpit with head restraints, instrument shelf and left-hand steering.
   // Seen through the independent breakable panes of the three nearby garage cars.
   if(high){
    soft(0x27282b,nose*.77,.917,0,.42,.125,1.56)
    for(const z of [-.401,.401]){
     for(const x of [-.77,.27]){
      soft(0x303235,x,.728,z,.46,.115,.43)
      soft(0x343639,x-.195,.92,z,.116,.42,.426,.15)
      soft(0x37383b,x-.23,1.18,z,.13,.166,.243,.12)
     }
    }
    const sw=new T.TorusGeometry(.141,.018,6,20).rotateY(Math.PI/2-.23)
    add(sw,trim,nose*.61,.997,.401)
    for(const s of [-1,1])bar(trim,[nose*.61,.995,.40],[nose*.61,1.015,.40+s*.13],.012,5)
    bar(trim,[nose*.64,.984,.40],[nose*.8,.86,.40],.031,7)
    for(const z of [-.35,.35])soft(trim,front+.075,h-.113,z,.04,.113,.44,.03)
   }
   const cabin=[[rear,.914,.817],[back,h-.035,.709],[back+.194,h,.689],[front-.24,h,.69],[front,h-.035,.707],[nose,.869,.814]]
   for(let i=1;i<cabin.length;i++){
    skin(i===1||i===5?glass:paint,cabin.slice(i-1,i+1).map(([x,y,w])=>{const row=[[x,y,-w],[x,y+.039,-w*.68],[x,y+.05,0],[x,y+.039,w*.68],[x,y,w]];return high?smoothCurve(row,2):row}))
   }
   for(const s of signs){
    skin(glass,cabin.map(([x,y,w])=>[[x,.802,s*.823],[x,y,s*w]]))
    if(van)skin(paint,[-1.854,-.303].map(x=>[[x,.909,s*.832],[x,h-.029,s*.724]]))
    // The wiper blade follows the lower windshield and the arm runs to its hinge.
    const wiper=(t,z)=>[nose+(front-nose)*t+.012,.869+(h-.035-.869)*t+.057*(1-Math.abs(z)/.85),z]
    bar(trim,wiper(.05,s*.21),wiper(.23,s*.40),.012,5)
    bar(trim,wiper(.24,s*.12),wiper(.16,s*.68),.009,5)
    // Inset rocker reflector and separate clear lens within the existing tail cluster.
    box(0x7d1b20,-2.116,.333,s*.625,.018,.036,.232)
    box(0xc9d2d3,-2.126,.661,s*.64,.018,.035,.16)
   }
   soft(trim,2.114,.602,0,.052,.175,.79)
   soft(trim,2.119,.314,0,.035,.124,.861)
   box(paint,2.113,.243,0,.043,.047,1.55)
   for(let i=0;i<4;i++)soft(alloy,2.143,.542+i*.041,0,.013,.011,.757)
   if(high)for(let i=0;i<11;i++)box(trim,2.143,.314,(i-5)*.064,.022,.072,.014)
   bulb(alloy,2.157,.612,0,.048,.108,.119)
   soft(paint,-2.066,.738,0,.089,.187,.912)
   bar(trim,[rear-.018,.983,-.412],[rear-.018,1.025,.243],.014)
   soft(red,back-.052,h-.014,0,.041,.034,.425)
   for(const a of [-1,1])soft(trim,back-.10,h-.015,a*.34,.11,.057,.12)
   box(trim,-2.119,.661,0,.014,.033,.268)
   bulb(alloy,-2.123,.741,0,.036,.088,.098)
   bar(alloy,[-2.14,.201,.52],[-1.907,.201,.52],.048)
  }
  const g=new T.BufferGeometry()
  for(const [name,a,n] of [['position',pos,3],['normal',norm,3],['tone',tone,4]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
  g.setIndex(indices);designs.set(key,g);return g
 }
 const mat=new T.ShaderMaterial({uniforms:{...uniforms,clearPane:{value:0}},side:T.DoubleSide,
  vertexShader:`
   attribute vec4 tone;
   varying vec3 p,n,col;
   varying vec3 localPos,localNormal;
   varying float gloss,height;
   void main(){
    mat4 m=modelMatrix*instanceMatrix;
    p=(m*vec4(position,1.)).xyz;n=mat3(m)*normal;
    localPos=position;localNormal=normal;
    col=tone.w<0.?instanceColor:tone.rgb;gloss=abs(tone.w);height=position.y;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   ${torchGLSL}
   ${window.siteProbeGLSL}
   uniform float dim,pulse,clearPane;
   varying vec3 p,n,col;
   varying vec3 localPos,localNormal;
   varying float gloss,height;
   void main(){
    vec3 v=normalize(cameraPosition-p),N=normalize(n);
    if(dot(N,v)<0.)N=-N;
    vec3 r=reflect(-v,N);
    bool inside=p.y<-1.;
    float d=distance(cameraPosition,p);
    float fresnel=pow(1.-max(dot(v,N),0.),4.);
    float sky=smoothstep(-.09,.26,r.y+.055*sin(12.*r.x));
    float near=1.-smoothstep(8.,34.,d);
    // Broad sky reflection, then the darker facade line and slender vertical fins.
    float horizon=1.-smoothstep(.025,.19,abs(r.y-.035));
    float fins=smoothstep(.03,.20,abs(sin(29.*r.z+11.*r.x)));
    vec3 env=mix(vec3(.105,.121,.137),vec3(.55,.65,.76),sky);
    env*=1.-horizon*(.27+.11*fins*near);
    if(inside){
     float lamp=smoothstep(.9,.985,cos(r.z*13.))*smoothstep(.28,.65,r.y);
     env=vec3(.17,.18,.19)+vec3(.36,.38,.40)*smoothstep(.17,.65,r.y)+vec3(.38,.37,.31)*lamp;
    }
    // Image-based lighting retains broad overcast strips and recognizable garage bays.
    vec3 photo=probeLight(r,inside);
    vec3 imageSpec=pow(max(photo,vec3(.001)),vec3(2.15));
    env=mix(env,imageSpec*(inside?.92:1.04),.85);
    float shine=pow(max(0.,dot(r,normalize(vec3(.25,.74,-.61)))),mix(15.,70.,gloss));
    if(gloss>.95){
     // Dark panoramic glazing: reflections strengthen toward grazing angles.
     env*=.55+.45*fresnel;
     env+=vec3(.12)*smoothstep(.92,.97,sin(6.*r.x+3.*r.z))*sky;
    }
    vec3 c=col*(.53+.47*max(dot(N,normalize(vec3(.33,.87,.33))),0.));
    c+=gloss*(env*(.13+.28*gloss+.48*fresnel)+shine*.49);
    // Clearcoat reflects a second, tighter environment lobe; unpainted polymer stays matte.
    if(gloss>.50&&gloss<.9)c=col*(.24+.61*max(dot(N,normalize(vec3(.33,.87,.33))),0.))+
     env*(.13+.34*fresnel)+pow(imageSpec,vec3(4.))*(.13+.37*fresnel);
    if(gloss>.95)c=vec3(.034,.062,.065)+imageSpec*(.32+.51*fresnel);
    if(gloss>.40&&gloss<.5)c=mix(c,env*.83+col*.15,.62);
    c*=.55+.45*smoothstep(0.,.49,height);
    if(gloss<.03){
     // Rubber sidewalls have two fine moulded rings; blocks run around the tread.
     float bike=1.-step(.4,abs(localPos.z)),wx=abs(localPos.x)-mix(1.32,.71,bike),wy=localPos.y-mix(.335,.309,bike);
     float radius=length(vec2(wx,wy)),side=abs(normalize(localNormal).z);
     float rings=(1.-smoothstep(.001,.006,abs(radius-.27)))+(1.-smoothstep(.001,.006,abs(radius-.292)));
     float tread=smoothstep(.66,.93,cos(atan(wy,wx)*40.+localPos.z*54.));
     c*=1.+near*(rings*.15*smoothstep(.45,.8,side)-tread*.15*(1.-smoothstep(.35,.8,side)));
    }
    c*=mix(vec3(1.),vec3(.105,.166,.26),dim)+vec3(.65,.78,1.)*pulse;
    if(inside||d<14.){
     vec3 beam=torchLightAt((viewMatrix*vec4(p,1.)).xyz);
     c+=beam*(col*(.25+.7*dot(v,N))+gloss*.39*pow(max(dot(v,N),0.),44.));
    }
    vec3 fog=mix(vec3(.74,.805,.85),vec3(.042,.077,.115),dim);
    gl_FragColor=vec4(mix(c,fog,smoothstep(12.,133.,d)*.88),mix(1.,.23+.46*fresnel,clearPane));
   }`})
 const ground=new T.PlaneGeometry(1,1).rotateX(-pi/2)
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:`varying vec2 coord;
   void main(){coord=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 coord;
   void main(){vec2 q=coord*coord;gl_FragColor=vec4(.014,.016,.02,.75*(1.-smoothstep(.18,1.,dot(q,q))));}`})
 return (parent,placements,owners)=>{
  Object.assign(mat.uniforms,window.siteOptics(T))
  const shadows=new T.InstancedMesh(ground,shade,placements.length)
  const dummy=new T.Object3D()
  placements.forEach(([type,x,y,z,turn],i)=>{
   dummy.position.set(x,y+.014,z);dummy.rotation.y=turn
   dummy.scale.set(type==='bike'?2.43:5.09,1,type==='bike'?.88:2.58)
   dummy.updateMatrix();shadows.setMatrixAt(i,dummy.matrix)
  })
  parent.add(shadows)
  const paneMaterial=new T.ShaderMaterial({vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,
   uniforms:{...mat.uniforms,clearPane:{value:1}},side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
  const shells=new Map()
  function split(source){
   if(shells.has(source))return shells.get(source)
   const sides=[[],[]],indices=source.index.array,tone=source.attributes.tone
   for(let j=0;j<indices.length;j+=3){
    const target=sides[tone.getW(indices[j])===1?1:0];target.push(indices[j],indices[j+1],indices[j+2])
   }
   const result=sides.map(ix=>{
    const g=new T.BufferGeometry()
    for(const [name,attr] of Object.entries(source.attributes))g.setAttribute(name,attr)
    g.setIndex(ix);return g
   })
   shells.set(source,result);return result
  }
  if(owners){
   // Garage windows remain independent targets of the original damage system.
   shadows.userData.shadow=true
   placements.forEach(([type,x,y,z,turn,color],i)=>{
    const shell=split(design(type)),obj=owners[i],members=[]
    obj.vehicle={x,z,color,shadow:[shadows,i]}
    for(const [layer,geometry] of shell.entries()){
     const material=layer?paneMaterial:mat
     const mesh=new T.InstancedMesh(geometry,material,1)
     dummy.position.set(x,y,z);dummy.scale.setScalar(1);dummy.rotation.y=turn;dummy.updateMatrix()
     mesh.setMatrixAt(0,dummy.matrix);mesh.setColorAt(0,new T.Color(color).convertLinearToSRGB())
     mesh.owners=[obj];parent.add(mesh);members.push(mesh)
     if(layer)obj.vehicle.windows=mesh
     else obj.pieces.push([mesh,0])
    }
    window.siteCarModel(T,type).then(imported=>{
     if(!imported)return
     const replacement=split(imported.high)
     // Keep the original damage owners, instance matrices and window visibility.
     for(let k=0;k<members.length;k++)members[k].geometry=replacement[k]
    })
   })
   return
  }
  const groups=new Map(),lod=[]
  // Only cars close to a reachable camera need high detail. Reuse shared meshes by
  // type/cell and swap geometries (not instances) with a 3m hysteresis band.
  const reachable=([type,x,,z])=>type==='bike'||(x>=-7&&x<=42&&z>=-5&&z<=39)
  for(const p of placements){
   const can=reachable(p),cell=can?16:24
   const k=p[0]+':'+Math.floor(p[1]/cell)+':'+Math.floor(p[3]/cell)+':'+Number(can)
   if(!groups.has(k))groups.set(k,[])
   groups.get(k).push(p)
  }
  for(const group of groups.values()){
   const type=group[0][0],can=reachable(group[0]),low=design(type,false),high=can?design(type,true):low
   const shell=can?split(high):null
   const mesh=new T.InstancedMesh(shell?shell[0]:low,mat,group.length),o=new T.Object3D()
   group.forEach(([type,x,y,z,turn,color],i)=>{
    o.position.set(x,y,z);o.rotation.y=turn;o.updateMatrix()
    mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(color).convertLinearToSRGB())
   })
   // Computing from the highest-detail geometry keeps a conservative sphere across swaps.
   mesh.computeBoundingSphere();parent.add(mesh)
   let item=null
   if(can){
    const panes=new T.InstancedMesh(shell[1],paneMaterial,group.length)
    panes.instanceMatrix=mesh.instanceMatrix;panes.instanceColor=mesh.instanceColor
    panes.boundingSphere=mesh.boundingSphere.clone();parent.add(panes)
    if(type!=='bike'){item={mesh,high:shell[0],panes,low,group,close:true};lod.push(item)}
   }
   window.siteCarModel(T,type).then(imported=>{
    if(!imported)return
    if(item){
     const replacement=split(imported.high)
     item.high=replacement[0];item.low=imported.low;item.panes.geometry=replacement[1]
     item.mesh.geometry=item.close?item.high:item.low
    }else mesh.geometry=imported.low
   })

  }
  parent.userData.updateFleet=position=>{
   for(const l of lod){
    const range=l.close?12:9,close=l.group.some(([,x,y,z])=>(x-position.x)**2+(y-position.y)**2+(z-position.z)**2<range*range)
    if(close!==l.close){l.close=close;l.mesh.geometry=close?l.high:l.low;l.panes.visible=close}
   }
  }
 }
}
