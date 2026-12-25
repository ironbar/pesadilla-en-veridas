'use strict';
// Hand/forearm PBR for the HM08 atlas. Only affects materials explicitly made
// with this helper. Three r160: the ordinary GGX specular, shadow tests,
// light attenuation, light colours, environment lighting and fog stay intact.
window.HumanSkin=(()=>{
 const settings=new WeakMap();
 function make(T,{map,relief,normal=null,tint=0xffffff,unitScale=1,skinMask='1.0',nails=true,bumpMetres=.00235,normalStrength=.72}={}){
  const m=new T.MeshPhysicalMaterial({
   color:tint,map,roughness:.84,roughnessMap:relief,metalness:0,
   ior:1.415,specularIntensity:.93, // ~2.65% normal-incidence reflection
   // The relief atlas R range is 255/(78 counts/mm). Tame its registered
   // depth at silhouette transitions, do not emboss photographic luminance.
   bumpMap:normal?null:relief,bumpScale:bumpMetres*unitScale,
   normalMap:normal,normalScale:new T.Vector2(normalStrength,normalStrength)
  });
  settings.set(m,{skinMask,nails,patch:null});
  return finish(m);
 }
 function finish(m){
  const o=settings.get(m);if(!o||m.onBeforeCompile===o.patch)return m;
  const previous=m.onBeforeCompile;
  const key=m.customProgramCacheKey(); // snapshot BEFORE installing our own hook
  o.patch=function(s,renderer){
   previous.call(this,s,renderer);
   // A caller may chain (rather than replace) the old callback for its arm
   // deformation. The old callback has then already installed this patch.
   if(s.fragmentShader.includes('void RE_Direct_Hand('))return;
   // Reserve one material-local global set before the Three light loop; this
   // also gives the cloth in the FPS single mesh a strict opt-out.
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
    vec3 handCoarseN;
    float handDermis;
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float handSkin = clamp(${o.skinMask}, 0.0, 1.0);
    float handNail = 0.0;
    #ifdef USE_ROUGHNESSMAP
      ${o.nails?'handNail = smoothstep(.08,.92,texelRoughness.b)*handSkin;':''}
    #endif
    // Separate the smooth keratin plate from dry cuticle/creases. Reuse
    // Three's one existing packed-map sample instead of sampling another mask.
    roughnessFactor = mix(roughnessFactor, max(.27,roughnessFactor*.62), handNail);
    roughnessFactor = mix(.87,roughnessFactor,handSkin);
    handDermis = handSkin*(1.-handNail);
   `).replace('#include <normal_fragment_maps>',`
    handCoarseN=normal;
    #include <normal_fragment_maps>
    normal=normalize(mix(handCoarseN,normal,handSkin));
    // Screen-space normal variance only for photographic microdetail.  Folds
    // and broad curvature are already accounted for by Three's geometry roughness.
    vec3 handDetail=normal-handCoarseN;
    float handVariance=min(.10,.34*(dot(dFdx(handDetail),dFdx(handDetail))+dot(dFdy(handDetail),dFdy(handDetail))));
    roughnessFactor=sqrt(min(1.,roughnessFactor*roughnessFactor+handSkin*(1.-handNail*.72)*handVariance));
   `).replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
    material.specularColor=mix(material.specularColor,vec3(.041),handNail);
   `).replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
    // Wavelength-dependent, energy-normalised diffuse wrap. A real-time
    // approximation (not volumetric/path-traced SSS): red light spreads
    // farther across the terminator than green/blue. Clamped to each
    // incident light, never an ambient red/emissive rim in the dark.
    void RE_Direct_Hand(const in IncidentLight light, const in vec3 p, const in vec3 n,
       const in vec3 v, const in vec3 cn, const in PhysicalMaterial mat, inout ReflectedLight reflected) {
      RE_Direct_Physical(light,p,n,v,cn,mat,reflected);
      float coarse=dot(handCoarseN,light.direction);
      const vec3 w=vec3(.24,.105,.052);
      vec3 spread=max(vec3(coarse)+w,vec3(0.))/((1.+w)*(1.+w));
      float fine=max(0.,dot(n,light.direction));
      reflected.directDiffuse += handDermis*.43*(spread-vec3(fine))*light.color*BRDF_Lambert(mat.diffuseColor);
    }
    #undef RE_Direct
    #define RE_Direct RE_Direct_Hand
   `);
  };
  m.onBeforeCompile=o.patch;m.customProgramCacheKey=()=>key+'|hand-dermis-r70-r74|'+o.skinMask+'|'+o.nails;
  m.needsUpdate=true;return m;
 }
 // Optional world-irradiance context for the older camera-local avatar
 // surfaces. It is bracketed around a render only, never persisted across
 // scenes. Neither the object's material nor the room lights are changed.
 let surfaceFrame=null;
 function withSurfaceProbe(T,context,render){
  const previous=surfaceFrame,p=context?.probe;
  if(p&&Number.isFinite(p.irradiance)&&Number.isFinite(p.visibility)){
   const flux=T.MathUtils.clamp(p.irradiance,0,1),visibility=T.MathUtils.clamp(p.visibility,0,1),dark=!!context.night;
   const x=T.MathUtils.clamp(Number.isFinite(p.flowX)?p.flowX:0,-1,1),z=T.MathUtils.clamp(Number.isFinite(p.flowZ)?p.flowZ:0,-1,1);
   const direction=new T.Vector3(x,Math.sqrt(Math.max(.095,1-x*x-z*z)),z).normalize();if(context.viewQuaternion?.isQuaternion)direction.applyQuaternion(context.viewQuaternion.clone().invert());
   // This is a conservative correction to legacy camera-local lighting, not a
   // second emissive light. Outside the sampled room volume, use the baseline.
   const exposure=dark?(.90+.10*visibility):T.MathUtils.clamp(.72+.24*visibility+.11*flux,.72,1.07);
   surfaceFrame={direction,exposure,directional:dark?.03:.24*T.MathUtils.smoothstep(flux,.025,.5)};
  }else surfaceFrame=null;
  try{return render()}finally{surfaceFrame=previous}
 }
 function bindSurfaceProbe(T,mesh){
  const m=mesh.material,previous=m.onBeforeCompile,key=m.customProgramCacheKey();
  const U={avatarProbeExposure:{value:1},avatarProbeDirection:{value:new T.Vector3(0,1,0)},avatarProbeDirectional:{value:0}};
  m.onBeforeCompile=function(s,r){previous.call(this,s,r);Object.assign(s.uniforms,U);s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   uniform float avatarProbeExposure,avatarProbeDirectional;
   uniform vec3 avatarProbeDirection;`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   float roomSide=mix(1.,.66+.34*max(0.,dot(normal,avatarProbeDirection)),avatarProbeDirectional);
   reflectedLight.directDiffuse*=avatarProbeExposure*roomSide;
   reflectedLight.directSpecular*=avatarProbeExposure*roomSide;
   reflectedLight.indirectDiffuse*=avatarProbeExposure;
   reflectedLight.indirectSpecular*=sqrt(avatarProbeExposure);`);};
  m.customProgramCacheKey=()=>key+'|avatar-room-probe-v74';m.needsUpdate=true;
  const previousRender=mesh.onBeforeRender;
  mesh.onBeforeRender=function(...args){previousRender?.apply(this,args);const v=surfaceFrame;if(v){U.avatarProbeExposure.value=v.exposure;U.avatarProbeDirectional.value=v.directional;U.avatarProbeDirection.value.copy(v.direction)}else{U.avatarProbeExposure.value=1;U.avatarProbeDirectional.value=0}};
 }
 // Woven cloth: broad rough reflection and restrained grazing fibres. This
 // uses the same registered photograph; no procedural skin-coloured noise.
 function cloth(T,{weave,color=0x455665,envMapIntensity=.30}={}){
  return new T.MeshPhysicalMaterial({color,map:weave,roughness:.92,bumpMap:weave,bumpScale:.00064,vertexColors:true,side:T.DoubleSide,envMapIntensity,
   ior:1.46,specularIntensity:.60,sheen:.16,sheenColor:new T.Color(0x899aa9),sheenRoughness:.78});
 }
 return Object.freeze({make,finish,cloth,withSurfaceProbe,bindSurfaceProbe});
})();
