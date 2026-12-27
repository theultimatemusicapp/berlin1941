// View-distance sector management. Static meshes keep their original materials and world transforms.
export function buildRenderSectors(T,scene,meshes){
 const sectors=new Map(),detailMeshes=[];let staticCount=0;
 const box=new T.Box3();
 for(const o of meshes){
  if(!o.isMesh||o.parent!==scene||!o.geometry||o.userData.dynamic||o.frustumCulled===false)continue;
  const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
  const sphere=o.isInstancedMesh?o.boundingSphere:g.boundingSphere;
  if(!sphere)continue;
  o.updateMatrixWorld(true);const center=sphere.center.clone().applyMatrix4(o.matrixWorld);
  // World-spanning terrain and large structures should never disappear based on their center.
  if(sphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z)>165)continue;
  const sx=Math.floor(center.x/80),sz=Math.floor(center.z/80),key=sx+','+sz;
  let s=sectors.get(key);
  if(!s){const group=new T.Group();group.name='Static sector '+key;group.matrixAutoUpdate=false;scene.add(group);s={group,bounds:new T.Box3(),count:0,instances:0,details:[]};sectors.set(key,s);}
  if(o.isInstancedMesh){if(!o.boundingBox)o.computeBoundingBox();box.copy(o.boundingBox).applyMatrix4(o.matrixWorld);}
  else{if(!g.boundingBox)g.computeBoundingBox();box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);}
  s.bounds.union(box);s.group.add(o);o.updateMatrix();o.matrixAutoUpdate=false;s.count++;s.instances+=o.isInstancedMesh?o.count:1;staticCount++;
  if(o.userData.facadeDetail){s.details.push({mesh:o,bounds:box.clone()});detailMeshes.push(o);}
 }
 // Freeze only immutable sector transforms. Scene traversal no longer recomputes these matrices every frame.
 for(const s of sectors.values()){s.group.updateMatrixWorld(true);s.group.traverse(o=>{o.matrixWorldAutoUpdate=false;o.matrixAutoUpdate=false;});s.group.updateMatrixWorld=()=>{};}
 function distance(b,p){return Math.hypot(Math.max(b.min.x-p.x,0,p.x-b.max.x),Math.max(b.min.z-p.z,0,p.z-b.max.z));}
 const frustum=new T.Frustum(),pv=new T.Matrix4();
 let snapshot={staticCount,sectors:sectors.size,visibleSectors:0,visibleMeshes:0,visibleInstances:0,detailMeshes:detailMeshes.length,hiddenDetails:0};
 function update(camera,far,quality,zoom=false,shadowRange=0){
  camera.updateMatrixWorld();pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(pv);
  const detailRange=(quality==='Ultra'?240:quality==='High'?145:quality==='Medium'?95:60)*(zoom?1.7:1);
  let visibleSectors=0,visibleMeshes=0,visibleInstances=0,hiddenDetails=0;
  for(const s of sectors.values()){
   const d=distance(s.bounds,camera.position);
   // Preserve off-screen shadow casters in the shadow region.
   s.group.visible=d<=far+20&&(d<shadowRange||frustum.intersectsBox(s.bounds));
   if(s.group.visible){visibleSectors++;visibleMeshes+=s.count;visibleInstances+=s.instances;}
   for(const detail of s.details){detail.mesh.visible=distance(detail.bounds,camera.position)<detailRange;if(s.group.visible&&!detail.mesh.visible){hiddenDetails++;visibleMeshes--;visibleInstances-=detail.mesh.count;}}
  }
  snapshot={staticCount,sectors:sectors.size,visibleSectors,visibleMeshes,visibleInstances,detailMeshes:detailMeshes.length,hiddenDetails};
  return snapshot;
 }
 return {update,stats:()=>snapshot,sectors};
}
