// Original rounded 1930s/1940s-inspired sedan shell. All shapes authored locally.
export function buildSedan(T,group,paint,chrome,glass,hide){
 for(const o of hide)o.visible=false;
 const rubber=new T.MeshStandardMaterial({color:0x292927,roughness:.95});
 const seat=new T.MeshStandardMaterial({color:0x5b4934,roughness:.92});
 const dark=new T.MeshStandardMaterial({color:0x222422,roughness:.7,metalness:.1});
 const windows=[],bodyParts=[];
 function mesh(geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
 function shell(rings,mat,segments=24){
  const p=[],uv=[],idx=[];
  for(let r=0;r<rings.length;r++){const [z,w,base,top]=rings[r];for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2;const x=Math.sin(a)*w,y=(base+top)/2+Math.cos(a)*(top-base)/2;p.push(x,y,z);uv.push(i/segments,r/(rings.length-1));}}
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<segments;i++){const a=r*(segments+1)+i,b=a+segments+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(g,mat);
 }
 bodyParts.push(shell([[-2.02,.05,.68,.76],[-1.91,.55,.46,1.02],[-1.68,.73,.38,1.13],[-1.18,.82,.34,1.19],[-.55,.86,.34,1.19],[.35,.87,.34,1.17],[1.13,.82,.36,1.12],[1.64,.74,.42,1.02],[1.91,.51,.49,.91],[2,.025,.7,.76]],paint));
 // Rounded roof and curved fenders.
 bodyParts.push(shell([[-.97,.02,1.65,1.66],[-.76,.51,1.62,1.84],[-.5,.67,1.74,1.99],[.15,.68,1.75,2.03],[.57,.60,1.69,1.93],[.85,.42,1.60,1.78],[1.0,.02,1.57,1.59]],paint));
 function quad(points,mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();const m=mesh(g,mat);m.material.side=T.DoubleSide;return m;}
 const windowMat=glass.clone();windowMat.transparent=true;windowMat.opacity=.42;windowMat.depthWrite=false;windowMat.roughness=.12;
 windows.push(quad([[-.61,1.12,-.99],[.61,1.12,-.99],[.49,1.70,-.72],[-.49,1.70,-.72]],windowMat));
 windows.push(quad([[.61,1.13,.98],[-.61,1.13,.98],[-.42,1.65,.77],[.42,1.65,.77]],windowMat));
 function bar(a,b,w,mat){const va=new T.Vector3(...a),vb=new T.Vector3(...b),d=vb.clone().sub(va),o=mesh(new T.CylinderGeometry(w,w,d.length(),8),mat);o.position.copy(va.add(vb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
 for(const side of [-1,1]){
  for(const [z0,z1] of [[-.91,-.12],[-.06,.88]]){
   const x=side*.74,xt=side*.59;
   windows.push(quad([[x,1.14,z0],[x,1.14,z1],[xt,1.73,z1*.78],[xt,1.73,z0*.78]],windowMat));
   bar([x,1.14,z0],[xt,1.73,z0*.78],.027,paint);
   bar([x,1.14,z1],[xt,1.73,z1*.78],.026,paint);
   bar([xt,1.73,z0*.78],[xt,1.73,z1*.78],.022,chrome);
  }
  for(const z of [-1.22,1.22]){
   const f=mesh(new T.TorusGeometry(.49,.105,12,28,Math.PI),paint,side*.84,.48,z);f.rotation.y=Math.PI/2;
   const liner=mesh(new T.TorusGeometry(.43,.034,8,24,Math.PI),rubber,side*.845,.48,z);liner.rotation.y=Math.PI/2;
  }
  for(const z of [-.37,.46]){const handle=mesh(new T.BoxGeometry(.028,.036,.16),chrome,side*.855,1.13,z);}
  const running=mesh(new T.BoxGeometry(.25,.075,2.54),dark,side*.88,.35,0);
 }
 for(const side of [-1,1]){
  mesh(new T.BoxGeometry(.5,.15,.53),seat,side*.29,.96,-.1);
  const back=mesh(new T.BoxGeometry(.5,.52,.13),seat,side*.29,1.22,.19);back.rotation.x=-.13;
 }
 mesh(new T.BoxGeometry(1.21,.13,.48),seat,0,.98,.72);
 mesh(new T.BoxGeometry(1.3,.17,.16),dark,0,1.23,-.76);
 const steering=mesh(new T.TorusGeometry(.145,.02,8,22),dark,-.3,1.35,-.59);steering.rotation.x=.4;
 bar([-.3,1.25,-.73],[-.3,1.35,-.59],.023,chrome);
 // Vertical radiator trim and front/rear bumper curves.
 for(let i=0;i<9;i++)bar([-.35+i*.087,.63,-1.985],[-.30+i*.075,.96,-1.97],.012,chrome);
 for(const side of [-1,1]){bar([side*.15,.45,-2.05],[side*.85,.45,-1.87],.046,chrome);bar([side*.15,.45,2.01],[side*.8,.45,1.84],.046,chrome);}
 return {windows,bodyParts};
}
