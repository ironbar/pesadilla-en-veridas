const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..')),T=require(root+'/three.min.js');global.window=global;global.fetch=async p=>{const b=fs.readFileSync(root+'/'+p.split('?')[0]);return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}};
vm.runInThisContext(fs.readFileSync(root+'/fps-rig.js','utf8'));
(async()=>{const atlas=fpsViewAsset(T,await fpsAnatomyData,await fpsSettleData);const result=[];
for(const [si,p] of Object.values(atlas).entries()){
 const garment=fpsCuff(T,p),P=garment.attributes.position,N=garment.attributes.normal,X=garment.index.array;assert(garment===fpsCuff(T,p));assert(Array.from(P.array).every(Number.isFinite));const u=new T.Vector3().crossVectors(p.axis,Math.abs(p.axis.y)>.82?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),v=new T.Vector3().crossVectors(p.axis,u),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),L=p.wrist.distanceTo(p.elbow);
 const rows=P.count/49;let near=10,far=0;
 for(let j=0;j<rows;j++){a.fromBufferAttribute(P,j*49);b.fromBufferAttribute(P,j*49+48);assert(a.distanceTo(b)<1e-6);a.fromBufferAttribute(N,j*49);b.fromBufferAttribute(N,j*49+48);assert(a.distanceTo(b)<1e-6&&a.length()>.98);for(let k=0;k<48;k++){const t=garment.attributes.armLength.getX(j*49+k);near=Math.min(near,t);far=Math.max(far,t)}}
 const tris=[];for(let i=0;i<X.length;i+=3){const q=[X[i],X[i+1],X[i+2]].map(j=>new T.Vector3().fromBufferAttribute(P,j));const ts=q.map(v=>v.clone().sub(p.wrist).dot(p.axis)/L);tris.push([Math.min(...ts)-1e-6,Math.max(...ts)+1e-6,q]);}
 const skin=p.g.attributes.position,len=p.g.attributes.armLength,probes=[];let unique=new Set();
 for(let i=0;i<skin.count;i++){if(len.getX(i)>.255)continue;a.fromBufferAttribute(skin,i).sub(p.wrist);let t=a.dot(p.axis)/L;if(t<.224||t>.315)continue;
  const token=[a.x,a.y,a.z].join(':');if(unique.has(token))continue;unique.add(token);
  const mid=p.wrist.clone().addScaledVector(p.axis,t*L);b.fromBufferAttribute(skin,i).sub(mid);const rd=b.length(),ray=new T.Ray(mid,b.normalize());let outer=-Infinity;
  for(const [lo,hi,q] of tris){if(t<lo||t>hi)continue;const hit=ray.intersectTriangle(q[0],q[1],q[2],false,c);if(hit)outer=Math.max(outer,hit.distanceTo(mid))}
  if(!Number.isFinite(outer))throw Error('Missing sleeve at '+t);
  probes.push(outer-rd)
 }
 const lo=Math.min(...probes),outliers=probes.filter(d=>d<-.0002).length;
 result.push({sample:si+1,rows,vertices:P.count,triangles:X.length/3,nearest:near,proximal:far,skinOverlapVertices:probes.length,penetrationsMoreThan02mm:outliers,minimumClearanceMM:+(lo*1000).toFixed(3)});
}console.log(JSON.stringify(result,null,2));})();
