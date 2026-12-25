'use strict';
// All landmarks are in each character's own existing portrait UV atlas. No
// generated replacement portrait: facial identity stays in the source map.
// Reusable scanned textile and skin detail from the game's own source atlases.
// Shared images, a single pair per surface; adapt the colour to the costume rather
// than pasting photographs from one person's outfit over another.
window.actorSurfaceMaps=(()=>{
 const cache=new Map()
 function tex(T,kind,normal){
  const key=kind+(normal?'-n':'');
  if(!cache.has(key)){
   const t=new T.TextureLoader().load('assets/actors/'+key+'.webp');t.anisotropy=4;
   if(!normal)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
   cache.set(key,t);
  }
  return cache.get(key);
 }
 function dress(T,m,kind,strength=.32){
  if(!m||!m.isMeshStandardMaterial)return m;
  if(!m.map){m.map=tex(T,kind,false);m.color.multiplyScalar(1.19)}
  if(!m.normalMap){m.normalMap=tex(T,kind,true);m.normalScale.setScalar(strength)}
  m.needsUpdate=true;return m
 }
 return {tex,dress}
})();
window.makeFacePerformance=function(T,mesh,id,skinSource){
 if(!mesh?.material?.map)return ()=>{};
 const profiles={
  gonzalo:[.423,.532,.034,.027,.5,.272,.081,.030],
  strong:[.419,.458,.035,.025,.5,.257,.081,.026],
  eduardo:[.420,.516,.034,.029,.5,.227,.084,.025],
  esteban:[.427,.515,.034,.023,.5,.244,.079,.034],
  maria:[.420,.536,.034,.027,.5,.255,.077,.034],
  victor:[.418,.522,.030,.023,.5,.267,.079,.053],
  jeque:[.418,.515,.035,.027,.5,.242,.085,.029],
  manitas:[.420,.515,.032,.022,.5,.239,.078,.038],
  paco:[.387,.528,.046,.023,.5,.282,.112,.049],
  chef:[.421,.615,.034,.021,.5,.370,.072,.032],
  blind:[.421,.546,.034,.021,.5,.274,.074,.034]
 };
 const p=profiles[id]||profiles.gonzalo;
 const eye=new T.Vector4(...p.slice(0,4)),mouth=new T.Vector4(...p.slice(4));
 // The lid contours describe the *original photographed apertures*, not a
 // symmetric rectangular mask. x,y = midpoint of the two corners; z = half
 // width including lashes; w = height difference from midpoint to right corner.
 // The second vector gives upper/lower arcs, a neighbouring iris-free skin
 // sample, and the brow's own height. All dimensions in the original atlas UV.
 const lidProfiles={
  gonzalo:[[.432,.527,.041,.002,.033,.026,.477,.574],[.569,.529,.042,-.003,.034,.027,.477,.574]],
  strong:[[.421,.453,.045,-.002,.036,.034,.398,.510],[.578,.450,.043,-.004,.037,.036,.402,.512]],
  eduardo:[[.425,.500,.046,.006,.055,.025,.454,.587],[.571,.510,.045,.003,.055,.034,.459,.595]],
  esteban:[[.435,.502,.045,.004,.040,.016,.464,.570],[.572,.504,.043,-.006,.042,.018,.466,.570]],
  maria:[[.429,.531,.044,-.006,.047,.021,.490,.608],[.570,.538,.043,.005,.046,.026,.490,.612]],
  victor:[[.421,.532,.044,.006,.021,.024,.482,.594],[.566,.534,.043,-.008,.020,.023,.482,.594]],
  jeque:[[.424,.499,.048,.005,.050,.022,.456,.587],[.574,.499,.046,-.003,.050,.022,.456,.587]],
  manitas:[[.435,.503,.042,.003,.034,.020,.462,.573],[.569,.509,.043,-.006,.033,.020,.467,.573]],
  paco:[[.403,.521,.060,.007,.023,.012,.481,.580],[.611,.522,.060,-.006,.024,.012,.482,.580]],
  chef:[[.432,.612,.048,.004,.026,.020,.559,.662],[.570,.613,.049,-.003,.026,.020,.560,.663]]
 };
 const lids=lidProfiles[id]||lidProfiles.gonzalo,
  lidA=new T.Vector4(...lids[0].slice(0,4)),lidA2=new T.Vector4(...lids[0].slice(4)),
  lidB=new T.Vector4(...lids[1].slice(0,4)),lidB2=new T.Vector4(...lids[1].slice(4));
 // Actual lip meeting line (or lower boundary of the photographed teeth).
 // The last component controls how much aperture may be revealed beneath it.
 const seams={
  gonzalo:[.5,.291,.065,.016],strong:[.5,.258,.088,.016],
  eduardo:[.496,.224,.081,.017],esteban:[.5,.224,.080,.010],
  maria:[.505,.252,.071,.022],victor:[.51,.218,.068,.008],
  jeque:[.5,.237,.083,.016],manitas:[.5,.216,.072,.008],
  paco:[.5,.275,.104,.007],chef:[.5,.382,.060,.014],blind:[.5,.274,.07,.012]
 };
 const curve={maria:[.023,.004],eduardo:[.024,.006],esteban:[.036,.004],jeque:[.01,-.004],manitas:[.019,.008],strong:[.003,-.002],gonzalo:[-.003,0],chef:[-.008,0],paco:[.028,.002],victor:[.016,.005]};
 const seam=new T.Vector4(...(seams[id]||seams.gonzalo)),lipCurve=new T.Vector2(...(curve[id]||[.008,0])),
  fx=new T.Vector4(0,0,0,0),look={value:0},lookY={value:0},
  closure={value:new T.Vector2()},gentle={value:new T.Vector4()},
  eyes={value:id==='blind'?0:1};
 // Keep the material isolated: hordes can blink and react independently even
 // where their geometry and portrait atlas are shared.
 const original=mesh.material,material=original.clone();mesh.material=material;
 const earlier=original.onBeforeCompile;
 // The frontal UV photos for these characters stop at the temples. The
 // source files have a broad solid-colour triangular placeholder behind
 // each ear: replace *only that missing side surface* with unidentifiable
 // photographed material from the game's skin and hair swatches. The frontal
 // pixels, all eyes/brows/mouth landmarks and actor proportions stay intact.
 const wraps={eduardo:[0x302724,.39,.18],esteban:[0x9a8f85,.43,.14],manitas:[0x645342,.42,.18],victor:[0x3e3734,.43,.13]};
 const wrap=wraps[id],sideSkin=skinSource?.color?.clone()||new T.Color(0xd79c7e);

 // Low-frequency expression must move the silhouette too. Relative blend
 // shapes (millimetres), sampled from this actor's own UVs; the rear skull is rigid.
 // Cache attributes across clones of the same role/topology.
 const geo=mesh.geometry,uv=geo.attributes.uv,P=geo.attributes.position;
 const fused=!!geo.userData.continuousNeck,neckQ={value:new T.Quaternion()};
 if(fused)mesh.onBeforeRender=()=>neckQ.value.copy(mesh.parent.quaternion).invert();
 const cache=window.actorFaceShapes||(window.actorFaceShapes=new Map()),shapeKey=id+':'+P.count;
 if(!geo.morphAttributes.position){
  if(!cache.has(shapeKey)){
   const strain=new Float32Array(P.count*3),voice=new Float32Array(P.count*3),surprise=new Float32Array(P.count*3),curious=new Float32Array(P.count*3),smile=new Float32Array(P.count*3),leftBlink=new Float32Array(P.count*3),rightBlink=new Float32Array(P.count*3);
   for(let i=0;i<P.count;i++){
    const u=uv.getX(i),v=uv.getY(i),dx=Math.abs(u-.5),front=Math.exp(-((dx/.22)**4));
    const brow=Math.exp(-(((dx-(.5-p[0]))/.060)**2+((v-p[1]-.075)/.057)**2))*front;
    const cheek=Math.exp(-(((dx-.101)/.056)**2+((v-p[5]-.083)/.084)**2))*front;
    const jaw=Math.exp(-((dx/.165)**4))*Math.exp(-((Math.max(0,v-p[5])/.084)**2))*front;
    strain[3*i]=-Math.sign(u-.5)*brow*2;strain[3*i+1]=-3.4*brow+1.4*cheek;
    strain[3*i+2]=2.4*cheek;surprise[3*i+1]=4.6*brow-3.3*jaw;
    voice[3*i+1]=-8.0*jaw;voice[3*i+2]=1.7*jaw;
    const corner=Math.exp(-(((dx-p[6]*.76)/.030)**2+((v-p[5])/.045)**2))*front;
    curious[3*i+1]=3.2*brow;curious[3*i+2]=.8*brow;
    smile[3*i]=1.1*Math.sign(u-.5)*corner;smile[3*i+1]=2.7*corner+1.5*cheek;smile[3*i+2]=1.4*cheek;
    if(id!=='blind'){
     const e=u<.5?lids[0]:lids[1],arr=u<.5?leftBlink:rightBlink,qx=(u-e[0])/e[2],qy=(v-e[1]-e[3]*qx)/Math.max(e[4],e[5]);
     const lid=Math.exp(-(qx*qx*2.7+qy*qy*2.4))*front;
     arr[3*i+1]=-.9*lid*Math.max(0,1.1+qy);arr[3*i+2]=2.0*lid;
    }
   }
   cache.set(shapeKey,[strain,surprise,voice,curious,smile,leftBlink,rightBlink].map(a=>new T.BufferAttribute(a,3)));
  }
  geo.morphTargetsRelative=true;geo.morphAttributes.position=cache.get(shapeKey);
 }
 mesh.updateMorphTargets();
 // Original identity and albedo remain intact. Roughness, not painted white
 // dots, controls the moving specular along the lip, forehead and eye surface.
 actorSurfaceMaps.dress(T,material,'skin',.14);
 material.map.anisotropy=Math.max(material.map.anisotropy||1,4);
 const key=original.customProgramCacheKey?.call(original)||'';
 material.customProgramCacheKey=()=>key+'|face-acting-v71:'+id+':'+fused;
 material.onBeforeCompile=(shader,renderer)=>{
  earlier?.call(material,shader,renderer);
  if(fused){
   shader.uniforms.neckPose=neckQ;shader.uniforms.neckBase={value:sideSkin};shader.uniforms.neckTexture={value:actorSurfaceMaps.tex(T,'skin',false)};
   shader.vertexShader='attribute float actorNeckWeight,actorNeckAnchor;varying float neckCoverage;varying vec2 neckUV;uniform vec4 neckPose;vec3 neckTurn(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}'+'\n'+shader.vertexShader
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n vec4 nq=normalize(mix(vec4(0.,0.,0.,1.),neckPose,actorNeckAnchor));objectNormal=neckTurn(nq,objectNormal);')
    .replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=neckTurn(nq,transformed);neckCoverage=actorNeckWeight;neckUV=vec2(uv.x,(position.y+95.)/200.);');
   shader.fragmentShader='varying float neckCoverage;varying vec2 neckUV;uniform vec3 neckBase;uniform sampler2D neckTexture;\n'+shader.fragmentShader;
  }
  if(wrap){
   shader.uniforms.sideSkinTone={value:sideSkin};shader.uniforms.sideHairTone={value:new T.Color(wrap[0])};
   shader.uniforms.sideSkinMap={value:actorSurfaceMaps.tex(T,'skin',false)};
   shader.uniforms.sideHairMap={value:actorSurfaceMaps.tex(T,'hair',false)};
   shader.fragmentShader='uniform sampler2D sideSkinMap,sideHairMap;uniform vec3 sideSkinTone,sideHairTone;\n'+shader.fragmentShader;
  }
  shader.uniforms.faceEye={value:eye};shader.uniforms.faceMouth={value:mouth};
  shader.uniforms.faceFx={value:fx};shader.uniforms.faceLook=look;shader.uniforms.faceLookY=lookY;shader.uniforms.faceEyes=eyes;
  shader.uniforms.lidA={value:lidA};shader.uniforms.lidA2={value:lidA2};shader.uniforms.lidB={value:lidB};shader.uniforms.lidB2={value:lidB2};
  shader.uniforms.faceClosure=closure;shader.uniforms.faceGentle=gentle;shader.uniforms.faceSeam={value:seam};shader.uniforms.faceLipCurve={value:lipCurve};
  shader.fragmentShader=`uniform vec4 faceEye,faceMouth,faceFx,lidA,lidA2,lidB,lidB2,faceGentle,faceSeam;
   uniform vec2 faceClosure,faceLipCurve;uniform float faceLook,faceLookY,faceEyes;
   float faceMask(vec2 p){return exp(-2.2*dot(p,p));}
   // Curved closure between paired canthi. The upper lid travels further,
   // covering the iris rather than translating patches of the eyeball.
   void lidFrame(vec2 uv,vec4 par,vec4 shape,out float x,out float y,out float arc,
    out float top,out float bottom){
     x=(uv.x-par.x)/par.z;
     y=uv.y-par.y-par.w*x;
     arc=pow(max(0.,1.-x*x),.66);
     top=shape.x*arc;
     bottom=-shape.y*arc;
   }
   `+shader.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec2 uvFace=vMapUv;
    float side=uvFace.x<.5?-1.:1.;
    vec4 par=side<0.?lidA:lidB, eyeShape=side<0.?lidA2:lidB2;
    float b=faceEyes*(side<0.?faceClosure.x:faceClosure.y);
    float ex,ey,arc,top,bottom;lidFrame(vMapUv,par,eyeShape,ex,ey,arc,top,bottom);
    float sideMask=1.-smoothstep(.76,1.08,abs(ex));
    float inner=faceMask(vec2(ex*.84,(vMapUv.y-eyeShape.w)/.043));
    // Keep brows, lids and cheek motion independent. Acknowledge and smile are
    // subtle low-energy poses, not changes to the actor's neutral photograph.
    uvFace.y+=(faceFx.y*(1.-.55*side*ex)-faceFx.z*.8)*inner*.014*faceEyes;
    uvFace.y-=faceGentle.x*inner*.012*faceEyes;
    float irisArea=sideMask*smoothstep(bottom-.003,bottom+.006,ey)*
                       (1.-smoothstep(top-.009,top+.001,ey));
    uvFace.x-=faceLook*.0052*irisArea*faceEyes*(1.-b);
    uvFace.y-=faceLookY*.0048*irisArea*faceEyes*(1.-b);
    vec2 m=(vMapUv-faceMouth.xy)/faceMouth.zw;
    float lip=faceMask(m*vec2(.52,.67));
    float resolve=max(faceFx.y*.62,faceFx.z);
    uvFace.y+=resolve*(.038*min(1.55,m.x*m.x)-.005)*lip;
    uvFace.y+=m.y*faceMouth.w*lip*resolve*(1.-faceFx.w)*.68;
    // Shift the corners together with their surrounding skin, not the
    // whole image. UV inverse mapping: raising a feature samples lower.
    uvFace.y-=faceGentle.y*.009*faceMask(vec2((abs(m.x)-.76)*1.45,m.y*.85));
    float mx=(vMapUv.x-faceSeam.x)/faceSeam.z;
    float ma=pow(max(0.,1.-mx*mx),.67);
    float lipLine=faceSeam.y+faceLipCurve.x*min(1.,mx*mx)+faceLipCurve.y*clamp(mx,-1.,1.);
    float aperture=faceSeam.w*faceFx.w*(1.-.86*faceGentle.z)*ma;
    float upper=lipLine+.15*aperture,lower=lipLine-.85*aperture;
    float mouthBand=1.-smoothstep(.78,1.02,abs(mx));
    float below=(1.-smoothstep(lower-.001,lower+.001,vMapUv.y))*exp(-pow((vMapUv.y-lower)/.070,2.));
    float above=smoothstep(upper-.001,upper+.001,vMapUv.y)*exp(-pow((vMapUv.y-upper)/.048,2.));
    uvFace.y+=(.85*below-.15*above)*aperture*mouthBand;
    vec4 sampledDiffuseColor=texture2D(map,uvFace);
    float opening=mouthBand*smoothstep(.0012,.004,aperture)*
        smoothstep(lower-.0016,lower+.0016,vMapUv.y)*
        (1.-smoothstep(upper-.0016,upper+.0016,vMapUv.y));
    if(opening>.001){
    vec3 lipTone=texture2D(map,vec2(vMapUv.x,lipLine-.023)).rgb;
    // The shallow occlusion lies between the moving lips. No invented white
    // teeth: teeth already in the portrait stay above the moving lower lip.
    vec3 cavity=lipTone*vec3(.16,.095,.105)*(1.+.26*clamp((vMapUv.y-lower)/max(.001,aperture),0.,1.));
    sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,cavity,opening);
    }
    // Upper lid meets a slightly raised lower lid. A curved taper ends at
    // the real corners and expands a few texels for the existing eyelashes.
    float closeLine=-eyeShape.y*.55*arc;
    float lidEdge=mix(top,closeLine,b),lowEdge=mix(bottom,closeLine,b);
    float outerUpper=(1.-smoothstep(top+.003,top+.029,ey));
    float outerLower=smoothstep(bottom-.023,bottom-.003,ey);
    float across=1.-smoothstep(.86,1.22,abs(ex));
    float onTop=smoothstep(lidEdge-.0017,lidEdge+.0017,ey);
    float onBottom=1.-smoothstep(lowEdge-.0017,lowEdge+.0017,ey);
    float paint=clamp(onTop+onBottom,0.,1.)*outerUpper*outerLower*across*smoothstep(.015,.24,b);
    // Iris-free skin sampled below the *same* eye. Using a shallow, bounded
    // patch avoids picking up eyebrow/pupil pixels or introducing a flat tint.
    if(paint>.001){
    float lidSampleY=eyeShape.z+mix(-.018,.012,clamp((ey-bottom)/max(.007,top-bottom),0.,1.));
    vec2 sampleUV=vec2(par.x+clamp(ex,-1.05,1.05)*par.z*.94,lidSampleY);
    vec3 skin0=texture2D(map,sampleUV).rgb;
    // A soft low-frequency transition only on the newly covered eyelid. Use
    // nearby source texels in both axes rather than stretching one skin row.
    vec3 skin1=(texture2D(map,sampleUV+vec2(.006,-.007)).rgb+
      texture2D(map,sampleUV+vec2(-.006,-.003)).rgb)*.5;
    // Keep the light/shadow ramp of the photographed fold. Sampling just
    // above the original aperture matches its surrounding skin, while the
    // iris-free cheek source provides continuous tear-duct and lid colour.
    float screenEyeY=par.y+par.w*ex;
    float rimY=screenEyeY+top;
    float fall=clamp((ey-lidEdge)/max(.007,top-lidEdge),0.,1.);
    vec2 rimUV=vec2(vMapUv.x,max(rimY+.008,min(rimY+.022,eyeShape.w-.018))+.004*fall);
    vec3 rimColor=texture2D(map,rimUV).rgb;
    vec3 localSkin=mix(skin0,skin1,.32);
    // Eyebrows and deep eye sockets can reach the source strip at the very
    // corner. Bound the palette to neighbouring skin so they never transfer
    // as a vertical dark streak down a closed lid.
    rimColor=clamp(rimColor,localSkin*.78,localSkin*1.14);
    rimColor=mix(localSkin,rimColor,.38);
    float skinAbove=smoothstep(closeLine-.003,closeLine+.008,ey)*smoothstep(.23,1.,fall);
    vec3 lidSkin=mix(mix(skin0,skin1,.60),rimColor,skinAbove)*(.96-.065*exp(-pow((ey-lidEdge)/.010,2.)));
    float lash=exp(-pow((ey-lidEdge)/.0027,2.))*across*smoothstep(.08,.38,b)*arc;
    float fold=exp(-pow((ey-lidEdge-.011*arc)/.0055,2.))*arc;
    lidSkin*=1.-.11*fold;
    sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,lidSkin,paint);
    // At full closure the crease passes through the *moved* lid, not the old
    // iris. One thin continuous curved line, tapering at the canthi.
    sampledDiffuseColor.rgb*=1.-lash*.58;
    }
    ${wrap?`
    float sideU=abs(vMapUv.x-.5),sy=vMapUv.y;
    float back=smoothstep(.22,.40,sideU);
    float hairEdgeY=${wrap[1]}-.18*back +.035*cos(12.*sideU)-.042*exp(-pow((sideU-.26)/.040,2.));
    vec2 fiberUV=vec2(2.4*vMapUv.x+sy*.06,sy*1.6);
    float fibre=texture2D(sideHairMap,fiberUV).r,dermis=texture2D(sideSkinMap,vMapUv*vec2(1.7,1.05)).r;
    float hasHair=smoothstep(hairEdgeY-.03,hairEdgeY+.042,sy+(.72-fibre)*.035);
    vec3 surface=mix(sideSkinTone*(.64+.48*dermis),sideHairTone*(.33+1.12*fibre),hasHair);
    float blend=smoothstep(${wrap[2]},${wrap[2]+.090},sideU);
    sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,surface,blend);
    `:''}
    ${fused?'sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,neckBase*(.65+.54*texture2D(neckTexture,neckUV).r),neckCoverage);':''}
    diffuseColor*=sampledDiffuseColor;
   #endif
   `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   #ifdef USE_MAP
    vec2 uvp=vMapUv;
    vec2 eq=(vec2(abs(uvp.x-.5)-(.5-faceEye.x),uvp.y-faceEye.y))/faceEye.zw;
    vec2 mq=(uvp-faceMouth.xy)/faceMouth.zw;
    vec4 epar=uvp.x<.5?lidA:lidB,eshape=uvp.x<.5?lidA2:lidB2;
    float activeBlink=uvp.x<.5?faceClosure.x:faceClosure.y;
    float eyel=faceMask(vec2((uvp.x-epar.x)/epar.z,(uvp.y-epar.y)/max(.015,eshape.x)))*(1.-activeBlink)*faceEyes;
    float lips=faceMask(mq*vec2(.78,1.3));
    float facefront=exp(-pow(abs(uvp.x-.5)/.19,4.));
    roughnessFactor=mix(roughnessFactor,.63,.79*facefront);
    roughnessFactor=mix(roughnessFactor,.28,.8*eyel+.42*lips);
   #endif
   `);
  if(fused){
   // A narrow warm wrap term at grazing light represents soft skin response.
   // Multiplied by real scene lighting (no emissive/fixed photographic glints).
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
    float skinWeight=smoothstep(.011,.09,dot(diffuseColor.rgb,vec3(.32,.54,.14)));
    for(int k=0;k<NUM_DIR_LIGHTS;k++){
     float nDot=dot(normal,directionalLights[k].direction);
     float wrapSkin=max(0.,max(.5+.5*nDot,0.)-max(nDot,0.));
     reflectedLight.directDiffuse+=directionalLights[k].color*diffuseColor.rgb*vec3(.15,.064,.035)*wrapSkin*skinWeight;
    }
   #endif
   `);
  }
 };
 // Actor-local deterministic events on an absolute timeline. A changing
 // modulus advances the clock discontinuously; fixed cells with jitter do not.
 const seed=(Object.values(profiles).indexOf(p)+1)*167+(mesh.id%131)*41;
 const rand=(n,salt=0)=>{let x=Math.imul(n+seed,0x9e3779b1)^Math.imul(salt+31,0x85ebca6b);x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296};
 const sat=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0)),smooth=v=>{v=sat(v);return v*v*(3-2*v)};
 const mix=(a,b,t)=>a+(b-a)*t;
 function blinkAt(time,side){
  const c=Math.floor(time/4.0),delay=side*.006;let maxBlink=0;
  for(let n=c-1;n<=c;n++){
   const start=n*4+.30+rand(n,1)*1.72+delay,
    down=.082+.028*rand(n,2),hold=.018+.024*rand(n,3),up=.156+.075*rand(n,4);
   const env=(t,amt)=>t<0||t>down+hold+up?0:t<down?amt*smooth(t/down):
    t<down+hold?amt:amt*(1-smooth((t-down-hold)/up));
   const amount=rand(n,5)<.10?.68+.18*rand(n,6):1;
   maxBlink=Math.max(maxBlink,env(time-start,amount));
   if(rand(n,7)<.10)maxBlink=Math.max(maxBlink,env(time-start-.43-rand(n,8)*.10,.66+.30*rand(n,9)));
  }
  return sat(maxBlink)
 }
 function fixation(t,salt){
  const cell=1.48,n=Math.floor(t/cell),f=t-n*cell;
  const interp=smooth((f-.07)/.11); // rapid saccade, prolonged fixation
  const get=i=>(rand(i,salt)-.5)*2;
  return mix(get(n-1),get(n),interp);
 }
 function speechAt(time){
  // Generic unvoiced syllables with bilabial contact and longer pauses.
  // This is an animation envelope, not lip sync with a recording.
  const cell=.27,n=Math.floor(time/cell),f=(time-n*cell)/cell;
  if(((n%9)+9)%9===8||rand(n,19)<.12)return {open:0,press:1};
  const amplitude=.44+.56*rand(n,22);
  return {open:amplitude*smooth(f/.24)*(1-smooth((f-.59)/.34)),press:1-smooth(f/.20)* (1-smooth((f-.66)/.28))};
 }
 let last=null;
 return (time,acting={})=>{
  time=Number.isFinite(time)?time:0;
  const t=time+rand(0,41)*3.95,dt=(last===null||time<last) ? .2 : Math.min(.2,time-last);last=time;
  // Preserve the legacy effort/alarm blend when a caller layers controls at
  // the same time. New generic channels below are not integrated twice.
  const damp=acting.direct?1:dt>0?1-Math.exp(-dt*12):.5;
  const effort=sat(acting.effort||0),alarm=sat(acting.alarm||0),speech=sat(acting.speech||0),syllable=speechAt(t);
  const attention=sat((acting.listen||acting.interest||0)+.16*Math.max(0,fixation(t*.48,34)));
  const positive=sat((acting.smile||0)+.40*attention);
  const gaze=Math.max(-1,Math.min(1,(acting.look||0)+.105*fixation(t,11)));
  const vertical=Math.max(-1,Math.min(1,(acting.lookY||0)+.13*fixation(t*.82,12)));
  closure.value.set(blinkAt(t,-1),blinkAt(t,1));
  fx.x=Math.max(closure.value.x,closure.value.y);fx.y+=(effort-fx.y)*damp;fx.z+=(alarm-fx.z)*damp;
  // Pure time functions for lid, fixations, speech and independent gentle
  // gestures; the caller can seek a timestamp or change render frame rate.
  fx.w=speech*syllable.open;
  look.value=gaze;lookY.value=vertical;
  gentle.value.set(attention,positive,speech*syllable.press,attention);
  mesh.morphTargetInfluences[0]=fx.y;mesh.morphTargetInfluences[1]=fx.z;mesh.morphTargetInfluences[2]=fx.w;
  mesh.morphTargetInfluences[3]=attention;mesh.morphTargetInfluences[4]=positive;
  mesh.morphTargetInfluences[5]=closure.value.x*eyes.value;mesh.morphTargetInfluences[6]=closure.value.y*eyes.value;
 };

};

// A pinna with rolled helix, antihelix, recessed concha and soft attached lobe.
// This replaces the old solid ellipsoid on the portrait-rig variants.
window.makeDetailedEar=function({T,head,grid,skin},s,x=75,y=102,z=-7,scale=1){
 const m=skin.clone();m.onBeforeCompile=skin.onBeforeCompile;m.vertexColors=true;m.side=T.DoubleSide;
 actorSurfaceMaps.dress(T,m,'skin',.15);
 const colors=[];
 const o=grid(head,m,40,16,(u,v)=>{
  const a=u*Math.PI*2,r=v,Y=Math.cos(a),Z=Math.sin(a),lobe=Math.max(0,-Y);
  const rim=Math.exp(-Math.pow((r-.78)/.145,2));
  const inner=Math.exp(-Math.pow((r-.46)/.10,2))*(.50+.50*Math.cos(a+.7)**2);
  const concha=Math.exp(-Math.pow(r/.42,2));
  const l=r*(1-.18*lobe);
  const yy=y+(31*Y*l+.8*Z*l)*scale;
  const zz=z+(16*Z*l+7*Y*l+4*lobe)*scale;
  const xx=s*(x+scale*(4+9*rim+3.3*inner-3*concha+5*lobe*l-5*r*r));
  const tone=.93+.075*rim-.16*concha-.04*inner;
  colors.push(tone, tone*.96, tone*.94);
  return [xx,yy,zz];
 });
 o.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 o.userData.portraitEar=true;return o;
};

// Preserve collision geometry while softening the flat neck-to-portrait colour
// junction with under-chin occlusion and subdued sternocleidomastoid relief.
window.shadePortraitNeck=function(T,mesh){
 if(!mesh?.isMesh||mesh.material.map)return;
 const geom=mesh.geometry,positions=geom.attributes.position,colors=[];
 for(let i=0;i<positions.count;i++){
  const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i),t=Math.max(0,Math.min(1,(y-1365)/190));
  const front=Math.max(0,Math.min(1,z/56));
  const tendon=Math.exp(-(((Math.abs(x)-(13+17*t))/9)**2))*front;
  const chin=Math.exp(-(((t-.86)/.29)**2))*(.25+.75*front);
  // Sculpt the neck from compact jaw insertion into a wider clavicle. A small
  // broad larynx and paired lateral bands are visible in a three-quarter view.
  const taper=1-.105*Math.sin(Math.PI*t),band=2.7*tendon*Math.sin(Math.PI*t);
  positions.setXYZ(i,x*taper+Math.sign(x)*band*.25,y,z*taper+band+front*3.1*Math.exp(-(((t-.51)/.16)**2+(x/13)**2)));
  const v=.96-.23*chin+.046*tendon+.035*Math.cos(x*.033)*front*t;
  colors.push(v,v*.986,v*.973);
 }
 const material=mesh.material.clone();material.onBeforeCompile=mesh.material.onBeforeCompile;material.vertexColors=true;mesh.material=material;
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
 actorSurfaceMaps.dress(T,material,'skin',.22);
};

// Neutral CC0 anatomical bust. The artist's photographed features are still in
// the actor's original UV atlas. Original body/neck/face remain as simulation
// proxies. Only the rendered shell is replaced; no new gameplay colliders.
window.fitPortraitBust=(()=>{
 const cache=new Map();let xyz,quads;
 const smooth=(a,b,v)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)};
 const fits={
  eduardo:[98,102,98,.516,.227,.420],esteban:[98,104,97,.515,.244,.427],manitas:[98,102,98,.515,.239,.420],
  maria:[94,95,96,.536,.255,.420],victor:[101,105,98,.522,.267,.418],jeque:[98,103,98,.515,.242,.418]
 };
 return function(T,mesh,neck,id){
  if(!fits[id]||!window.actorBustData||!mesh)return mesh;
  if(!xyz){const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer;xyz=new Int16Array(bytes(actorBustData[0]));quads=new Uint16Array(bytes(actorBustData[1]))}
  if(!cache.has(id)){
   const [sx,sy,sz,eye,mouth,left]=fits[id],pos=[],uv=[],weights=[],anchors=[];
   // Reproject the *original* portrait surface as well as its UV colour.
   // In particular a generic scan's eyelid and lip openings cannot be laid
   // directly beneath photographed eyes/teeth: that gives double lids and
   // pinched lips. Keep those front landmarks on their bespoke game surface,
   // blending smoothly into the anatomical ear, jaw underside and neck.
   const old=mesh.geometry.attributes.position,oldUV=mesh.geometry.attributes.uv,
    cols=mesh.userData.rings?.columns,rows=mesh.userData.rings?.rows,orig=new T.Vector3();
   function portraitPoint(u,v){
    if(!cols||!rows)return null;
    const fx=Math.max(0,Math.min(cols-.00001,u*cols)),col=Math.floor(fx),ux=fx-col;
    let lo=0,hi=rows;while(hi-lo>1){let mid=(lo+hi)>>1;if(oldUV.getY(mid*(cols+1))<v)lo=mid;else hi=mid}
    const k=lo*(cols+1)+col,l=k+cols+1;
    const t=Math.max(0,Math.min(1,(v-oldUV.getY(k))/Math.max(.000001,oldUV.getY(l)-oldUV.getY(k))));
    const g=i=>{const f=i===0?'getX':i===1?'getY':'getZ';return (1-t)*(old[f](k)*(1-ux)+old[f](k+1)*ux)+t*(old[f](l)*(1-ux)+old[f](l+1)*ux)};
    return orig.set(g(0),g(1),g(2))
   }
   for(let i=0;i<xyz.length;i+=3){
    const x=xyz[i]*.0001,y=7+xyz[i+1]*.0001,z=xyz[i+2]*.0001;
    const ang=Math.atan2(x,z-.51),side=smooth(.82,1.52,Math.abs(ang))*(1-smooth(.64,.94,z)*(1-smooth(.49,.69,Math.abs(x))));
    const u=.5+(1-side)*(x/.308)*(.5-left)+side*ang/(2*Math.PI);
    const v=y<6.56?(y-6.18)/.38*mouth:y<7.286?mouth+(eye-mouth)*(y-6.56)/.726:eye+(1-eye)*(y-7.286)/1.205;
    // Keep distinct face breadths and nasal projections. Lower neck flares
    // under the collar instead of ending in a flat cylinder at the jaw.
    const neckY=Math.min(0,y-6.05),lower=1-smooth(5.56,6.24,y),neckX=1-.42*lower;
    let px=x*sx*neckX,py=(y-6.18)*sy+neckY*34-20*lower,pz=((z-.53)*sz-4.)*(1-.28*lower)-12*lower;
    const fa=smooth(.75,1.18,z)*smooth(6.12,6.43,y),skinPart=1-Math.max(smooth(6.34,6.86,y),fa);
    const keep=(1-smooth(.13,.25,Math.abs(u-.5)))*(1-skinPart)*smooth(.56,.91,z);
    if(keep>.00001){
     const ref=portraitPoint(u,Math.max(0,Math.min(1,v)));
     if(ref){const feature=Math.max(Math.exp(-(((v-eye)/.079)**4)),Math.exp(-(((v-mouth)/.080)**4)));
      px+=(ref.x-px)*keep*.98;py+=(ref.y-py)*keep*.98;pz+=(ref.z-pz)*keep*(.78+.21*feature)}
    }
    pos.push(px,py,pz);
    uv.push(Math.max(.001,Math.min(.999,u)),Math.max(.003,Math.min(.997,v)));
    weights.push(skinPart);
    anchors.push(1-smooth(5.62,6.53,y));
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.setAttribute('actorNeckWeight',new T.Float32BufferAttribute(weights,1));g.setAttribute('actorNeckAnchor',new T.Float32BufferAttribute(anchors,1));
   g.setIndex(new T.Uint16BufferAttribute(quads,1));g.computeVertexNormals();g.computeBoundingSphere();g.userData.continuousNeck=true;cache.set(id,g);
  }
  const proxy=m=>{if(!m?.material)return;m.material=m.material.clone();m.material.visible=false;m.userData.actorProxy=true};
  const head=mesh.parent,newFace=new T.Mesh(cache.get(id),mesh.material);newFace.name='Superficie continua de la cara y el cuello';newFace.userData.decoration=true;
  head.add(newFace);proxy(mesh);proxy(neck);for(const child of head.children)if(child.userData.portraitEar)proxy(child);
  return newFace
 }
})();
