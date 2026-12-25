'use strict';
// Exercise the decorative remap, not the live game or its mechanics.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const office=fs.readFileSync(require('node:path').join(__dirname,'..','office.js'),'utf8');
const body=office.slice(office.indexOf('function makeDoorTravel('),office.indexOf('const fireDoorTravel='));
const makeDoorTravel=new Function(body+';return makeDoorTravel;')();
for(const [name,threshold] of [['fire',1.28/(Math.PI*.5)],['server',.83]]){
 for(const step of [1/6000,1/60,1/24,1/12]){
  const curve=makeDoorTravel(threshold),samples=[0];
  for(let q=step;q<1;q+=step)samples.push(curve(q));
  samples.push(curve(1));assert.equal(samples.at(-1),1);
  assert(samples.every((v,i)=>!i||v>=samples[i-1]));
  assert(samples[1]<step);
  for(let q=1-step;q>0;q-=step)curve(q);
  assert.equal(curve(0),0);
 }
 const curve=makeDoorTravel(threshold);
 let q=0,v=0;
 const set=(p,reduce=false)=>{
  const old=v; q=p;v=curve(q,reduce);
  assert(Number.isFinite(v)&&v>=0&&v<=1);
  assert.equal(Math.sign(v-threshold),Math.sign(q-threshold));
  if(!reduce&&q===threshold)assert.equal(v,q);
  return v-old
 };
 // Fine-grained reversal in mid-travel must retain the outgoing velocity,
 // then settle into closing. The position itself cannot jump at reversal.
 for(let i=1;i<=400;i++)set(i/1000);
 assert(set(.399)>0);
 for(let i=398;i>=380;i--)set(i/1000);
 const peak=v;for(let i=379;i>=200;i--)set(i/1000);
 assert(v<peak);
 // Repeated interrupted reversals, near endpoints and the exact boundary.
 let state=1234;for(let i=0;i<12000;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  set(Math.min(1,Math.max(0,q+(state/4294967296-.5)*.045)));
 }
 set(threshold);set(threshold+1e-5);set(threshold-1e-5);set(0);set(1);
 for(let i=0;i<=100;i++) {const p=i/100;set(p,true);assert.equal(v,p)}
 console.log('PASS',name,'monotone endpoints, softened launch, turn-around, bounded random reversals, exact clearance threshold and reduced-motion fallback');
}
