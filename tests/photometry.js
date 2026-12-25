/* CPU transport invariants. Run node tests/photometry.js; the real Chromium camera
 * check is separate, because numerical shadow tests do not establish visual quality. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),w={};w.window=w;w.setTimeout=setTimeout;w.console={warn(){},log(){}};
vm.createContext(w);for(const file of ['three.min.js','photometry.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),w);
(async()=>{
 let notified;const api=w.createOfficePhotometry(w.THREE,()=>{if(notified){const fn=notified;notified=null;fn()}});
 const lamp=[10,3.04,10,.61,.03,.61,0xffffff,0,0,0],table=[10,1.10,10,2.4,.11,2.4,0xffffff,0,0,0];
 const owner=table.owner={kind:'Mesa',broken:false};
 const texture=api.volume({'cube:4':[lamp],'cube:0':[table]},0).irradiance.value;
 const at=(x,y,z,channel=0)=>texture.image.data[((Math.floor(y*9/3.12)*90+Math.floor(z*90/22.5))*138+Math.floor(x*138/35))*4+channel];
 const under=at(10,.2,10),above=at(10,1.6,10),clear=at(13,.2,10);
 assert(under<18&&above>240&&clear>240,'Desk must block its lamp, not shade the top or adjacent floor.');
 const refresh=async()=>{const p=new Promise(done=>notified=done);api.refresh();await p};
 owner.broken=true;await refresh();assert(at(10,.2,10)>240,'Do not leave a phantom baked shadow after destruction.');
 owner.broken=false;await refresh();assert.equal(at(10,.2,10),under,'Restoring the scene must restore the same world-space shadow.');
 assert.equal(texture.image.height,810);assert.equal(texture.image.width,138);
 console.log('PASS: desk occlusion, lit top, adjacent floor, disappearance and restoration', {under,above,clear});
})().catch(err=>{console.error(err);process.exitCode=1});
