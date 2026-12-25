'use strict';
// CPU art regressions. Real WebGL captures are still required to judge appearance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const T=require('../three.min.js');global.window=global;global.THREE=T;
const seen=new Set();T.TextureLoader.prototype.load=function(url){assert(fs.existsSync(path.resolve(__dirname,'..',url)),url);seen.add(url);return new T.Texture()};
require('../face-performance.js');
for(const kind of ['skin','trouser','leather','jersey','sleeve','hair']){
 const a=new T.MeshStandardMaterial(),b=a.clone();actorSurfaceMaps.dress(T,a,kind);actorSurfaceMaps.dress(T,b,kind);
 assert.equal(a.map,b.map);assert.equal(a.normalMap,b.normalMap);assert.equal(a.map.colorSpace,T.SRGBColorSpace);assert.equal(a.normalMap.colorSpace,T.NoColorSpace)
}
const atlas=new T.Texture(),material=new T.MeshStandardMaterial({map:atlas}),skin=new T.MeshStandardMaterial({color:0xc98970});
const geo=new T.PlaneGeometry(150,240,64,64),a=new T.Mesh(geo,material),b=new T.Mesh(geo,material);
const act=makeFacePerformance(T,a,'eduardo',skin),idle=makeFacePerformance(T,b,'eduardo',skin);
assert.equal(a.material.map,atlas,'a replacement portrait was introduced');assert.notEqual(a.material,b.material);
assert.deepEqual(a.geometry.morphAttributes.position,b.geometry.morphAttributes.position);
act(2,{direct:true,effort:.8,alarm:.3,speech:.82});idle(2,{direct:true,effort:0,alarm:0});
assert.equal(a.morphTargetInfluences[0],.8);assert.equal(b.morphTargetInfluences[0],0);// A generic talking pose includes closed-lip frames, not a permanently open jaw.
let jawMax=0,jawMin=1;for(let i=0;i<180;i++){act(2+i/120,{direct:true,speech:.82});jawMax=Math.max(jawMax,a.morphTargetInfluences[2]);jawMin=Math.min(jawMin,a.morphTargetInfluences[2]);}
assert(jawMax>.35&&jawMin<.01);act(5,{direct:true,listen:.9,smile:.4});assert(a.morphTargetInfluences[3]>.8&&a.morphTargetInfluences[4]>.4);
for(const attr of a.geometry.morphAttributes.position){
 assert(attr.array.every(Number.isFinite));let front=0,back=0;
 for(let i=0;i<attr.count;i++){
  const u=geo.attributes.uv.getX(i),m=Math.hypot(attr.getX(i),attr.getY(i),attr.getZ(i));if(Math.abs(u-.5)<.2)front=Math.max(front,m);if(u<.04||u>.96)back=Math.max(back,m);
 }
 assert(front>1);assert(back<.001,'rear skull moved in expression');
}
const shader={uniforms:{},fragmentShader:'#include <map_fragment>\n#include <roughnessmap_fragment>'};
a.material.onBeforeCompile(shader);assert(shader.uniforms.sideSkinTone&&shader.uniforms.sideHairMap);assert(shader.fragmentShader.includes('roughnessFactor=mix'));
assert.equal(seen.size,12);console.log('PASS: 12 shared material signals, original face atlas, isolated per-actor pose, finite face morphs, rear skull rigidity, side material and roughness shader bindings.');
require('../assets/actors/anatomical-bust.js');
const holder=new T.Group(),faceProxy=new T.Mesh(new T.PlaneGeometry(1,1),material),neckProxy=new T.Mesh(new T.CylinderGeometry(1,1,1),skin);
holder.add(faceProxy);const shell=fitPortraitBust(T,faceProxy,neckProxy,'eduardo');
assert.notEqual(shell.geometry,faceProxy.geometry);assert.equal(shell.material.map,atlas);
assert.equal(faceProxy.material.visible,false);assert.equal(neckProxy.material.visible,false);
assert.equal(faceProxy.visible,true,'simulation proxy was hidden');assert.equal(shell.userData.decoration,true);
assert(shell.geometry.boundingSphere.radius>120&&shell.geometry.attributes.position.count<5000);
assert(shell.geometry.attributes.actorNeckAnchor.array.some(v=>v>.99)&&shell.geometry.attributes.actorNeckAnchor.array.some(v=>v<.001));
const facial=makeFacePerformance(T,shell,'eduardo',skin);facial(1,{direct:true,effort:.35});
const patched={uniforms:{},vertexShader:'#include <beginnormal_vertex>\n#include <begin_vertex>',fragmentShader:'#include <map_fragment>\n#include <roughnessmap_fragment>'};
shell.material.onBeforeCompile(patched);assert(patched.vertexShader.includes('neckTurn(nq,transformed)'));assert(patched.uniforms.neckPose&&patched.uniforms.neckTexture);
console.log('PASS: compact continuous bust, original portrait, original invisible simulation proxies, independent morphs and anchored neck.');
