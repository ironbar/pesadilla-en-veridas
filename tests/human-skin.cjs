'use strict';
// Non-GPU contract test; actual shader compilation also checked in Chromium.
const assert=require('node:assert/strict');
const T=require('../three.min.js');global.window={};require('../human-skin.js');
const {make,finish}=window.HumanSkin;
const map=new T.Texture(),relief=new T.Texture(),normal=new T.Texture();
const plain=JSON.stringify(T.ShaderLib.physical.fragmentShader);
const s=()=>({fragmentShader:T.ShaderLib.physical.fragmentShader,vertexShader:T.ShaderLib.physical.vertexShader,uniforms:{}});
const a=make(T,{map,relief}),b=make(T,{map,relief,normal,unitScale:100}),c=make(T,{map,relief,skinMask:'1.-vCustomCuff',nails:false});
assert.equal(a.map,map);assert.equal(a.bumpMap,relief);assert.equal(a.normalMap,null);assert.equal(b.bumpMap,null);assert.equal(b.normalMap,normal);
assert.equal(a.roughnessMap,relief);assert.equal(a.emissive.getHex(),0);assert.equal(a.transparent,false);
assert.equal(plain,JSON.stringify(T.ShaderLib.physical.fragmentShader),'global materials unaffected');
const initialKey=a.customProgramCacheKey();finish(a);assert.equal(a.customProgramCacheKey(),initialKey);
assert.notEqual(initialKey,c.customProgramCacheKey()); 
const ps=s();c.onBeforeCompile(ps);assert.match(ps.fragmentShader,/float handSkin = clamp\(1.-vCustomCuff/);assert.doesNotMatch(ps.fragmentShader,/smoothstep\(\.08,\.92,texelRoughness.b/);
const before=a.onBeforeCompile;a.onBeforeCompile=function(sh){before.call(this,sh);sh.vertexShader+='\n// own rig patch';};a.customProgramCacheKey=()=>'rig-A';
finish(a);const aa=s();a.onBeforeCompile(aa);assert.match(aa.vertexShader,/own rig patch/);assert.equal(aa.fragmentShader.split('void RE_Direct_Hand(').length,2);assert.match(a.customProgramCacheKey(),/^rig-A\|hand-/);
b.onBeforeCompile=function(sh){sh.vertexShader+='\n// standalone vertex patch';};b.customProgramCacheKey=()=>'rig-B';
finish(b);const bb=s();b.onBeforeCompile(bb);assert.match(bb.fragmentShader,/void RE_Direct_Hand\(/);assert.match(bb.vertexShader,/standalone vertex patch/);
// The room-probe frame may shade only materials that explicitly opt in.
const rigMat=make(T,{map,relief,normal}),ordinary=new T.MeshStandardMaterial(),mesh=new T.Mesh(new T.BoxGeometry(.1,.1,.1),rigMat);
window.HumanSkin.bindSurfaceProbe(T,mesh);const sk=s();rigMat.onBeforeCompile(sk);assert.match(sk.fragmentShader,/avatarProbeExposure/);
mesh.onBeforeRender();assert.equal(sk.uniforms.avatarProbeExposure.value,1);
const room={probe:{irradiance:.018,visibility:.073,flowX:-.45,flowZ:-.32},viewQuaternion:new T.Quaternion(),night:false};
window.HumanSkin.withSurfaceProbe(T,room,()=>{mesh.onBeforeRender();assert(sk.uniforms.avatarProbeExposure.value<.85);assert.equal(ordinary.color.getHex(),0xffffff)});
mesh.onBeforeRender();assert.equal(sk.uniforms.avatarProbeExposure.value,1);
try{window.HumanSkin.withSurfaceProbe(T,room,()=>{throw Error('test unwind')})}catch(e){assert.equal(e.message,'test unwind')}
mesh.onBeforeRender();assert.equal(sk.uniforms.avatarProbeExposure.value,1);
const garment=window.HumanSkin.cloth(T,{weave:relief});assert(garment.isMeshPhysicalMaterial&&garment.sheen>0&&garment.bumpScale<.001);
console.log('human-skin: material maps, non-emission, sleeve opt-out, nail opt-out, hook chaining/replacement cache isolation, scoped room light and cloth material OK.');
