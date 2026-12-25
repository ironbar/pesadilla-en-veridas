/* Interior references are local, optimized meshes (see CREDITS.md). All scene objects still
   go through the ordinary instancing, visibility, breakable ownership and lighting path. */
window.OfficeProps=(()=>{
 let T;const models=window.OfficeInteriors,geometryCache=new Map(),textures=new Map(),bounds=new Map();
 function tex(name,tile=false){
  if(textures.has(name))return textures.get(name);
  const t=new T.TextureLoader().load('interior/'+name+'.webp');t.flipY=false;t.anisotropy=4;
  if(tile)t.wrapS=t.wrapT=T.RepeatWrapping;
  textures.set(name,t);return t;
 }
 function decode(s,type){return new type(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer)}
 function scanned(d){
  const g=new T.BufferGeometry(),pos=decode(d.p,Int16Array),uv=decode(d.u,Uint16Array);
  g.setAttribute('position',new T.Float32BufferAttribute(Array.from(pos,x=>x/62000),3));
  g.setAttribute('normal',new T.Int8BufferAttribute(decode(d.n,Int8Array),3,true));
  g.setAttribute('uv',new T.Float32BufferAttribute(Array.from(uv,(x,i)=>x/65535*(i%2&&!d.desk?2:1)),2));
  g.setIndex(new T.Uint16BufferAttribute(decode(d.i,Uint16Array),1));return g;
 }
 function keyFace(){const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);
  const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,1-u.getY(i));return g}
 function rack(){
  const p=[],n=[],tex=[],idx=[],source=new T.SphereGeometry(.028575,24,16);
  const order=[1,10,6,3,8,14,9,5,12,2,7,13,4,11,15];let k=0;
  for(let row=0;row<5;row++)for(let col=0;col<=row;col++){
   const num=order[k++]-1,a=k*.97,r=new T.Quaternion().setFromEuler(new T.Euler(.13*Math.sin(k),a,.58*Math.sin(k*.77)));
   const off=p.length/3,ox=(col-row/2)*.0575,oz=row*.0498;
   for(let j=0;j<source.attributes.position.count;j++){
    const v=new T.Vector3().fromBufferAttribute(source.attributes.position,j).applyQuaternion(r),q=v.clone().normalize(),u=source.attributes.uv;
    p.push(v.x+ox,v.y,v.z+oz);n.push(q.x,q.y,q.z);
    tex.push(((num%8)+.004+u.getX(j)*.992)/8,((num>>3)+.008+(1-u.getY(j))*.984)/2);
   }
   for(const i of source.index.array)idx.push(i+off);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(idx);return g;
 }
 // Stone bed and cloth form a single surface with six U-shaped mouths cut INTO the outline.
 function bed(){
  const s=new T.Shape(),w=.699,d=1.317,r=.070,c=.090;
  s.moveTo(-w+c,-d);s.lineTo(w-c,-d);s.quadraticCurveTo(w-c,-d+c,w,-d+c);
  s.lineTo(w,-r);s.absarc(w,0,r,-Math.PI/2,-3*Math.PI/2,true);s.lineTo(w,d-c);
  s.quadraticCurveTo(w-c,d-c,w-c,d);s.lineTo(-w+c,d);
  s.quadraticCurveTo(-w+c,d-c,-w,d-c);s.lineTo(-w,r);
  s.absarc(-w,0,r,Math.PI/2,-Math.PI/2,true);s.lineTo(-w,-d+c);
  s.quadraticCurveTo(-w+c,-d+c,-w+c,-d);s.closePath();
  const g=new T.ShapeGeometry(s,12);g.rotateX(-Math.PI/2);return g;
 }
 function tubShell(){
  // Rounded armrests descend from the shoulder-height padded back to the front of the seat.
  const rows=12,m=36,p=[],ix=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=m;i++){
   const a=(i/m-.5)*3.94,b=j/rows*Math.PI*2,t=Math.sin(b),rad=.444+.056*Math.cos(b);
   const upper=.44-.55*Math.pow(Math.abs(Math.sin(a/2)),1.28),lower=-.45;
   const y=(lower+upper)/2+(upper-lower)*.5*t,r=rad+.025*t;
   p.push(Math.sin(a)*r,y,Math.cos(a)*r);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<m;i++){let a=j*(m+1)+i,b=a+m+1;ix.push(a,a+1,b,b,a+1,b+1)}
  for(const s of [0,m]){let c=p.length/3;let a=(s/m-.5)*3.94;p.push(.444*Math.sin(a),-.25,.444*Math.cos(a));for(let j=0;j<rows;j++){let i=j*(m+1)+s;if(s)ix.push(c,i,i+m+1);else ix.push(c,i+m+1,i)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 function back(frame){
  const nx=16,ny=14,p=[],ix=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const v=j/ny,u=i/nx*2-1;
   let width=.467-.077*Math.exp(-((v-.30)**2)/.029)-.029*Math.pow(Math.abs(2*v-1),2);
   p.push(width*u,v-.5-.053*Math.pow(Math.abs(u),3.7)*Math.pow(v,6),.10*Math.sin(v*Math.PI*.85)-.72*u*u-.31*Math.exp(-((v-.28)**2)/.026));
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   if(frame&&j>0&&j<ny-1&&i>0&&i<nx-1)continue;
   const a=j*(nx+1)+i,b=a+nx+1;ix.push(a,a+1,b,b,a+1,b+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 function tap(){const points=[[0,0,0],[0,.105,0],[.004,.225,0],[.035,.304,0],[.109,.348,0],[.184,.331,0],[.232,.276,0],[.241,.224,0]].map(p=>new T.Vector3(...p));return new T.TubeGeometry(new T.CatmullRomCurve3(points),36,.0165,12,false)}
 function sinkFlange(){
  const ring=(p,x,z,r)=>{
    p.moveTo(-x+r,-z);p.lineTo(x-r,-z);p.quadraticCurveTo(x,-z,x,-z+r);p.lineTo(x,z-r);p.quadraticCurveTo(x,z,x-r,z);p.lineTo(-x+r,z);p.quadraticCurveTo(-x,z,-x,z-r);p.lineTo(-x,-z+r);p.quadraticCurveTo(-x,-z,-x+r,-z);p.closePath();return p;
  };
  const sh=ring(new T.Shape(),.252,.284,.037);sh.holes.push(ring(new T.Path(),.207,.235,.055));
  const g=new T.ExtrudeGeometry(sh,{depth:.004,bevelEnabled:true,bevelSegments:2,steps:1,bevelThickness:.001,bevelSize:.002,curveSegments:8});g.rotateX(-Math.PI/2);return g;
 }
 function bowlPocket(){let pts=[[.033,-.124],[.043,-.092],[.047,-.044],[.062,-.002],[.066,.002],[.069,-.01]].map(([x,y])=>new T.Vector2(x,y));return new T.LatheGeometry(pts,28)}

 // Continuous surface with a sprung center and gently rolled-down front. Normalized for the same chair footprint.
 function pan(){
  const p=[],ix=[],m=40,n=8;
  const root=t=>Math.sign(t)*Math.pow(Math.abs(t),.67);
  for(let side of [-1,1])for(let i=0;i<=n;i++)for(let k=0;k<m;k++){
   let a=2*Math.PI*k/m,r=Math.max(.0005,i/n),x=root(Math.cos(a))*.5*r,z=root(Math.sin(a))*.5*r;
   let y=side>0?.02+.30*r*r-.34*Math.pow(Math.max(0,-2*z),4):-.42+.13*r;
   p.push(x*(1-.05*(z+.5)),y,z);
  }
  for(let s=0;s<2;s++)for(let j=0;j<n;j++)for(let k=0;k<m;k++){
   let a=s*(n+1)*m+j*m+k,b=s*(n+1)*m+j*m+(k+1)%m;
   if(s)ix.push(a,b,a+m,a+m,b,b+m);else ix.push(a,a+m,b,a+m,b+m,b);
  }
  for(let k=0;k<m;k++){const a=n*m+k,b=n*m+(k+1)%m,c=(n+1)*m;ix.push(a,a+c,b,b,a+c,b+c)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 function roundedPath(p,x,y,w,h,r){
  p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y);return p;
 }
 function diningBack(){
  const s=new T.Shape();s.moveTo(-.29,-.5);s.quadraticCurveTo(-.48,-.17,-.50,.38);s.quadraticCurveTo(-.50,.52,-.30,.49);s.quadraticCurveTo(0,.465,.30,.49);s.quadraticCurveTo(.50,.52,.50,.38);s.quadraticCurveTo(.48,-.17,.29,-.5);s.closePath();
  const hole=roundedPath(new T.Path(),-.299,.244,.598,.102,.049);s.holes.push(hole);
  const g=new T.ExtrudeGeometry(s,{depth:.15,bevelEnabled:true,bevelSize:.02,bevelThickness:.045,bevelSegments:2,steps:1,curveSegments:8}),v=g.attributes.position;
  for(let i=0;i<v.count;i++)v.setZ(i,v.getZ(i)-(v.getX(i)**2)*1.48+.18*v.getY(i));g.computeVertexNormals();return g;
 }
 function dome(){return new T.LatheGeometry([[.2435,.012],[.253,.003],[.256,.006],[.255,.02],[.250,.054],[.235,.093],[.212,.135],[.18,.169],[.139,.200],[.088,.224],[.058,.233],[.048,.241],[.045,.256],[.031,.263]].map(([x,y])=>new T.Vector2(x,y)),40)}
 function mug(){
  const g=new T.LatheGeometry([[.001,.002],[.034,.002],[.039,.006],[.043,.016],[.045,.096],[.044,.101],[.041,.103],[.038,.100],[.038,.095],[.037,.018],[.032,.012],[.001,.012]].map(([x,y])=>new T.Vector2(x,y)),24);
  const h=new T.TubeGeometry(new T.CatmullRomCurve3([[.041,.079,0],[.060,.076,0],[.066,.062,0],[.062,.042,0],[.04,.031,0]].map(c=>new T.Vector3(...c))),12,.0055,8,false);
  const a=g.toNonIndexed(),b=h.toNonIndexed();for(const k of ['position','normal','uv'])a.setAttribute(k,new T.Float32BufferAttribute([...a.attributes[k].array,...b.attributes[k].array],a.attributes[k].itemSize));
  return a;
 }
 function pin(i){const g=new T.PlaneGeometry(1,1),u=g.attributes.uv;for(let j=0;j<u.count;j++)u.setXY(j,((i%4)+.007+u.getX(j)*.986)/4,((i>>2)+.007+(1-u.getY(j))*.986)/2);return g}
 function drape(){
  // Fold a piece of knitted fabric over the upper rim, with different lengths on its two faces.
  const rows=[[-.39,-.06],[-.40,.17],[-.33,.36],[-.17,.476],[.02,.50],[.21,.46],[.34,.34],[.39,.13],[.43,-.12],[.48,-.44]];
  const p=[],ix=[],m=24;
  for(let j=0;j<rows.length;j++)for(let i=0;i<=m;i++){
   const u=2*i/m-1,[z,y]=rows[j],t=j/(rows.length-1),edge=Math.abs(2*t-1);
   const v=y-.035*u*u+.058*u*edge+.031*Math.sin(u*4.1+t*.9)*edge;
   p.push(u*(.456+.035*Math.sin(t*5+u*.44)),v,z-.27*u*u+.048*Math.sin(u*13+t*.9)*edge+.021*Math.sin(u*25+t));
  }
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<m;i++){let a=j*(m+1)+i,b=a+m+1;ix.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 const customShapes=new Set([...Object.keys(models),'seatPan','diningBack','drapedCloth','domeLamp','mug','keyFace','racked','poolBed','softTub','chairNet','chairFrame','spout','poolPocket','sinkFlange',...Array.from({length:8},(_,i)=>'pin'+i)]);
 function fit(shape,x,y,z,w,h,d,rx,ry,rz){
  if(!bounds.has(shape))geom(shape);
  const {center,size}=bounds.get(shape),offset=new T.Vector3(center.x*w,center.y*h,center.z*d).applyEuler(new T.Euler(rx,ry,rz));
  return [x+offset.x,y+offset.y,z+offset.z,w*size.x,h*size.y,d*size.z];
 }
 function geom(shape){
  T??=window.THREE;
  if(!customShapes.has(shape))return null;
  if(geometryCache.has(shape))return geometryCache.get(shape);
  const builders={drapedCloth:drape,seatPan:pan,diningBack,domeLamp:dome,mug,keyFace,racked:rack,poolBed:bed,softTub:tubShell,chairNet:()=>back(false),chairFrame:()=>back(true),spout:tap,poolPocket:bowlPocket,sinkFlange};
  const g=models[shape]?scanned(models[shape]):/^pin[0-7]$/.test(shape)?pin(Number(shape[3])):builders[shape]?.();if(g){
   // Store meter-accurate batch dimensions for volume lights, breakable ownership and culling.
   // Inverse local and instance transforms leave the original world-space surface unchanged.
   g.computeBoundingBox();const center=g.boundingBox.getCenter(new T.Vector3()),size=g.boundingBox.getSize(new T.Vector3());
   size.set(Math.max(.002,size.x),Math.max(.002,size.y),Math.max(.002,size.z));bounds.set(shape,{center,size});
   g.translate(-center.x,-center.y,-center.z);g.scale(1/size.x,1/size.y,1/size.z);geometryCache.set(shape,g);
  }return g;
 }
 function material(mat,k,shape){
  if(k<32||k>43)return;
  mat.uniforms={...mat.uniforms};
  if(k===32||k===43){mat.uniforms.refPhoto={value:tex(k===43?'desks':'objects')};mat.uniforms.refNormal={value:tex(k===43?'desk-relief':'relief')}}
  if(k===34||k===40)mat.uniforms.spaceMap={value:tex('reflections')};
  if(k===42)mat.uniforms.workStone={value:tex('stone',true)};
  if(k===39)mat.uniforms.pinSheet={value:tex('notes')};
  if(k===33)mat.uniforms.ballSheet={value:tex('billiard')};
  if(k===37)mat.uniforms.keySheet={value:tex('keys')};
  if(k===35||k===36)mat.uniforms.clothWeave={value:tex('weave',true)};
  if(k===32||k===43||k===35||k===38||shape==='poolPocket')mat.side=T.DoubleSide;
 }
 return {geom,material,fit,custom:s=>customShapes.has(s),size:(key)=>models[key].size};
})();
