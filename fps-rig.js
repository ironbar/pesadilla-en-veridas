'use strict';
// Art-only FPS rig. The single continuous HM08 surface retains webbing,
// separate nail beds, anatomical wrist and original per-finger skin weights.
// Poses are baked offline. A two-transform GPU blend anchors the forearm to
// the view, without rebuilding six dynamic meshes or normals in each frame.
const fpsAnatomyData=fetch('fps-anatomy.bin?v=69').then(r=>{if(!r.ok)throw Error('FPS anatomy '+r.status);return r.arrayBuffer()});
let fpsViewData,fpsDermis,fpsArtRevision=0;
function fpsViewAsset(T,buf){
 if(fpsViewData)return fpsViewData;
 const dv=new DataView(buf);let idx=0;const u32=()=>{const v=dv.getUint32(idx,true);idx+=4;return v};
 const count=u32(),n=u32(),index=Array.from(new Uint16Array(buf,idx,n));idx+=n*2;
 const uv=new Float32Array(count*2);for(let i=0;i<uv.length;i++,idx+=2)uv[i]=dv.getUint16(idx,true)/65535;
 const blend=new Float32Array(count),length=new Float32Array(count);for(let i=0;i<count;i++)blend[i]=dv.getUint8(idx++)/255;for(let i=0;i<count;i++)length[i]=dv.getUint8(idx++)/255;
 const poses={};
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
  poses[name]={g,wrist,elbow,axis:elbow.clone().sub(wrist).normalize()};
 }
 fpsViewData=poses;return poses;
}
// Measured photographic finishes, loaded once and shared across all three view scenes.
const fpsFinishTextures={};
window.fpsFinish=function(T,id){
 if(fpsFinishTextures[id])return fpsFinishTextures[id];
 const tex=new T.TextureLoader().load('fps-'+id+'.webp?v=69',()=>{fpsArtRevision++});tex.anisotropy=4;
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
window.makeFPSRig=function(T,scene,prop,kind,supportProp=null){
 const group=new T.Group();scene.add(group);const limbs=[];let visible=true,lastState={};
 if(!fpsDermis){fpsDermis=new T.TextureLoader().load('fps-dermis.webp?v=69',()=>{fpsArtRevision++});fpsDermis.colorSpace=T.SRGBColorSpace;fpsDermis.anisotropy=4;}
 function attach(parent,spec,side){
  const holder=new T.Group();parent.add(holder);holder.visible=visible;
  const U={armWrist:{value:spec.wrist},armAxis:{value:spec.axis},armQ:{value:new T.Quaternion()},armScale:{value:1},sleeveWeave:{value:fpsFinish(T,'weave')}};
  const mat=new T.MeshPhysicalMaterial({color:0xffffff,map:fpsDermis,bumpMap:fpsFinish(T,'dermis-relief'),bumpScale:.00021,roughnessMap:fpsFinish(T,'dermis-relief'),roughness:.81,metalness:0,sheen:.12,sheenColor:0xedb59e,sheenRoughness:.78});
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,U);
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
    attribute float skinCavity;varying float vSkinCavity;attribute float armBlend;attribute float armLength;uniform vec3 armWrist,armAxis;uniform vec4 armQ;uniform float armScale;varying float vArmT;
    vec3 rotateAt(vec3 v,float t){vec4 q=normalize(mix(vec4(0.,0.,0.,1.),armQ,t));return v+2.0*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
    vec3 rotateForearm(vec3 v){return rotateAt(v,max(armBlend,smoothstep(.002,.080,armLength)));}`)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
     objectNormal=normalize(rotateForearm(objectNormal+armAxis*dot(objectNormal,armAxis)*(1./mix(1.,max(.1,armScale),armBlend)-1.)));`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vArmT=armLength;vSkinCavity=skinCavity;vec3 fromWrist=position-armWrist;float along=dot(fromWrist,armAxis);
    vec3 radial=fromWrist-armAxis*along;float sleeve=smoothstep(.57,.60,armLength);
    float fold=sin(armLength*96.0+radial.x*91.0+radial.z*47.0);radial*=1.0+.085*smoothstep(.03,.34,armLength)+sleeve*(.11+.045*fold);
    float junction=smoothstep(.002,.080,armLength);
    vec3 centre=rotateAt(armAxis*along,junction)*mix(1.,armScale,junction);
    transformed=armWrist+rotateAt(radial,max(armBlend,junction))+centre;`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vArmT;varying float vSkinCavity;uniform sampler2D sleeveWeave;`).replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb*=1.-vec3(.39,.46,.49)*vSkinCavity;
    float cuff=smoothstep(.572,.580,vArmT);
    float weft=.52+.46*texture2D(sleeveWeave,vMapUv*3.25).g+.06*sin(vArmT*185.+vMapUv.x*30.);
    float seam=1.-.41*exp(-pow((vArmT-.587)/.007,2.))-.18*exp(-pow((vArmT-.619)/.004,2.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.049,.066)*weft*seam,cuff);`);
  };mat.customProgramCacheKey=()=> 'hm08-fps-v1';
  const m=new T.Mesh(spec.g,mat);m.name='Mano anatómica';m.frustumCulled=false;holder.add(m);
  const dest=new T.Vector3(),world=new T.Vector3(),scale=new T.Vector3(),dir=new T.Vector3(),start=new T.Vector3();
  function update(state={}){
   const f=side<0?Math.max(0,Math.min(1,state.relax||0)):0;
   holder.position.set(side<0?(kind==='shotgun'?-.021:-.012)*f:0,side<0?-.042*f:0,side<0?.012*f:0);holder.rotation.set(0,side*f*.085,side*f*.052);
   if(kind==='axe'||kind==='bat')holder.rotation.y+=kind==='axe'?2.43:2.22;
   holder.updateWorldMatrix(true,false);holder.getWorldScale(scale);
   world.set(side*((kind==='axe'||kind==='bat')?.44:.235)*scale.y,(-.39+.006*Math.sin(state.walk||0))*scale.y,.045);
   dest.copy(world);holder.worldToLocal(dest);dir.copy(dest).sub(spec.wrist);let distance=dir.length();dir.normalize();U.armQ.value.setFromUnitVectors(spec.axis,dir);
   // The model only needs to reach beyond the lower frame edge, not the
   // player's shoulder behind the camera. Preserve the authored proportions.
   start.copy(spec.wrist).applyMatrix4(holder.matrixWorld);
   const from=start.y-.70*start.z,to=world.y-.70*world.z;
   const fraction=from>0&&to<0?Math.min(1,from/(from-to)+.07):from<=0?.60:1;
   U.armScale.value=Math.max(1.0,Math.min(2.25,distance*fraction/spec.elbow.distanceTo(spec.wrist)));
  }
  limbs.push({holder,update});update(lastState);fpsArtRevision++
 }
 fpsAnatomyData.then(buf=>{const poses=fpsViewAsset(T,buf);attach(prop,poses[kind],1);if(kind==='pistol'||kind==='shotgun')attach(supportProp||prop,poses[kind+'-support'],-1)}).catch(e=>console.warn('FPS anatomy could not load:',e));
 return {group,solve(state={}){lastState=state;for(const arm of limbs)arm.update(state)},setVisible(v){visible=v;group.visible=v;for(const arm of limbs)arm.holder.visible=v}}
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
