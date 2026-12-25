/* V73 neutral avatar study. Continuous tailored sleeve from folded cuff to shoulder.
   Art-only local coordinates, wrist origin, +x toward fingers, +z dorsal.
   No gameplay or external assets. Return one ordinary indexed Three BufferGeometry. */
function neutralSleeve73(T,spec,opts={}) {
 const P=spec.g.attributes.position,E=spec.elbow.clone().sub(spec.wrist),L=E.length(),a=E.clone().normalize(),V=(x,y,z)=>new T.Vector3(x,y,z),zero=V(0,0,0);
 const A=spec.wrist,S=(opts.shoulder||V(-.30,-.10,.215)).clone().sub(A),n0=V(0,1,0).addScaledVector(a,-a.y).normalize(),n1=a.clone().cross(n0);
 const u=new T.Vector3(),v=new T.Vector3(),point=new T.Vector3(),tmp=new T.Vector3(),turn=new T.Quaternion(),dirs=36;
 // Skin radius in local polar sections is sampled from the actual mesh.
 const sec=[];for(let i=0;i<P.count;i++){point.fromBufferAttribute(P,i).sub(A);let al=point.dot(a)/L;if(al<.09||al>.94)continue;let x=point.dot(n0),y=point.dot(n1);sec.push([al,Math.atan2(y,x),Math.hypot(x,y)])}
 const radius=(t,theta)=>{
  let w=0,r=0,h=0;for(const [al,an,ra] of sec){const d=(al-t)/.065;if(Math.abs(d)>2)continue;const ad=Math.cos(an-theta);if(ad<.80)continue;const wg=Math.exp(-.5*d*d+26*(ad-1));w+=wg;r+=wg*ra;h=Math.max(h,ra*wg)}
  return (w?r/w:.037)+.00085
 };
 const R=(t,x)=>radius(Math.max(.12,Math.min(.86,t)),x);
 const props=[[.205,.001],[.192,.0018],[.185,.0043],[.187,.0062],[.198,.0073],[.215,.0074],[.234,.0068],[.249,.0061],[.258,.0059],[.263,.0046],[.269,.0059],[.29,.0065],[.32,.006],[.35,.0071]];
 for(let t=.39;t<2.11;t+=.045)props.push([t,.0066+.0028*Math.sin(2*t)]);
 const upper=S.clone().sub(E),tangent=upper.clone().normalize(),sl=upper.length(),elRad=.037,inD=a.clone(),outD=tangent.clone();
 function path(t){
  if(t<=.80)return {c:E.clone().multiplyScalar(t),tan:inD.clone()};
  if(t>=1.2)return {c:E.clone().addScaledVector(outD,(t-1)*sl),tan:outD.clone()};
  let tt=(t-.8)/.4,p0=E.clone().multiplyScalar(.8),p1=E.clone().addScaledVector(outD,.2*sl);
  const c=p0.clone().multiplyScalar((1-tt)*(1-tt)).addScaledVector(E,2*tt*(1-tt)).addScaledVector(p1,tt*tt);
  const tan=E.clone().sub(p0).multiplyScalar(1-tt).addScaledVector(p1.clone().sub(E),tt).normalize();
  return {c,tan}
 }
 const x=[],uv=[],col=[],ix=[],length=[];
 for(let j=0;j<props.length;j++){let [t0,d]=props[j];for(let k=0;k<=dirs;k++){
  const th=(k%dirs)/dirs*2*Math.PI,t=t0+(.010*Math.sin(th+.5)-.007*Math.cos(2*th+.8))*Math.min(1,Math.max(0,1-t0*.7));
  const {c,tan}=path(t);turn.setFromUnitVectors(inD,tan);u.copy(n0).applyQuaternion(turn);v.copy(n1).applyQuaternion(turn);
  const upperBlend=T.MathUtils.smoothstep(t,.76,1.35),bulge=.052+.014*Math.exp(-((t-1.6)**2)/.085);
  let rr=R(t,th)*(1-upperBlend)+bulge*upperBlend+d;
  // Isolated drape masses at the inner elbow, not repeated concentric torus bands.
  const g=(v,w)=>Math.exp(-v*v/(w*w));
  const seam=Math.atan2(Math.sin(th-2.7),Math.cos(th-2.7));
  const wave=(.20+.80*Math.pow(.5+.5*Math.cos(th+.4),2))*(.0047*g(t-.41-.09*Math.sin(th),.060)-.003*g(t-.48-.10*Math.sin(th),.047)+.0055*g(t-.65+.1*Math.cos(th),.069)-.0058*g(t-.91+.09*Math.sin(th),.040)+.0049*g(t-.98+.10*Math.sin(th),.068));
  rr+=wave*(t>.29?1:0)+.0016*g(seam,.10);
  tmp.copy(A).add(c).addScaledVector(u,Math.cos(th)*rr).addScaledVector(v,Math.sin(th)*rr);
  x.push(tmp.x,tmp.y,tmp.z);length.push(t);uv.push(k/dirs*2.7,(t*.90+th*.025)*3.1);
  let light=j===0?.37:j===1?.59:j===9?.80:1;light*=1-.09*g(seam,.105)+.036*Math.sin(th+.7);col.push(light,light,light);
  if(k<dirs&&j+1<props.length){let i=j*(dirs+1)+k;ix.push(i,i+1,i+dirs+1,i+1,i+dirs+2,i+dirs+1)}
 }}
 const G=new T.BufferGeometry();G.setIndex(ix);G.setAttribute('position',new T.Float32BufferAttribute(x,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setAttribute('color',new T.Float32BufferAttribute(col,3));G.setAttribute('armLength',new T.Float32BufferAttribute(length,1));G.computeVertexNormals();
 // Close normals around the seam of the UV strip.
 const N=G.attributes.normal,nn=new T.Vector3();G.userData.seams=[];for(let j=0;j<props.length;j++){let p=j*(dirs+1);G.userData.seams.push([p,p+dirs]);nn.fromBufferAttribute(N,p).add(tmp.fromBufferAttribute(N,p+dirs)).normalize();N.setXYZ(p,nn.x,nn.y,nn.z);N.setXYZ(p+dirs,nn.x,nn.y,nn.z)}
 return G;
}
