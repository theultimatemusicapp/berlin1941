// Arcade building state swaps. Ownership keeps batched windows, solid walls,
// decorative meshes and colliders synchronized without unbatching the city.
export function beginBuilding(A,x,z,w,d,h){
 const b={id:'block-'+A.destructibleBuildings.length,x,z,w,d,h,meshes:[],instances:[],colliders:[],start:A.scene.children.length,colliderStart:A.colliders.length,damaged:false};
 A.facadeBatcher.setOwner(b);return b;
}
export function finishBuilding(A,b){
 b.meshes=A.scene.children.slice(b.start);b.colliders=A.colliders.slice(b.colliderStart);
 for(const m of b.meshes)m.userData.destructOwner=b;
 A.facadeBatcher.setOwner(null);A.destructibleBuildings.push(b);return b;
}
export function createDestruction(A){
 const {THREE:T,scene,colliders,destructibleBuildings:records,std}=A;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),zero=new T.Matrix4().makeScale(0,0,0),dummy=new T.Object3D();
 const rubbleMat=std(0x7a7060,{roughness:1}),brick=std(0x78594a,{roughness:.95}),char=std(0x3f3831,{roughness:1});
 const unit=new T.BoxGeometry(1,1,1),craters=[],stats={destroyed:0,impacts:0};
 let randomSeed=1;
 const rnd=()=>{randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;return randomSeed/4294967296;};
 const removeCollider=c=>{const i=colliders.indexOf(c);if(i>=0)colliders.splice(i,1);};
 function ruin(b){
  const g=new T.Group();g.position.set(b.x,0,b.z);g.name='Damaged '+b.id;
  randomSeed=123+b.id.split('-').at(-1)*617;const debris=new T.InstancedMesh(unit,rubbleMat,36);debris.castShadow=true;debris.receiveShadow=true;
  for(let i=0;i<36;i++){const s=.45+rnd()*1.65;dummy.position.set((rnd()-.5)*b.w*.92,s*.3,(rnd()-.5)*b.d*.92);dummy.rotation.set((rnd()-.5)*.9,rnd()*6.28,(rnd()-.5)*.8);dummy.scale.set(s*(1+rnd()),s*.55,s*(1+rnd()));dummy.updateMatrix();debris.setMatrixAt(i,dummy.matrix);}
  debris.instanceMatrix.needsUpdate=true;debris.computeBoundingSphere();g.add(debris);
  const wallColliders=[];
  // Sparse surviving wall fragments, with real walkable gaps, not an invisible original block.
  for(const [x,z,w,d,h] of [[-b.w*.47,0,.75,b.d*.33,Math.min(5.5,b.h*.30)],[b.w*.10,b.d*.46,b.w*.43,.75,Math.min(3.1,b.h*.18)],[-b.w*.28,-b.d*.46,b.w*.32,.80,Math.min(4,b.h*.22)]]){
   const m=new T.Mesh(unit,brick);m.position.set(x,h*.5,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;g.add(m);
   const top=new T.Mesh(unit,char);top.position.set(x,h+.1,z);top.scale.set(w*.93,.24,d*.93);g.add(top);
   wallColliders.push({min:V(b.x+x-w/2,0,b.z+z-d/2),max:V(b.x+x+w/2,h,b.z+z+d/2),tag:'ruin'});
  }
  const foundation=new T.Mesh(unit,char);foundation.position.y=.04;foundation.scale.set(b.w*.91,.08,b.d*.91);foundation.receiveShadow=true;g.add(foundation);
  scene.add(g);b.ruin=g;b.ruinColliders=wallColliders;return g;
 }
 function setDamaged(b,on){
  if(b.damaged===on)return;
  b.damaged=on;
  if(on){
   b.hiddenMeshes=[];
   for(const m of b.meshes)if(m.parent){b.hiddenMeshes.push({m,parent:m.parent});m.parent.remove(m);}
   for(const i of b.instances){if(!i.matrix){i.matrix=new T.Matrix4();i.mesh.getMatrixAt(i.index,i.matrix);}i.mesh.setMatrixAt(i.index,zero);i.mesh.instanceMatrix.needsUpdate=true;}
   for(const c of b.colliders)removeCollider(c);
   if(!b.ruin)ruin(b);else b.ruin.visible=true;
   for(const c of b.ruinColliders)if(!colliders.includes(c))colliders.push(c);
   stats.destroyed++;
  }else{
   for(const {m,parent} of b.hiddenMeshes||[])parent.add(m);
   for(const i of b.instances){if(i.matrix){i.mesh.setMatrixAt(i.index,i.matrix);i.mesh.instanceMatrix.needsUpdate=true;}}
   for(const c of b.colliders)if(!colliders.includes(c))colliders.push(c);
   for(const c of b.ruinColliders||[])removeCollider(c);
   if(b.ruin)b.ruin.visible=false;stats.destroyed--;
  }
 }
 function crater(x,z,r){
  // A shallow, procedural visual crater above the immutable terrain plane.
  // It uses layered irregular concentric geometry; there is no terrain mesh rebuild.
  const g=new T.Group();g.position.set(x,.16,z);g.name='Shell crater';
  const pts=[],colors=[],segments=44;randomSeed=Math.floor((x+1500)*213+(z+800)*37);
  const palette=[new T.Color(0x241c18),new T.Color(0x382c24),new T.Color(0x625044),new T.Color(0x856e57)];
  const rings=[0,.54,.80,1.0],heights=[.016,.026,.18,.005],rad=Array.from({length:segments},()=>.90+rnd()*.2);
  function vertex(k,i){const a=i/segments*Math.PI*2,j=i%segments,s=rings[k]*r*rad[j];pts.push(Math.sin(a)*s,heights[k],Math.cos(a)*s);const c=palette[k];colors.push(c.r,c.g,c.b);}
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<segments;i++){vertex(k,i);vertex(k+1,i);vertex(k+1,i+1);vertex(k,i);vertex(k+1,i+1);vertex(k,i+1);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));m.receiveShadow=true;g.add(m);scene.add(g);
  craters.push({g,x,z,r});if(craters.length>18){const old=craters.shift();scene.remove(old.g);old.g.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}
 }
 function impact(p,r=28){
  const hit=[];for(const b of records){if(b.damaged)continue;const d=Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w/2),Math.max(0,Math.abs(p.z-b.z)-b.d/2));if(d<=r)hit.push(b);}
  for(const b of hit)setDamaged(b,true);
  crater(p.x,p.z,Math.min(10,r*.38));stats.impacts++;return hit;
 }
 function snapshot(){return{damaged:records.filter(b=>b.damaged).map(b=>b.id),craters:craters.map(({x,z,r})=>({x,z,r}))};}
 function restore(s){const ids=new Set(s?.damaged||[]);for(const b of records)setDamaged(b,ids.has(b.id));for(const c of craters.splice(0)){scene.remove(c.g);c.g.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}
  for(const c of (s?.craters||[]).slice(-18))if(Number.isFinite(c.x)&&Number.isFinite(c.z)&&Number.isFinite(c.r))crater(c.x,c.z,Math.max(2,Math.min(12,c.r)));
 }
 return {impact,setDamaged,snapshot,restore,records,stats,craters};
}
