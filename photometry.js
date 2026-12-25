'use strict';
// Low-frequency diffuse transport is evaluated from the actual lights and furniture in bake(),
// in world space. Unlike a screen-space shadow, it stays put when the camera moves.
window.createOfficePhotometry=function(T,wake){
 const W=138,H=90,S=9,cx=35/W,cz=22.5/H,cy=3.12/S;
 const textures=new Map(),volumes=[],probeVolumes=new Map(),loader=new T.TextureLoader();
 const rgba=(r,g,b,a)=>{const t=new T.DataTexture(new Uint8Array([r,g,b,a]),1,1);t.needsUpdate=true;return t};
 const neutral=rgba(128,128,128,255),surf=rgba(128,128,170,255);
 function tex(file,initial){
  if(textures.has(file))return textures.get(file);
  const u={value:initial};textures.set(file,u);
  loader.load('materials/'+file+'.webp',t=>{
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.colorSpace=T.NoColorSpace;u.value=t;wake();
  });return u
 }
 const kind={0:'paint',1:'stone',3:'carpet',8:'maple',12:'concrete',18:'maple'};
 function maps(k){
  if(!kind[k])return {};
  return {scanColor:tex(kind[k]+'-color',neutral),scanSurface:tex(kind[k]+'-surface',surf)}
 }
 function volume(batches,l){
  // Obstacles are rasterised at double the resolution of the probes. Deliberately omit
  // glazing, moving doors, tiny details and light housings, not whole desks or bookcases.
  const X=W*2,Z=H*2,Y=39,dx=35/X,dz=22.5/Z,dy=3.12/Y,xy=X*Z;
  const lights=[],geometry=[],broken=new Set();
  for(const [key,items] of Object.entries(batches)){
   const [shape,id]=key.split(':'),k=+id;
   for(const a of items){
    const [x,y,z,w,h,d]=a;
    if((k===4||k===5&&a.owner?.kind==='Lámpara')&&y>1.61&&y<3.19&&h<.25&&Math.max(w,d)>.065){
     if(!lights.some(p=>Math.abs(p.x-x)+Math.abs(p.y-y)+Math.abs(p.z-z)<.65)){
      lights.push({x,y:y-.09,z,energy:Math.max(.35,Math.min(1.3,1.8*Math.sqrt(d*w))),owner:a.owner});
     }
    }else if(![4,5,6,7,15].includes(k)&&a.owner?.kind!=='Puerta'&&y+h*.5>.11&&y-h*.5<2.91&&w*h+w*d+d*h>.16){
     geometry.push(a);
    }
   }
  }
  const pixels=new Uint8Array(W*H*S*4),texture=new T.DataTexture(pixels,W,H*S);
  texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.flipY=false;
  const nearest=new Int16Array(W*H*5);nearest.fill(-1);
  // Store five closest emitters per XZ cell. The nearest one may be behind a wall.
  for(let z=0;z<H;z++)for(let x=0;x<W;x++){
   const px=(x+.5)*cx,pz=(z+.5)*cz,offset=(z*W+x)*5,ds=[1e6,1e6,1e6,1e6,1e6];
   for(let j=0;j<lights.length;j++){
    const p=lights[j],d=((p.x-px)**2+(p.z-pz)**2+.25)/(.72+.28*p.energy);
    if(d>=ds[4])continue;let i=4;while(i>0&&d<ds[i-1]){ds[i]=ds[i-1];nearest[offset+i]=nearest[offset+i-1];i--}
    ds[i]=d;nearest[offset+i]=j
   }
  }
  let density=null;
  function rebuildGrid(){
   density=new Uint8Array(X*Z*Y);
   for(const a of geometry){
    if(a.owner?.broken){broken.add(a.owner);continue}
    const [x,y,z,w,h,d,,ry,rz,rx]=a;
    // Euler rotations of beams and cylinders change their projected height.
    const A=Math.cos(rx),B=Math.sin(rx),C=Math.cos(ry),D=Math.sin(ry),E=Math.cos(rz),F=Math.sin(rz);
    const ex=(Math.abs(C*E)*w+Math.abs(C*F)*h+Math.abs(D)*d)*.5;
    const ey=(Math.abs(A*F+B*E*D)*w+Math.abs(A*E-B*F*D)*h+Math.abs(B*C)*d)*.5;
    const ez=(Math.abs(B*F-A*E*D)*w+Math.abs(B*E+A*F*D)*h+Math.abs(A*C)*d)*.5;
    const x0=Math.max(0,Math.floor((x-ex)/dx)),x1=Math.min(X,Math.ceil((x+ex)/dx)),z0=Math.max(0,Math.floor((z-ez)/dz)),z1=Math.min(Z,Math.ceil((z+ez)/dz));
    const y0=Math.max(0,Math.floor((y-ey)/dy)),y1=Math.min(Y,Math.ceil((y+ey)/dy));
    // Worst-case rotated AABBs of long shelves would fill their entire room.
    const oriented=Math.abs(Math.sin(2*ry))>.15&&Math.max(w,d)>.55&&Math.abs(rx)+Math.abs(rz)<.1;
    for(let b=y0;b<y1;b++)for(let c=z0;c<z1;c++){
     const start=b*xy+c*X;
     if(!oriented)density.fill(1,start+x0,start+x1);
     else for(let j=x0;j<x1;j++){
      const ux=(j+.5)*dx-x,uz=(c+.5)*dz-z;
      if(Math.abs(C*ux-D*uz)<w*.5+.035&&Math.abs(D*ux+C*uz)<d*.5+.035)density[start+j]=1
     }
    }
   }
  }
  function slice(s){
   const py=(s+.5)*cy;
   for(let z=0;z<H;z++)for(let x=0;x<W;x++){
    const i=z*W+x,off=(s*W*H+i)*4,px=(x+.5)*cx,pz=(z+.5)*cz;
    let visible=0,total=0,flowX=0,flowZ=0,intensity=0;
    for(let j=0;j<5;j++){
     let idx=nearest[i*5+j];if(idx<0)break;
     const lamp=lights[idx];if(lamp.owner?.broken)continue;
     const lx=lamp.x-px,ly=lamp.y-py,lz=lamp.z-pz,d2=lx*lx+lz*lz+ly*ly,len=Math.sqrt(d2);
     if(len>8||ly<-.22)continue;
     const energy=lamp.energy*(.33+.67*Math.max(0,ly)/Math.max(.1,len))/(.93+d2);
     total+=energy;
     let blocked=false;
     // Leave a receiver and emitter bias. The five independent rays create a penumbra
     // without random sample positions or a heavy per-frame shadow pass.
     const steps=Math.max(1,Math.ceil(len/.21));
     for(let q=2;q<steps-1;q++){
      const f=q/steps,ix=Math.floor((px+lx*f)/dx),iz=Math.floor((pz+lz*f)/dz),iy=Math.floor((py+ly*f)/dy);
      if(ix>=0&&ix<X&&iz>=0&&iz<Z&&iy>=0&&iy<Y&&density[iy*xy+iz*X+ix]){blocked=true;break}
     }
     if(!blocked){visible+=energy;flowX+=energy*lx/Math.max(.15,len);flowZ+=energy*lz/Math.max(.15,len)}
    }
    const trans=visible/Math.max(.001,total);
    intensity=Math.min(1,visible*2.35);
    pixels[off]=Math.round(255*trans);
    pixels[off+1]=Math.round(127.5*(1+flowX/Math.max(.001,visible)));
    pixels[off+2]=Math.round(127.5*(1+flowZ/Math.max(.001,visible)));
    pixels[off+3]=Math.round(255*intensity);
   }
  }
  rebuildGrid();for(let s=0;s<S;s++)slice(s);density=null;texture.needsUpdate=true;
  const owners=[...new Set(geometry.map(a=>a.owner).concat(lights.map(p=>p.owner)).filter(Boolean))];
  let pending=false;
  function refresh(){
   if(pending||!owners.some(o=>!!o.broken!==broken.has(o)))return;
   pending=true;broken.clear();for(const o of owners)if(o.broken)broken.add(o);
   let index=0;const soon=f=>setTimeout(f,20);
   const part=()=>{if(index===0)rebuildGrid();slice(index++);if(index<S)soon(part);else {density=null;pending=false;texture.needsUpdate=true;wake();refresh()}};soon(part)
  }
  // Expose the same committed probe data read-only for camera-local human art.
  // A pending incremental rebake is not a coherent snapshot.
  const sample=(point,out={})=>{
   if(pending||!point||![point.x,point.y,point.z].every(Number.isFinite)||point.x<0||point.x>35||point.z<0||point.z>22.5||point.y<0||point.y>3.12)return null;
   const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
   const u=clamp(point.x/cx-.5,0,W-1),v=clamp(point.z/cz-.5,0,H-1),t=clamp(point.y/cy-.5,0,S-1);
   const i=Math.floor(u),j=Math.floor(v),k=Math.floor(t),ii=Math.min(W-1,i+1),jj=Math.min(H-1,j+1),kk=Math.min(S-1,k+1);
   const fx=u-i,fy=v-j,fz=t-k;let r=0,g=0,b=0,a=0;
   for(let z=0;z<2;z++)for(let y=0;y<2;y++)for(let x=0;x<2;x++){
    const weight=(x?fx:1-fx)*(y?fy:1-fy)*(z?fz:1-fz)/255,off=4*((z?kk:k)*W*H+(y?jj:j)*W+(x?ii:i));
    r+=weight*pixels[off];g+=weight*pixels[off+1];b+=weight*pixels[off+2];a+=weight*pixels[off+3];
   }
   out.visibility=r;out.flowX=g*2-1;out.flowZ=b*2-1;out.irradiance=a;return out
  };
  probeVolumes.set(l,sample);volumes.push(refresh);return {irradiance:{value:texture}}
 }
 const black=rgba(7,8,10,255);
 const board={boardMap:{value:black},boardVP:{value:new T.Matrix4()},boardSide:{value:0}};
 let rt,mirror,clip=new T.Plane(),nn=new T.Vector3(),bp=new T.Vector3(),look=new T.Vector3(),up=new T.Vector3(),qc=new T.Vector4(),cc=new T.Vector4();
 const boardBounds=[new T.Box3(new T.Vector3(22.10,.27,7.58),new T.Vector3(22.15,2.85,15.28)),new T.Box3(new T.Vector3(1.84,.22,16.08),new T.Vector3(5.56,2.89,16.14))];
 const frustum=new T.Frustum(),vp=new T.Matrix4();
 function reflect(renderer,world,eye,tier,l,main,small){
  board.boardSide.value=0;
  if(l!==0)return;
  eye.getWorldDirection(look);
  const p=eye.position,vertical=main&&!main.broken&&p.x>22.14&&p.x<29.5&&p.z>6.86&&p.z<16.1&&look.x<-.08;
  const horizontal=small&&!small.broken&&p.z>16.12&&p.z<22.5&&p.x>.05&&p.x<7.7&&look.z<-.08;
  if(!vertical&&!horizontal)return;
  eye.updateMatrixWorld(true);frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
  if(!frustum.intersectsBox(boardBounds[vertical?0:1]))return;
  nn.set(vertical?1:0,0,vertical?0:1);bp.set(vertical?22.146:3.7,1.54,vertical?11.424:16.129);
  let iw=tier===2?176:tier===1?288:400,ih=Math.max(80,Math.round(iw/eye.aspect));
  if(!rt){rt=new T.WebGLRenderTarget(iw,ih,{depthBuffer:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});rt.texture.generateMipmaps=true;mirror=new T.PerspectiveCamera()}
  if(rt.width!==iw||rt.height!==ih)rt.setSize(iw,ih);
  mirror.position.copy(p).addScaledVector(nn,-2*look.copy(p).sub(bp).dot(nn));
  eye.getWorldDirection(look).reflect(nn);up.set(0,1,0).applyQuaternion(eye.quaternion).reflect(nn);
  mirror.up.copy(up);mirror.lookAt(look.add(mirror.position));mirror.updateMatrixWorld(true);
  mirror.projectionMatrix.copy(eye.projectionMatrix);
  clip.setFromNormalAndCoplanarPoint(nn,bp).applyMatrix4(mirror.matrixWorldInverse);
  cc.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
  const pr=mirror.projectionMatrix,me=pr.elements;
  qc.set((Math.sign(cc.x)+me[8])/me[0],(Math.sign(cc.y)+me[9])/me[5],-1,(1+me[10])/me[14]);
  cc.multiplyScalar(2/cc.dot(qc));me[2]=cc.x;me[6]=cc.y;me[10]=cc.z+1-.004;me[14]=cc.w;
  mirror.projectionMatrixInverse.copy(pr).invert();
  board.boardVP.value.multiplyMatrices(pr,mirror.matrixWorldInverse);board.boardMap.value=black;
  const previous=renderer.getRenderTarget();
  try{renderer.setRenderTarget(rt);renderer.clear();renderer.render(world,mirror)}finally{renderer.setRenderTarget(previous)}
  board.boardMap.value=rt.texture;board.boardSide.value=vertical?1:2
 }
 return {maps,volume,board,reflect,sampleAt:(level,point,out)=>probeVolumes.get(level)?.(point,out)||null,refresh:()=>volumes.forEach(f=>f())}
}
