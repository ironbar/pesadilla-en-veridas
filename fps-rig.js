'use strict';
// Art-only FPS rig. The single continuous HM08 surface retains webbing,
// separate nail beds, anatomical wrist and original per-finger skin weights.
// Poses are baked offline. A two-transform GPU blend anchors the forearm to
// the view, without rebuilding six dynamic meshes or normals in each frame.
const fpsAnatomyData=fetch('fps-anatomy.bin?v=75').then(r=>{if(!r.ok)throw Error('FPS anatomy '+r.status);return r.arrayBuffer()});
const fpsSettleData=fetch('fps-hand-settle.bin?v=70').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
const fpsPalmWebData=fetch('fps-palm-web.bin?v=75').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
// Pure shading correction for both banks of the first web, independent of hand pose.
function fpsSoftenPalmWeb(web,pose,count,normal,shadow,tmp){
 if(!web||web.byteLength<10)return;
 const d=new DataView(web),n=d.getUint16(6,true);
 if(d.getUint32(0,false)!==0x48575331||d.getUint16(4,true)!==count||d.getUint16(8,true)!==6||web.byteLength!==10+27*n)return;
 const idx=10,wt=10+2*n,off=10+3*n+4*n*pose;
 for(let j=0;j<n;j++){
  const i=d.getUint16(idx+j*2,true);if(i>=count)continue;
  const w=d.getUint8(wt+j)/255,q=off+4*j,s=1-w;
  tmp.set(normal.getX(i)*s+w*d.getInt8(q)/127,normal.getY(i)*s+w*d.getInt8(q+1)/127,normal.getZ(i)*s+w*d.getInt8(q+2)/127).normalize();
  normal.setXYZ(i,tmp.x,tmp.y,tmp.z);shadow[i]=s*shadow[i]+w*d.getUint8(q+3)/255;
 }
}
let fpsViewData,fpsDermis,fpsArtRevision=0;
function fpsViewAsset(T,buf,settle,web){
 if(fpsViewData)return fpsViewData;
 const dv=new DataView(buf);let idx=0;const u32=()=>{const v=dv.getUint32(idx,true);idx+=4;return v};
 const count=u32(),n=u32(),index=Array.from(new Uint16Array(buf,idx,n));idx+=n*2;
 const uv=new Float32Array(count*2);for(let i=0;i<uv.length;i++,idx+=2)uv[i]=dv.getUint16(idx,true)/65535;
 const blend=new Float32Array(count),length=new Float32Array(count);for(let i=0;i<count;i++)blend[i]=dv.getUint8(idx++)/255;for(let i=0;i<count;i++)length[i]=dv.getUint8(idx++)/255;
 const poses={};let pp=0;
 for(const [name,left] of [['axe',0],['bat',0],['pistol',0],['pistol-support',1],['shotgun',0],['shotgun-support',1]]){
  const readVec=()=>{const a=[];for(let j=0;j<3;j++,idx+=4)a.push(dv.getFloat32(idx,true));return new T.Vector3(...a)};
  const wrist=readVec(),elbow=readVec(),pos=new Float32Array(count*3);
  for(let i=0;i<pos.length;i++,idx+=2)pos[i]=dv.getInt16(idx,true)*.0001;
  const shadow=new Float32Array(count);for(let i=0;i<count;i++)shadow[i]=dv.getUint8(idx++)/255;
  const ix=index.slice();if(left)for(let i=0;i<n;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('armBlend',new T.BufferAttribute(blend,1));g.setAttribute('armLength',new T.BufferAttribute(length,1));g.setAttribute('skinCavity',new T.BufferAttribute(shadow,1));g.setIndex(ix);g.computeVertexNormals();
  // Reunite split normals only when UV boundaries duplicate a surface point.
  const normal=g.attributes.normal,acc=new Map(),tmp=new T.Vector3();
  for(let i=0;i<count;i++){const k=[pos[i*3],pos[i*3+1],pos[i*3+2]].join(',');if(!acc.has(k))acc.set(k,[]);acc.get(k).push(i)}
  for(const ids of acc.values()){if(ids.length<2)continue;tmp.set(0,0,0);for(const i of ids){tmp.x+=normal.getX(i);tmp.y+=normal.getY(i);tmp.z+=normal.getZ(i)}tmp.normalize();for(const i of ids)normal.setXYZ(i,tmp.x,tmp.y,tmp.z)}
  // The compressed first web in the compact right-hand pose folds nearly back
  // on itself. Soften only its interior shading against the neighbouring
  // thenar plane; keep its silhouette, contact depth and texture untouched.
  if(name==='pistol'){
   const plane=new T.Vector3(.49,.69,.54).normalize();
   for(let i=0;i<count;i++){
    const u=(uv[i*2]-.747)/.025,v=(uv[i*2+1]-.505)/.064;
    const mask=1-T.MathUtils.smoothstep(u*u+v*v,.22,1);if(mask<=0)continue;
    tmp.fromBufferAttribute(normal,i);const inward=1-T.MathUtils.smoothstep(tmp.dot(plane),.04,.81);
    tmp.lerp(plane,.85*mask*inward).normalize();normal.setXYZ(i,tmp.x,tmp.y,tmp.z);
   }
  }
  fpsSoftenPalmWeb(web,pp,count,normal,shadow,tmp);
  const relax=new Float32Array(count*3);
  if(settle&&settle.byteLength===6*relax.length){const src=new Int8Array(settle,pp*relax.length,relax.length);for(let i=0;i<relax.length;i++)relax[i]=src[i]*.000025}
  g.setAttribute('handSettle',new T.BufferAttribute(relax,3));pp++;
  poses[name]={g,wrist,elbow,axis:elbow.clone().sub(wrist).normalize()};
 }
 fpsViewData=poses;return poses;
}
// Measured photographic finishes, loaded once and shared across all three view scenes.
const fpsFinishTextures={};
window.fpsFinish=function(T,id){
 if(fpsFinishTextures[id])return fpsFinishTextures[id];
 const tex=new T.TextureLoader().load('fps-'+id+'.webp?v='+ (id==='dermis-relief'||id==='hand-normal'?70:69),()=>{fpsArtRevision++});tex.anisotropy=4;
 tex.wrapS=tex.wrapT=T.RepeatWrapping;if(id==='oak')tex.colorSpace=T.SRGBColorSpace;
 return fpsFinishTextures[id]=tex;
};
let fpsCapture;
function fpsEnvironment(T){
 if(!fpsCapture)fpsCapture=fetch('fps-studio.f16?v=69').then(r=>{if(!r.ok)throw Error('Studio capture '+r.status);return r.arrayBuffer()}).then(b=>{
  const t=new T.DataTexture(new Uint16Array(b),256,128,T.RGBAFormat,T.HalfFloatType);
  t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.LinearSRGBColorSpace;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t
 }).catch(e=>{console.warn(e);return null});
 return fpsCapture
}
// A tailored sleeve loft, built only from the wearer's wrist and arm surface.
// A turned-back cuff, gathered cloth and three asymmetric compression folds are
// part of the silhouette, not painted stripes. No dependence on props or states.
function fpsCuff(T,spec){
 if(spec.cuff)return spec.cuff;
 const {g,wrist,axis}=spec,L=wrist.distanceTo(spec.elbow),pos=g.attributes.position,len=g.attributes.armLength;
 const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.82?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),v=new T.Vector3().crossVectors(axis,u);
 const N=48,tmp=new T.Vector3(),tau=Math.PI*2;
 // Splat skin samples into a compact polar radius table once. The wider
 // silhouette is cached per skin and adds no allocations in the render loop.
 const R=29,low=.09,step=.03,rs=new Float32Array(R*N),ws=new Float32Array(R*N);
 const angular=[Math.exp(-1.8),Math.exp(-.45),1,Math.exp(-.45),Math.exp(-1.8)];
 for(let i=0;i<pos.count;i++){
  const t=len.getX(i);if(t<.055||t>.99)continue;tmp.fromBufferAttribute(pos,i).sub(wrist);const x=tmp.dot(u),y=tmp.dot(v),rad=Math.hypot(x,y);
  const k=(N+Math.round(Math.atan2(y,x)*N/tau))%N,start=Math.max(0,Math.ceil((t-.127-low)/step)),end=Math.min(R-1,Math.floor((t+.127-low)/step));
  for(let j=start;j<=end;j++){const d=(low+step*j-t)/.055,m=Math.exp(-.5*d*d);for(let h=-2;h<=2;h++){
   const ix=j*N+(k+N+h)%N,w=angular[h+2]*m;rs[ix]+=rad*w;ws[ix]+=w
  }}
 }
 for(let i=0;i<rs.length;i++)rs[i]=ws[i]?rs[i]/ws[i]:.037;
 // First four rows turn around the hem; the band is around 3 cm long, with
 // a welt and gathered sleeve head. Dense rows only where the folds need them.
 const rows=[[.235,.0002,.42],[.193,.0004,.51],[.176,.0016,.69],[.174,.0035,.81],[.181,.0046,.92],[.190,.0047,.96],[.198,.0038,.85],[.208,.0031,.88],[.218,.0030,.94],[.261,.0029,.94],[.294,.0030,.90],[.305,.0034,.86],[.312,.0035,.84],[.317,.0029,.72],[.322,.0033,.83],[.331,.0070,.96],[.346,.0104,1.03],[.360,.0096,1.]];
 for(let t=.370;t<1.17;t+=.026)rows.push([t,.0078,1]);
 rows.push([1.23,.009,1],[1.35,.011,1],[1.52,.013,1],[1.72,.016,1],[2.05,.020,1]);
 const xyz=[],uv=[],ix=[],length=[],color=[];
 const saturate=x=>Math.max(0,Math.min(1,x)),gauss=x=>Math.exp(-x*x);
 for(let j=0;j<rows.length;j++)for(let k=0;k<=N;k++){
  const [nom,extra,tone]=rows[j],a=tau*(k%N)/N;
  // A tiny oblique hem preserves the anatomy instead of cutting the arm with a cylinder.
  const t=nom+.011*Math.cos(a+.65)+.0065*Math.sin(2*a-.9),tc=Math.min(.91,t);
  const at=Math.max(0,Math.min(R-1,(tc-low)/step)),band=Math.min(R-2,Math.floor(at)),mix=at-band,h=k%N;
  const inner=rs[band*N+h]*(1-mix)+rs[(band+1)*N+h]*mix,body=T.MathUtils.smoothstep(nom,.332,.425),cuff=1-body;
  // Local oblique ridges have weight only on the compressed side of the cloth.
  // Their varying width and phase avoid the old evenly-spaced hose silhouette.
  const arc=(angle,power)=>Math.pow(.5+.5*Math.cos(a-angle),power);
  const fold=(centre,width,height,mask)=>height*mask*(gauss((t-centre)/width)-.46*gauss((t-centre-.045)/(width*.80)));
  let folds=fold(.50+.130*Math.cos(a+.34),.043,.0107,arc(-.90,1.02))
          +fold(.67-.115*Math.sin(a+.25),.054,.0102,arc(2.41,1.27))
          +fold(.86+.118*Math.cos(a-.35),.073,.0086,arc(2.42,1.50))
          +fold(1.09-.1*Math.sin(a),.062,.0063,arc(-.7,1.6));
  const seam=Math.atan2(Math.sin(a-2.67+.12*Math.sin(2.4*t)),Math.cos(a-2.67+.12*Math.sin(2.4*t)));
  const ease=(.0023+.0015*Math.cos(a+.64))*saturate((nom-.32)/.09);
  const gather=.0034*(Math.cos(5*a+.4)+.35*Math.sin(8*a-.65))*gauss((t-.386)/.088);
  const rib=.00035*Math.cos(21*a+.38)*cuff;
  const drape=.0011*Math.cos(2*a+.25)*body;
  const dist=inner+extra+.0029+ease+body*(folds+gather+drape+.0014*gauss(seam/.15))+rib;
  tmp.copy(wrist).addScaledVector(axis,L*t).addScaledVector(u,Math.cos(a)*dist).addScaledVector(v,Math.sin(a)*dist);
  xyz.push(tmp.x,tmp.y,tmp.z);uv.push(k/N*2.7,nom*3.1);length.push(t);
  const light=tone*(1-.09*(1-body))*(.965+.035*Math.cos(a+.2))*(1-.055*gauss(seam/.151)*body);
  color.push(light,light,light);if(j+1<rows.length&&k<N){const n=j*(N+1)+k;ix.push(n,n+1,n+N+1,n+1,n+N+2,n+N+1)}
 }
 const geo=new T.BufferGeometry();geo.setIndex(ix);geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setAttribute('armLength',new T.Float32BufferAttribute(length,1));geo.setAttribute('armBlend',new T.Float32BufferAttribute(length.map(t=>Math.min(1,t/.65)),1));geo.setAttribute('skinCavity',new T.Float32BufferAttribute(length.map(()=>0),1));geo.setAttribute('handSettle',new T.Float32BufferAttribute(new Float32Array(length.length*3),3));geo.computeVertexNormals();
 const normals=geo.attributes.normal,nv=new T.Vector3(),nn=new T.Vector3();
 for(let j=0;j<rows.length;j++){const a=j*(N+1),b=a+N;nv.fromBufferAttribute(normals,a).add(nn.fromBufferAttribute(normals,b)).normalize();normals.setXYZ(a,nv.x,nv.y,nv.z);normals.setXYZ(b,nv.x,nv.y,nv.z)}
 return spec.cuff=geo;
}
window.fpsNeutralSkinMap=function(T){
 if(!fpsDermis){fpsDermis=new T.TextureLoader().load('fps-dermis.webp?v=70',()=>{fpsArtRevision++});fpsDermis.colorSpace=T.SRGBColorSpace;fpsDermis.anisotropy=4;}
 return fpsDermis;
};
// Avatar-only proximal direction; the hand and external transforms are
// untouched. Smoothly bound the graphical forearm swing for all human skins.
function fpsArmArtTurn(q){
 const limit=24*Math.PI/360,blend=4*Math.PI/360,w=Math.min(1,Math.abs(q.w)),a=Math.acos(w),lo=limit-blend,hi=limit+blend;
 if(a<=lo)return q;
 let half=limit;if(a<hi){const x=(a-lo)/(hi-lo);half=lo+(hi-lo)*(x-x*x*x+.5*x*x*x*x);}
 const k=Math.sin(half)/Math.max(1.e-7,Math.sin(a))*(q.w<0?-1:1);
 return q.set(q.x*k,q.y*k,q.z*k,Math.cos(half));
}
window.makeFPSRig=function(T,scene,prop,kind,supportProp=null){
 const group=new T.Group();scene.add(group);const limbs=[];let visible=true,lastState={},shownAt=-1000;
 fpsNeutralSkinMap(T);
 function attach(parent,spec,side){
  const holder=new T.Group();parent.add(holder);holder.visible=visible;
  const U={fingerEase:{value:0},armWrist:{value:spec.wrist},armAxis:{value:spec.axis},armQ:{value:new T.Quaternion()},armScale:{value:1},armMetres:{value:spec.wrist.distanceTo(spec.elbow)},sleeveWeave:{value:fpsFinish(T,'weave')}};
  const mat=HumanSkin.make(T,{map:fpsDermis,relief:fpsFinish(T,'dermis-relief'),normal:fpsFinish(T,'hand-normal')});
  function deform(s){
   Object.assign(s.uniforms,U);
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
    attribute vec3 handSettle;uniform float fingerEase;attribute float skinCavity;varying float vSkinCavity;attribute float armBlend;attribute float armLength;uniform vec3 armWrist,armAxis;uniform vec4 armQ;uniform float armScale,armMetres;varying float vArmT;
    vec3 rotateAt(vec3 v,float t){vec4 q=normalize(mix(vec4(0.,0.,0.,1.),armQ,t));return v+2.0*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
    // Avatar surface deformation only, independent of all objects and input.
    // The wrist is attached to a straight forearm shaft by a short C1 join.
    // A compact polynomial replaces the previous exponential bend, which was
    // still turning between the middle of the forearm and its proximal end.
    // Keep the old wrist and proximal endpoint; hands tagged t=0 are untouched.
    const float joinSpan=0.38;
    float turnAt(float t){return smoothstep(0.,joinSpan,t);}
    vec3 shaftD(){
      // Endpoint of the established pose at t=1, including its legacy scale.
      const float endpointMix=.8337464587;
      vec3 end=mix(armAxis,rotateAt(armAxis,1.),endpointMix)*mix(1.,armScale,endpointMix);
      return (end-armAxis*(.5*joinSpan))/(1.-.5*joinSpan);
    }
    vec3 sectionTurn(vec3 r,float t,vec3 shaft){
      // Minimal-rotation frame transporting the cross section along the curve.
      vec3 tangent=mix(armAxis,shaft,turnAt(t));
      float m2=dot(tangent,tangent);if(m2<.0001)return rotateAt(r,turnAt(t));
      tangent*=inversesqrt(m2);vec3 k=cross(armAxis,tangent);float d=dot(armAxis,tangent);
      if(d<-.96)return rotateAt(r,turnAt(t));
      return r+cross(k,r)+cross(k,cross(k,r))/(1.+d);
    }
    // At large turns the seam can roll away from the more tightly bent skin
    // surface. Fade to the original avatar bend ahead of the right angle.
    float curveWeight(){return smoothstep(0.,.42,dot(armAxis,rotateAt(armAxis,1.)));}
    float classicTurn(float t){return 1.-exp(-max(0.,t)*6.);}
    vec3 rotateForearm(vec3 v){float weight=curveWeight();
      if(weight<=0.)return rotateAt(v,classicTurn(armLength));
      vec3 n=sectionTurn(v,armLength,shaftD());if(weight>=1.)return n;
      return mix(rotateAt(v,classicTurn(armLength)),n,weight);
    }
    vec3 armSurface(vec3 p,float t){
      if(t<.000001)return p;
      vec3 fromWrist=p-armWrist;float along=dot(fromWrist,armAxis);
      vec3 radial=fromWrist-armAxis*along;radial*=1.0+.03*smoothstep(.03,.34,t);
      float weight=curveWeight();vec3 classic=vec3(0.);
      if(weight<1.){
        float j=classicTurn(t),m=t>.0001?1.-j/(6.*t):0.;
        classic=armWrist+rotateAt(radial,j)+mix(armAxis,rotateAt(armAxis,1.),m)*along*mix(1.,armScale,m);
        if(weight<=0.)return classic;
      }
      vec3 shaft=shaftD();float q=clamp(t/joinSpan,0.,1.);
      // Integral of smoothstep. Once the join ends, dC/dt is constant,
      // not a forearm bent into a tapered hose; dC/dt at the wrist is armAxis.
      float mean=t<joinSpan ? q*q*(1.-.5*q) : 1.-.5*joinSpan/t;
      vec3 curved=armWrist+sectionTurn(radial,t,shaft)+mix(armAxis,shaft,mean)*along;
      if(weight>=1.)return curved;return mix(classic,curved,weight);
    }
    // The old shader rotated normals as if the deformed wrist were rigid.
    // Differentiate the same curved surface in two tangent directions so the
    // skin and the folded fabric shade continuously under any existing pose.
    vec3 curvedArmNormal(vec3 p,vec3 n){
      if(armLength<.002)return n;
      float eps=.00045;
      vec3 u=normalize(cross(n,abs(n.y)>.80?vec3(1.,0.,0.):vec3(0.,1.,0.)));
      vec3 v=cross(n,u);
      float du=eps*dot(armAxis,u)/max(.10,armMetres),dv=eps*dot(armAxis,v)/max(.10,armMetres);
      vec3 a=armSurface(p+eps*u,max(0.,armLength+du))-armSurface(p-eps*u,max(0.,armLength-du));
      vec3 b=armSurface(p+eps*v,max(0.,armLength+dv))-armSurface(p-eps*v,max(0.,armLength-dv));
      vec3 cr=cross(a,b);float ll=length(cr);
      vec3 old=normalize(rotateForearm(n+armAxis*dot(n,armAxis)*(1./mix(1.,max(.1,armScale),armBlend)-1.)));
      return ll<1.e-10?old:normalize(mix(old,cr/ll,smoothstep(.002,.045,armLength)));
    }`)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
     objectNormal=curvedArmNormal(position,normalize(objectNormal));`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vArmT=armLength;vSkinCavity=skinCavity;
    transformed=armSurface(position,armLength)+fingerEase*handSettle;`);
  }
  mat.onBeforeCompile=s=>{
   deform(s);
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vSkinCavity;varying float vArmT;`).replace('#include <map_fragment>',`#include <map_fragment>
    // The hem overlaps the wrist; farther up, only the double-sided garment
    // is visible. Avoid stray skin islands poking through a fabric fold.
    if(vArmT>.255)discard;
    diffuseColor.rgb*=1.-vec3(.21,.25,.27)*vSkinCavity;`);
  };mat.customProgramCacheKey=()=> 'hm08-fps-v77-armline';
  HumanSkin.finish(mat);
  const m=new T.Mesh(spec.g,mat);m.name='Mano anatómica';m.frustumCulled=false;holder.add(m);HumanSkin.bindSurfaceProbe(T,m);
  const knit=fpsFinish(T,'weave'),cloth=HumanSkin.cloth(T,{weave:knit,color:0x455665});
  cloth.onBeforeCompile=s=>{deform(s);s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vArmT;`).replace('#include <map_fragment>',`#include <map_fragment>
   float rib=1.-smoothstep(.316,.340,vArmT);float knitR=.90+.10*cos(vMapUv.x*155.);
   float stitches=smoothstep(.55,.79,cos(vMapUv.x*144.))*exp(-pow((vArmT-.331)/.008,2.));
   diffuseColor.rgb*=mix(1.,knitR,rib)*(1.+.27*stitches);
  `)};cloth.customProgramCacheKey=()=> 'fps-tailored-cuff-v77-armline';
  const cm=new T.Mesh(fpsCuff(T,spec),cloth);cm.name='Manga con dobladillo';cm.frustumCulled=false;holder.add(cm);HumanSkin.bindSurfaceProbe(T,cm);
  // Two authored silhouettes for the compact prop: show the nearer hand's
  // knuckle arch and the other hand as a separate lower mass. The world
  // camera, prop mesh, input and gameplay coordinates remain untouched.
  const composition=kind==='pistol'?(side<0?[1.49,.044,-.035,-.032]:[-1.35,.028,.010,.007]):null;
  const span=composition?{r:composition[0],x:composition[3]+Math.sin(composition[0])*.36,y:composition[2],z:composition[1]-.36+.36*Math.cos(composition[0])}:null;
  const dest=new T.Vector3(),world=new T.Vector3(),scale=new T.Vector3(),dir=new T.Vector3(),start=new T.Vector3();
  function update(state={}){
   const age=Math.max(0,Math.min(1,(performance.now()-shownAt)/280));
   U.fingerEase.value=.23*Math.sin((state.walk||0)*.62+side*.3)+.76*Math.max(state.relax||0,1-age*age*(3-2*age));
   const f=side<0?Math.max(0,Math.min(1,state.relax||0)):0;
   holder.position.set(side<0?-.0018*f:0,side<0?-.0034*f:0,side<0?.002*f:0);holder.rotation.set(0,side*f*.010,side*f*.009);
   if(kind==='axe'||kind==='bat')holder.rotation.y+=kind==='axe'?-.83:-.69;
   if(span){holder.rotation.y+=span.r;holder.position.x+=span.x;holder.position.y+=span.y;holder.position.z+=span.z}
   holder.updateWorldMatrix(true,false);holder.getWorldScale(scale);
   world.set(side*((kind==='axe'||kind==='bat')?.44:.235)*scale.y,(-.39+.006*Math.sin(state.walk||0))*scale.y,.045);
   dest.copy(world);holder.worldToLocal(dest);dir.copy(dest).sub(spec.wrist);let distance=dir.length();dir.normalize();fpsArmArtTurn(U.armQ.value.setFromUnitVectors(spec.axis,dir));
   // The model only needs to reach beyond the lower frame edge, not the
   // player's shoulder behind the camera. Preserve the authored proportions.
   start.copy(spec.wrist).applyMatrix4(holder.matrixWorld);
   const from=start.y-.70*start.z,to=world.y-.70*world.z;
   const fraction=from>0&&to<0?Math.min(1,from/(from-to)+.07):from<=0?.60:1;
   U.armScale.value=Math.max(.94,Math.min(1.23,distance*fraction/spec.elbow.distanceTo(spec.wrist)));
  }
  limbs.push({holder,update});update(lastState);fpsArtRevision++
 }
 Promise.all([fpsAnatomyData,fpsSettleData,fpsPalmWebData]).then(([buf,settle,web])=>{const poses=fpsViewAsset(T,buf,settle,web);attach(prop,poses[kind],1);if(kind==='pistol'||kind==='shotgun')attach(supportProp||prop,poses[kind+'-support'],-1)}).catch(e=>console.warn('FPS anatomy could not load:',e));
 return {group,solve(state={}){lastState=state;for(const arm of limbs)arm.update(state)},setVisible(v){if(v&&!visible)shownAt=performance.now();visible=v;group.visible=v;for(const arm of limbs)arm.holder.visible=v}}
}

// Small shared camera-local light rig. Its brightness/tint follows the actual
// floor and flashlight state rather than permanently illuminating the hands.
window.makeFPSLighting=function(T,scene){
 const hemi=new T.HemisphereLight(0xd2e1ee,0x89766c,1.05),key=new T.DirectionalLight(0xffe6ce,1.3),edge=new T.DirectionalLight(0xc0d7ef,.58),torch=new T.PointLight(0xfff0d7,0,2.1,2)
 key.position.set(-2.2,3.8,.9);edge.position.set(1.7,1.3,-1.7);torch.position.set(-.06,.02,-.08)
 scene.add(hemi,key,edge,torch)
 let exposure=1,bindDirty=true;
 fpsEnvironment(T).then(t=>{scene.environment=t;bindDirty=true;fpsArtRevision++})
 // Updating only on a lighting transition keeps the per-frame path allocation-free.
 function reflections(target){
  if(!bindDirty && Math.abs(exposure-target)<.06)return;exposure=target;bindDirty=false;
  scene.traverse(o=>{const m=o.material;if(!m)return;
   for(const a of Array.isArray(m)?m:[m])if(a.isMeshStandardMaterial){
    a.envMapIntensity=target*(a.metalness>.38?1.18:.45)
   }
  })
 }
 function update(night=false,flashlight=false,player={},pulse=0,burst=0){
  const basement=player?.l<0,warm=basement&&player?.z>16
  hemi.color.set(night?0x7690ae:basement?0xd4e1dd:0xdfebf5)
  hemi.groundColor.set(night?0x344354:0xa49282)
  key.color.set(night?0x92b0d7:warm?0xffdcb1:0xfff1de)
  edge.color.set(night?0x87a9d8:0xc2d6e5)
  reflections((night?(flashlight?.24:.065):basement?.83:1.15)+pulse*.15)
  hemi.intensity=(night?.14:.90)+pulse*.32
  key.intensity=(night?.16:1.37)+pulse*.72
  edge.intensity=(night?.19:.64)+pulse*.52
  torch.intensity=night&&flashlight?.30:0
  if(burst>0){key.color.lerp(new T.Color(0xffb060),Math.min(1,burst));key.intensity+=burst*.85}
 }
 update();return {update}
}
// Rounded visual edges for camera-close props. Geometry is decorative only.
window.makeFPSBevelBox=function(T,w,h,d){
 const g=new T.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position
 const r=Math.min(w,h,d)*.15,half=new T.Vector3(w/2-r,h/2-r,d/2-r),v=new T.Vector3(),core=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);core.set(T.MathUtils.clamp(v.x,-half.x,half.x),T.MathUtils.clamp(v.y,-half.y,half.y),T.MathUtils.clamp(v.z,-half.z,half.z))
  v.sub(core).normalize().multiplyScalar(r).add(core);p.setXYZ(i,v.x,v.y,v.z)
 }
 g.computeVertexNormals();return g
}
