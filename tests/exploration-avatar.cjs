// Neutral foreground rendering contract; no world camera, gameplay or input loaded.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),T=require(path.join(root,'three.min.js'));global.window=global;let requests=[];
global.fetch=async url=>{const filename=url.split('?')[0];requests.push(filename);const b=fs.readFileSync(path.join(root,filename));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json:async()=>JSON.parse(b.toString('utf8'))}};
global.fpsEnvironment=async()=>null;T.TextureLoader.prototype.loadAsync=async function(url){const filename=url.split('?')[0];assert(fs.existsSync(path.join(root,filename)));requests.push(filename);return new T.Texture()};
for(const f of ['human-skin.js','assets/exploration-avatar/sleeve.js','avatar-photometry.js','exploration-avatar.js'])vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'));
let aspect=[960,540],drawCount=0,scene,camera,clearDepths=0;
const renderer={autoClear:true,getDrawingBufferSize(v){v.set(...aspect);return v},clearDepth(){clearDepths++},render(s,c){drawCount++;scene=s;camera=c;assert.equal(this.autoClear,false)}};
function meshes(){const arr=[];scene.traverseVisible(o=>{if(o.isMesh)arr.push(o)});return arr}
(async()=>{
 let resolve;const ready=new Promise(r=>resolve=r),events=[];const a=makeExplorationAvatar(T,status=>{events.push(status);if(status==='ready')resolve();});a.draw(renderer);assert.equal(requests.length,0);assert.equal(drawCount,0);a.setMode('sphere');await Promise.race([ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('new avatar load timed out')),15000).unref())]);assert.deepEqual(events,['loading','ready']);
 for(const mode of ['sphere','single']){
  a.setMode(mode,{reduceMotion:true});
  for(const dim of [[960,540],[800,360],[390,844],[390,760],[520,600]]){
   aspect=dim;a.draw(renderer,{night:false,level:0});assert.equal(renderer.autoClear,true);assert(Math.abs(camera.aspect-dim[0]/dim[1])<1e-10);assert.equal(camera.fov,56);scene.updateMatrixWorld(true);
   const all=meshes();const skin=all.filter(o=>o.name==='Explorer avatar skin'),cuffs=all.filter(o=>o.name==='Explorer avatar sleeve');assert.equal(skin.length,mode==='sphere'?2:1);assert.equal(cuffs.length,skin.length);assert.equal(all.length,mode==='sphere'?6:4);
   for(const m of [...skin,...cuffs]){const p=m.geometry.attributes.position,n=m.geometry.attributes.normal;assert(p.count>1000);assert(p.array.every(Number.isFinite)&&n.array.every(Number.isFinite));assert(m.matrixWorld.elements.every(Number.isFinite));}
   for(const m of skin){assert.equal(m.geometry.index.count,44016);assert.equal(m.geometry.attributes.position.count,7844);assert(m.material.normalMap)}
   const day=skin[0].material.envMapIntensity;a.draw(renderer,{night:true,torch:false,level:-1});assert(skin[0].material.envMapIntensity<day/2);assert.equal(renderer.autoClear,true);
  }
 }
 // The optional body is in metres relative to the viewer, not a screen-fixed
 // hand. A look at the floor changes only this renderer's camera and BODY root.
 const point=new T.Vector3(17.28,1.61,21.51),worldView={pitch:-1.15,fov:72,position:point};
 a.setMode('rest',{reduceMotion:true});a.draw(renderer,{worldView,capture:true});assert.equal(camera.fov,72);
 const bodySkin=meshes().filter(o=>o.name==='Explorer avatar skin');assert.equal(bodySkin.length,2);
 const torso=meshes().find(o=>o.name==='Explorer avatar torso');assert(torso&&torso.parent.rotation.x===1.15);assert(torso.geometry.attributes.position.array.every(Number.isFinite));
 assert.deepEqual(point.toArray(),[17.28,1.61,21.51]);assert(bodySkin.some(o=>o.geometry.morphAttributes.position?.length===1));
 // The woven proximal cuff endpoint remains inside the partial torso. Check
 // against its actual mesh in the eye frame, not against a screen crop.
 function shoulderOcclusion(){scene.updateMatrixWorld(true);const torso=meshes().find(o=>o.name==='Explorer avatar torso');const ray=new T.Raycaster(),o0=new T.Vector3(),v=new T.Vector3();let count=0;
  for(const sleeve of meshes().filter(o=>o.name==='Explorer avatar sleeve')){const p=sleeve.geometry.attributes.position;for(let i=p.count-37;i<p.count-1;i++){v.fromBufferAttribute(p,i).applyMatrix4(sleeve.matrixWorld);const distance=v.length();ray.set(o0,v.clone().normalize());const hits=ray.intersectObject(torso);assert(hits.some(h=>h.distance<distance+.001),'A sleeve endpoint is not under torso');count++}}
  assert.equal(count,72);
 }
 shoulderOcclusion();
 for(const o of bodySkin)if(o.morphTargetInfluences)assert.equal(o.morphTargetInfluences[0],0);
 const moved=new T.Vector3(17.31,1.61,21.51);a.draw(renderer,{worldView:{...worldView,position:moved}});assert.deepEqual(moved.toArray(),[17.31,1.61,21.51]);shoulderOcclusion();
 a.draw(renderer,{worldView:{...worldView,pitch:0},capture:true});assert(Math.abs(torso.parent.rotation.x)<1e-8);
 a.setMode('sphere',{reduceMotion:false});assert(a.needsFrame());a.draw(renderer,{worldView,capture:true});assert(!a.needsFrame());assert.equal(camera.fov,56);
 const d=drawCount;a.setMode('off');a.draw(renderer);assert.equal(d,drawCount);assert.equal(drawCount,clearDepths);assert.equal(renderer.autoClear,true);
 const assets=fs.readdirSync(path.join(root,'assets/exploration-avatar'));assert(assets.includes('neutral-layout.bin'));
 console.log('OK: lazy load, same topology, 2 neutral inspection compositions + body-root rest, aspect blend in five viewports, finite wrists/sleeves, dark attenuation, capture settles transition, off pass has no side effects');
})().catch(err=>{console.error(err);process.exitCode=1});
