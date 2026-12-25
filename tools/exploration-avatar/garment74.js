/* A neutral clothed partial torso to join the shoulder to the body, seen only
   while the Explorer looks deeply down. Eye-local body units, no game state. */
function explorationTorso74(T){
 const N=48;
 // y, half-shoulder width, front depth, back depth, z-centre
 const rings=[
  [-.118,.052,.050,.042,.054],
  [-.136,.064,.057,.048,.045],
  [-.153,.093,.076,.067,.039],
  [-.174,.142,.094,.084,.043],
  [-.198,.190,.114,.092,.044],
  [-.235,.202,.125,.095,.044],
  [-.28,.190,.134,.090,.042],
  [-.34,.173,.129,.087,.039],
  [-.41,.157,.117,.086,.036],
  [-.49,.145,.111,.084,.037],
  [-.56,.141,.113,.087,.039],
  [-.64,.148,.115,.091,.042],
  [-.72,.154,.119,.086,.045],
  [-.78,.139,.111,.077,.045],
  [-.80,.124,.091,.055,.046],
  [-.81,.056,.043,.033,.047],
  [-.811,.006,.007,.006,.047]
 ];
 const xyz=[],uv=[],col=[],ix=[];
 for(let j=0;j<rings.length;j++){
  const [Y,r,front,back,z0]=rings[j];
  for(let k=0;k<=N;k++){
   const th=(k%N)*2*Math.PI/N,s=Math.sin(th),c=Math.cos(th);
   const v=1-(Math.abs(s)*.54+.46);
   const mid=.0027*Math.sin(5.3*th+Y*43)+.0017*Math.cos(8*th-Y*40);
   const x=(r+mid)*s;
   const fold=.0022*Math.sin(7*th+Y*32)+.0015*Math.cos(11*th-Y*18);
   const chestPlane=(c>0?front:back);
   // Shoulder line is behind the eye, sternum does not protrude in front of camera.
   // Narrow small longitudinal drape ridges break the former single smooth bulge.
   const z=z0+.125-c*chestPlane-.0018*Math.cos(2.6*Y+th)*c
           -fold*Math.min(1,Math.max(0,(-Y-.22)/.16))*Math.max(0,c);
   let y=Y+(.016*Math.pow(Math.abs(s),1.7)*Math.sin((j/16)*Math.PI))*((j>2&&j<7)?1:0);
   xyz.push(x,y,z);uv.push(k/N*4.3,-Y*4.2);
   const tone=.91+.045*Math.cos(3*th-Y*2)-.065*Math.exp(-((s-.91)**2)/.022)+.03*Math.sin(7*th+Y*32);
   col.push(tone,tone,tone);
   if(j+1<rings.length&&k<N){const a=j*(N+1)+k;ix.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}
  }
 }
 // The top ring joins the obscured collar/neck tangent; cap from below so no empty hole.
 const i=xyz.length/3,rr= rings[0];xyz.push(0,rr[0]+.009,rr[4]+.125);uv.push(2.15,0);col.push(.86,.86,.86);
 for(let k=0;k<N;k++)ix.push(i,k+1,k);
 const geo=new T.BufferGeometry();geo.setIndex(ix);geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
 return geo;
}
