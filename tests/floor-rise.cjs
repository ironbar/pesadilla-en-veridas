// Neutral figure posing only. No action, input, or gameplay simulation.
'use strict';const path=require('path'),assert=require('node:assert/strict');const w=path.resolve(__dirname,'..');global.window=global;global.THREE=require(path.join(w,'three.min.js'));window.fitPortraitBust=()=>null;window.makeFacePerformance=()=>()=>{};window.actorSurfaceMaps={dress(){}};window.actorHandArt={install(){}};window.shadePortraitNeck=()=>{};for(const mod of ['floor-rise.js','actor-motion.js','gonzalo.js','chef.js','ciego.js'])require(path.join(w,mod));const T=THREE,V=(...a)=>new T.Vector3(...a),pi=Math.PI,color={width:4,height:4},world=new T.Scene();
global.document={createElement:()=>({getContext:()=>({translate(){},scale(){},drawImage(){},getImageData(){return {data:new Uint8Array(64).fill(127)}}})})};for (const stem of ['full','rigidA','rigidB']){
const args=Array(180).fill(color),factory=stem==='full'?makeGonzalo:stem==='rigidA'?makeChef:makeCiego,actor=factory(args),{root}=actor;
world.add(root);
const h=actor.anatomy.find(a=>a.type==='head').node;
const spread=[];
for(const r of actor.anatomy){if(r.secondary||r.type!=='arm'&&r.type!=='leg')continue;const arm=r.type==='arm',side=r.side||(r.node.name.endsWith('derecha')?-1:1),j=actor.kitchen||actor.blind?r.node:r.node.parent,p=new T.Group();p.position.copy(j.position);p.position.x+=side*(arm?(actor.kitchen?182:165):99);j.parent.add(p);j.position.sub(p.position);p.add(j);spread.push({pivot:p,arm,side,angle:side*(arm?(side>0?.86:.54):(side>0?.12:.27))})}
const studio=FloorRise.make(T,actor,spread),pass=FloorRise.track(T,world,actor,spread);
function frame(u,tilt,ver,show=false){
 const v=1-u*u*(3-2*u),bend=Math.sin(pi*v)*.6,t=.7+u;
 root.rotation.set(0,0,0,'YXZ');root.position.set(0,0,0);
 actor.pose(t,0,0,0,0,3,0);pass.idle();actor.rest?.(v,bend);
 for(const d of spread)d.pivot.rotation.set(0,0,d.angle*v);
 root.rotation.set(tilt*v,0,0,'YXZ');const d=V(0,.9,0).applyQuaternion(root.quaternion);root.position.set(-d.x,.9*.99*Math.abs(Math.cos(tilt*v))+.18*v-d.y,-d.z);if(u===1)root.position.set(0,0,0);root.updateMatrixWorld(true);
 const snaps=()=>[...root.position.toArray(),...root.quaternion.toArray(),...actor.anatomy.filter(x=>x.type==='leg'||x.type==='arm').flatMap(x=>[...x.node.position.toArray(),...x.node.quaternion.toArray(),...x.distal?.quaternion?.toArray()||[],...x.surface?.geometry?.attributes?.position?.array?.slice(350,365)||[]])];
 const before=snaps(),applied=ver==='v71';if(applied){pass.queue({u,tilt,angle:0,x:0,y:0,z:0});assert(FloorRise.isActive(root));world.onBeforeRender()}

 const q=studio.read();q.hip=V(0,.861,0).applyQuaternion(root.quaternion).add(root.position).toArray();q.skull=h.localToWorld(V(0,80,0)).toArray();q.u=u;
 if(applied){world.onAfterRender();pass.queue(null);assert(!FloorRise.isActive(root))}const after=snaps();q.restoreError=Math.max(...before.map((v,i)=>Math.abs(v-after[i])));return q;
}


const hypotXZ=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);let cases=0;
for(const tilt of [-1.4,1.4]){
 const atRate=hz=>Array.from({length:hz+1},(_,i)=>frame(i/hz,tilt,'v71'));
 const fine=atRate(60),coarse=atRate(30);
 for(const q of fine.concat(coarse)){
  assert(Number.isFinite(q.palm[1])&&q.restoreError<1e-10,'draw must restore node transforms and mesh buffers');
  if(q.u>=.29&&q.u<=.4){assert(q.palm[1]>=-.001&&q.palm[1]<.03,'supported palm above floor');assert(hypotXZ(q.palm,fine[20].palm)<.03,'support palm slipped')}
  if(q.u>=.60){assert(q.soles[1][1]>=-.003&&q.soles[1][1]<.03,'lead sole contact');assert(hypotXZ(q.feet[1],fine[60].feet[1])<.03,'lead foot slipped')}
 }
 for(let i=0;i<coarse.length;i++){assert(Math.hypot(...fine[2*i].palm.map((v,j)=>v-coarse[i].palm[j]))<1e-9,'presentation must not depend on frame rate')}
 const last=fine[60];assert(Math.hypot(...last.hip.map((v,i)=>v-[0,.861,0][i]))<1e-8,'must hand off to exact idle root');
 assert(Math.hypot(...last.skull.map((v,i)=>v-fine[59].skull[i]))<.025,'head jumped at handoff');cases+=92;
}
world.remove(root);console.log(stem+': '+cases+' pure pose samples passed, both starting orientations, 30 and 60 Hz')
}
