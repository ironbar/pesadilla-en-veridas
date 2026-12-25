'use strict';
// A nonfunctional control on an everyday fabric wristband; all transforms
// are camera-local and authored on the neutral hand model, in metres.
window.makeOfficeTouchStage=function(T,{layout,right,left,skin,leftSpec,materials,bandData}){
 const frame={"lw":[-0.05,-0.076,-0.5],"lm":[[0.48795967149394537,0.8147242642440207,-0.31324069379242536],[0.852427964732878,-0.521995271187826,-0.029790968411772714],[0.18778158572363826,0.25247833592129676,0.9492063874382265]],"rw":[0.07074924134035579,-0.0849273494291522,-0.37568778220623056],"rm":[[-0.7489974338138157,0.20456894073827916,-0.6302018665677984],[-0.6178060770169125,-0.5593121961056103,0.5527074438511679],[-0.23941281365309486,0.8033190000073056,0.5453073343408933]],"control":[-0.02550541150240595,-0.00376569494,0.019180320652993646],"pad":[0.16019999980926514,0.030700000002980232,-0.025699999183416367]}, V=a=>new T.Vector3(...a), baseL=V(frame.lw),baseR=V(frame.rw);
 function setFrame(root,axes,mirror){const c=axes.map(V);if(mirror)c[1].negate();
  root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(...c));root.scale.y=mirror?-1:1;
 }
 setFrame(right,frame.rm,false);setFrame(left,frame.lm,true);layout.add(left,right);
 const strapRoot=makeWristLight75(T,leftSpec,bandData);left.add(strapRoot);
 const button=strapRoot.getObjectByName('Flashlight switch face').material;
 const seen=new Set();strapRoot.traverse(m=>{if(m.isMesh&&!seen.has(m.material)){seen.add(m.material);materials.push([m.material,.36]);}});
  const clear=V([0.015205773013727292, -0.008562951992252463, 0.03407488748366484]),away=V([0.030470420021118914, -0.01863531075731148, 0.04557674997486899]);
 return {update({camera,aspect,phase,reach,retire,on,arrive}){
  // Keep the entire joined composition in the portrait frame; never rescale
  // one hand separately from the other or from the control it contacts.
  const small=1-T.MathUtils.smoothstep(aspect,.48,1.04);
  const x=small*-.013,normalDepth=-.135*small;
  layout.position.set(x,-.027-(1-arrive)*.49,normalDepth);
  left.position.copy(baseL);right.position.copy(baseR).addScaledVector(clear,Math.max(0,1-reach-retire)).addScaledVector(away,retire);
  skin.morphTargetInfluences[0]=reach;skin.morphTargetInfluences[1]=retire;
  button.emissiveIntensity=on?.38:.05;
  layout.userData.touchProgress=phase;layout.userData.touchContact=reach>.985;
 }};
};
