'use strict';
// Self-contained renderer state machine: no combat, NPCs, player controls,
// scene layout, sound or world camera accessible to the module being tested.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),T=require(path.join(root,'three.min.js'));global.window=global;global.document={hidden:false};
const requests=[];global.fetch=async url=>{const file=url.split('?')[0];requests.push(file);const b=fs.readFileSync(path.join(root,file));return {ok:true,json:async()=>JSON.parse(b),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
global.fpsFinish=()=>new T.Texture();global.fpsEnvironment=async()=>null;global.fpsNeutralSkinMap=()=>new T.Texture();
for(const f of ['human-skin.js','avatar-photometry.js','assets/exploration-avatar/sleeve.js','assets/office-touch/wrist-band.js','assets/office-touch/stage.js','office-touch.js'])vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'));
(async()=>{
 let changed=0,ordinary=0,draws=0,sc,cam,size=[960,540],touchCount=0,baseVP=new T.Vector4(0,0,960,540),vp=baseVP.clone();const a=makeOfficeTouchArt(T,()=>changed++);
 const r={autoClear:true,getDrawingBufferSize(v){return v.set(...size)},getViewport(v){return v.copy(vp)},setViewport(x,y,w,h){vp.set(x,y,w,h)},clearDepth(){},render(s,c){assert.equal(this.autoClear,false);draws++;sc=s;cam=c}};
 assert(!a.ready&&!a.needsFrame());assert.equal(requests.length,0);assert(!a.play(true,{reduceMotion:true,time:0}));assert.equal(requests.length,0);await a.prepare();assert(a.ready&&!a.needsFrame());assert.equal(requests.length,6);
 assert.equal(a.play(true,{reduceMotion:true,time:1000}),false);assert.equal(a.draw(r,1010,{},()=>{}),false);
 for(const dim of [[960,540],[390,760],[740,360]]){
  size=dim;vp.copy(baseVP.set(0,0,...size));assert(a.play(false,{time:1000}));assert(a.needsFrame());
  let hit=false;
  for(let i=0;i<32;i++){
   const drew=a.draw(r,1000+i*50,{night:false,level:0},()=>{ordinary++});assert.equal(r.autoClear,true);assert(vp.equals(baseVP));
   if(drew&&sc){const marks=[];sc.traverseVisible(o=>{if(o.isMesh&&o.name==='Everyday hand')marks.push(o)});assert.equal(marks.length,2);const group=sc.children.find(c=>c.userData.touchContact);
    if(group&&a.phase>.45&&a.phase<.59){hit=true;touchCount++;assert(Math.abs(cam.aspect-size[0]/size[1])<1e-10);assert.equal(sc.getObjectByName('Flashlight switch face')?.isMesh,true);
     assert(marks.every(m=>m.geometry.attributes.position.count===7844&&m.geometry.index.count===44016));assert(marks.some(m=>m.morphTargetInfluences?.[0]>.98));}
   }
  }
  assert(hit);assert(!a.needsFrame());assert.equal(a.draw(r,5000,{},()=>{}),false);
 }
 assert(ordinary&&draws&&touchCount);assert(a.play(true));a.reset();assert(!a.needsFrame());assert(a.play(true));global.document.hidden=true;assert.equal(a.draw(r,performance.now(),{},()=>{}),false);assert(!a.needsFrame());
 console.log('PASS: standalone everyday wrist switch; three aspects, continuous gesture + contact + return, ordinary viewport and renderer restored, reduced-motion and leave respected.');
})().catch(e=>{console.error(e);process.exit(1)});
