'use strict';
// Renderer-independent timing regression. Portrait appearance is checked
// separately in the WebGL studio; this test deliberately uses a blank atlas.
const assert=require('node:assert/strict');
const T=require('../three.min.js');global.THREE=T;global.window=global;
const tex=new T.Texture();T.TextureLoader.prototype.load=()=>tex;
require('../face-performance.js');
function rig(id){
 const material=new T.MeshStandardMaterial({map:tex}),head=new T.Mesh(new T.PlaneGeometry(150,240,40,40),material);
 const act=makeFacePerformance(T,head,id),shader={uniforms:{},fragmentShader:'#include <map_fragment>\n#include <roughnessmap_fragment>'};
 head.material.onBeforeCompile(shader);const {faceClosure,faceFx,faceLook,faceLookY,faceGentle,faceEyes}=shader.uniforms;
 const sample=(t,acting={})=>{act(t,acting);return [...faceClosure.value.toArray(),faceFx.value.w,faceLook.value,faceLookY.value,...faceGentle.value.toArray()]};
 assert.equal(head.material.map,tex);return {sample,faceEyes,head};
}
const ids=['gonzalo','strong','eduardo','esteban','maria','victor','jeque','manitas','paco','chef','blind'];
for(const id of ids){
 const {sample,faceEyes}=rig(id);let last=null,peak=0,jawMin=1,jawMax=0,vertical=0,counts=0,uniqueLids=0,dwell=0;
 for(let i=0;i<=120*240;i++){
  const t=i/120,v=sample(t,{speech:1});
  assert(v.every(Number.isFinite));
  if(last){assert(Math.max(Math.abs(v[0]-last[0]),Math.abs(v[1]-last[1]))<.30,id+' abrupt blink');
   if(last[0]>.98&&v[0]<.98)counts++;
   if(Math.abs(v[3]-last[3])+Math.abs(v[4]-last[4])<1e-8)dwell++;
  }
  assert(v[0]>=0&&v[0]<=1&&v[1]>=0&&v[1]<=1);
  peak=Math.max(peak,v[0]);jawMin=Math.min(jawMin,v[2]);jawMax=Math.max(jawMax,v[2]);vertical=Math.max(vertical,Math.abs(v[4]));if(Math.abs(v[0]-v[1])>.05)uniqueLids++;
  last=v;
 }
 assert(peak>.98&&counts>35&&counts<100);assert(uniqueLids>10);assert(jawMin===0&&jawMax>.65);assert(vertical>.03);assert(dwell>17000,'eyes never stay still');
 const grid={};for(const hz of [30,60,120]){
  for(let i=0;i<=hz*10;i++){
   const t=i/hz,v=sample(t,{speech:1,look:.4,lookY:-.3,listen:.7});
   if(i%(hz/30)===0){const k=Math.round(t*30);if(hz===30)grid[k]=v;else assert.deepEqual(v,grid[k]);}
  }
 }
 assert.equal(faceEyes.value,id==='blind'?0:1);
 console.log(id,counts,'full closures; open/close articulation, independent eyes, frame-rate and seek invariance');
}
