/** Original nonfunctional wrist-light dressing, in LOCAL coordinates of the unarmed neutral left hand. */
function makeWristLight75(T,spec,band){
 const lowMat=new T.MeshStandardMaterial({color:0x233532,roughness:.40,metalness:.20});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(band.position,3));g.setAttribute('color',new T.Float32BufferAttribute(band.color,3));g.setIndex(band.index);g.computeVertexNormals();
 const group=new T.Group();const strap=new T.Mesh(g,new T.MeshStandardMaterial({color:0x263933,roughness:.73,vertexColors:true,side:T.DoubleSide}));
 strap.name='Fabric wristband';strap.castShadow=strap.receiveShadow=true;group.add(strap);
 const a=spec.elbow.clone().normalize(),rad=new T.Vector3(0,1,0).addScaledVector(a,-a.y).normalize(),up=rad.clone().cross(a).normalize(),base=new T.Group();
 base.position.copy(spec.elbow).multiplyScalar(.109);base.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(a.clone().negate(),rad,up));group.add(base);
 const disk=(r1,r2,z0,z1,mat)=>{let o=new T.Mesh(new T.CylinderGeometry(r1,r2,z1-z0,48),mat);o.rotation.x=Math.PI/2;o.position.z=(z1+z0)/2;o.castShadow=o.receiveShadow=true;base.add(o);return o};
 disk(.015,.0145,.009,.015,lowMat);disk(.0148,.015,.015,.017,lowMat);
 const rim=new T.MeshStandardMaterial({color:0x8a9e95,roughness:.37,metalness:.62});disk(.0140,.0148,.017,.0183,rim);
 const faceMat=new T.MeshStandardMaterial({color:0x66ac9a,roughness:.46,metalness:.09,emissive:0x15382d,emissiveIntensity:.42});
 disk(.0118,.0118,.0183,.0205,faceMat).name='Flashlight switch face';
 return group;
}
