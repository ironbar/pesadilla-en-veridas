'use strict';
// Neutral pose generator invariants. No gameplay or physics inputs are used.
const assert=require('node:assert/strict');
const T=require('../three.min.js');global.THREE=T;global.window=global;
require('../actor-motion.js');
const {gait,sole}=actorMotion;
const foot=new T.Group();const shoe=new T.Mesh(new T.BoxGeometry(100,50,260));shoe.position.set(0,25,40);foot.add(shoe);
const model={height:861,L1:379,L2:482,upperZ:14,lowerZ:-14,sole:sole(T,foot)};
const pair=[model,model];
const tau=2*Math.PI;
function close(a,b,epsilon=.0001){assert(Math.abs(a-b)<epsilon,`${a} vs ${b}`)}
const ids=['gonzalo','blind','chef','maria','strong','esteban','jeque','victor','manitas','paco','eduardo'];
let frames=0,worst=0;
for(const id of ids){
 for(const run of [0,.45,1])for(const move of [0,.25,.6,1]){
  const t=.76;
  const a=gait(t,0,move,run,1,id,pair), b=gait(t,tau,move,run,1,id,pair);
  close(a.y,b.y);close(a.x,b.x);
  for(let j=0;j<2;j++)for(const key of ['hip','knee','foot','targetY','targetZ'])close(a.legs[j][key],b.legs[j][key]);
  for(let i=0;i<32;i++){
   const k=gait(t,i*tau/32,move,run,1,id,pair);
   for(const p of k.legs){
    for(const n of Object.values(p))assert(Number.isFinite(n));
    const x=Math.sin(p.hip),q=Math.cos(p.hip),s=Math.sin(p.hip+p.knee),c=Math.cos(p.hip+p.knee);
    const y=861+k.y-379*q-14*x-482*c+14*s;
    const z=-379*x+14*q-482*s-14*c;
    worst=Math.max(worst,Math.abs(y-p.targetY),Math.abs(z-p.targetZ));
    close(p.hip+p.knee+p.foot,p.pitch);
    assert(p.knee>=-.1&&p.knee<2);
   }
   frames++;
  }
 }
}
assert(worst<.5,`largest reach error ${worst} mm`);
// Stateless evaluation yields the same pose at 30 and 60 Hz. A neutral
// walk starts, speeds up, decelerates and settles without phase wrapping.
function sequence(rate){
 let result=[],count=rate*4;
 for(let i=0;i<=count;i++){
  const t=i/rate,move=Math.min(1,t,4-t),run=Math.max(0,Math.sin((t-1)*Math.PI/2))*.65;
  const g=gait(t,t*tau,move,run,1,'gonzalo',pair);
  if(i%(rate/30)===0)result.push(g);
 }
 return result;
}
const a=sequence(30),b=sequence(60);assert.deepEqual(a,b);
let worstJump=0;
for(let i=1;i<b.length;i++)for(let j=0;j<2;j++)for(const key of ['hip','knee','foot']){
 worstJump=Math.max(worstJump,Math.abs(b[i].legs[j][key]-b[i-1].legs[j][key]));
}
assert(worstJump<.45,`largest change at 30 Hz ${worstJump}`);
console.log(`Neutral pose: ${frames} mixed-rig frames, largest reach error ${worst.toFixed(5)} mm, start/stop replay 30/60 Hz identical.`);
// The render transaction leaves exact local and world transforms unchanged,
// retains geometry identity and original vertex buffers, and composes LIFO.
const scene=new T.Scene(),root=new T.Group(),joint=new T.Group(),geometry=new T.BoxGeometry(1,1,1),mesh=new T.Mesh(geometry),temp=geometry.clone();
root.add(joint);joint.add(mesh);scene.add(root);scene.updateMatrixWorld(true);
const before=geometry.attributes.position.array.slice(),trace=[];
scene.onBeforeRender=()=>trace.push('before');scene.onAfterRender=()=>trace.push('after');
const rec=actorMotion.track(root,[joint],[mesh],()=>{
 trace.push('draw');joint.position.y+=.2;mesh.geometry=temp;
});
const originalMatrix=joint.matrixWorld.elements.slice();
rec([0]);
for(let i=0;i<120;i++){
 scene.onBeforeRender();
 assert.equal(mesh.geometry,temp);assert.equal(joint.position.y,.2);
 scene.onAfterRender();
 assert.equal(mesh.geometry,geometry);assert.deepEqual(geometry.attributes.position.array,before);assert.deepEqual(joint.matrixWorld.elements,originalMatrix);
}
assert.deepEqual(trace.slice(0,3),['before','draw','after']);
// Another authored pose owns the joint: don't override it.
joint.position.x=1;scene.onBeforeRender();assert.equal(mesh.geometry,geometry);scene.onAfterRender();assert.equal(joint.position.x,1);
rec([0]);global.FloorRise={isActive:n=>n===root};scene.onBeforeRender();scene.onAfterRender();assert.equal(mesh.geometry,geometry);
delete global.FloorRise;
rec([0]);scene.onBeforeRender();rec.restore();assert.equal(mesh.geometry,geometry);scene.onAfterRender();
console.log('120 repeated visual transactions: exact original geometry, vertices and joint matrices restored; other authored pose/recovery guard and stack order checked.');
