'use strict';
// Optional first-person artwork for the non-violent Explorer. This module owns
// its camera, scene and render resources. It knows nothing of player, targets,
// collisions, equipment, controls, world coordinates, or scene transitions.
window.makeExplorationAvatar=function(T,onChange=()=>{}){
 const dir='assets/exploration-avatar/',version='?v=73',cam=new T.PerspectiveCamera(56,1,.015,3),scene=new T.Scene(),layoutRoot=new T.Group();
 const size=new T.Vector2(),hemi=new T.HemisphereLight(0xddedf5,0xae9c90,.95),key=new T.DirectionalLight(0xffead5,1.35),edge=new T.DirectionalLight(0xbcd8ed,.67);
 key.position.set(-.7,1.1,.7);edge.position.set(.9,.38,-1.1);scene.add(hemi,key,edge,layoutRoot);
 const groups=new Map(),assets=new Map();let loading,manifest,loaded=false,error=false,active='off',previousAspect=-1,status='';
 let diffuse,relief,normal,weave,oak;
 const fetchBytes=async path=>{const r=await fetch(path+version);if(!r.ok)throw Error(`Avatar art: ${r.status} ${path}`);return r.arrayBuffer()};
 function tex(path,srgb=false){const shared=/(dermis|hand-normal)/.test(path)?'?v=70':'?v=69';return new T.TextureLoader().loadAsync(path+shared).then(t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t})}
 function buildSpec(b,common){
  const {n,ix,uv,blend,len}=common;if(b.byteLength!==13*n+12)throw Error('Incorrect neutral pose size');
  const pos=new Float32Array(b,0,3*n),occ=new Uint8Array(b,n*12,n),col=new Float32Array(n*3);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('armBlend',new T.BufferAttribute(blend,1));g.setAttribute('armLength',new T.BufferAttribute(len,1));g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();
  const nm=g.attributes.normal,seams=new Map(),tmp=new T.Vector3(),v=new T.Vector3();
  for(let i=0;i<n;i++){const k=[pos[i*3],pos[i*3+1],pos[i*3+2]].join('/');if(!seams.has(k))seams.set(k,[]);seams.get(k).push(i);const t=occ[i]/255;col[3*i]=1-.21*t;col[3*i+1]=1-.25*t;col[3*i+2]=1-.27*t;}
  for(const rows of seams.values()){if(rows.length<2)continue;tmp.set(0,0,0);for(const i of rows)tmp.add(v.fromBufferAttribute(nm,i));tmp.normalize();for(const i of rows)nm.setXYZ(i,tmp.x,tmp.y,tmp.z)}
  g.setAttribute('color',new T.BufferAttribute(col,3));const wrist=new T.Vector3(),d=new DataView(b,n*13,12),elbow=new T.Vector3(d.getFloat32(0,true),d.getFloat32(4,true),d.getFloat32(8,true));if(!Number.isFinite(elbow.length())||elbow.length()<.10)throw Error('Invalid neutral arm');
  g.userData.seams=[...seams.values()].filter(a=>a.length>1);return {g,wrist,elbow,axis:elbow.clone().normalize()};
 }
 function material(){const m=HumanSkin.make(T,{map:diffuse,relief,normal});m.vertexColors=true;m.envMapIntensity=.40;const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float armLength; varying float vNeutralArm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvNeutralArm=armLength;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vNeutralArm;').replace('#include <map_fragment>','#include <map_fragment>\nif(vNeutralArm>.26)discard;')};m.customProgramCacheKey=()=> 'explorer-neutral-dermis-r73';return m}
 // A short, smooth wrist transition joins two tangents. Forearm and garment
 // deform together; nothing changes the fingers or the decoration's transform.
 function shapeArm(mesh,source,spec,line){
  const p=mesh.geometry.attributes.position,rest=source.attributes.position,t=source.attributes.armLength,a=spec.axis;
  const ident=new T.Quaternion(),q=new T.Quaternion(),rot=new T.Quaternion().setFromUnitVectors(a,line.normalize()),angle=ident.angleTo(rot),limit=.44;
  if(angle>limit)rot.copy(ident).slerp(new T.Quaternion().setFromUnitVectors(a,line),limit/angle);
  const span=.055,count=32,step=span/count,path=[new T.Vector3()],f=x=>x*x*(3-2*x),v=new T.Vector3();
  for(let i=0;i<count;i++){q.copy(ident).slerp(rot,f((i+.5)/count));v.copy(a).applyQuaternion(q);path.push(path[i].clone().addScaledVector(v,step))}
  const axis=a.clone().applyQuaternion(rot),rad=new T.Vector3(),cen=new T.Vector3();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(rest,i);const ax=v.dot(a),d=Math.max(0,ax);
   if(t.getX(i)<.001||d<=0){p.setXYZ(i,v.x,v.y,v.z);continue}
   q.copy(ident).slerp(rot,f(Math.min(1,d/span)));rad.copy(v).addScaledVector(a,-ax).applyQuaternion(q);
   if(d>=span)cen.copy(path[count]).addScaledVector(axis,d-span);
   else{const k=Math.min(count-1,Math.floor(d/step));cen.copy(path[k]).lerp(path[k+1],d/step-k)}
   v.copy(cen).add(rad);p.setXYZ(i,v.x,v.y,v.z)
  }
  p.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();
  const nm=mesh.geometry.attributes.normal,tmp=new T.Vector3(),sum=new T.Vector3();const seams=source.userData.seams;
  if(seams)for(const rows of seams){sum.set(0,0,0);for(const i of rows)sum.add(tmp.fromBufferAttribute(nm,i));sum.normalize();for(const i of rows)nm.setXYZ(i,sum.x,sum.y,sum.z)}
 }
 function buildMode(name,mode){
  const root=new T.Group(),limbs=[],materials=[];layoutRoot.add(root);root.visible=false;
  for(const def of mode.limbs){
   const spec=assets.get(def.pose);if(!spec)throw Error('Unknown exploration pose');
   const mirror=new T.Group(),anchor=new T.Group();if(def.left)mirror.scale.x=-1;root.add(mirror);mirror.add(anchor);
   const mat=material(),skin=new T.Mesh(spec.g.clone(),mat);skin.name='Explorer avatar skin';anchor.add(skin);
   const cuffMat=new T.MeshStandardMaterial({color:0x454e58,roughness:.92,map:weave,bumpMap:weave,bumpScale:.0011,vertexColors:true,side:T.DoubleSide,envMapIntensity:.30});const sleeve=neutralSleeve73(T,spec,def.shoulder?{shoulder:new T.Vector3(...def.shoulder)}:{}),cuff=new T.Mesh(sleeve.clone(),cuffMat);cuff.name='Explorer avatar sleeve';anchor.add(cuff);
   limbs.push({anchor,skin,cuff,sleeve,spec,left:!!def.left});materials.push([mat,.4],[cuffMat,.3]);
   if(def.sphere){
    const prop=new T.Group(),c=def.sphere,r=c.radius;prop.position.set(...c.anchor);prop.rotation.set(-.5,1.2,.7);anchor.add(prop);
    const varnish=new T.MeshPhysicalMaterial({color:0xc79354,map:oak,roughness:.54,metalness:0,clearcoat:.10,clearcoatRoughness:.44,envMapIntensity:.32});
    prop.add(new T.Mesh(new T.SphereGeometry(r,64,32),varnish));
    const bandMat=new T.MeshStandardMaterial({color:0x628b84,roughness:.59,envMapIntensity:.22});prop.add(new T.Mesh(new T.SphereGeometry(r+.00006,64,3,0,Math.PI*2,1.52,.045),bandMat));materials.push([varnish,.32],[bandMat,.22]);
   }
  }
  groups.set(name,{root,limbs,materials,frames:mode.frames});
 }
 async function load(){
  if(loading)return loading;
  status='loading';onChange(status);
  loading=(async()=>{
   const response=await fetch(dir+'frames.json'+version);if(!response.ok)throw Error('Missing Explorer avatar layout');manifest=await response.json();
   const [layout,a,b,c,d,e,en]=await Promise.all([fetchBytes(dir+'neutral-layout.bin'),tex('fps-dermis.webp',true),tex('fps-dermis-relief.webp'),tex('fps-hand-normal.webp'),tex('fps-weave.webp'),tex('fps-oak.webp',true),fpsEnvironment(T)]);diffuse=a;relief=b;normal=c;weave=d;oak=e;scene.environment=en;
   const dv=new DataView(layout),n=dv.getUint32(0,true),m=dv.getUint32(4,true);if(n!==7844||m!==44016||layout.byteLength!==8+2*m+6*n)throw Error('Incompatible avatar topology');let j=8;
   const ix=new Uint16Array(layout,j,m);j+=2*m;const uv=new Float32Array(n*2),blend=new Float32Array(n),len=new Float32Array(n);for(let i=0;i<n*2;i++,j+=2)uv[i]=dv.getUint16(j,true)/65535;for(let i=0;i<n;i++)blend[i]=dv.getUint8(j++)/255;for(let i=0;i<n;i++)len[i]=dv.getUint8(j++)/255;
   const names=new Set(Object.values(manifest).flatMap(mode=>mode.limbs.map(l=>l.pose)));await Promise.all(Array.from(names,async name=>{const bytes=await fetchBytes(dir+name+'.bin');assets.set(name,buildSpec(bytes,{n,ix,uv,blend,len}))}));
   for(const [name,mode] of Object.entries(manifest))buildMode(name,mode);
   loaded=true;error=false;status='ready';onChange(status);
  })().catch(e=>{console.warn('Explorer avatar artwork unavailable',e);error=true;active='off';status='error';onChange(status)});
  return loading;
 }
 function setMode(mode){if(!['off','sphere','single'].includes(mode))return;active=mode;previousAspect=-1;if(mode!=='off'&&!loaded&&!error)load();if(error){active='off';onChange(status)};}
 function draw(renderer,{night=false,torch=false,level=0,sceneLights=null}={}){
  if(!loaded||active==='off')return;
  const state=groups.get(active);if(!state)return;renderer.getDrawingBufferSize(size);const aspect=size.x/Math.max(1,size.y);
  if(previousAspect!==aspect){
   previousAspect=aspect;cam.aspect=aspect;cam.updateProjectionMatrix();
   const sorted=state.frames;let a=sorted[0],b=sorted[sorted.length-1];for(let i=1;i<sorted.length;i++)if(aspect<=sorted[i].aspect){a=sorted[i-1];b=sorted[i];break}const mix=a===b?0:T.MathUtils.clamp((aspect-a.aspect)/(b.aspect-a.aspect),0,1);
   const q=d=>{const f=new T.Vector3(...d.f).normalize(),u=new T.Vector3(...d.u);u.addScaledVector(f,-f.dot(u)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f,u,f.clone().cross(u)))};
   for(let i=0;i<state.limbs.length;i++){const l=state.limbs[i],h=l.anchor,f0=a.hands[i],f1=b.hands[i];h.position.set(...f0.w).lerp(new T.Vector3(...f1.w),mix);h.quaternion.copy(q(f0)).slerp(q(f1),mix);h.scale.setScalar(T.MathUtils.lerp(f0.s||1,f1.s||1,mix));
    if(f0.line&&f1.line){const line=new T.Vector3(...f0.line).lerp(new T.Vector3(...f1.line),mix);if(l.left)line.x*=-1;line.applyQuaternion(h.quaternion.clone().invert());shapeArm(l.skin,l.spec.g,l.spec,line.clone());shapeArm(l.cuff,l.sleeve,l.spec,line)}
   }
  }
  for(const [name,g] of groups)g.root.visible=name===active;
  // Read only the scene's illumination. The camera-local artwork must dim
  // alongside the rooms, while the dome contributes material reflection.
  const darkness=night?(torch?.42:.18):1;
  const warm=level<0;hemi.color.set(night?0x8b9db6:warm?0xe1e7e2:0xd9e8f4);hemi.groundColor.set(night?0x344354:0xa59687);key.color.set(night?0xadc3de:warm?0xffdcb8:0xffe6ce);edge.color.set(night?0x829cbb:0xc1d4e4);
  if(sceneLights){hemi.intensity=T.MathUtils.clamp(sceneLights.fill*.86,.10,1.2);key.intensity=T.MathUtils.clamp(sceneLights.key*.91+(night&&torch?.19:0),.09,1.5);edge.intensity=T.MathUtils.clamp(sceneLights.rim*.56,.08,.72)}else{hemi.intensity=.93*darkness;key.intensity=1.38*darkness;edge.intensity=.65*darkness}
  for(const [m,value] of state.materials)m.envMapIntensity=value*darkness;
  const clear=renderer.autoClear;try{renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,cam)}finally{renderer.autoClear=clear}
 }
 return {setMode,draw,get status(){return status}};
};
