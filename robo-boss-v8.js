// Original dieselpunk final boss. Local-space articulated volumes are shared by
// rendering and hit detection; the encounter runs on simulation time.
import {segmentBox,segmentSphere} from './combat-v3.js?v=10';
export function createRoboBoss(A,n){
 const {THREE:T,scene,player,std,spatial,sound,gibs,vehicles,colliders,msg}=A;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 n.group.updateMatrixWorld(true);
 const originalHeight=new T.Box3().setFromObject(n.group).getSize(V()).y;
 n.group.clear();n.group.scale.setScalar(1);n.group.rotation.set(0,0,0);
 const root=new T.Group();n.group.add(root);root.name='Original dieselpunk siege automaton';
 const metal=std(0x87908c,{metalness:.43,roughness:.58}),dark=std(0x394242,{metalness:.5,roughness:.58}),
  edge=std(0xa9aaa0,{metalness:.5,roughness:.42}),rust=std(0x624536,{metalness:.48,roughness:.78}),
  brass=std(0xa59167,{metalness:.48,roughness:.48}),rubber=std(0x252628,{roughness:.95}),
  skin=std(0x999184,{metalness:.55,roughness:.52}),black=std(0x181c1d,{roughness:.75}),
  glow=new T.MeshStandardMaterial({color:0xa3140c,emissive:0xff0802,emissiveIntensity:1.25,roughness:.42}),
  hot=new T.MeshBasicMaterial({color:0xffb04b});
 // Original procedural oxidized steel: subtle speckling, vertical scuffs and scratches.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d');ctx.fillStyle='#b6beb7';ctx.fillRect(0,0,256,256);
 let seed=745;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<1050;i++){const v=rand();ctx.fillStyle=v<.1?'rgba(82,61,43,.25)':v<.45?'rgba(42,50,48,.12)':'rgba(235,239,232,.12)';ctx.fillRect(rand()*256,rand()*256,1+rand()*4,1+rand()*11);}
 for(let i=0;i<35;i++){ctx.fillStyle='rgba(26,31,30,.12)';ctx.fillRect(rand()*256,rand()*256,1,15+rand()*60);}
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;metal.map=texture;metal.needsUpdate=true;
 const eyes=new T.MeshBasicMaterial({color:0xff2018});
 const pieces=[],armour=[],weak=[],joints=[],vents=[];
 function group(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
 function mesh(parent,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 function box(parent,w,h,d,x,y,z,mat,hit=false){const m=mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);if(hit)pieces.push({m,w,h,d});return m;}
 function cyl(parent,r1,r2,h,x,y,z,mat,axis='y',seg=16){const m=mesh(parent,new T.CylinderGeometry(r1,r2,h,seg),mat,x,y,z);if(axis==='z')m.rotation.x=Math.PI/2;if(axis==='x')m.rotation.z=Math.PI/2;return m;}
 function ball(parent,r,x,y,z,mat,sx=1,sy=1,sz=1){const m=mesh(parent,new T.SphereGeometry(r,16,10),mat,x,y,z);m.scale.set(sx,sy,sz);return m;}
 function plate(parent,w,h,d,x,y,z,mat,phase=0){const g=group(parent,x,y,z),s=new T.Shape(),c=Math.min(w,h)*.15;
  s.moveTo(-w/2+c,-h/2);s.lineTo(w/2-c,-h/2);s.lineTo(w/2,-h/2+c);s.lineTo(w/2,h/2-c);s.lineTo(w/2-c,h/2);s.lineTo(-w/2+c,h/2);s.lineTo(-w/2,h/2-c);s.lineTo(-w/2,-h/2+c);s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.065,bevelSize:.065,bevelSegments:1,steps:1});geo.translate(0,0,-d/2);
  const m=mesh(g,geo,mat,0,0,0);pieces.push({m:g,w:w+.15,h:h+.15,d:d+.15});
  for(const a of [-1,1])for(const b of [-1,1])ball(g,.095,a*(w*.5-c-.04),b*(h*.5-.16),d/2+.04,edge,1,1,.63);
  if(h>1.35)for(const a of [-1,1])for(let i=1;i<Math.floor(h/.55);i++)ball(g,.082,a*(w*.5-.12),-h*.5+.3+i*.46,d/2+.05,edge,1,1,.6);
  if(w>2)for(const b of [-1,1])for(let i=1;i<Math.floor(w/.55);i++)ball(g,.082,-w*.5+.3+i*.46,b*(h*.5-.14),d/2+.05,edge,1,1,.6);
  if(phase)armour.push({g,phase,parent,home:g.position.clone(),detached:false});return g;
 }
 function piston(parent,x,y,z,len){const p=group(parent,x,y,z);cyl(p,.23,.25,len,0,0,0,dark);const rod=cyl(p,.115,.115,len*.8,0,-len*.42,0,edge);joints.push({rod,base:rod.position.y,phase:x*2});return p;}
 const hips=group(root,0,5.95,0);
 box(hips,3.4,1.2,2.3,0,0,0,dark,true);plate(hips,3.55,.95,.35,0,-.04,1.26,metal);
 const legs=[];
 for(const s of [-1,1]){
  const thigh=group(hips,s*1.37,-.25,0),knee=group(thigh,0,-2.35,0),ankle=group(knee,0,-2.3,0);
  box(thigh,1.25,2.15,1.38,0,-1.08,0,dark,true);plate(thigh,1.45,1.75,.42,0,-1.03,.88,metal,2);
  piston(thigh,s*.66,-.98,-.43,1.45);cyl(knee,.57,.57,1.65,0,0,0,edge,'x');
  box(knee,1.45,2.0,1.35,0,-1.04,0,dark,true);plate(knee,1.62,1.7,.55,0,-1.04,.82,metal,2);
  piston(knee,s*.75,-.9,-.42,1.4);
  box(ankle,1.82,1.0,2.6,0,-.32,.38,rubber,true);plate(ankle,1.75,.70,.25,0,-.32,1.66,metal);
  for(let k=0;k<5;k++)box(ankle,1.91,.14,.22,0,-.83,-.55+k*.49,dark);
  legs.push({thigh,knee,ankle,s});
 }
 const torso=group(root,0,6.45,0);
 box(torso,3.65,3.5,2.6,0,1.6,0,dark,true);
 plate(torso,3.7,2.7,.65,0,1.65,1.42,metal,2);
 plate(torso,2.75,.8,.45,0,3.0,1.5,edge,2);
 for(const s of [-1,1]){
  plate(torso,1.15,2.7,.45,s*1.85,1.55,.7,metal,3).rotation.y=s*.48;
  cyl(torso,.42,.46,2.3,s*1.54,1.4,-1.45,brass);
  for(let k=0;k<5;k++)box(torso,.63,.12,.21,s*1.54,.64+k*.35,-1.88,edge);
  const v=group(torso,s*1.25,3.55,-.9);cyl(v,.32,.42,.95,0,.43,0,rust);cyl(v,.43,.43,.18,0,.98,0,edge);vents.push(v);
  for(let k=0;k<3;k++)box(torso,.8,.12,.13,s*.95,2.39-k*.26,1.82,dark);
 }
 function core(parent,x,y,z,r,phase){const g=group(parent,x,y,z);cyl(g,r*1.26,r*1.26,.27,0,0,0,brass,'z');const light=ball(g,r,0,0,.2,glow,1,1,.55);g.visible=phase===1;weak.push({g,light,r,phase});for(let i=0;i<8;i++){const a=i*Math.PI/4;ball(g,.07,Math.cos(a)*r*1.16,Math.sin(a)*r*1.16,.16,edge);}return g;}
 core(torso,0,1.58,1.64,.72,2);core(torso,-1.31,2.3,1.42,.34,3);core(torso,1.31,2.3,1.42,.34,3);
 const head=group(root,0,10.15,0);
 box(head,1.72,1.7,1.62,0,.64,0,dark,true);plate(head,1.68,1.42,.36,0,.78,.85,skin);
 // Original sculpted mask, severe brow, staggered hair-like steel fins and small dark moustache.
 plate(head,1.8,.42,.36,0,1.48,.84,black);
 for(let i=0;i<5;i++){const h=box(head,.25,.44,.15,-.65+i*.29,1.43+(4-i)*.035,1.08,black);h.rotation.z=-.28;}
 box(head,.19,.42,.26,0,.69,1.14,skin);
 box(head,.39,.16,.11,0,.39,1.12,black);
 box(head,.73,.09,.10,0,.18,1.13,black);
 for(const s of [-1,1]){box(head,.53,.20,.14,s*.42,.95,1.09,dark);ball(head,.19,s*.42,.94,1.19,eyes,1,.58,.5);cyl(head,.34,.34,.25,s*1.0,.72,0,edge,'x');}
 cyl(head,.53,.65,.45,0,-.18,0,brass);
 const arms=[];
 for(const s of [-1,1]){
  const shoulder=group(torso,s*2.25,2.52,0);cyl(shoulder,.72,.72,.7,0,0,0,edge,'x');
  plate(shoulder,1.75,1.55,.62,0,-.1,.68,metal,2);
  const upper=group(shoulder,s*.28,-.52,0),elbow=group(upper,0,-1.9,0);
  box(upper,1.1,1.85,1.3,0,-.75,0,dark,true);piston(upper,s*.58,-.68,-.25,1.38);
  cyl(elbow,.53,.53,1.25,0,0,0,edge,'x');box(elbow,1.4,1.7,1.5,0,-.76,0,metal,true);plate(elbow,1.38,1.28,.35,0,-.78,.88,edge,3);
  if(s===1){const gun=group(elbow,0,-1.4,.85);box(gun,1.02,.89,1.6,0,0,0,dark,true);
   for(const x of [-.33,0,.33]){cyl(gun,.13,.14,2.15,x,0,1.42,edge,'z');cyl(gun,.22,.22,.28,x,0,2.49,dark,'z');}
   arms.push({shoulder,upper,elbow,gun,muzzle:group(gun,0,0,2.65),s});
  }else {const launcher=group(elbow,0,-.82,.89);box(launcher,1.43,1.5,1.24,0,0,0,dark,true);
   for(const x of [-.38,.38])for(const y of [-.39,.39]){cyl(launcher,.31,.31,1.2,x,y,.38,edge,'z');cyl(launcher,.23,.23,.06,x,y,1.01,black,'z');}
   arms.push({shoulder,upper,elbow,launcher,muzzle:group(launcher,0,0,1.15),s});
  }
 }
 // Determine sixfold scale using original boss's actual rendered bounds.
 root.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(root),rawHeight=bounds.getSize(V()).y;
 const scale=originalHeight*6/rawHeight;root.scale.setScalar(scale);root.position.y=-bounds.min.y*scale;
 const height=originalHeight*6,radius=3.85*scale,home=n.pos.clone();
 n.mechHeight=height;n.mechRadius=radius;n.fireRange=85;
 let phase=1,intro=0,introduced=false,attack=null,cooldown=2,age=0,walk=0,lastStep=0,shake=0,fall=0,dead=false,sequence=0,steam=0;
 const fx=[],cracks=[],stats={steps:0,crushedCars:0,crushedFences:0,attacks:{stomp:0,gun:0,rockets:0,laser:0},phaseChanges:0};
 const angle=(x,z)=>Math.atan2(x,z),diff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 function fxAdd(m,life,update){scene.add(m);fx.push({m,life,max:life,update});return m;}
 function ring(p,r,color=0xff9c22,life=1.3){const m=new T.Mesh(new T.RingGeometry(.88,1,52),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.16,p.z);m.scale.setScalar(r);return fxAdd(m,life,(dt,f)=>m.material.opacity=.45+.4*Math.sin(f*20)**2);}
 function line(a,b,color,width=.08,life=.1){const m=new T.Mesh(new T.CylinderGeometry(width,width,a.distanceTo(b),8),new T.MeshBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false}));m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return fxAdd(m,life,(dt,f)=>m.material.opacity=f);}
 function puff(p,size=1,life=1.3,color=0x77746c){const m=new T.Mesh(new T.SphereGeometry(size,7,5),new T.MeshBasicMaterial({color,transparent:true,opacity:.42,depthWrite:false}));m.position.copy(p);return fxAdd(m,life,(dt,f)=>{m.position.y+=dt*2;m.scale.addScalar(dt*.6);m.material.opacity=f*.42;});}
 function crack(p){const points=[];for(let i=0;i<7;i++){const a=i*Math.PI*2/7+Math.random()*.35;let x=p.x,z=p.z;for(let j=0;j<3;j++){const nx=x+Math.sin(a+(Math.random()-.5)*.75)*(.48+j*.52),nz=z+Math.cos(a+(Math.random()-.5)*.75)*(.48+j*.52);points.push(x,.145,z,nx,.145,nz);x=nx;z=nz;}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));const m=new T.LineSegments(g,new T.LineBasicMaterial({color:0x1b1817}));scene.add(m);cracks.push(m);
  if(cracks.length>36){const old=cracks.shift();scene.remove(old);old.geometry.dispose();old.material.dispose();}}
 const arena={minX:-732,maxX:-654,minZ:-27,maxZ:27};
 function blocked(x,z){if(x<arena.minX||x>arena.maxX||z<arena.minZ||z>arena.maxZ)return true;return spatial.near(x,z,radius+.5).some(c=>c.max.y>1.8&&c.min.y<height&&c.tag!=='wire'&&c.tag!=='small'&&x>c.min.x-radius&&x<c.max.x+radius&&z>c.min.z-radius&&z<c.max.z+radius);}
 // Keep the encounter on the wide boulevard. Never path through solid buildings.
 function safeStart(){for(const dz of [0,-7,7,-14,14,21,-21])for(const dx of [0,8,-8,16,-16,24,-24,36,-36]){const x=home.x+dx,z=home.z+dz;if(!blocked(x,z)){n.pos.set(x,0,z);return;}}}
 safeStart();home.copy(n.pos);
 // Short, breakable defensive barriers in the open boss arena, clear of the gate.
 for(const [x,z] of [[-700,-12],[-683,14],[-724,11]]){const g=group(scene,x,0,z),length=7;
  for(let i=0;i<=3;i++)box(g,.14,1.8,.14,i*length/3-length/2,.9,0,edge);
  for(const y of [.55,1.12,1.65])box(g,length,.07,.07,0,y,0,dark);
  const verts=[];for(let i=0;i<20;i++){const bx=-length/2+i*length/20;verts.push(bx,1.65,0,bx+.11,1.9,.14,bx,1.65,0,bx+.11,1.9,-.14);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0x4f5751})));
  colliders.push({min:V(x-length/2,0,z-.18),max:V(x+length/2,1.9,z+.18),tag:'wire',mesh:g});}
 function crush(){for(const c of vehicles){if(c.dead||c._roboCrushed)continue;const d=Math.hypot(c.pos.x-n.pos.x,c.pos.z-n.pos.z);if(d>radius+1.2)continue;
   c._roboCrushed=true;c.hp=0;c.speed=0;c.tyreDamaged=true;c.group.scale.y*=.5;c.group.rotation.z=.12;c.group.position.y=c.pos.y;stats.crushedCars++;puff(c.pos.clone().add(V(0,1,0)),.8);sound.burst(140,.3,.11);}
  for(const c of spatial.near(n.pos.x,n.pos.z,radius)){if(c.tag!=='wire')continue;const x=clamp(n.pos.x,c.min.x,c.max.x),z=clamp(n.pos.z,c.min.z,c.max.z);if(Math.hypot(x-n.pos.x,z-n.pos.z)>radius)continue;
   if(c.mesh){c.mesh.rotation.x=Math.PI*.42;c.mesh.position.y=-.45;}const i=colliders.indexOf(c);if(i>=0)colliders.splice(i,1);stats.crushedFences++;puff(V(x,.45,z),.5);}}
 function impact(p,power=1){shake=Math.max(shake,.34*power);crack(p);puff(p.clone().add(V(0,.6,0)),.7*power);sound.burst(60,.26,.24);crush();}
 function hurt(d){if(player.spawnProtect>0||player.hp<=0)return;player.hp=Math.max(0,player.hp-d*(player.inCar?.35:1));}
 function horizontal(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
 function rayDist(p,a,b){const x=b.x-a.x,z=b.z-a.z,t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1),0,1);return Math.hypot(p.x-a.x-t*x,p.z-a.z-t*z);}
 function point(a,r){return V(n.pos.x+Math.sin(a)*r,.16,n.pos.z+Math.cos(a)*r);}
 function cover(a,b){for(const c of spatial.query(a.x,a.z,b.x,b.z)){if(c.max.y<1.1||c.tag==='wire')continue;const h=segmentBox(a,b,c.min,c.max);if(h&&h.t>.02&&h.t<.98)return true;}return false;}
 function begin(type){
  const aim=angle(player.pos.x-n.pos.x,player.pos.z-n.pos.z),target=player.pos.clone();target.y=.16;
  const warn={stomp:1.35,gun:1.1,rockets:1.8,laser:1.7}[type];
  attack={type,aim,target,clock:0,warn,fired:false,next:0,hit:false,marks:[]};
  if(type==='stomp'){attack.r=12*scale;attack.marks.push(ring(n.pos,attack.r,0xffa020,warn+.6));msg('ROBO-BOSS: STOMP — leave the orange circle!',1900);}
  if(type==='gun'){attack.marks.push(line(n.pos.clone().add(V(0,.2,0)),point(aim,80),0xffb444,.13,warn));msg('ROBO-BOSS: GUN ARM CHARGING — dodge sideways!',1800);}
  if(type==='rockets'){attack.points=[target,target.clone().add(V(5,0,4)),target.clone().add(V(-5,0,-4))];for(const p of attack.points)attack.marks.push(ring(p,5.3,0xff5332,warn+1.25));msg('ROBO-BOSS: ROCKET VOLLEY — move off the markers!',2300);}
  if(type==='laser'){for(let i=0;i<9;i++)attack.marks.push(line(n.pos.clone().add(V(0,.17,0)),point(aim-.63+i*.1575,72),0xff5533,.055,warn));msg('ROBO-BOSS: EYE LASER — escape the red sweep!',2400);}
  sound.burst(370,.18,.12);stats.attacks[type]++;
 }
 function finish(){attack=null;cooldown=phase===3?1.65:phase===2?2.2:2.7;}
 function tickAttack(dt){const a=attack;a.clock+=dt;const t=a.clock-a.warn;
  if(t<0){if(a.type==='stomp'){const k=Math.sin(a.clock/a.warn*Math.PI);legs[0].thigh.rotation.x=-k*.27;legs[0].knee.rotation.x=k*.42;}if(a.type==='gun')arms[1].elbow.rotation.x=-.24;if(a.type==='rockets')arms[0].elbow.rotation.x=-.35;return;}
  if(a.type==='stomp'){if(!a.fired){a.fired=true;impact(n.pos,2.3);const r=ring(n.pos,a.r,0xffd06c,.65);r.material.opacity=.9;if(horizontal(n.pos,player.pos)<a.r&&player.pos.y<1.0)hurt(28);}
   if(t>.65)finish();}
  if(a.type==='gun'){if(t>a.next&&t<1.35){a.next+=.16;n.group.updateMatrixWorld(true);const source=arms[1].muzzle.getWorldPosition(V()),dest=point(a.aim,80);dest.y=1.3;line(source,dest,0xffe077,.075,.13);sound.burst(180,.08,.12);
    if(rayDist(player.pos,n.pos,dest)<2.0&&horizontal(n.pos,player.pos)<80&&!cover(source,player.pos.clone().add(V(0,1.3,0))))hurt(5);}
   if(t>1.45)finish();}
  if(a.type==='rockets'){if(!a.fired){a.fired=true;n.group.updateMatrixWorld(true);const src=arms[0].muzzle.getWorldPosition(V());for(const p of a.points){const m=new T.Mesh(new T.CylinderGeometry(.12,.19,.85,9),new T.MeshBasicMaterial({color:0xffad63}));m.position.copy(src);m.quaternion.setFromUnitVectors(V(0,1,0),p.clone().sub(src).normalize());fxAdd(m,.62,(dt,f)=>{m.position.copy(src).lerp(p,1-f);m.position.y+=Math.sin((1-f)*Math.PI)*3.4;});}sound.burst(175,.18,.19);}
   if(t>.62&&!a.hit){a.hit=true;for(const p of a.points){puff(p.clone().add(V(0,.5,0)),1.3,1.6,0x9b7661);ring(p,5.3,0xffd27d,.4);if(horizontal(player.pos,p)<5.3&&!cover(p.clone().add(V(0,1,0)),player.pos.clone().add(V(0,1,0))))hurt(12);}shake=Math.max(shake,.5);sound.burst(65,.32,.25);}
   if(t>1.25)finish();}
  if(a.type==='laser'){const sweep=clamp(t/1.65,0,1),dir=a.aim-.63+1.26*sweep,dest=point(dir,72);dest.y=1.3;
   if(t>=a.next){a.next+=.055;const src=head.getWorldPosition(V()).add(V(0,.95*scale,0));line(src,dest,0xff2510,.15,.075);line(n.pos.clone().add(V(0,.22,0)),point(dir,72),0xff4320,.14,.075);}
   if(!a.hit&&horizontal(n.pos,player.pos)<72&&rayDist(player.pos,n.pos,dest)<1.45&&!cover(head.getWorldPosition(V()),player.pos.clone().add(V(0,1.4,0)))){a.hit=true;hurt(32);}if(t>1.65)finish();}
 }
 function animateWalk(dt,moving){if(moving){walk+=dt*2.25;const step=Math.floor(walk/Math.PI);if(step!==lastStep){lastStep=step;const f=legs[step%2].ankle.getWorldPosition(V());impact(f);stats.steps++;}}
  for(const l of legs){const a=moving?Math.sin(walk+l.s*Math.PI*.5):0;l.thigh.rotation.x+=(-a*.30-l.thigh.rotation.x)*Math.min(1,dt*9);l.knee.rotation.x+=(Math.max(0,a)*.43-l.knee.rotation.x)*Math.min(1,dt*9);}
  for(const a of arms){a.shoulder.rotation.x=(moving?Math.sin(walk+a.s*Math.PI*.5)*.12:0);a.elbow.rotation.x*=Math.max(0,1-dt*3);}
  hips.position.y=5.95+(moving?Math.abs(Math.sin(walk))*.12:0);
  for(const j of joints)j.rod.position.y=j.base+Math.sin(walk+j.phase)*.13*(moving?1:0);
 }
 function phaseTo(next,detach=true){if(next===phase)return;phase=next;stats.phaseChanges++;
  for(const a of armour){if(a.phase<=phase&&!a.detached&&a.g.parent&&a.g.visible){if(detach){a.detached=true;a.g.updateWorldMatrix(true,true);scene.attach(a.g);gibs.push({mesh:a.g,vel:V((Math.random()-.5)*5,2+Math.random()*2,(Math.random()-.5)*5),spin:V(.8,1.6,.6),life:22,part:'detached',settle:true});}else a.g.visible=false;}}
  for(const w of weak)w.g.visible=w.phase<=phase;
  if(detach){msg('ARMOUR BREACHED — glowing cores exposed! PHASE '+phase,2800);shake=.65;sound.burst(95,.35,.25);}
 }
 function segment(start,end){if(n.dead||!n.group.visible)return null;
  if(!segmentBox(start,end,{x:n.pos.x-radius-2,y:0,z:n.pos.z-radius-2},{x:n.pos.x+radius+2,y:height+.8,z:n.pos.z+radius+2}))return null;
  n.group.updateMatrixWorld(true);let best=null;
  const accept=(t,region)=>{if(t!==null&&(!best||t<best.t))best={t,region};};
  for(const w of weak){if(!w.g.visible)continue;accept(segmentSphere(start,end,w.light.getWorldPosition(V()),w.r*scale),'weak');}
  for(const p of pieces){if(!p.m.visible||!root.getObjectById(p.m.id))continue;const inv=p.m.matrixWorld.clone().invert(),s=start.clone().applyMatrix4(inv),e=end.clone().applyMatrix4(inv);
   const hit=segmentBox(s,e,{x:-p.w/2,y:-p.h/2,z:-p.d/2},{x:p.w/2,y:p.h/2,z:p.d/2});if(hit)accept(hit.t,'armour');}
  return best;
 }
 function damage(amount,opts){if(dead||n.dead)return;const p=opts.origin||n.pos.clone().add(V(0,5,0));
  const weakHit=opts.region==='weak'||weak.some(w=>w.g.visible&&w.light.getWorldPosition(V()).distanceTo(p)<w.r*scale*1.15);
  const mult=weakHit?2.65:opts.mode==='blast'?.88:phase===1?.46:phase===2?.67:.84;n.hp=Math.max(0,n.hp-amount*mult);
  puff(p,.11,.3,0xffb46b);sound.burst(1600,.06,.045);if(n.hp<=n.maxHp*.34)phaseTo(3);else if(n.hp<=n.maxHp*.67)phaseTo(2);
  if(n.hp<=0)A.killNPC(n,'mech');}
 function defeat(){dead=true;attack=null;intro=0;fall=0;shake=.95;n.group.visible=true;msg('ROBO-HITLER — SYSTEM FAILURE',4000);}
 function restore(v){introduced=!!v?.introduced;dead=!!n.dead;attack=null;intro=0;cooldown=2;
  for(const a of armour){if(a.detached){const index=gibs.findIndex(g=>g.mesh===a.g);if(index>=0)gibs.splice(index,1);a.parent.add(a.g);a.g.position.copy(a.home);a.g.rotation.set(0,a.phase===3?Math.sign(a.home.x)*.48:0,0);a.g.scale.setScalar(1);a.detached=false;}a.g.visible=true;}
  phase=1;for(const w of weak)w.g.visible=false;phaseTo(n.hp<=n.maxHp*.34?3:n.hp<=n.maxHp*.67?2:1,false);if(blocked(n.pos.x,n.pos.z))n.pos.copy(home);
  if(dead){fall=4;root.rotation.z=-Math.PI*.47;root.position.y=1.5;n.group.visible=true;}else{fall=0;root.rotation.z=0;root.position.y=-bounds.min.y*scale;n.group.visible=true;}}
 function tick(dt){dt=Math.min(.1,dt);age+=dt;shake=Math.max(0,shake-dt*1.8);
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.life-=dt;if(f.life<=0){scene.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();fx.splice(i,1);}else f.update?.(dt,f.life/f.max);}
  if(dead){if(fall<4){fall+=dt;const q=clamp(fall/2.5,0,1);root.rotation.z=-Math.PI*.47*q*q;root.position.y=-bounds.min.y*scale+1.5*q;if(fall>1.8&&fall-dt<=1.8){impact(n.pos,3.1);for(let i=0;i<9;i++)puff(n.pos.clone().add(V((Math.random()-.5)*8,1,(Math.random()-.5)*8)),1.2,2.5);}}return;}
  const d=horizontal(n.pos,player.pos);n.group.visible=d<470;
  if(d<95&&!introduced){introduced=true;intro=4.2;player.spawnProtect=Math.max(player.spawnProtect||0,5);msg('FINAL ENCOUNTER — ROBO-HITLER',4300);sound.burst(70,.35,.24);}
  if(intro>0){intro=Math.max(0,intro-dt);n.group.rotation.y=1.22+Math.sin((1-intro/4.2)*Math.PI)*.28;return;}
  if(d>125){attack=null;return;}
  steam-=dt;if(steam<=0){steam=phase===3?.38:.83;n.group.updateMatrixWorld(true);for(const v of vents)puff(v.getWorldPosition(V()).add(V(0,1,0)),.35,.95,phase===3?0x67635e:0xb6b4aa);}
  const desired=angle(player.pos.x-n.pos.x,player.pos.z-n.pos.z);if(!attack)n.group.rotation.y+=clamp(diff(desired,n.group.rotation.y),-dt*1.0,dt*1.0);
  let moving=false;
  if(!attack&&d>18&&d<110){const speed=phase===3?2.65:phase===2?2.15:1.75;
   for(const offset of [0,.48,-.48,1,-1,1.6,-1.6,Math.PI]){const a=desired+offset,x=n.pos.x+Math.sin(a)*speed*dt,z=n.pos.z+Math.cos(a)*speed*dt;
    if(blocked(x,z))continue;n.pos.set(x,0,z);moving=true;break;}}
  animateWalk(dt,moving);if(moving)crush();
  if(!attack){cooldown-=dt;if(cooldown<=0&&d<85){const cycle=phase===1?['gun','stomp','rockets']:phase===2?['rockets','laser','gun','stomp']:['laser','stomp','rockets','gun'];let type=cycle[sequence++%cycle.length];if(d<13)type='stomp';else if(type==='stomp'&&d>18)type='gun';begin(type);}}
  else tickAttack(dt);
 }
 function collide(p,r=.7){if(dead||p.y>height||p.y<-.5)return;const dx=p.x-n.pos.x,dz=p.z-n.pos.z,d=Math.hypot(dx,dz),rr=radius+r;if(d<rr){p.x=n.pos.x+(d>.001?dx/d:1)*rr;p.z=n.pos.z+(d>.001?dz/d:0)*rr;}}
 function cameraOverride(camera){if(intro>0){const q=1-intro/4.2,a=1.22+Math.sin(q*Math.PI)*.28;
  camera.position.copy(n.pos).add(V(Math.sin(a)*23,6.1+q*4.7,Math.cos(a)*23));camera.lookAt(n.pos.clone().add(V(0,height*.57,0)));return true;}
  if(shake>0){const attenuation=clamp(1-horizontal(player.pos,n.pos)/85,0,1);camera.position.x+=Math.sin(age*57)*shake*attenuation*.22;camera.position.y+=Math.cos(age*68)*shake*attenuation*.48;}return false;}
 return {tick,damage,segment,collide,defeat,restore,cameraOverride,height,radius,originalHeight,root,stats,begin,get weakPoints(){return weak.filter(w=>w.g.visible).map(w=>w.light.getWorldPosition(V()))},get phase(){return phase},get intro(){return intro},get attack(){return attack},get fall(){return fall},get introduced(){return introduced},get warning(){return attack&&attack.clock<attack.warn?attack.type.toUpperCase()+' INCOMING':attack?attack.type.toUpperCase():'TRACKING TARGET'}};
}
