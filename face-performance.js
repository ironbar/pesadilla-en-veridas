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
 const fx=new T.Vector4(0,0,0,0),look={value:0},eyes={value:id==='blind'?0:1};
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
   const strain=new Float32Array(P.count*3),voice=new Float32Array(P.count*3),surprise=new Float32Array(P.count*3);
   for(let i=0;i<P.count;i++){
    const u=uv.getX(i),v=uv.getY(i),dx=Math.abs(u-.5),front=Math.exp(-((dx/.22)**4));
    const brow=Math.exp(-(((dx-(.5-p[0]))/.060)**2+((v-p[1]-.075)/.057)**2))*front;
    const cheek=Math.exp(-(((dx-.101)/.056)**2+((v-p[5]-.083)/.084)**2))*front;
    const jaw=Math.exp(-((dx/.165)**4))*Math.exp(-((Math.max(0,v-p[5])/.084)**2))*front;
    strain[3*i]=-Math.sign(u-.5)*brow*2;strain[3*i+1]=-3.4*brow+1.4*cheek;
    strain[3*i+2]=2.4*cheek;surprise[3*i+1]=4.6*brow-3.3*jaw;
    voice[3*i+1]=-8.0*jaw;voice[3*i+2]=1.7*jaw;
   }
   cache.set(shapeKey,[strain,surprise,voice].map(a=>new T.BufferAttribute(a,3)));
  }
  geo.morphTargetsRelative=true;geo.morphAttributes.position=cache.get(shapeKey);
 }
 mesh.updateMorphTargets();
 // Original identity and albedo remain intact. Roughness, not painted white
 // dots, controls the moving specular along the lip, forehead and eye surface.
 actorSurfaceMaps.dress(T,material,'skin',.14);
 material.map.anisotropy=Math.max(material.map.anisotropy||1,4);
 const key=original.customProgramCacheKey?.call(original)||'';
 material.customProgramCacheKey=()=>key+'|face-acting-v69:'+id+':'+fused;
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
  shader.uniforms.faceFx={value:fx};shader.uniforms.faceLook=look;shader.uniforms.faceEyes=eyes;
  shader.fragmentShader=`uniform vec4 faceEye,faceMouth,faceFx;uniform float faceLook,faceEyes;
   float faceMask(vec2 p){return exp(-2.2*dot(p,p));}
   `+shader.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec2 uvFace=vMapUv;
    float side=uvFace.x<.5?-1.:1.;
    vec2 center=vec2(.5+side*(.5-faceEye.x),faceEye.y);
    vec2 q=(uvFace-center)/faceEye.zw;
    float brow=faceMask(vec2(q.x*.62,(q.y-3.1)*.52));
    // Inward and downward brow during effort, uplift during surprise.
    uvFace.y+=(faceFx.y*(1.-.55*side*q.x)-faceFx.z*.8)*brow*.017*faceEyes;
    float iris=faceMask(q*vec2(1.25,1.5));
    uvFace.x-=faceLook*.008*iris*faceEyes;
    uvFace.y-=q.y*faceEye.w*.22*faceFx.z*faceMask(q*vec2(.66,.83))*faceEyes;
    vec2 m=(vMapUv-faceMouth.xy)/faceMouth.zw;
    float lip=faceMask(m*vec2(.52,.67));
    // Lower the corners of a fixed photographed smile and release the jaw in speech.
    float resolve=max(faceFx.y*.62,faceFx.z);
    uvFace.y+=(resolve*(.044*min(1.55,m.x*m.x)-.005)+faceFx.w*.021*(1.-.3*min(1.,abs(m.x)))*(1.-smoothstep(-1.,0.,m.y)))*lip;
    // Compress the teeth/lip opening when the mouth is tense, not speaking.
    uvFace.y+=m.y*faceMouth.w*lip*resolve*(1.-faceFx.w)*.87;
    vec4 sampledDiffuseColor=texture2D(map,uvFace);
    // The upper eyelid sweeps over the photographed iris, picking adjacent
    // skin from the same portrait. No masking with a generic flesh colour.
    float blink=clamp(faceFx.x+.24*faceFx.y-.16*faceFx.z,0.,1.);
    float edgeY=1.05-2.1*blink;
    float horizontal=1.-smoothstep(.66,1.18,abs(q.x));
    float cover=smoothstep(edgeY-.12,edgeY+.15,q.y)*(1.-smoothstep(1.0,1.42,q.y))*smoothstep(-1.35,-.86,q.y)*horizontal*faceEyes*smoothstep(.03,.20,blink);
    vec2 lidUV=vec2(vMapUv.x,center.y+faceEye.w*(1.60+.36*q.y));
    vec4 lid=cover>.001?texture2D(map,lidUV):sampledDiffuseColor;
    float line=exp(-pow(abs(q.y-edgeY)/.105,2.))*horizontal*.25*smoothstep(.15,.55,blink);
    lid.rgb*=1.-line;
    sampledDiffuseColor=mix(sampledDiffuseColor,lid,cover);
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
    float eyel=faceMask(eq*vec2(.88,1.4))*(1.-faceFx.x)*faceEyes;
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
 let last=0,phase=(Object.values(profiles).indexOf(p)+1)*.419+((mesh.id%31)*.17);
 return (time,acting={})=>{
  time=Number.isFinite(time)?time:0;
  const t=time+phase,period=3.45+.3*Math.sin(Math.floor(t/3.45)*2.1+phase);
  const cycle=((t%period)+period)%period;
  const blink=Math.exp(-Math.pow((cycle-.152)/.061,2))+.56*Math.exp(-Math.pow((cycle-.35)/.044,2))*(Math.sin(Math.floor(t/period)*2.9+phase)>.68?1:0);
  const dt=time>=last?Math.min(.20,time-last):.2;last=time;
  const damp=acting.direct?1:dt>0?1-Math.exp(-dt*12):.5;
  const effort=Math.max(0,Math.min(1,acting.effort||0)),alarm=Math.max(0,Math.min(1,acting.alarm||0));
  const talking=Math.max(0,Math.min(1,acting.speech||0))*(.36+.64*Math.abs(Math.sin(t*23.4)*Math.sin(t*9.2)));
  const gaze=Math.max(-1,Math.min(1,(acting.look||0)+.16*Math.sin(t*2.7)+.09*Math.sin(t*6.3)));
  fx.x=Math.min(1,blink);fx.y+=(effort-fx.y)*damp;fx.z+=(alarm-fx.z)*damp;fx.w+=(talking-fx.w)*damp;look.value+=(gaze-look.value)*damp;
  mesh.morphTargetInfluences[0]=fx.y;mesh.morphTargetInfluences[1]=fx.z;mesh.morphTargetInfluences[2]=fx.w;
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
