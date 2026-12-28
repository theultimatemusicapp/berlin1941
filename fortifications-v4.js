// Original period-inspired watchtowers and wire obstacles.
export function buildFortifications(T,scene,colliders,spawnGuard){
 const wood=new T.MeshStandardMaterial({color:0x5d5040,roughness:.94}),plank=new T.MeshStandardMaterial({color:0x786a55,roughness:.9}),steel=new T.MeshStandardMaterial({color:0x555c59,roughness:.8,metalness:.45}),roof=new T.MeshStandardMaterial({color:0x43463d,roughness:.91}),sand=new T.MeshStandardMaterial({color:0x8e8062,roughness:1});
 const box=(g,w,h,d,x,y,z,mat=wood)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
 const beam=(g,a,b,w,mat=wood)=>{const av=new T.Vector3(...a),bv=new T.Vector3(...b),dir=bv.clone().sub(av),m=box(g,w,dir.length(),w,...av.add(bv).multiplyScalar(.5).toArray(),mat);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m;};
 const towers=[],fences=[];
 function clear(x,z,pad=2.4){return !colliders.some(c=>c.max.y>.5&&x>c.min.x-pad&&x<c.max.x+pad&&z>c.min.z-pad&&z<c.max.z+pad);}
 function tower(x,z){const g=new T.Group();g.position.set(x,0,z);const h=5.4;
   for(const sx of [-1,1])for(const sz of [-1,1]){beam(g,[sx*1.36,0,sz*1.36],[sx*1.04,h,sz*1.04],.23);box(g,.45,.18,.45,sx*1.36,.09,sz*1.36,sand);}
   for(const s of [-1,1]){beam(g,[-1.3,.6,s*1.3],[1.1,h-.4,s*1.1],.14);beam(g,[1.3,.6,s*1.3],[-1.1,h-.4,s*1.1],.14);beam(g,[s*1.3,.6,-1.3],[s*1.1,h-.4,1.1],.14);beam(g,[s*1.3,.6,1.3],[s*1.1,h-.4,-1.1],.14);}
   box(g,3.05,.24,3.05,0,h,0,plank);
   for(const s of [-1,1]){box(g,2.96,.86,.14,0,h+.55,s*1.46,plank);box(g,.14,.86,2.96,s*1.46,h+.55,0,plank);box(g,3.1,.12,.21,0,h+1.02,s*1.46,wood);box(g,.21,.12,3.1,s*1.46,h+1.02,0,wood);}
   for(const sx of [-1,1])for(const sz of [-1,1])box(g,.16,1.9,.16,sx*1.38,h+1.08,sz*1.38);
   const top=new T.Mesh(new T.ConeGeometry(2.55,.85,4),roof);top.rotation.y=Math.PI/4;top.position.y=h+2.27;top.castShadow=true;g.add(top);
   for(const s of [-1,1])beam(g,[s*.42,0,1.7],[s*.42,h+.2,1.4],.10,steel);
   for(let y=.35;y<h;y+=.38)beam(g,[-.43,y,1.7-y*.05],[.43,y,1.7-y*.05],.07,steel);
   const lamp=new T.Mesh(new T.CylinderGeometry(.28,.17,.31,12),steel);lamp.rotation.x=Math.PI/2;lamp.position.set(0,h+1.35,-1.53);g.add(lamp);
   const lens=new T.Mesh(new T.CircleGeometry(.22,16),new T.MeshBasicMaterial({color:0xf2ddb1}));lens.position.set(0,h+1.35,-1.7);lens.rotation.y=Math.PI;g.add(lens);
   scene.add(g);colliders.push({min:new T.Vector3(x-1.55,0,z-1.55),max:new T.Vector3(x+1.55,h+.13,z+1.55),tag:'tower'});
   const n=spawnGuard(x,z,h+.13);towers.push({g,n,x,z});
 }
 function fence(x,z,len){const g=new T.Group();g.position.set(x,0,z);const vertices=[];
   for(let i=0;i<=len;i+=2.5){box(g,.12,1.65,.12,i, .825,0,steel);beam(g,[i,1.65,0],[i+.32,1.95,0],.09,steel);}
   for(const y of [.46,.91,1.36,1.88]){for(let i=0;i<len;i+=.25){const j=Math.min(i+.25,len);vertices.push(i,y,0,j,y,0);if(Math.floor(i*4)%3===0){vertices.push(i-.07,y-.07,0,i+.07,y+.07,0,i-.07,y+.07,0,i+.07,y-.07,0);}}}
   for(let i=0;i<len/.52;i++){const start=i*.52;for(let k=0;k<12;k++){const a=k/12*Math.PI*2,b=(k+1)/12*Math.PI*2;vertices.push(start+Math.sin(a)*.22,1.65+Math.cos(a)*.34,Math.sin(a)*.29,start+Math.sin(b)*.22,1.65+Math.cos(b)*.34,Math.sin(b)*.29);}}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0x333b38})));
   scene.add(g);colliders.push({min:new T.Vector3(x,0,z-.21),max:new T.Vector3(x+len,1.8,z+.21),tag:'wire',mesh:g});fences.push(g);
 }
 // Roadside positions, selected only when unobstructed. No mission gate or street is closed.
 for(const [x,z] of [[330,39],[180,-42],[-90,39],[-335,-43],[-590,42]]){
   let found=false;for(const off of [0,5,-5,10,-10,15])if(!found&&clear(x+off,z)){tower(x+off,z);found=true;}
 }
 for(const t of towers){let side=t.z>0?1:-1;for(const [x,z] of [[t.x+3,t.z+side*3],[t.x-15,t.z+side*3]]){const len=10;if(Array.from({length:6},(_,i)=>clear(x+i*2,z,.4)).every(Boolean))fence(x,z,len);}}
 return {towers,fences};
}
