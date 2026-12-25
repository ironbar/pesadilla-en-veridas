'use strict';
// Numerical contract of the avatar-only rotational field. No props, player,
// camera, input, or gameplay are loaded by this test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),T=require(root+'/three.min.js'),js=fs.readFileSync(root+'/fps-rig.js','utf8');
const i=js.indexOf('function fpsArmArtTurn('),j=js.indexOf('window.makeFPSRig',i);assert(i>=0&&j>i);
const c={};vm.createContext(c);vm.runInContext(js.slice(i,j),c);
const turn=c.fpsArmArtTurn,axis=new T.Vector3(.2,.8,.55).normalize(),base=new T.Quaternion(),eps=1e-8;
const angle=q=>2*Math.acos(Math.min(1,Math.abs(q.w)));
const output=[];let maximum=0,monotone=true,maxStep=0,maxAcceleration=0,minQuaternionNorm=1;
for(let k=0;k<=4096;k++){
 const a=Math.PI*k/4096,src=base.clone().setFromAxisAngle(axis,a),out=turn(src.clone());
 assert(Number.isFinite(out.x+out.y+out.z+out.w));assert(Math.abs(out.length()-1)<eps);
 assert(angle(out)<=a+eps);minQuaternionNorm=Math.min(minQuaternionNorm,out.length());
 const anti=new T.Quaternion(-src.x,-src.y,-src.z,-src.w);assert(Math.abs(turn(anti).dot(out))>1-eps,'equivalent quaternion signs must yield same rotation');
 if(a>1e-4){const d=new T.Vector3(out.x,out.y,out.z).normalize();assert(Math.abs(d.dot(axis))>1-eps);}
 maximum=Math.max(maximum,angle(out));output.push(angle(out));
}
for(let k=1;k<output.length;k++){const step=output[k]-output[k-1];assert(step>=-eps&&step<=Math.PI/4096+eps);maxStep=Math.max(maxStep,step);if(k>1){maxAcceleration=Math.max(maxAcceleration,Math.abs(step-(output[k-1]-output[k-2])));}}
assert(output[0]<eps);assert(maximum>0&&maximum<Math.PI/2,'limit must be nonzero and restrained');assert(maxAcceleration<Math.PI/4096*.08,'saturation transition has an abrupt derivative');
console.log(JSON.stringify({ok:true,samples:output.length,normalizedQuaternions:true,monotone:true,identityPreserved:true,maxStepRad:maxStep,maxDiscreteSecondDifference:maxAcceleration}));
