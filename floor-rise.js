'use strict';
// Ground-to-stand presentation only. The authoritative scene is restored after every world
// draw (including auxiliary camera passes). No change to navigation, clocks or picking.
window.FloorRise=(()=>{
 const binds=new WeakMap(),hubs=new WeakMap(),recovering=new WeakSet(),clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)},range=(v,a,b)=>ease((v-a)/(b-a));
 // Spine, hip and knee are authored as separate tracks, not as a rotation of the entire figure.
 // Each row: time, pelvis pitch, spine pitch, roll, lead thigh/knee, other thigh/knee,
 // free shoulder/elbow, other shoulder/elbow. Angles in radians, positive knee flexion.
 const back=[
 [0,-1.49,.02,0,-.17,.77,-.06,.16,.22,-.03,.22,.66],
 [.15,-1.41,.2,-.13,-.82,1.25,-.53,.39,-.39,-.45,.31,-.36],
 [.30,-1.12,.68,-.23,-1.25,1.70,-.83,.56,.72,-.78,-.60,-.81],
 [.46,-.59,.88,-.16,-1.76,2.03,-1.69,2.25,.66,-.42,-.57,-1.03],
 [.61,.08,.61,-.085,-1.45,2.05,-1.63,2.43,-.49,-.82,-.50,-.84],
 [.75,.16,.32,.045,-1.08,1.63,-1.14,1.89,-.62,-.69,-.38,-.55],
 [.91,.035,.068,.015,-.27,.46,-.33,.59,-.22,-.23,-.10,-.18],
 [1,0,0,0,0,0,0,0,0,0,0,0]];
 const front=[
 [0,1.49,.02,0,-.17,.77,-.06,.16,.22,-.03,.22,.66],
 [.14,1.39,-.13,.05,-.36,.98,-.25,.78,-1.73,-.60,-1.55,-.77],
 [.29,1.18,-.10,.075,-.95,1.82,-.52,1.44,-1.45,-.52,-1.35,-.65],
 [.44,.83,.33,.09,-1.72,2.14,-1.05,2.05,-1.18,-.50,-1.24,-.63],
 [.59,.37,.46,.08,-1.86,2.19,-1.39,2.35,-.97,-.66,-.75,-.72],
 [.73,.22,.19,-.04,-1.30,1.77,-1.31,1.96,-.64,-.71,-.53,-.53],
 [.91,.03,.07,-.01,-.30,.51,-.39,.66,-.21,-.24,-.13,-.19],
 [1,0,0,0,0,0,0,0,0,0,0,0]];
 function sample(u,sign){
  const a=sign<0?back:front;
  let j=0;while(j<a.length-2&&a[j+1][0]<u)j++;
  const l=a[j],r=a[j+1],m=a[Math.max(0,j-1)],n=a[Math.min(a.length-1,j+2)],h=r[0]-l[0],x=clamp((u-l[0])/h),x2=x*x,x3=x2*x;
  // Tangents zero at local extrema: continuously moving transitions, no angle overshoot.
  const tan=(a,b)=>a*b<=0?0:2*a*b/(a+b);
  return l.slice(1).map((v,i)=>{const k=i+1,d=(r[k]-v)/h,dl=j===0?0:tan((v-m[k])/(l[0]-m[0]),d),dr=j===a.length-2?0:tan(d,(n[k]-r[k])/(n[0]-r[0]));
   return (2*x3-3*x2+1)*v+(x3-2*x2+x)*h*dl+(3*x2-2*x3)*r[k]+(x3-x2)*h*dr})
 }
 function make(T,actor,spread){
  const {root}=actor,vec=(...a)=>new T.Vector3(...a),tx=new T.Quaternion(),axis=vec(1,0,0),sourceNodes=new Set([root,...spread.map(s=>s.pivot)]),geos=[],rigidGeos=[];
  const hips=root.getObjectByName('Cadera'),spine=root.getObjectByName('Columna'),head=actor.anatomy.find(x=>x.type==='head')?.node;
  if(spine)sourceNodes.add(spine);if(head)sourceNodes.add(head);
  const isFull=!!spine&&!!hips,bodyRoots=isFull?[]:root.children.filter(o=>!spread.some(s=>!s.arm&&s.pivot===o));
  for(const n of bodyRoots)sourceNodes.add(n);
  const sides=[-1,1].map(s=>{
   const armDesc=actor.anatomy.find(a=>!a.secondary&&a.type==='arm'&&a.side===s)
    ||actor.anatomy.find(a=>!a.secondary&&a.type==='arm'&&((a.node.name.endsWith('derecho')||a.node.name.endsWith('derecha'))?-1:1)===s);
   const legDesc=actor.anatomy.find(a=>a.type==='leg'&&a.side===s)
    ||actor.anatomy.find(a=>a.type==='leg'&&(a.node.name.endsWith('derecha')?-1:1)===s);
   if(!armDesc||!legDesc)return null;
   const la=binds.get(legDesc.node),ar=binds.get(armDesc.node),leg=la?.turn||legDesc.node,arm=ar?.turn||armDesc.node;
   const first=legDesc.distal,shoe=first?.name?.startsWith('Zapato')||first?.name==='Sandalia'?first:first?.getObjectByName('Sandalia')||first?.children?.find(o=>o.name?.startsWith('Zapato'))||first;
   const elbow=ar?.lower||armDesc.node.getObjectByName('Antebrazo'),wrist=armDesc.node.getObjectByName('Mano')||elbow?.getObjectByName('Mano')||armDesc.distal;
   const ad=spread.find(d=>d.arm&&d.side===s),ld=spread.find(d=>!d.arm&&d.side===s);
   const nodes=[leg,arm,la?.lower,elbow,shoe,wrist,first].filter(Boolean);for(const n of nodes)sourceNodes.add(n);
   for(const bind of [la,ar])if(bind)geos.push({bind,workP:null,workN:null});
   // The two simpler visual rigs have a rigid shin/shoe attachment. Bend that attachment
   // around the knee and, for the one-piece trouser surface, blend only below the joint.
   const kneeY=(actor.kitchen?480:553)-(actor.kitchen?908:886),kneeZ=8;
   if(!la&&actor.kitchen&&legDesc.surface){const mesh=legDesc.surface,G=mesh.geometry;rigidGeos.push({mesh,G,work:null,k:kneeY-mesh.position.y,z:kneeZ-mesh.position.z,s})}
   const footRef=vec();root.updateMatrixWorld(true);
   const fWorld=shoe.localToWorld(vec(0,1,35));root.worldToLocal(fWorld);footRef.copy(fWorld);
   return {s,leg,arm,la,ar,shoe,wrist,elbow,first,ld,ad,kneeY,kneeZ,footRef,legDesc,armDesc};
  });
  if(sides.some(s=>!s))return null;
  const nodes=[...sourceNodes].map(n=>({n,p:vec(),q:new T.Quaternion()}));
  let idle=null,engaged=false;
  function snap(){return {sp:spine?.rotation.x||0,hx:head?.rotation.x||0,hz:head?.rotation.z||0,s:sides.map(r=>[r.leg.rotation.x,r.la?.lower.rotation.x||0,r.shoe.rotation.x,r.arm.rotation.x,r.elbow?.rotation.x||0,r.wrist?.rotation.x||0])}}
  function captureIdle(){idle=snap()}
  function restore(){
   if(!engaged)return;engaged=false;
   for(const {n,p,q} of nodes){n.position.copy(p);n.quaternion.copy(q)}
   for(const g of geos){const {P,N,geo}=g.bind;P.array=g.origP;N.array=g.origN;geo.boundingSphere=g.origSphere;P.needsUpdate=N.needsUpdate=true}
   for(const g of rigidGeos)g.mesh.geometry=g.G;root.updateMatrixWorld(true);
  }
  function spinAbout(n,y,z,a){tx.setFromAxisAngle(axis,a);n.position.y-=y;n.position.z-=z;n.position.applyQuaternion(tx);n.position.y+=y;n.position.z+=z;n.quaternion.premultiply(tx)}
  const point=(n,x,y,z)=>n.localToWorld(vec(x,y,z));
  const sole=(r)=>{const points=[[-36,2,-65],[36,2,-65],[0,2,47],[0,8,157]].map(([x,y,z])=>point(r.shoe,x,y,z));return points.reduce((a,b)=>a.y<b.y?a:b)};
  const handPoint=r=>point(r.wrist,0,-45,10);
  const kneePoint=r=>r.la?point(r.la.lower,r.s*106,-38,22):point(r.leg,r.s*108,r.kneeY-38,r.kneeZ+18);
  const ankle=r=>point(r.shoe,0,1,35);
  function paint(f){
   const {u,tilt,angle,x,y,z}=f;if(!idle||!root.visible||u<=0)return false;
   engaged=true;for(const b of nodes){b.p.copy(b.n.position);b.q.copy(b.n.quaternion)}
   for(const g of geos){const {P,N,geo}=g.bind;g.origP=P.array;g.origN=N.array;g.origSphere=geo.boundingSphere;
    if(!g.workP){g.workP=g.origP.slice();g.workN=g.origN.slice();g.sphere=geo.boundingSphere?.clone()||new T.Sphere()}
    P.array=g.workP;N.array=g.workN;geo.boundingSphere=g.sphere;
   }
   const k=sample(u,tilt),w=range(u,.008,.23),tail=range(u,.74,1),base=snap(),sgn=tilt<0?-1:1;
   const blend=(a,d,i)=>lerp(a,lerp(d,i,tail),w);
   const brace=range(u,.085,.245)*(1-range(u,.415,.66));
   if(sgn<0){k[3]-=.22*brace;k[5]-=.25*brace;k[1]-=.23*brace}else{k[1]+=.21*brace}
   const startRot=root.rotation.x;
   const pitch=lerp(startRot,k[0]+(tilt-sgn*1.49)*(1-range(u,0,.43)),w);
   root.rotation.set(pitch,angle,lerp(root.rotation.z,k[2],w),'YXZ');
   if(spine){spine.rotation.x=blend(base.sp,k[1],idle.sp);spine.rotation.z+=(k[2]*-.26-.63*brace)*w}
   else for(const n of bodyRoots){spinAbout(n,940,0,k[1]*w*(1-tail));
    const q=tx.setFromAxisAngle(vec(0,0,1),-.64*brace*w);n.position.y-=940;n.position.applyQuaternion(q);n.position.y+=940;n.quaternion.premultiply(q)
   }
   if(head){head.rotation.x=blend(base.hx,-.32*k[1]-.12*Math.sin(Math.PI*u),idle.hx);head.rotation.z=blend(base.hz,-.24*k[2],idle.hz)}
   for(const [i,r] of sides.entries()){
    const b=base.s[i],e=idle.s[i],lead=i===1,j=lead?3:5,a=blend(b[0],k[j],e[0]),bent=blend(b[1],k[j+1],e[1]);
    if(r.la)r.la.animate(a,bent);
    else{r.leg.rotation.x=a;spinAbout(r.first,r.kneeY,r.kneeZ,bent)}
    const fPitch=-pitch-k[j]-k[j+1],flat=range(u,.24,.55);
    if(r.la)r.shoe.rotation.x=blend(b[2],lerp(-k[j+1]*.46,fPitch,flat),e[2]);
    else{const relative=blend(0,lerp(-k[j+1]*.46,fPitch,flat),0);r.shoe.rotateX(relative)}
    if(r.ad)r.ad.pivot.rotation.z=blend(r.ad.pivot.rotation.z,r.s*(lead?.11:.19)*(1-.55*tail),0);
    if(r.ld)r.ld.pivot.rotation.z=blend(r.ld.pivot.rotation.z,r.s*(lead?.095:.15)*(1-.7*tail),0);
    const j2=lead?7:9; r.arm.rotation.x=blend(b[3],k[j2],e[3]);if(r.elbow)r.elbow.rotation.x=blend(b[4],k[j2+1],e[4]);
    if(r.wrist!==r.elbow)r.wrist.rotation.x=blend(b[5],lead?.14:-.1,e[5]);
    for(const g of rigidGeos)if(g.s===r.s){if(!g.work)g.work=g.G.clone();const P=g.work.attributes.position,N=g.work.attributes.normal,src=g.G.attributes.position,ns=g.G.attributes.normal,C=Math.cos(bent),S=Math.sin(bent);
     for(let i=0;i<P.count;i++){const Y=src.getY(i)-g.k,Z=src.getZ(i)-g.z,t=clamp(.5-Y/120);
      P.setXYZ(i,src.getX(i),src.getY(i)+t*((C-1)*Y-S*Z),src.getZ(i)+t*(S*Y+(C-1)*Z));
      N.setXYZ(i,ns.getX(i),ns.getY(i)+t*((C-1)*ns.getY(i)-S*ns.getZ(i)),ns.getZ(i)+t*(S*ns.getY(i)+(C-1)*ns.getZ(i)))}
     P.needsUpdate=N.needsUpdate=true;g.work.computeBoundingSphere();g.mesh.geometry=g.work}
   }
   // Establish the lead foot in its final footprint before the vertical extension.
   // Orientation and scale are applied to the resting footprint, including actor variants.
   const lead=sides[1],home=lead.footRef.clone().multiply(root.scale).applyAxisAngle(vec(0,1,0),angle).add(vec(x,y,z));
   const plant=range(u,.31,.575),foot=ankle(lead);
   root.position.x+=(home.x-foot.x)*plant;root.position.z+=(home.z-foot.z)*plant;
   let low=Math.min(...sides.map(r=>sole(r).y),...sides.map(r=>kneePoint(r).y));
   const contact=range(u,.045,.23);
   root.position.y+=(y+.001-low)*contact;
   // Solve the free support hand in the sagittal plane, without touching props or input.
   // Two independent bending axes allow the wrist to hold a support while the chest lifts.
   const palmW=w*(1-range(u,.48,.72));
   if(palmW>0){
    const r=lead,toZ=p=>p.x*Math.sin(angle)+p.z*Math.cos(angle),origA=r.arm.rotation.x,origB=r.elbow?.rotation.x||0;
    r.arm.rotation.x=0;if(r.elbow)r.elbow.rotation.x=0;
    const end=r.arm.worldToLocal(handPoint(r)),base=point(r.arm,end.x,0,0),Y=point(r.arm,end.x,1,0).sub(base),Z=point(r.arm,end.x,0,1).sub(base);
    // Exact sagittal IK in this particular arm's basis. Accommodates its authored
    // rolled shoulder, actual bone lengths and pre-bent sleeve; no frame history.
    const ey=y+.009-base.y,ez=(sgn<0?lerp(.38,-.16,range(u,.18,.51)):.12),D=Y.y*toZ(Z)-Z.y*toZ(Y);
    const gy=(ey*toZ(Z)-ez*Z.y)/D,gz=(ez*Y.y-ey*toZ(Y))/D,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
    const clampA=a=>Math.max(-2.95,Math.min(2.42,wrap(a))),clampB=b=>Math.max(-2.48,Math.min(.22,wrap(b)));
    let best=Infinity,aa=origA,bb=origB;
    const consider=(a,b)=>{r.arm.rotation.x=clampA(a);if(r.elbow)r.elbow.rotation.x=clampB(b);
     const pt=handPoint(r),de=pt.y-y-.009,ds=toZ(pt)-toZ(base)-ez;
     const score=4*de*de+ds*ds+.00006*((r.arm.rotation.x-origA)**2+((r.elbow?.rotation.x||0)-origB)**2);
     if(score<best){best=score;aa=r.arm.rotation.x;bb=r.elbow?.rotation.x||0}};
    if(r.elbow){
     const el=r.arm.worldToLocal(point(r.elbow,0,0,0)),ay=el.y,az=el.z,by=end.y-el.y,bz=end.z-el.z;
     const A=Math.hypot(ay,az),B=Math.hypot(by,bz),baseDelta=Math.atan2(bz,by)-Math.atan2(az,ay);
     const delta=Math.acos(Math.max(-1,Math.min(1,(gy*gy+gz*gz-A*A-B*B)/(2*A*B))));
     {const b=clampB(-delta-baseDelta),cy=ay+by*Math.cos(b)-bz*Math.sin(b),cz=az+by*Math.sin(b)+bz*Math.cos(b);
      consider(Math.atan2(gz,gy)-Math.atan2(cz,cy),b)}
    }else{
     // One-segment sleeve: solve the two real candidate angles for the support height.
     const c=Y.y*end.y+Z.y*end.z,d=-Y.y*end.z+Z.y*end.y,v=Math.acos(Math.max(-1,Math.min(1,ey/Math.hypot(c,d))));
     // Choose a consistent side of the reach circle. Switching branches as the
     // shoulder crosses above the palm would sweep the hand across the floor in one frame.
     const cands=[-1,1].map(s=>{const a=clampA(Math.atan2(d,c)+s*v);r.arm.rotation.x=a;return [a,toZ(handPoint(r))]});
     consider((sgn<0?cands.sort((a,b)=>a[1]-b[1]):cands.sort((a,b)=>b[1]-a[1]))[0][0],0);
    }
    r.arm.rotation.x=aa;if(r.elbow)r.elbow.rotation.x=bb;
    r.arm.rotation.x=lerp(origA,r.arm.rotation.x,palmW);if(r.elbow)r.elbow.rotation.x=lerp(origB,r.elbow.rotation.x,palmW)
   }
   for(const r of sides)if(r.ar)r.ar.animate(r.arm.rotation.x,r.elbow.rotation.x);
   const palm=handPoint(lead);if(palm.y<y)root.position.y+=y-palm.y;
   // While the legs gather, transfer horizontal support from the palm to the foot.
   // Their pin windows don't compete: the hand releases before the ankle is locked.
   const hold=range(u,.11,.27)*(1-range(u,.405,.575));
   if(hold>0){const pin=vec(.40,0,sgn<0?-.22:.43).multiplyScalar(root.scale.y*1000)
    .applyAxisAngle(vec(0,1,0),angle).add(vec(x,y,z));
    root.position.x+=(pin.x-palm.x)*hold;root.position.z+=(pin.z-palm.z)*hold
   }
   root.position.lerp(vec(x,y,z),range(u,.96,1));
   root.updateMatrixWorld(true);return true
  }
  return {paint,restore,captureIdle,read:()=>({palm:handPoint(sides[1]).toArray(),soles:sides.map(r=>sole(r).toArray()),feet:sides.map(r=>ankle(r).toArray()),knees:sides.map(r=>kneePoint(r).toArray())})}
 }
 function track(T,scene,actor,spread){
  let channel=null,sample=null;const ensure=()=>channel||(channel=make(T,actor,spread));
  let hub=hubs.get(scene);
  if(!hub){hub={active:new Set(),applied:[]};hubs.set(scene,hub);const before=scene.onBeforeRender,after=scene.onAfterRender;
   scene.onBeforeRender=function(...a){before?.apply(this,a);for(const fn of hub.active){const c=fn();if(c)hub.applied.push(c)}};
   scene.onAfterRender=function(...a){for(let i=hub.applied.length-1;i>=0;i--)hub.applied[i].restore();hub.applied.length=0;after?.apply(this,a)}
  }
  const go=()=>{const c=channel;if(!sample||!c)return null;
   try{return c.paint(sample)?c:null}catch(e){c.restore();hub.active.delete(go);recovering.delete(actor.root);throw e}
  };
  // Capture bind coordinates while the rig is still in its original neutral stance.
  // Scratch vertex arrays are allocated only for an actor actually shown in the clip.
  ensure();
  return {idle(){channel?.captureIdle()},queue(frame){sample=frame;if(frame){hub.active.add(go);recovering.add(actor.root)}else{hub.active.delete(go);recovering.delete(actor.root)}}}
 }
 return {bind:(node,meta)=>binds.set(node,meta),isActive:root=>recovering.has(root),track,make,sample};
})();
