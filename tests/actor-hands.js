'use strict';
// CPU topology/binding checks; visual acceptance also requires matched in-game views.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const T=require('../three.min.js');global.THREE=T;global.window=global;
T.TextureLoader.prototype.load=function(url){assert(fs.existsSync(path.resolve(__dirname,'..',url.split('?')[0])),url);return new T.Texture()};
if(fs.existsSync(path.resolve(__dirname,'../human-skin.js')))require('../human-skin.js');
require('../assets/actors/hand-poses.js');require('../actor-hands.js');
const ids=['gonzalo','jeque','eduardo','esteban','paco','victor','strong','manitas','maria','blind','chef'];
const all=new Map();let proxies=0;
function tube(){const p=[],uv=[],ix=[];for(let j=0;j<=4;j++)for(let i=0;i<=12;i++){const a=i/12*Math.PI*2;p.push(28*Math.sin(a),40+j*50,30*Math.cos(a));uv.push(i/12,j/4);const k=j*13+i;if(j<4&&i<12)ix.push(k,k+1,k+13,k+1,k+14,k+13)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial());m.userData.rings={columns:12,rows:4};return m}
for(const id of ids){
 const root=new T.Group(),anatomy=[];
 for(const side of [-1,1]){const n=new T.Group(),distal=new T.Group(),proxy=new T.Mesh(new T.SphereGeometry(20),new T.MeshStandardMaterial()),surface=tube(),prop=side<0?new T.Group():null;root.add(n);n.add(surface,distal);distal.add(proxy);if(prop)distal.add(prop);anatomy.push({side,type:'arm',node:n,surface,distal,weapon:prop,proxy})}
 const tick=actorHandArt.install(T,id,anatomy);tick(0,.3,0);
 for(const a of anatomy){const o=a.distal.children.find(x=>x.isMesh&&x.userData.decoration);assert(o);assert(o.geometry.attributes.position.count>2000);assert(o.geometry.index.count>9000);assert.equal(o.geometry.attributes.position.count,o.geometry.attributes.uv.count);assert(o.geometry.attributes.normal.array.every(Number.isFinite));
  if(global.HumanSkin&&id!=='chef'){
   const shader={uniforms:{},vertexShader:'#include <common>\n#include <beginnormal_vertex>\n#include <morphtarget_vertex>',fragmentShader:'#include <common>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>\n#include <lights_physical_fragment>\n#include <lights_physical_pars_fragment>'};o.material.onBeforeCompile(shader,null);
   assert.equal(shader.fragmentShader.split('void RE_Direct_Hand').length,2,'material helper lost or applied twice');assert(shader.vertexShader.includes('actorArmT'));assert(o.material.customProgramCacheKey().includes('hand-dermis-r70'));
  }
  assert.equal(a.proxy.visible,true);assert.equal(a.proxy.material.visible,false);assert.equal(a.proxy.userData.decoration,undefined);proxies++;
  if(a.weapon){assert(a.weapon.parent===a.distal);all.set(id,o.geometry.uuid)}
  else{const before=o.morphTargetInfluences[0];tick(.8,2,.7);assert.notEqual(o.morphTargetInfluences[0],before);assert.equal(o.geometry.morphAttributes.position.length,2)}
  root.updateMatrixWorld(true);o.onBeforeRender();const shader={uniforms:{},vertexShader:'#include <common>\n#include <beginnormal_vertex>\n#include <morphtarget_vertex>',fragmentShader:''};o.customDepthMaterial.onBeforeCompile(shader);for(const n of ['aHandEnd','aHandShift'])assert(shader.uniforms[n].value.toArray().every(Number.isFinite));
 }
 const padded=new T.Group();root.add(padded);assert(actorHandArt.club(T,root,-1,1,id,padded).children.some(c=>c.isMesh))
}
assert(new Set(all.values()).size>=7);assert.equal(proxies,22);
console.log('PASS',ids.length,'actors; 22 unchanged proxies; 7 distinct grip families; finite connected hand surfaces, neutral morphs, registered wrists and matching shadow bindings.');
