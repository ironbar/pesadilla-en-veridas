'use strict';
// Visual attachments only. Hand collision proxies, authored prop anchors and skeletons retain their original meshes/transforms.
window.actorHandArt=(()=>{
 const names=['loose','flex','clap','rod','wide','fruit','bar','strap','cane','chef'],cache=new Map(),assets={};let data;
 function model(){
  if(data)return data;
  const bytes=Uint8Array.from(atob(window.actorHandPoseBytes),c=>c.charCodeAt(0)),v=new DataView(bytes.buffer);let off=0;
  const read=(n,fn,step)=>{const a=[];for(let i=0;i<n;i++,off+=step)a.push(v[fn](off,true));return a},[n,m]=read(2,'getUint16',2);
  const ix=read(m,'getUint16',2),uv=read(n*2,'getUint16',2).map(x=>x/65535),weld=read(n,'getUint16',2),t=read(n,'getInt16',2).map(x=>x/32),poses={};
  for(const name of names){const info=read(6,'getFloat32',4);poses[name]={wr:info.slice(0,3),axis:info.slice(3),p:read(n*3,'getInt16',2).map(x=>x/32)}}
  if(off!==bytes.length)throw Error('Actor hand asset layout');
  return data={n,m,ix,uv,weld,t,poses}
 }
 function meshGeo(T,name,left,full,foreOnly=false){
  const key=name+'/'+left+'/'+full+'/'+foreOnly;if(cache.has(key))return cache.get(key);
  const d=model(),pose=d.poses[name],p=new Float32Array(pose.p),g=new T.BufferGeometry(),flip=left?-1:1,idx=[];
  if(left)for(let k=0;k<p.length;k+=3)p[k]*=-1;
  for(let i=0;i<d.ix.length;i+=3){const a=d.ix[i],b=d.ix[i+1],c=d.ix[i+2];if(!full&&Math.max(d.t[a],d.t[b],d.t[c])>78||foreOnly&&Math.min(d.t[a],d.t[b],d.t[c])< -12)continue;idx.push(a,left?c:b,left?b:c)}
  g.setIndex(idx);g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(d.uv,2));g.setAttribute('actorArmT',new T.Float32BufferAttribute(d.t,1));g.computeVertexNormals();
  // Smooth the actual anatomical topology, including mapping seams; retain independent nail edges.
  const norm=g.attributes.normal.array,acc=new Float32Array(3*(1+Math.max(...d.weld)));
  for(let k=0;k<d.n;k++)for(let q=0;q<3;q++)acc[3*d.weld[k]+q]+=norm[3*k+q];
  for(let k=0;k<d.n;k++){const a=3*d.weld[k],l=Math.hypot(acc[a],acc[a+1],acc[a+2])||1;for(let q=0;q<3;q++)norm[3*k+q]=acc[a+q]/l}
  g.computeBoundingSphere();g.boundingSphere.radius+=150;
  const result={g,wr:new T.Vector3(flip*pose.wr[0],...pose.wr.slice(1)),axis:new T.Vector3(flip*pose.axis[0],...pose.axis.slice(1)).normalize()};cache.set(key,result);
  if(name==='loose'&&!foreOnly){g.morphAttributes.position=['flex','clap'].map(p=>meshGeo(T,p,left,full).g.attributes.position);g.morphAttributes.normal=['flex','clap'].map(p=>meshGeo(T,p,left,full).g.attributes.normal)}
  return result
 }
 function texture(T,key,file,color){if(assets[key])return assets[key];const tex=new T.TextureLoader().load(file);tex.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;tex.anisotropy=4;return assets[key]=tex}
 const tints={gonzalo:0xe9c9b9,eduardo:0xf7e4d7,esteban:0xe8c5ac,jeque:0xf2d6c6,maria:0xffe6da,victor:0xd9b39a,strong:0xf2d5be,manitas:0xeacdb6,paco:0xf4d9c4,blind:0xf3d7c3};
 function visual(T,p,which,s,id,opts={}){
  const glove=id==='chef'&&!opts.foreOnly,spec=meshGeo(T,which,s>0,!!opts.full,!!opts.foreOnly),geo=spec.g,wr=spec.wr,axis=spec.axis,coverage=opts.full?218:74;
  const albedo=texture(T,'color','fps-dermis.webp?v=70',true),relief=texture(T,'relief','fps-dermis-relief.webp?v=70',false);
  const mat=!glove&&window.HumanSkin?HumanSkin.make(T,{map:albedo,relief,tint:tints[id]||0xf4d8c8}):new T.MeshPhysicalMaterial(glove?{color:0x343038,roughness:.48,metalness:0,bumpMap:relief,bumpScale:.00012,sheen:.12,sheenColor:0x948b92,sheenRoughness:.65}:{color:tints[id]||0xf4d8c8,map:albedo,bumpMap:relief,bumpScale:.00024,roughnessMap:relief,roughness:.81,metalness:0,sheen:.10,sheenColor:0xe3aa93,sheenRoughness:.72});
  mat.userData.portraitSkin=true;
  const u={aHandW:{value:wr},aHandA:{value:axis},aHandEnd:{value:wr.clone().addScaledVector(axis,coverage)},aHandQ:{value:new T.Quaternion()},aHandShift:{value:new T.Vector3()},aHandLen:{value:coverage},aHandFit:{value:1.0}};
  const prior=mat.onBeforeCompile.bind(mat),priorKey=mat.customProgramCacheKey();
  const deform=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
  attribute float actorArmT;uniform vec3 aHandW,aHandA,aHandEnd,aHandShift;uniform vec4 aHandQ;uniform float aHandLen,aHandFit;
  vec3 ahRot(vec3 v,float t){vec4 q=normalize(mix(vec4(0.,0.,0.,1.),aHandQ,t));return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}`)
  .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
  objectNormal=ahRot(objectNormal,smoothstep(-12.,53.,actorArmT));`)
  .replace('#include <morphtarget_vertex>',`#include <morphtarget_vertex>
  float armT=actorArmT;float heel=smoothstep(-79.,2.,armT);
  if(armT>0.){
   vec3 radial=transformed-aHandW-aHandA*armT;
   float f=armT/aHandLen;float n=smoothstep(0.,1.,f);
   vec3 startW=aHandW+aHandShift;
   vec3 track=mix(startW+aHandA*min(armT,28.),mix(startW,aHandEnd,f),smoothstep(0.,.31,f));
   transformed=track+ahRot(radial,smoothstep(-12.,53.,armT))*mix(1.,aHandFit,smoothstep(.22,.96,f));
  } else {transformed+=aHandShift*heel;}`);
  };mat.onBeforeCompile=(sh,r)=>{prior(sh,r);deform(sh)};mat.customProgramCacheKey=()=>priorKey+'|actor-hand-anatomy-70';
  const skin=new T.Mesh(geo,mat);skin.name=glove?'Guante anatómico':'Mano anatómica';skin.userData.decoration=true;skin.castShadow=true;skin.receiveShadow=true;skin.frustumCulled=false;p.add(skin);
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.onBeforeCompile=deform;depth.customProgramCacheKey=()=> 'actor-hand-depth-70';skin.customDepthMaterial=depth;
  const bodyScale={maria:.9,strong:1.055,victor:1.025,chef:1.02}[id]||1;skin.scale.setScalar(opts.scale||bodyScale);
  if(opts.club){
   const q1=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2),q2=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),s*.95);
   skin.quaternion.multiplyQuaternions(q2,q1);
   const shift=wr.clone().multiplyScalar(skin.scale.x).applyQuaternion(skin.quaternion);skin.position.copy(shift).negate().z-=52;
  }
  const wp=new T.Vector3(),wp2=new T.Vector3(),vec=new T.Vector3(),dir=new T.Vector3(),delta=new T.Vector3(),zero=new T.Vector3();
  function center(surface,frac,out){
   const rings=surface.userData.rings,pos=surface.geometry.attributes.position,y=Math.max(0,Math.min(rings.rows,Math.round(frac*rings.rows))),start=y*(rings.columns+1);out.set(0,0,0);
   for(let i=0;i<8;i++){const j=start+Math.floor(i*rings.columns/8);out.x+=pos.getX(j);out.y+=pos.getY(j);out.z+=pos.getZ(j)}
   out.multiplyScalar(.125);surface.localToWorld(out);return skin.worldToLocal(out)
  }
  const update=()=>{
   if(opts.prop){skin.position.copy(opts.prop.position);
    // Closed fingers follow the decorative item's presentation, while the forearm remains anchored to the sleeve.
    skin.quaternion.copy(opts.prop.quaternion);if(id==='blind')skin.rotateY(Math.PI)}
   skin.updateWorldMatrix(true,false);
   if(opts.surface){const src=opts.surface;center(src,0,wp);center(src,.085,wp2);dir.subVectors(wp2,wp).normalize();
    if(opts.full){center(src,.90,wp2)}else wp2.copy(wp).addScaledVector(dir,glove?13:31);
    if(opts.cuffBias){p.localToWorld(delta.copy(opts.cuffBias));skin.worldToLocal(delta);p.localToWorld(zero.set(0,0,0));skin.worldToLocal(zero);delta.sub(zero);wp.add(delta);wp2.add(delta)}
   }else if(opts.club){wp.set(0,0,-38);p.localToWorld(wp);skin.worldToLocal(wp);wp2.set(0,0,-70);p.localToWorld(wp2);skin.worldToLocal(wp2);dir.subVectors(wp2,wp).normalize();
    }
   else return;
   const shift=u.aHandShift.value;
   if(opts.full){shift.copy(wp).addScaledVector(dir,opts.club?-8:-36).sub(wr).clampLength(0,48)}
   else {shift.copy(wp).addScaledVector(dir,-13).sub(wr);shift.clampLength(0,glove?95:opts.prop?38:29)}
   u.aHandEnd.value.copy(wp2);vec.subVectors(wp2,wr).sub(shift);if(vec.lengthSq()>1){vec.normalize();u.aHandQ.value.setFromUnitVectors(axis,vec)}
   u.aHandFit.value=opts.full?.91:glove?.58:.78;
  };
  skin.onBeforeRender=update;skin.onBeforeShadow=update;
  return {skin,update,wristEnd(out){update();out.copy(axis).applyQuaternion(u.aHandQ.value).multiplyScalar(-17).add(wr).add(u.aHandShift.value);return skin.localToWorld(out)},express(f,spread=0){if(skin.morphTargetInfluences){skin.morphTargetInfluences[0]=f;skin.morphTargetInfluences[1]=spread}}}
 }
 // The chef's glove opening rolls back over the photographed sleeve instead of leaving a paper-thin edge.
 function moveSleeveOpening(T,surface,hand,bias){
  // The glue applicator's thick casing occupied the original end of the sleeve.
  // Curve only the garment around that volume, without moving its mesh/collision coordinates.
  const mat=surface.material.clone(),old=surface.material.onBeforeCompile,key=surface.material.customProgramCacheKey();mat.visible=true;surface.material=mat;
  const u={value:new T.Vector3()},a=new T.Vector3(),b=new T.Vector3();mat.onBeforeCompile=(sh,r)=>{old.call(mat,sh,r);sh.uniforms.cuffVisualOffset=u;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 cuffVisualOffset;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=cuffVisualOffset*(1.-smoothstep(.0,.37,uv.y));')};
  mat.customProgramCacheKey=()=>key+'|actor-cuff-seat-70';const previous=surface.onBeforeRender;
  surface.onBeforeRender=function(...args){previous.apply(this,args);hand.localToWorld(a.copy(bias));surface.worldToLocal(a);hand.localToWorld(b.set(0,0,0));surface.worldToLocal(b);u.value.subVectors(a,b)};
 }
 function gloveCuff(T,source,art){
  const pos=source.geometry.attributes.position,N=source.userData.rings.columns,points=[],ix=[],uv=[],mid=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<N;i++)mid.add(v.fromBufferAttribute(pos,i));mid.multiplyScalar(1/N);
  const rows=[[-27,.77],[-23,.82],[-16,.88],[-8,.94],[-3,1.012],[0,1.04],[2,1.025],[5,1.032],[8,1.010],[11,1.006],[12,1]];const cuffMix=[];
  for(let j=0;j<rows.length;j++)for(let i=0;i<=N;i++){const [h,r]=rows[j],a=i/N*2*Math.PI;v.fromBufferAttribute(pos,i%N).sub(mid).multiplyScalar(r);v.y+=h+1.35*Math.cos(a*2.0+.2)+.55*Math.cos(a*5.0);v.add(mid);points.push(v.x,v.y,v.z);cuffMix.push(1-T.MathUtils.smoothstep(h,-27,4));uv.push(i/N,j/(rows.length-1));if(i<N&&j<rows.length-1){const k=j*(N+1)+i;ix.push(k,k+1,k+N+1,k+N+1,k+1,k+N+2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  g.setAttribute('cuffConnect',new T.Float32BufferAttribute(cuffMix,1));
  const fabric=new T.MeshStandardMaterial({color:0x343038,roughness:.51,side:T.DoubleSide}),shift={value:new T.Vector3()},seat=mid.clone();seat.y-=27;
  fabric.onBeforeCompile=sh=>{sh.uniforms.cuffLink=shift;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float cuffConnect;uniform vec3 cuffLink;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=cuffConnect*cuffLink;')};fabric.customProgramCacheKey=()=> 'flexible-actor-glove-70';
  const cuff=new T.Mesh(g,fabric);cuff.onBeforeRender=()=>{source.worldToLocal(art.wristEnd(shift.value));shift.value.sub(seat)};cuff.frustumCulled=false;cuff.name='Borde del guante de trabajo';cuff.userData.decoration=true;source.add(cuff)
 }
 const mode={gonzalo:'rod',jeque:'rod',eduardo:'wide',esteban:'wide',paco:'fruit',victor:'rod',strong:'wide',manitas:'bar',maria:'strap',blind:'cane',chef:'chef'};
 function install(T,id,anatomy){const arms=[];
  for(const s of [-1,1]){
   const candidates=anatomy.filter(p=>p.type==='arm'&&p.side===s),a=candidates[candidates.length-1],hand=a.distal,prop=a.weapon;
   for(const c of hand.children){if(c===prop||!c.isMesh)continue;
    // Keep the original invisible geometry and material classification used by ray/collision code. No new hit surfaces.
    c.userData.handProxySource=c.material;const m=c.material.clone();m.visible=false;c.material=m}
   if(id==='blind'){const m=a.surface.material.clone();a.surface.userData.handProxySource=a.surface.material;m.visible=false;a.surface.material=m;}
   const cuffBias=id==='manitas'&&prop?new T.Vector3(-47,22,-54):null;
   if(cuffBias)moveSleeveOpening(T,a.surface,hand,cuffBias);
   const art=visual(T,hand,prop?mode[id]:'loose',s,id,{prop,surface:a.surface,full:id==='blind',cuffBias});arms.push(art);if(id==='chef')gloveCuff(T,a.surface,art)
  }
  const ordinal=Object.keys(mode).indexOf(id),base=[.17,.54,.32,.72,.24,.49,.63,.39,.27,.68,.43][ordinal]||.3;
  return (time,phase,move)=>{for(let i=0;i<arms.length;i++)arms[i].express(Math.min(.96,base+.06*Math.sin(time*1.54+i+ordinal*.7)+move*(.10+.10*Math.sin(phase+i*2.7))),.065*(ordinal%3))}
 }
 function club(T,root,s,size,id){
  const hand=new T.Group();hand.scale.setScalar(size);root.add(hand);
  const art=visual(T,hand,'loose',s,id,{club:true,scale:1});
  hand.userData.handExpression=(curl,spread)=>art.express(curl,spread);return hand
 }
 return {install,club};
})();
