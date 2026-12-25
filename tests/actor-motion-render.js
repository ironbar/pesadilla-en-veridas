async (id)=>{
 const T=THREE;
 const actor=id==='gonzalo'?makeGonzalo(await gonzaloImages(),new Map()):id==='blind'?makeCiego(await office.loadCiego()):id==='chef'?makeChef(await office.loadChef()):id==='strong'?await loadForzudo():(await loadDuo(id))();
 // Match the standing office scene's placement of pose joints before sampling.
 for(const r of actor.anatomy){
  if(r.secondary||!['arm','leg'].includes(r.type))continue;
  const arm=r.type==='arm',side=r.side|| (r.node.name.endsWith('derecha')?-1:1);
  const joint=actor.kitchen||actor.blind?r.node:r.node.parent,pivot=new T.Group();
  pivot.position.copy(joint.position);pivot.position.x+=side*(arm?(actor.kitchen?182:165):99);
  joint.parent.add(pivot);joint.position.sub(pivot.position);pivot.add(joint);
 }
 const sc=new T.Scene();sc.background=new T.Color(0x28333d);sc.add(actor.root);
 const rend=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});rend.setPixelRatio(1);rend.setSize(230,420,false);rend.toneMapping=T.ACESFilmicToneMapping;rend.toneMappingExposure=1.1;
 const h=()=>{let b=new T.Box3().setFromObject(actor.root);return b.min.y};
 for (const p of actor.anatomy)if(p.weapon)p.weapon.visible=false;
 sc.add(new T.HemisphereLight(0xfff0db,0xa5adbc,1.3));
 let key=new T.DirectionalLight(0xffefe0,2.1);key.position.set(1,3,3);sc.add(key);
 if(id==='blind')actor.root.getObjectByName('Bastón blanco').visible=false;
 // Floor shown as translucent grid to allow comparison of underground geometry.
 let grid=new T.GridHelper(6,30,0x68b4b1,0x527b81);grid.material.transparent=true;grid.material.opacity=.6;sc.add(grid);
 let cam=new T.OrthographicCamera(-.59,.59,1.077,-1.077,.1,18);cam.position.set(4.5,1.32,2.0);cam.lookAt(0,.91,0);cam.updateProjectionMatrix();rend.compile(sc,cam);
 const legs=actor.anatomy.filter(p=>p.type==='leg');const feet=legs.map(p=>{let foot=null;p.node.traverse(n=>{if(n.name.startsWith('Zapato')||n.name==='Sandalia')foot=n});return foot});
 const neutralBase=legs.map(p=>p.node.position.y);
 let arr=feet.map(f=>{let m=[];f.traverse(n=>{if(n.isMesh){let P=n.geometry.getAttribute('position');for(let i=0;i<P.count;i++)m.push([n,P.getX(i),P.getY(i),P.getZ(i)])}});return m});
 // Compare local state and original array references/bytes before and after
 // both the manual diagnostic and the real Scene render hooks.
 let checks=0;
 const watched=new Set([actor.root,actor.root.getObjectByName('Cadera'),actor.root.getObjectByName('Columna')].filter(Boolean));
 for(const p of actor.anatomy){
  if(p.secondary)continue;
  watched.add(p.node);
  if(p.type==='leg'){
   p.node.traverse(n=>watched.add(n));
   for(let n=p.node.parent;n&&n!==actor.root;n=n.parent)watched.add(n);
  }
 }
 function snapshot(){
  const nodes=[],meshes=[],geoRefs=[];
  for(const n of watched){
   nodes.push([n.name,n.position.toArray(),n.quaternion.toArray(),n.scale.toArray(),n.matrixWorld.elements.slice()]);
   if(n.isMesh){geoRefs.push(n.geometry);
    for(const name of ['position','normal']){
     const a=n.geometry.attributes[name]?.array;
     if(a)meshes.push(a.slice());
    }
   }
  }
  return {nodes,meshes,geoRefs};
 }
 function same(a,b){
  if(JSON.stringify(a.nodes)!==JSON.stringify(b.nodes)){const i=a.nodes.findIndex((v,i)=>JSON.stringify(v)!==JSON.stringify(b.nodes[i]));throw Error('node diff '+i+' '+JSON.stringify([a.nodes[i],b.nodes[i]]))}
  if(a.geoRefs.some((g,i)=>g!==b.geoRefs[i]))throw Error('geometry ref diff');
  if(!a.meshes.every((a0,i)=>a0.every((v,j)=>v===b.meshes[i][j])))throw Error('mesh bytes diff');return true;
 }
 function feetStats(){
   const v=new T.Vector3(),stats=feet.map((f,k)=>{
    let min=Infinity, contact=[]; const tab=arr[k];
    for(const [n,x,y,z] of tab){v.set(x,y,z).applyMatrix4(n.matrixWorld);min=Math.min(v.y,min)}
    for(const [n,x,y,z] of tab){v.set(x,y,z).applyMatrix4(n.matrixWorld);if(v.y<=min+.003)contact.push([v.x,v.y,v.z])}
    const ctr=contact.reduce((a,b)=>a.map((v,j)=>v+b[j]),[0,0,0]).map(q=>q/contact.length);let pivot=f.getWorldPosition(new T.Vector3());
    return {min,contact:ctr,pivot:pivot.toArray(),neutralY:neutralBase[k],legY:legs[k].node.position.y};
   });
   return stats
 }
 window.sampleMotion=(phase,move,run,photo,elapsed=null)=>{
   const u=actor.root.position.toArray(),rot=actor.root.rotation.toArray();actor.pose(elapsed??phase/5.2,phase,move,run,0,1.7,0);if(u.some((v,i)=>actor.root.position.toArray()[i]!==v)||rot.some((v,i)=>actor.root.rotation.toArray()[i]!==v))throw Error("pose changed scene root");actor.root.updateMatrixWorld(true);
   const v70=feetStats(),prior=photo?snapshot():null;
   const stats=window.actorMotion?.withVisual(rootOfActor(),feetStats)??v70;
   if(photo){
    if(!same(prior,snapshot()))throw Error('manual art leaked original geometry or transforms');
    rend.render(sc,cam);
    if(!same(prior,snapshot()))throw Error('draw leaked original geometry or transforms');
    checks++;
   }
   return {phase,move,run,feet:stats,logicFeet:v70,pic:photo?rend.domElement.toDataURL():null,checks};
 };
 function rootOfActor(){return actor.root}
}
