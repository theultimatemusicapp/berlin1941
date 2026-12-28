// Spatially grouped facade instances. Small cells retain frustum culling.
export function createFacadeBatcher(THREE,scene){
  const groups=new Map(), dummy=new THREE.Object3D(), unit=new THREE.BoxGeometry(1,1,1);
  const opaque=new Map();let owner=null;
  function add(x,y,z,w,h,d,material,receiveShadow=false,detail=false){
    // Facades sit against solid walls. Use opaque glazing for stable
    // instanced depth sorting (vehicle glass is unchanged).
    if(material.transparent){if(!opaque.has(material)){const mat=material.clone();mat.transparent=false;mat.opacity=1;mat.color.multiplyScalar(.72);opaque.set(material,mat);}material=opaque.get(material);}
    const key=[Math.floor(x/70),Math.floor(z/70),material.uuid,receiveShadow,detail].join('|');
    if(!groups.has(key))groups.set(key,{material,receiveShadow,detail,entries:[]});
    groups.get(key).entries.push([x,y,z,w,h,d,owner]);
  }
  function flush(){
    let total=0;
    for(const {material,receiveShadow,detail,entries} of groups.values()){
      const mesh=new THREE.InstancedMesh(unit,material,entries.length);mesh.receiveShadow=receiveShadow;mesh.userData.facadeDetail=detail;
      entries.forEach(([x,y,z,w,h,d,owner],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(owner)owner.instances.push({mesh,index:i});});
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();scene.add(mesh);total+=entries.length;
    }
    const batches=groups.size;groups.clear();return {total,batches};
  }
  return {add,flush,setOwner:b=>{owner=b}};
}
