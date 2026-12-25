'use strict';
// A brief non-interactive animation for the existing everyday flashlight switch.
// Owns camera, lamp control artwork and the avatar only. The caller has already
// toggled the real room light; this module cannot change any game state.
window.makeOfficeTouchArt=function(T,notify=()=>{}){
 const camera=new T.PerspectiveCamera(53,1,.014,4),scene=new T.Scene(),layout=new T.Group();
 const size=new T.Vector2(),viewport=new T.Vector4(),hemi=new T.HemisphereLight(0xe2eaff,0x948b82,.9),
       key=new T.DirectionalLight(0xffebcc,1.3),edge=new T.DirectionalLight(0xc3deed,.52);
 key.position.set(-.6,.7,.5);edge.position.set(.9,.6,-.65);scene.add(hemi,key,edge,layout);
 const lamps={hemi,key,edge},updateLight=createAvatarIllumination(T),materials=[];
 let ready=false,pending=false,failed=false,playing=false,pose=null,last=0,phase=0,on=false;
 const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
 async function bytes(path){const r=await fetch(path);if(!r.ok)throw Error('Missing gesture artwork: '+path);return r.arrayBuffer()}
 const texture=(file,srgb)=>new T.TextureLoader().loadAsync(file).then(tex=>{tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;if(srgb)tex.colorSpace=T.SRGBColorSpace;return tex});
 function topology(data){
  const dv=new DataView(data),n=dv.getUint32(0,true),m=dv.getUint32(4,true);
  if(n!==7844||m!==44016||data.byteLength!==8+2*m+6*n)throw Error('Neutral HM08 topology mismatch');
  const indices=new Uint16Array(data,8,m),uv=new Float32Array(2*n),length=new Float32Array(n);let j=8+2*m;
  for(let i=0;i<2*n;i++,j+=2)uv[i]=dv.getUint16(j,true)/65535;j+=n;
  for(let i=0;i<n;i++)length[i]=dv.getUint8(j++)/255;
  return {n,indices,uv,length}
 }
 function spec(buf,top){
  const {n,indices,uv,length}=top;
  if(buf.byteLength!==n*13+12)throw Error('Gesture vertex format mismatch');
  const p=new Float32Array(buf,0,n*3),occ=new Uint8Array(buf,n*12,n),col=new Float32Array(n*3);
  const g=new T.BufferGeometry(),attr=(a,k)=>new T.BufferAttribute(a,k);
  g.setIndex(attr(indices,1));g.setAttribute('position',attr(p,3));g.setAttribute('uv',attr(uv,2));
  g.setAttribute('armLength',attr(length,1));
  for(let i=0;i<n;i++){const o=occ[i]/255;col[3*i]=1-.21*o;col[3*i+1]=1-.25*o;col[3*i+2]=1-.27*o;}
  g.setAttribute('color',attr(col,3));g.computeVertexNormals();
  // Reunite duplicated skin vertices across the UV cut, preserving its UVs.
  const accum=new Map(),normal=g.attributes.normal,v=new T.Vector3(),tmp=new T.Vector3();
  for(let i=0;i<n;i++){const j=3*i,k=p[j]+';'+p[j+1]+';'+p[j+2];const prev=accum.get(k);if(prev)prev.push(i);else accum.set(k,[i]);}
  for(const rows of accum.values())if(rows.length>1){v.set(0,0,0);for(const i of rows)v.add(tmp.fromBufferAttribute(normal,i));v.normalize();for(const i of rows)normal.setXYZ(i,v.x,v.y,v.z);}
  const wrist=new T.Vector3(),d=new DataView(buf,n*13,12),elbow=new T.Vector3(d.getFloat32(0,true),d.getFloat32(4,true),d.getFloat32(8,true));
  return {g,wrist,elbow,axis:elbow.clone().normalize()}
 }
 function material(map,relief,normal){
  const m=HumanSkin.make(T,{map,relief,normal});m.vertexColors=true;m.envMapIntensity=.4;
  const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{prev.call(m,sh,r);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float armLength; varying float touchArmT;').replace('#include <begin_vertex>','#include <begin_vertex>\ntouchArmT=armLength;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float touchArmT;').replace('#include <map_fragment>','#include <map_fragment>\nif(touchArmT>.26)discard;');
  };m.customProgramCacheKey=()=> 'office-touch-hm08-v75';return m
 }
 function skinMesh(base,targets,mat){
  const geo=base.g.clone();if(targets.length){
   // Relative morphs retain identical hand/forearm topology and source UVs.
   geo.morphTargetsRelative=true;
   for(const kind of ['position','normal']){const a=base.g.attributes[kind].array;
    geo.morphAttributes[kind]=targets.map(t=>{const b=t.g.attributes[kind].array,out=new Float32Array(a.length);for(let i=0;i<a.length;i++)out[i]=b[i]-a[i];return new T.BufferAttribute(out,3)})}
  }
  const m=new T.Mesh(geo,mat);m.name='Everyday hand';m.frustumCulled=false;return m
 }
 async function prepare(){
  if(ready||pending||failed)return;pending=true;
  try{
   const path='assets/office-touch/',tex=window.fpsNeutralSkinMap?window.fpsNeutralSkinMap(T):texture('fps-dermis.webp?v=70',true);
   const [common,approach,touch,withdraw,stand,bandData,skin,env]=await Promise.all([
    bytes('assets/exploration-avatar/neutral-layout.bin?v=73'),...['approach75','tap75','withdraw75'].map(n=>bytes(path+n+'.bin?v=75')),
    bytes('assets/exploration-avatar/hang74.bin?v=74'),fetch(path+'bracelet75.json?v=75').then(r=>{if(!r.ok)throw Error('Missing wristband artwork');return r.json()}),tex,fpsEnvironment(T)]);
   const top=topology(common),A=spec(approach,top),B=spec(touch,top),C=spec(withdraw,top),L=spec(stand,top);
   const relief=fpsFinish(T,'dermis-relief'),normal=fpsFinish(T,'hand-normal'),weave=fpsFinish(T,'weave');
   const mat=material(skin,relief,normal),cloth=HumanSkin.cloth(T,{weave,color:0x454e58,envMapIntensity:.30});
   const right=new T.Group(),left=new T.Group(),RH=skinMesh(A,[B,C],mat),LH=skinMesh(L,[],mat);
   const cuff=(s,name)=>{const c=new T.Mesh(neutralSleeve73(T,s,{shoulder:new T.Vector3(-.42,-.07,.005)}),cloth);c.name=name;c.frustumCulled=false;return c};
   right.add(RH,cuff(A,'Everyday right sleeve'));left.add(LH,cuff(L,'Everyday left sleeve'));
   // The stage supplies only art frames plus an ornamental wrist switch.
   pose=makeOfficeTouchStage(T,{layout,right,left,skin:RH,leftSkin:LH,leftSpec:L,materials,bandData});
   scene.environment=env;materials.push([mat,.4],[cloth,.3]);
   ready=true;notify()
  }catch(e){failed=true;console.warn('Everyday gesture artwork unavailable',e)}finally{pending=false}
 }
 function play(isOn,{reduceMotion=false,time=performance.now()}={}){
  if(reduceMotion)return false;
  if(!ready||failed){if(!failed)prepare();return false}
  on=!!isOn;playing=true;phase=0;last=time;notify();return true
 }
 function reset(){playing=false;phase=0;last=0;}
 function overlay(renderer,ordinary,offset){
  // Move only the already rendered first-person overlay for the two short
  // handovers. Do not edit the world camera, projection, inputs or actor state.
  renderer.getViewport(viewport);const {x,y,z,w}=viewport;
  try{renderer.setViewport(x,y-Math.round(w*offset),z,w);ordinary()}finally{renderer.setViewport(x,y,z,w)}
 }
 function draw(renderer,time,context,ordinary){
  if(!playing||!ready)return false;
  try{
   if(document.hidden||context.reduceMotion){reset();return false}
   // Keep the contact readable even on a slow renderer, but do not replay a
   // missed gesture after the browser tab was suspended.
   const delta=time-last;if(delta>4000){reset();return false}
   phase+=Math.max(0,Math.min(.15,delta/1100));last=time;
   if(phase>=1){reset();return false}
   if(phase<.12||phase>.88){overlay(renderer,ordinary,phase<.12?smooth(0,.12,phase):1-smooth(.88,1,phase));return true}
   renderer.getDrawingBufferSize(size);const aspect=size.x/Math.max(1,size.y);
   if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix()}
   const retire=smooth(.58,.79,phase),reach=smooth(.19,.46,phase)*(1-retire),arrive=smooth(.12,.29,phase)*(1-smooth(.74,.88,phase));
   pose.update({camera,aspect,phase,reach,retire,on,arrive});
   updateLight(lamps,materials,context);
   const auto=renderer.autoClear;try{renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera)}finally{renderer.autoClear=auto}
   return true
  }catch(e){reset();failed=true;console.warn('Everyday gesture disabled',e);return false}
 }
 return {prepare,play,draw,reset,needsFrame:()=>playing,get ready(){return ready},get phase(){return phase}}
};
