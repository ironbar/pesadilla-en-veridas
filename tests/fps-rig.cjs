// Headless pose/resource contract. Rendering belongs to the visual regression pass.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),T=require(path.join(root,'three.min.js'));global.window=global;
global.fetch=async url=>{
 const data=fs.readFileSync(path.join(root,url.split('?')[0]));return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)};
};
T.TextureLoader.prototype.load=function(url,cb){assert(fs.existsSync(path.join(root,url.split('?')[0])));let t=new T.Texture();if(cb)queueMicrotask(()=>cb(t));return t};
vm.runInThisContext(fs.readFileSync(path.join(root,'human-skin.js'),'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(root,'fps-rig.js'),'utf8'));
(async()=>{
 for (const [k,count] of [['axe',1],['bat',1],['pistol',2],['shotgun',2]]){
  const scene=new T.Scene(),prop=new T.Group(),support=new T.Group();scene.add(prop);prop.add(support);
  const rig=makeFPSRig(T,scene,prop,k,support);rig.setVisible(false);
  await new Promise(resolve=>setImmediate(resolve));const limbs=[];scene.traverse(o=>{if(o.isMesh&&o.name==='Mano anatómica')limbs.push(o)});assert.equal(limbs.length,count);
  const cuffs=[];scene.traverse(o=>{if(o.isMesh&&o.name==='Manga con dobladillo')cuffs.push(o)});assert.equal(cuffs.length,count);
  for(const c of cuffs){assert(c.geometry.attributes.position.count>1000);assert(c.material.isMeshStandardMaterial);assert(c.material!==limbs[0].material)}

  assert(limbs.every(m=>!m.parent.visible));rig.setVisible(true);
  for(const [a,relax] of [[0,0],[.6,.35],[-1.2,1]]){
   prop.position.set(.19,-.24,-.58);prop.rotation.set(a*.13,a*.72,a);support.position.z=relax*.042;rig.solve({walk:a,relax});
   for(const m of limbs){
    const sh={uniforms:{},vertexShader:'',fragmentShader:''};m.material.onBeforeCompile(sh);
    assert.equal(m.geometry.index.count,44016);assert.equal(m.geometry.attributes.position.count,7844);assert(m.parent.visible);
    assert(m.geometry.attributes.handSettle.count===7844);assert(m.material.normalMap);assert(m.material.customProgramCacheKey().includes('hand-dermis-r70'));assert(Number.isFinite(sh.uniforms.fingerEase.value));assert(Math.abs(sh.uniforms.armQ.value.length()-1)<1e-5);assert(sh.uniforms.armScale.value>=.9&&sh.uniforms.armScale.value<=1.24)
   }
  }
  const lamp=makeFPSLighting(T,scene);await new Promise(r=>setImmediate(r));lamp.update(false,false);const day=limbs[0].material.envMapIntensity;lamp.update(true,false);assert(limbs[0].material.envMapIntensity<day/2);
 }
 console.log('OK: four view rigs, six posed surfaces, asynchronous hide/show, three shoulder transforms, HDR and night attenuation')
})().catch(err=>{console.error(err);process.exitCode=1})
