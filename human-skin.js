'use strict';
// Hand/forearm PBR for the HM08 atlas. Only affects materials explicitly made
// with this helper. Three r160: the ordinary GGX specular, shadow tests,
// light attenuation, light colours, environment lighting and fog stay intact.
window.HumanSkin=(()=>{
 const settings=new WeakMap();
 function make(T,{map,relief,normal=null,tint=0xffffff,unitScale=1,skinMask='1.0',nails=true,bumpMetres=.00235,normalStrength=.72}={}){
  const m=new T.MeshPhysicalMaterial({
   color:tint,map,roughness:.80,roughnessMap:relief,metalness:0,
   ior:1.415,specularIntensity:.90, // ~2.65% normal-incidence reflection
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
      const vec3 w=vec3(.32,.105,.047);
      vec3 spread=max(vec3(coarse)+w,vec3(0.))/((1.+w)*(1.+w));
      float fine=max(0.,dot(n,light.direction));
      reflected.directDiffuse += handDermis*.55*(spread-vec3(fine))*light.color*BRDF_Lambert(mat.diffuseColor);
    }
    #undef RE_Direct
    #define RE_Direct RE_Direct_Hand
   `);
  };
  m.onBeforeCompile=o.patch;m.customProgramCacheKey=()=>key+'|hand-dermis-r70|'+o.skinMask+'|'+o.nails;
  m.needsUpdate=true;return m;
 }
 return Object.freeze({make,finish});
})();
