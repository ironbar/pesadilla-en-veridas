'use strict';
// Renderer-only diffuse light probe for a camera-local human avatar.
// No objects or interaction state enter this module. Inputs are existing scene
// light measurements and a transform from world orientation into view axes.
window.createAvatarIllumination=function(T){
 const up=new T.Vector3(),primary=new T.Vector3(),secondary=new T.Vector3(),rotation=new T.Quaternion(),rgb=new T.Color(),warm=new T.Color();
 const unit=(x)=>T.MathUtils.clamp(Number.isFinite(x)?x:0,0,1);
 function view(v){return v.applyQuaternion(rotation).normalize();}
 function source(out,value,fallback){
  if(value?.isVector3&&value.lengthSq()>1e-8)return out.copy(value).normalize();
  return out.set(...fallback).normalize();
 }
 return function update(lamps,materials,{night=false,torch=false,level=0,sceneLights=null,probe=null,viewQuaternion=null}={}){
  const {hemi,key,edge}=lamps;
  if(viewQuaternion?.isQuaternion)rotation.copy(viewQuaternion).invert();else rotation.identity();
  // Decode the dominant ceiling direction already sampled by the room shader.
  // A low-magnitude flow means diffuse/overlapping light pools, not a sharp lamp.
  const indoor=probe&&Number.isFinite(probe.irradiance)&&Number.isFinite(probe.visibility);
  const trans=indoor?unit(probe.visibility):1,flux=indoor?unit(probe.irradiance):.58;
  const dx=indoor&&Number.isFinite(probe.flowX)?T.MathUtils.clamp(probe.flowX,-1,1):0,dz=indoor&&Number.isFinite(probe.flowZ)?T.MathUtils.clamp(probe.flowZ,-1,1):0;
  let directional=Math.min(1,dx*dx+dz*dz);
  const refKey=source(primary,sceneLights?.keyDirection,[-.28,.88,.20]);
  // Use measured overhead light when present, blending to existing scene sun
  // when outside or the probe has too little direct irradiance.
  if(indoor){
   up.set(dx,Math.sqrt(Math.max(.095,1-directional)),dz).normalize();
   primary.lerp(up,.72*T.MathUtils.smoothstep(flux,.015,.24)*trans).normalize();
  }
  source(secondary,sceneLights?.rimDirection,[.40,.75,-.53]);
  key.position.copy(view(refKey));edge.position.copy(view(secondary));hemi.position.copy(view(up.set(0,1,0)));
  const darkness=night?(torch?.42:.18):1;
  // A stale daylight directional value may survive the frame in which a
  // room's lights are switched. Respect the explicit dark-room state.
  const fillI=night?Math.min(sceneLights?.fill??.14,.16):(sceneLights?.fill??1.12);
  const keyI=night?Math.min(sceneLights?.key??.10,.125):(sceneLights?.key??1.49);
  const rimI=night?Math.min(sceneLights?.rim??.30,.32):(sceneLights?.rim??.94);
  const localDiffuse=indoor?(.73+.20*trans+.07*flux):1;
  // Broad key and grounded ambient, with modest compensation for the physical
  // material's energy conservation. Do not brighten shaded hands independently
  // of the room or add camera-following emissive colour.
  hemi.intensity=T.MathUtils.clamp(fillI*(.83*localDiffuse),0,1.3);
  key.intensity=T.MathUtils.clamp(keyI*(indoor?(.64+.46*flux)*(.81+.19*trans):.89)+(night&&torch?.11:0),0,1.5);
  edge.intensity=T.MathUtils.clamp(rimI*(indoor?.38+.15*trans:.52),0,.72);
  if(night){
   hemi.color.set(0x94a9c5);hemi.groundColor.set(0x425369);
   key.color.set(0xadc3de);edge.color.set(0x829cbb);
  }else{
   hemi.color.copy(sceneLights?.skyColor||rgb.set(0xe0ebff));
   hemi.groundColor.copy(sceneLights?.groundColor||rgb.set(0xb3a59c));
   // Existing scene tint guides all materials. A floor with warm interior
   // illumination changes the light source, not individual hand albedo.
   key.color.copy(sceneLights?.keyColor||rgb.set(0xffe8ce));
   if(level<0){
    key.color.lerp(warm.set(0xffd0a6),.42*flux);
    hemi.groundColor.lerp(warm.set(0xb69d80),.24*flux);
   }
   edge.color.copy(sceneLights?.rimColor||rgb.set(0xa5ceff));
  }
  const bounce=darkness*(indoor?.75+.25*trans:1);
  // One shared scene-level environment scale across all avatar surfaces.
  for(const [m,value] of materials)m.envMapIntensity=value*bounce;
  return {indoor:!!indoor,visibility:trans,irradiance:flux,hemi:hemi.intensity,key:key.intensity,rim:edge.intensity};
 };
};
