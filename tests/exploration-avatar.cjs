// Neutral foreground rendering contract; no world camera, gameplay or input loaded.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),T=require(path.join(root,'three.min.js'));global.window=global;let requests=[];
global.fetch=async url=>{const filename=url.split('?')[0];requests.push(filename);const b=fs.readFileSync(path.join(root,filename));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),json:async()=>JSON.parse(b.toString('utf8'))}};
global.fpsEnvironment=async()=>null;T.TextureLoader.prototype.loadAsync=async function(url){const filename=url.split('?')[0];assert(fs.existsSync(path.join(root,filename)));requests.push(filename);return new T.Texture()};
for(const f of ['human-skin.js','assets/exploration-avatar/sleeve.js','exploration-avatar.js'])vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'));
let aspect=[960,540],drawCount=0,scene,camera,clearDepths=0;
const renderer={autoClear:true,getDrawingBufferSize(v){v.set(...aspect);return v},clearDepth(){clearDepths++},render(s,c){drawCount++;scene=s;camera=c;assert.equal(this.autoClear,false)}};
function meshes(){const arr=[];scene.traverseVisible(o=>{if(o.isMesh)arr.push(o)});return arr}
(async()=>{
 let resolve;const ready=new Promise(r=>resolve=r),events=[];const a=makeExplorationAvatar(T,status=>{events.push(status);if(status==='ready')resolve();});a.draw(renderer);assert.equal(requests.length,0);assert.equal(drawCount,0);a.setMode('sphere');await Promise.race([ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('new avatar load timed out')),15000).unref())]);assert.deepEqual(events,['loading','ready']);
 for(const mode of ['sphere','single']){
  a.setMode(mode);
  for(const dim of [[960,540],[800,360],[390,844],[390,760],[520,600]]){
   aspect=dim;a.draw(renderer,{night:false,level:0});assert.equal(renderer.autoClear,true);assert(Math.abs(camera.aspect-dim[0]/dim[1])<1e-10);assert.equal(camera.fov,56);scene.updateMatrixWorld(true);
   const all=meshes();const skin=all.filter(o=>o.name==='Explorer avatar skin'),cuffs=all.filter(o=>o.name==='Explorer avatar sleeve');assert.equal(skin.length,mode==='sphere'?2:1);assert.equal(cuffs.length,skin.length);assert.equal(all.length,mode==='sphere'?6:4);
   for(const m of [...skin,...cuffs]){const p=m.geometry.attributes.position,n=m.geometry.attributes.normal;assert(p.count>1000);assert(p.array.every(Number.isFinite)&&n.array.every(Number.isFinite));assert(m.matrixWorld.elements.every(Number.isFinite));}
   for(const m of skin){assert.equal(m.geometry.index.count,44016);assert.equal(m.geometry.attributes.position.count,7844);assert(m.material.normalMap)}
   const day=skin[0].material.envMapIntensity;a.draw(renderer,{night:true,torch:false,level:-1});assert(skin[0].material.envMapIntensity<day/2);assert.equal(renderer.autoClear,true);
  }
 }
 const d=drawCount;a.setMode('off');a.draw(renderer);assert.equal(d,drawCount);assert.equal(drawCount,clearDepths);assert.equal(renderer.autoClear,true);
 const assets=fs.readdirSync(path.join(root,'assets/exploration-avatar'));assert(assets.includes('neutral-layout.bin'));
 console.log('OK: lazy load, same topology, 2 neutral inspection compositions, aspect blend in five viewports, finite wrists/sleeves, dark attenuation, off pass has no side effects');
})().catch(err=>{console.error(err);process.exitCode=1});
