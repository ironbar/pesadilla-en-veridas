'use strict';
// All landmarks are in each character's own existing portrait UV atlas. No
// generated replacement portrait: facial identity stays in the source map.
window.makeFacePerformance=function(T,mesh,id){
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
 material.map.anisotropy=Math.max(material.map.anisotropy||1,4);
 const key=original.customProgramCacheKey?.call(original)||'';
 material.customProgramCacheKey=()=>key+'|face-acting-v68';
 material.onBeforeCompile=(shader,renderer)=>{
  earlier?.call(material,shader,renderer);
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
    diffuseColor*=sampledDiffuseColor;
   #endif
   `);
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
 };
};

// A pinna with rolled helix, antihelix, recessed concha and soft attached lobe.
// This replaces the old solid ellipsoid on the portrait-rig variants.
window.makeDetailedEar=function({T,head,grid,skin},s,x=75,y=102,z=-7,scale=1){
 const m=skin.clone();m.onBeforeCompile=skin.onBeforeCompile;m.vertexColors=true;m.side=T.DoubleSide;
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
 return o;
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
  const v=.96-.15*chin+.046*tendon+.035*Math.cos(x*.033)*front*t;
  colors.push(v,v*.986,v*.973);
 }
 const material=mesh.material.clone();material.onBeforeCompile=mesh.material.onBeforeCompile;material.vertexColors=true;mesh.material=material;
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
};
