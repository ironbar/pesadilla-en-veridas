'use strict';
// Neutral locomotion animation in each model's millimetre coordinate space.
// This is a local pose generator: it never changes the scene root, navigation,
// movement speed, phase clock, collision volume, or input/timing.
window.actorMotion=(()=>{
 const pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),
       mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=cl(t);return t*t*(3-2*t)},
       mod=x=>((x%1)+1)%1;
 // Motion-study reference (not sampled/copied data): Open Motion Project,
 // Ohio State ACCAD, Female1_B03_Walk1.bvh: heel contact, single support,
 // heel lift, toe-off and flexed swing; https://accad.osu.edu/research/motion-lab/mocap-system-and-data
 const styles={
  gonzalo:[1,1,1],maria:[.92,1.08,.94],strong:[.98,.86,1.13],
  jeque:[.96,.97,.94],manitas:[.99,.89,.98],paco:[1.0,.95,1.03],
  eduardo:[1.01,1.05,.95],esteban:[1,.92,1.02],victor:[.99,.95,1.08],
  blind:[.93,.77,.81],chef:[.94,.76,1.15]
 };
 // Cubic Hermite with slopes expressed as displacement over the interval.
 function hermite(a,b,da,db,u){
  const u2=u*u,u3=u2*u;
  return (2*u3-3*u2+1)*a+(u3-2*u2+u)*da+(-2*u3+3*u2)*b+(u3-u2)*db;
 }
 function step(p,move,run,scale,style){
  p=mod(p);const weight=smooth(move),stance=mix(.56,.43,run),travel=move*mix(1160,1880,run)/scale;
  const a=travel*stance*.5,flight=1-stance;
  let z,lift=0,pitch;
  if(p<=stance){
   const u=p/stance;
   z=a-travel*p; // plantar support travels at the supplied cycle's nominal pace.
   pitch=-.24*(1-smooth(u/.20)) + mix(.54,.65,run)*smooth((u-.71)/.29);
  }else{
   const u=(p-stance)/flight;
   // Swing starts/ends at stance velocity; the smooth roll prevents a reset
   // of the leg along the forward axis when phase wraps.
   z=hermite(-a,a,-travel*flight,-travel*flight,u);
   const v=Math.sin(pi*u);
   lift=mix(105,195,run)*style[1]*v*v;
   pitch=mix(mix(.54,.65,run),-.24,smooth(u/.79))+.18*sin(pi*u)**2;
  }
  return {z,lift:lift*weight,pitch:pitch*weight*style[0]};
 }
 // Evaluate support from the real shoe geometry. Cache the lower envelope
 // of every sole in the shoe's local coordinate space (including toe and
 // heel points); a small lookup table replaces per-frame vertex traversal.
 const soleCache=new Map();
 function sole(T,foot,key){
  if(key&&soleCache.has(key))return soleCache.get(key);
  foot.updateMatrixWorld(true);
  const inverse=foot.matrixWorld.clone().invert(),q=new T.Vector3(),m=new T.Matrix4(),pts=[];
  const yaw=foot.rotation.y,cy=cos(yaw),sy=sin(yaw);
  foot.traverse(o=>{
   if(!o.isMesh||!o.geometry?.attributes.position)return;
   const P=o.geometry.attributes.position;m.multiplyMatrices(inverse,o.matrixWorld);
   for(let j=0;j<P.count;j++){
    q.fromBufferAttribute(P,j).applyMatrix4(m);
    if(q.y<40)pts.push([q.y,cy*q.z-sy*q.x]);
   }
  });
  const start=-.9,end=.95,segments=148,curve=[];
  for(let i=0;i<=segments;i++){
   const a=mix(start,end,i/segments),c=cos(a),s=sin(a);
   let h=Infinity;for(const [y,z] of pts)h=Math.min(h,c*y-s*z);
   curve.push(Number.isFinite(h)?h:0);
  }
  const sample=pitch=>{
   const f=cl((pitch-start)/(end-start)) * segments,i=Math.min(segments-1,Math.floor(f));
   return mix(curve[i],curve[i+1],f-i);
  };
  if(key)soleCache.set(key,sample);
  return sample;
 }
 function solve(L1,L2,dy,z,upperZ=0,lowerZ=0){
  // The actual knee landmark is slightly anterior to the hip in the office
  // meshes. Solve both links with their offsets, not a straight stick.
  const a=Math.hypot(L1,upperZ),b=Math.hypot(L2,lowerZ);
  const d=cl(Math.hypot(dy,z),Math.abs(a-b)+1,a+b-.03);
  const hip=-Math.atan2(z,dy);
  // Positive flexion rotates the shank back; the thigh points forward.
  const bend=Math.acos(cl((a*a+b*b-d*d)/(2*a*b),-1,1));
  const knee=pi-bend;
  const upper=hip-Math.acos(cl((a*a+d*d-b*b)/(2*a*d),-1,1));
  const o1=Math.atan2(upperZ,L1),o2=Math.atan2(lowerZ,L2);
  return {hip:upper+o1,knee:knee+o2-o1};
 }
 function gait(t,phase,move,run,scale,id,legs){
  move=cl(move);run=cl(run);
  const style=styles[id]||styles.gonzalo,p=mod(phase/tau),w=smooth(move);
  const steps=legs.map((l,i)=>{
    const s=step(p+i*.5,move,run,scale,style);
    s.y=s.lift-l.sole(s.pitch);
    return s;
  });
  const relax=-2+1.4*sin(t*1.72+.7)*(1-w),bounce=move*(4-12*cos(phase*2)-14*run),margin=mix(.7,10,w),softness=mix(.8,16,w);
  let y=relax+bounce; // pelvis only; an IK reach check below sets an upper limit.
  legs.forEach((l,i)=>{
   const s=steps[i],reach=Math.hypot(l.L1,l.upperZ||0)+Math.hypot(l.L2,l.lowerZ||0)-margin;
   const cap=s.y+Math.sqrt(Math.max(100,reach*reach-s.z*s.z))-l.height;
   y=Math.min(y,cap)-softness*Math.log1p(Math.exp(-Math.abs(y-cap)/softness));
  });
  const sway=-15*style[2]*sin(phase)*w + (1-w)*7*sin(t*.79+.5);
  return {y,x:sway,torsoPitch:.014*sin(t*1.72+.7)*(1-w)+.018*sin(phase*2)*w,
   torsoRoll:.019*sin(phase)*w+.010*sin(t*.79+.5)*(1-w),
   legs:legs.map((l,i)=>{
    const s=steps[i],k=solve(l.L1,l.L2,l.height+y-s.y,s.z,l.upperZ||0,l.lowerZ||0);
    return {...k,foot:s.pitch-k.hip-k.knee,pitch:s.pitch,targetY:s.y,targetZ:s.z};
   })
  };
 }
 // The neutral animation uses a scratch render mesh. The live mesh and
 // its original geometry/attributes are never edited by the art pass.
 function hingeMesh(mesh,kneeY,kneeZ=0,band=135){
  const pos=mesh.geometry.attributes.position.array.slice(),norm=mesh.geometry.attributes.normal.array.slice();
  let work=null;
  const source=mesh.geometry;
  source.addEventListener('dispose',()=>{work?.dispose();work=null});
  return b=>{
   work||=source.clone();
   const P=work.attributes.position,N=work.attributes.normal,C=cos(b),S=sin(b);
   for(let j=0;j<pos.length;j+=3){
    const Y=pos[j+1]-kneeY,Z=pos[j+2]-kneeZ,k=cl(.5-Y/band);
    P.array[j+1]=pos[j+1]+k*((C-1)*Y-S*Z);
    P.array[j+2]=pos[j+2]+k*(S*Y+(C-1)*Z);
    N.array[j+1]=norm[j+1]+k*((C-1)*norm[j+1]-S*norm[j+2]);
    N.array[j+2]=norm[j+2]+k*(S*norm[j+1]+(C-1)*norm[j+2]);
   }
   P.needsUpdate=N.needsUpdate=true;work.computeBoundingSphere();mesh.geometry=work;
  };
 }
 function hingedLeg(T,group,foot){
  const turn=group.parent,lower=foot.parent,mesh=group.children.find(c=>c.isMesh);
  const renderBend=hingeMesh(mesh,482,14);
  return {height:861,L1:379,L2:482,upperZ:14,lowerZ:-14,sole:sole(T,foot,'office:'+foot.rotation.y),
   nodes:[turn,lower,foot],meshes:[mesh],apply(k){
    turn.rotation.x=k.hip;lower.rotation.x=k.knee;foot.rotation.x=k.foot;renderBend(k.knee);
   }};
 }
 // Older rigs retain their exact original topology during logic and
 // rendering; a translated distal transform is equivalent to a knee
 // pivot during rendering, without inserting any nodes into the rig.
 function legacyLeg(T,root,node,ankle,height,kneeY,side,distal=null){
  const localY=kneeY-height,mesh=!distal?node.children.find(c=>c.isMesh):null;
  const renderBend=mesh?hingeMesh(mesh,kneeY,0,145):null;
  return {height,L1:height-kneeY,L2:kneeY,sole:sole(T,ankle),nodes:[node,ankle,...(distal?[distal]:[])],meshes:mesh?[mesh]:[],
   apply(k,gait){
    node.position.y=(node.parent===root?height:0)+gait.y;node.position.x+=gait.x;
    node.rotation.x=k.hip;const C=cos(k.knee),S=sin(k.knee);
    if(distal){
     distal.position.y+=localY*(1-C);distal.position.z-=localY*S;distal.rotation.x=k.knee;
     ankle.rotation.x=k.foot;
    }else{
     const dy=ankle.position.y-localY,dz=ankle.position.z;
     ankle.position.y=localY+dy*C-dz*S;ankle.position.z=dy*S+dz*C;
     ankle.rotation.x=k.foot+k.knee;renderBend(k.knee);
    }
   }};
 }
 // Rendering-only transactions. A later scene pose may already own the
 // body; if any recorded joint has been altered after the normal pose,
 // leave that authored pose untouched. Before/after scene hooks compose
 // in reverse order when another visual pass is installed.
 const scopes=new WeakMap(),hubs=new WeakMap();
 function sceneOf(root){let n=root;while(n&&!n.isScene)n=n.parent;return n}
 function track(root,nodes,meshes,apply){
  const joints=[...new Set(nodes)].map(n=>({n,p:n.position.clone(),q:n.quaternion.clone(),e:n.rotation.clone(),s:n.scale.clone(),parent:n.parent}));
  const surfaces=[...new Set(meshes)].map(mesh=>({mesh,geo:mesh.geometry}));
  let sample=null,lastScene=null,engaged=false;
  const restore=()=>{
   if(!engaged)return;
   for(const v of surfaces)v.mesh.geometry=v.geo;
   for(const v of joints){v.n.position.copy(v.p);v.n.scale.copy(v.s);if(!v.n.rotation.equals(v.e))v.n.rotation.copy(v.e);if(!v.n.quaternion.equals(v.q))v.n.quaternion.copy(v.q)}
   root.updateMatrixWorld(true);engaged=false;
  };
  function visible(){let n=root;while(n){if(!n.visible)return false;n=n.parent}return true}
  function paint(){
   if(engaged||!sample||window.FloorRise?.isActive?.(root)||!visible()||Math.abs(root.rotation.x)>.05||Math.abs(root.rotation.z)>.05)return null;
   // Do not replace externally authored presentation poses.
   if(joints.some(v=>v.n.parent!==v.parent||!v.n.position.equals(v.p)||!v.n.quaternion.equals(v.q)||!v.n.scale.equals(v.s))||surfaces.some(v=>v.mesh.geometry!==v.geo))return null;
   engaged=true;try{apply(...sample);root.updateMatrixWorld(true);return restore}catch(e){restore();throw e}
  }
  const scope={root,paint,restore};scopes.set(root,scope);
  function record(frame){
   restore();sample=frame;
   if(!frame)return;
   for(const v of joints){v.p.copy(v.n.position);v.q.copy(v.n.quaternion);v.s.copy(v.n.scale);v.parent=v.n.parent;v.e.copy(v.n.rotation)}
   for(const v of surfaces)v.geo=v.mesh.geometry;
   const scene=sceneOf(root);if(!scene)return;
   if(lastScene&&scene!==lastScene)hubs.get(lastScene)?.active.delete(scope);
   lastScene=scene;
   let hub=hubs.get(scene);
   if(!hub){
    hub={active:new Set(),applied:[]};hubs.set(scene,hub);
    const before=scene.onBeforeRender,after=scene.onAfterRender;
    scene.onBeforeRender=function(...a){
     for(let i=hub.applied.length-1;i>=0;i--)hub.applied[i]();
     hub.applied.length=0;before?.apply(this,a);
     try{
      for(const scope of hub.active){
       if(sceneOf(scope.root)!==scene){hub.active.delete(scope);continue}
       const undo=scope.paint();if(undo)hub.applied.push(undo);
      }
     }catch(e){
      for(let i=hub.applied.length-1;i>=0;i--)hub.applied[i]();
      hub.applied.length=0;throw e;
     }
    };
    scene.onAfterRender=function(...a){
     for(let i=hub.applied.length-1;i>=0;i--)hub.applied[i]();
     hub.applied.length=0;after?.apply(this,a);
    };
   }
   hub.active.add(scope);
  }
  record.restore=restore;
  return record;
 }
 // Used for neutral offline art diagnostics without duplicating pose logic.
 function withVisual(root,fn){const done=scopes.get(root)?.paint();try{return fn()}finally{done?.()}}
 return {gait,sole,hingedLeg,legacyLeg,track,withVisual};
})();
