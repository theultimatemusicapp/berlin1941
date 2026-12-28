// Original arcade-scale railway cannon, fictional trajectory and blast effects.
// No real-world firing tables or physical artillery calculations are used.
import {beginBuilding,finishBuilding} from './destruction-v9.js?v=10';
export function buildRailYard(A){
 const {THREE:T,scene,std,box}=A, yard=new T.Group();yard.name='Northern heavy railway depot';scene.add(yard);
 const z=-350,min=-20,max=400,mid=(min+max)/2;
 const steel=std(0x5d6568,{metalness:.65,roughness:.54}),rail=std(0x888e90,{metalness:.7,roughness:.42}),
  wood=std(0x56473c,{roughness:.97}),ballast=std(0x74716a,{roughness:1}),dark=std(0x343b3a,{metalness:.35,roughness:.76});
 const unit=new T.BoxGeometry(1,1,1),dummy=new T.Object3D();
 const cube=(g,w,h,d,x,y,zz,m)=>{const o=new T.Mesh(unit,m);o.scale.set(w,h,d);o.position.set(x,y,zz);o.castShadow=o.receiveShadow=true;g.add(o);return o;};
 cube(yard,max-min+56,.12,77,mid,.02,z,ballast);
 for(const side of [-1,1]){const tz=z+side*4.3;
  cube(yard,max-min+42,.24,5.2,mid,.17,tz,ballast);
  for(const s of [-1,1]){cube(yard,max-min+42,.18,.19,mid,.43,tz+s*1.65,rail);cube(yard,max-min+42,.06,.38,mid,.32,tz+s*1.65,steel);}
  const count=Math.ceil((max-min+42)/1.7),ties=new T.InstancedMesh(unit,wood,count);ties.receiveShadow=true;
  for(let i=0;i<count;i++){dummy.position.set(min-21+i*1.7,.31,tz);dummy.scale.set(.38,.17,4.3);dummy.updateMatrix();ties.setMatrixAt(i,dummy.matrix);}ties.instanceMatrix.needsUpdate=true;ties.computeBoundingSphere();yard.add(ties);
  for(const x of [min-20,max+20]){cube(yard,.65,1.5,4.4,x,.94,tz,dark);for(const i of [-1,1])cube(yard,.18,1.1,.38,x-.4,1.2,tz+i*1.5,rail);}
 }
 // Walkable maintenance yard with low service lights and signs.
 for(let x=min;x<=max;x+=65){for(const s of [-1,1]){cube(yard,.19,6.4,.19,x,3.2,z+s*20,dark);cube(yard,1.55,.28,.36,x,6.5,z+s*20,steel);cube(yard,.8,.15,.3,x+.48,6.34,z+s*20,new T.MeshBasicMaterial({color:0xffe4aa}));}}
 function sign(text,x,y,zz){const c=document.createElement('canvas');c.width=512;c.height=128;const q=c.getContext('2d');q.fillStyle='#3e4542';q.fillRect(0,0,512,128);q.strokeStyle='#baad89';q.lineWidth=5;q.strokeRect(7,7,498,114);q.font='bold 36px Georgia';q.textAlign='center';q.fillStyle='#e3d9ba';q.fillText(text,256,79);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(10,2.5),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,zz);yard.add(m);}
 sign('SCHWERER GUSTAV',275,3.3,z+29);sign('BAHNBETRIEBSWERK',80,3.3,z+29);
 for(const x of [275,80])for(const s of [-1,1])cube(yard,.18,4,.18,x+s*4.4,1.9,z+29,dark);
 // Three industrial warehouses, part of the same destructible registry as city blocks.
 // Keep the track corridor itself free of static obstacles.
 for(const [x,zz,w,d,h] of [[110,z+47,32,17,9],[190,z+47,30,18,10],[335,z+47,36,17,10]]){
  const b=beginBuilding(A,x,zz,w,d,h),wall=std(0x877565,{roughness:.95}),trim=std(0x514f46,{roughness:.9});
  box(w,h,d,x,0,zz,wall,true);box(w+.5,.28,d+.5,x,h-.28,zz,trim,false);
  const roof=new T.Mesh(new T.BoxGeometry(w+1,.8,d+1),trim);roof.position.set(x,h+.4,zz);roof.castShadow=true;scene.add(roof);
  for(let i=-2;i<=2;i++){A.facadeBatcher.add(x+i*w/5,h*.65,zz+d/2+.09,w/9,2.1,.12,A.M.glass);A.facadeBatcher.add(x+i*w/5,h*.65,zz-d/2-.09,w/9,2.1,.12,A.M.glass);}
  box(5.2,4.6,.22,x,0,zz-d/2-.16,trim,false);finishBuilding(A,b);
 }
 return {z,min,max,yard};
}
export function createRailCannon(A,depot,destruction){
 const {THREE:T,scene,player,std,sound,msg}=A,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const steel=std(0x68706b,{metalness:.50,roughness:.54}),dark=std(0x303735,{metalness:.52,roughness:.65}),
  trim=std(0x929489,{metalness:.58,roughness:.47}),gunMetal=std(0x515853,{metalness:.58,roughness:.47}),rust=std(0x74594b,{metalness:.35,roughness:.8}),
  brass=std(0xb6a06b,{metalness:.55,roughness:.48}),black=std(0x211f1b,{roughness:.94});
 const root=new T.Group();root.name='Schwerer Gustav railway gun';scene.add(root);
 let x=275,yaw=0,elevation=.42,occupied=false,climb=0,reload=0,aimMode=false,recoil=0,shake=0,age=0,shell=null,drive=0,boardSide=1;
 const stats={shots:0,landed:0},fx=[],wheels=[],rubbleMat=std(0x817367,{roughness:1});
 const boxGeo=new T.BoxGeometry(1,1,1);
 function grp(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
 function box(parent,w,h,d,x,y,z,mat=steel){const m=new T.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
 function cyl(parent,r1,r2,h,x,y,z,mat=steel,axis='y',seg=20){const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,seg),mat);m.position.set(x,y,z);if(axis==='x')m.rotation.z=Math.PI/2;if(axis==='z')m.rotation.x=Math.PI/2;m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
 function line(parent,a,b,w,mat=trim){const av=V(...a),bv=V(...b),m=box(parent,w,av.distanceTo(bv),w,0,0,0,mat);m.position.copy(av).lerp(bv,.5);m.quaternion.setFromUnitVectors(V(0,1,0),bv.sub(av).normalize());return m;}
 function bolt(parent,x,y,z,r=.12){const m=new T.Mesh(new T.SphereGeometry(r,7,5),trim);m.position.set(x,y,z);parent.add(m);return m;}
 // Four articulated heavy bogies and twin rail beds, in a stylized dieselpunk silhouette.
 for(const s of [-1,1])for(const shift of [-12,12]){
  const bogie=grp(root,shift,0,s*4.3);
  box(bogie,18,1.4,3.85,0,1.56,0,dark);
  for(let i=0;i<7;i++){const wx=-7.6+i*2.53;for(const f of [-1,1]){
   const w=grp(bogie,wx,1.16,f*1.65);cyl(w,.77,.77,.49,0,0,0,dark,'z',18);cyl(w,.56,.56,.53,0,0,0,trim,'z',18);cyl(w,.2,.2,.65,0,0,0,steel,'z',16);wheels.push(w);}
   box(bogie,.95,.28,3.68,wx,2.21,0,trim);}
  box(bogie,18.5,.36,4.3,0,2.7,0,steel);
  for(const f of [-1,1])for(let i=0;i<8;i++)bolt(bogie,-8.2+i*2.35,1.9,f*1.99);
 }
 box(root,44,1.4,12.25,0,3.3,0,dark);box(root,45,.35,12.8,0,4.15,0,trim);
 // Large steel trusses on the sides of the carriage.
 for(const s of [-1,1]){
  const zz=s*5.95;box(root,42,.50,.55,0,4.65,zz,steel);box(root,42,.48,.55,0,5.95,zz,steel);
  for(let i=0;i<10;i++){const bx=-20+i*4;line(root,[bx,4.65,zz],[bx+4,5.95,zz],.24,dark);line(root,[bx,4.65,zz],[bx,5.95,zz],.28,trim);}
  for(let i=0;i<17;i++)bolt(root,-20+i*2.45,4.12,zz+s*.42);
  // Guard rails, ladders and access platform.
  for(let i=0;i<10;i++)box(root,.09,1.05,.09,-21+i*4.6,4.9,zz+s*.44,trim);
  box(root,43,.09,.09,0,5.45,zz+s*.44,trim);
 }
 const ladderX=-17;
 for(const s of [-1,1]){const zz=s*6.7;for(const k of [-.55,.55])line(root,[ladderX+k,.15,zz+s*2.05],[ladderX+k,4.25,zz],.16,steel);for(let i=0;i<10;i++){const f=i/9;box(root,1.26,.10,.33,ladderX,.38+f*3.75,zz+s*2*(1-f),trim);}}
 const turn=grp(root,0,4.28,0);
 cyl(turn,5.4,5.4,1.0,0,.52,0,dark,'y',48);cyl(turn,5.7,5.7,.42,0,1.12,0,trim,'y',48);
 for(let i=0;i<30;i++){const a=i*Math.PI*2/30;bolt(turn,Math.sin(a)*5.2,1.35,Math.cos(a)*5.2,.15);}
 // Giant rotating frame with trussed uprights, platform and operator cabin.
 box(turn,9.1,.65,13.5,0,1.60,-.1,steel);
 for(const s of [-1,1]){
  const fx=s*3.8;box(turn,.75,6.5,2.2,fx,4.8,-1.2,steel);
  line(turn,[fx,1.9,-6],[fx,7.5,-1],.61,dark);line(turn,[fx,1.9,5.8],[fx,7.5,-1],.61,dark);
  line(turn,[fx,3.1,-5],[fx,3.1,5.4],.42,trim);line(turn,[fx,2.05,-5],[fx,5.1,0],.28,trim);
  cyl(turn,1.22,1.22,1.1,fx,6.85,0,trim,'x');
  for(let i=0;i<6;i++)bolt(turn,fx+s*.43,2.29+i*.8,-.5,.16);
 }
 const cab=grp(turn,-3.4,2,-4.5);box(cab,2.0,2.75,2.4,0,1.36,0,steel);box(cab,2.18,.18,2.62,0,2.84,0,dark);
 box(cab,1.65,.87,.09,0,1.97,1.23,A.M.glass);box(cab,.09,.87,1.65,-1.03,1.97,0,A.M.glass);
 const pivot=grp(turn,0,6.85,0),slider=grp(pivot,0,0,0);
 // Barrel is an exaggerated original game object, not a dimensional replica.
 cyl(slider,1.65,1.75,5.1,0,0,-2.05,gunMetal,'z',28);
 cyl(slider,1.38,1.45,9.4,0,0,5.0,gunMetal,'z',28);
 cyl(slider,.82,1.20,15.4,0,0,16.9,gunMetal,'z',28);
 for(const [zz,r] of [[-4,1.84],[.5,1.54],[5.4,1.50],[9.6,1.34],[15.2,1.11],[24.6,1.0]])cyl(slider,r,r,.60,0,0,zz,trim,'z',28);
 const muzzle=grp(slider,0,0,25.1);cyl(muzzle,.72,.72,.055,0,0,.0,black,'z',28);
 box(slider,3.7,2.55,3.6,0,0,-4.28,dark);
 for(const s of [-1,1]){
  cyl(pivot,.36,.36,8.7,s*1.8,-1.28,2,trim,'z');cyl(pivot,.51,.51,4.8,s*1.8,-1.28,-1.8,dark,'z');
  line(turn,[s*2.7,2.05,-4],[s*2.7,5.7,1.6],.45,rust);
 }
 const board=grp(root,0,0,0); // carriage access positions are computed from the moving root.
 const marker=new T.Group();marker.name='Arcade shell landing marker';scene.add(marker);
 const ring=new T.Mesh(new T.RingGeometry(26.9,28,64),new T.MeshBasicMaterial({color:0xffb85c,transparent:true,opacity:.7,side:T.DoubleSide,depthTest:false,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.2;ring.renderOrder=10;marker.add(ring);
 const beacon=new T.Mesh(new T.CylinderGeometry(.15,.15,36,10),new T.MeshBasicMaterial({color:0xffb85c,transparent:true,opacity:.6,depthTest:false,depthWrite:false}));beacon.position.y=18;marker.add(beacon);
 const cross=new T.Mesh(new T.RingGeometry(1.3,2,28),new T.MeshBasicMaterial({color:0xffe09a,side:T.DoubleSide,depthTest:false,depthWrite:false}));cross.rotation.x=-Math.PI/2;cross.position.y=.3;marker.add(cross);marker.visible=false;
 function applyPose(){root.position.set(x,0,depot.z);turn.rotation.y=yaw;pivot.rotation.x=-elevation;slider.position.z=-recoil;root.updateMatrixWorld(true);}
 function target(){// Intentional GAME range curve: no physical ballistic data.
  const reach=85+clamp((elevation-.14)/.81,0,1)*315;
  return V(clamp(x+Math.sin(yaw)*reach,-1030,590),.14,clamp(depot.z+Math.cos(yaw)*reach,-575,575));
 }
 function access(side=1){return V(x+ladderX,0,depot.z+side*9.25);}
 function near(){return Math.min(player.pos.distanceTo(access(1)),player.pos.distanceTo(access(-1)))<6.3;}
 function safeExit(){return access(boardSide);}
 function interact(){
  if(occupied){occupied=false;aimMode=false;climb=0;player.pos.copy(safeExit());player.vel.set(0,0,0);player.onGround=true;marker.visible=false;msg('Left the railway cannon.');return true;}
  if(player.inCar||player.inTram||player.underground||!near())return false;
  boardSide=player.pos.distanceTo(access(1))<=player.pos.distanceTo(access(-1))?1:-1;occupied=true;climb=1.5;aimMode=false;player.vel.set(0,0,0);player.onGround=true;msg('Climbing onto Schwerer Gustav…',1800);return true;
 }
 function look(dx,dy){if(occupied&&climb<=0){yaw-=dx*.00165;elevation=clamp(elevation-dy*.00135,.14,.95);return true;}return occupied;}
 function action(code){if(!occupied)return false;
  if(code==='KeyE'){interact();return true;}if(code==='KeyV'||code==='KeyZ'){aimMode=!aimMode;msg(aimMode?'Overhead aiming view':'Carriage view');return true;}
  if(code==='KeyR'){msg(reload>0?'Loading shell… '+Math.ceil(reload)+'s':'Cannon loaded');return true;}
  if(code==='KeyF'||code==='Enter'||code==='NumpadEnter'||code==='Space'){fire();return true;}
  return /^Digit/.test(code)||code==='prevWeapon'||code==='nextWeapon';
 }
 function addFx(m,life,update){scene.add(m);fx.push({m,life,max:life,update});return m;}
 const sphereGeo=new T.SphereGeometry(1,10,7);
 function puff(p,size,life,color=0x77716b){if(fx.length>=85)return;const m=new T.Mesh(sphereGeo,new T.MeshBasicMaterial({color,transparent:true,opacity:.55,depthWrite:false}));m.position.copy(p);m.scale.setScalar(size);addFx(m,life,(dt,f)=>{m.position.y+=dt*3.2;m.scale.addScalar(dt*(size*.42+.2));m.material.opacity=f*.55;});}
 function flash(p,size,life,color){const m=new T.Mesh(sphereGeo,new T.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false}));m.position.copy(p);m.scale.setScalar(size);addFx(m,life,(dt,f)=>{m.scale.addScalar(dt*size*5);m.material.opacity=f;});}
 function fire(){
  if(!occupied||climb>0||reload>0||shell||player.hp<=0)return false;
  applyPose();const start=muzzle.getWorldPosition(V()),end=target();
  reload=10;recoil=2.4;shake=1.15;stats.shots++;sound.burst(48,1.65,.42);sound.burst(135,.42,.30);
  flash(start,3.3,.26,0xffe5a0);flash(start,1.8,.36,0xff9a37);
  for(let i=0;i<12;i++)puff(start.clone().add(V((Math.random()-.5)*6,(Math.random()-.5)*3,(Math.random()-.5)*6)),1.1+Math.random()*1.1,3.8,0xb2aca0);
  const projectile=new T.Group();const body=new T.Mesh(new T.SphereGeometry(.85,12,8),gunMetal);body.scale.y=2.2;projectile.add(body);const glow=new T.Mesh(new T.SphereGeometry(.39,8,6),new T.MeshBasicMaterial({color:0xff9e42}));glow.position.y=-1.6;projectile.add(glow);projectile.position.copy(start);scene.add(projectile);
  shell={m:projectile,start,end,t:0,duration:3.7,trail:0,last:start.clone()};msg('SHELL AWAY — RELOAD 10 SECONDS',2800);return true;
 }
 function land(p){A.visualBlast?.(p,3);const destroyed=destruction.impact(p,28);stats.landed++;flash(p.clone().add(V(0,2,0)),6,.45,0xffd18a);flash(p.clone().add(V(0,1,0)),3.3,.28,0xfff6be);
  for(let i=0;i<20;i++)puff(p.clone().add(V((Math.random()-.5)*20,1+Math.random()*5,(Math.random()-.5)*20)),1.6+Math.random()*3,3.4+Math.random()*2,0x736b60);
  // Bounded temporary rubble in addition to persistent, instanced damaged versions.

  for(let i=0;i<24&&A.gibs.length<160;i++){const m=new T.Mesh(new T.BoxGeometry(.5+Math.random(),.5+Math.random(),.5+Math.random()),rubbleMat);m.position.copy(p).add(V((Math.random()-.5)*10,2,(Math.random()-.5)*10));scene.add(m);A.gibs.push({mesh:m,vel:V((Math.random()-.5)*15,5+Math.random()*8,(Math.random()-.5)*15),spin:V(1.4,2.1,1.2),life:3.2,part:'debris'});}
  for(const n of A.npcs){if(!n.dead&&!n.friendly&&!n.civilian&&Math.hypot(n.pos.x-p.x,n.pos.z-p.z)<28)A.hitNPC(n,160,{mode:'blast',origin:p});}
  if(Math.hypot(player.pos.x-p.x,player.pos.z-p.z)<28&&player.spawnProtect<=0)player.hp=Math.max(0,player.hp-35);
  sound.burst(58,1.5,.36);shake=Math.max(shake,.78);msg('SHELL IMPACT • '+destroyed.length+' buildings damaged',3000);
 }
 function updateShell(dt){if(!shell)return;const s=shell;s.t+=dt;const f=clamp(s.t/s.duration,0,1),p=s.start.clone().lerp(s.end,f);
  p.y+=Math.sin(Math.PI*f)*Math.min(115,48+s.start.distanceTo(s.end)*.17);
  const dir=p.clone().sub(s.last);if(dir.lengthSq()>.001)s.m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());
  s.m.position.copy(p);s.last.copy(p);s.trail-=dt;if(s.trail<=0){s.trail=.12;puff(p,.46,1.35,0x8d857e);}
  if(f>=1){scene.remove(s.m);s.m.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material!==gunMetal)o.material.dispose();}});shell=null;land(s.end);}
 }
 function tick(dt,keys={}){
  dt=Math.min(dt,.1);age+=dt;reload=Math.max(0,reload-dt);shake=Math.max(0,shake-dt*.85);recoil=Math.max(0,recoil-dt*2.5);
  if(occupied){if(climb>0){climb=Math.max(0,climb-dt);const f=1-climb/1.5;player.pos.copy(access(boardSide)).lerp(V(x+ladderX,4.5,depot.z+boardSide*5.6),f);if(climb===0)player.pos.set(x,6.5,depot.z);}
   else{const demand=(keys.KeyW?1:0)-(keys.KeyS?1:0);drive+=(demand*7-drive)*Math.min(1,dt*2);
    const old=x;x=clamp(x+drive*dt,depot.min,depot.max);if(x===depot.min||x===depot.max)drive=0;for(const w of wheels)w.rotation.z-=(x-old)/.77;
    yaw+=((keys.KeyA?1:0)-(keys.KeyD?1:0))*dt*.42;
    elevation=clamp(elevation+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*.30,.14,.95);
    player.pos.set(x,6.5,depot.z);player.vel.set(0,0,0);
   }
  }else drive=0;
  if(occupied||recoil>0||shell)applyPose();
  marker.visible=occupied&&climb<=0;if(marker.visible)marker.position.copy(target());
  updateShell(dt);
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.life-=dt;if(f.life<=0){scene.remove(f.m);f.m.material.dispose();fx.splice(i,1);}else f.update(dt,f.life/f.max);}
 }
 function collide(pos,r=.7){if(occupied||pos.y>6.1||pos.y<-.5)return;const min=x-22-r,max=x+22+r,z0=depot.z-6.45-r,z1=depot.z+6.45+r;if(pos.x>min&&pos.x<max&&pos.z>z0&&pos.z<z1){const opts=[{d:pos.x-min,k:'x',v:min},{d:max-pos.x,k:'x',v:max},{d:pos.z-z0,k:'z',v:z0},{d:z1-pos.z,k:'z',v:z1}];opts.sort((a,b)=>a.d-b.d);pos[opts[0].k]=opts[0].v;}}
 function cameraOverride(camera){if(!occupied)return false;
  const p=target(),f=V(Math.sin(yaw),0,Math.cos(yaw));
  if(aimMode&&climb<=0){camera.position.copy(p).addScaledVector(f,-38).add(V(0,108,0));camera.lookAt(p);}
  else{camera.position.copy(root.position).addScaledVector(f,-41).add(V(0,20+recoil,0));camera.position.add(V(Math.cos(yaw)*14,0,-Math.sin(yaw)*14));camera.lookAt(root.position.clone().add(V(0,9,0)));}
  if(shake>0){camera.position.y+=Math.sin(age*83)*shake*.8;camera.position.x+=Math.sin(age*59)*shake*.44;}return true;
 }
 function hud(){return occupied?`<div style="position:fixed;top:105px;left:50%;transform:translateX(-50%);color:#fff4d5;text-align:center;background:#161a17d9;border:1px solid #a89b7a;padding:10px 16px;max-width:80vw"><b>SCHWERER GUSTAV · ${climb>0?'BOARDING':reload>0?'RELOADING '+Math.ceil(reload)+'s':'READY'}</b><div style="height:5px;margin:6px 0;background:#564d3c"><div style="width:${100-reload*10}%;height:100%;background:#e1b467"></div></div><small>W/S carriage · A/D traverse · ↑/↓ barrel (or aim swipe) · V aiming view · FIRE · E exit</small></div>`:'';}
 function hint(){return occupied?(climb>0?'Climbing aboard…':aimMode?'Aiming view • V return to carriage':'Schwerer Gustav • V aim · E exit'):!player.inCar&&!player.inTram&&!player.underground&&near()?'E: climb into Schwerer Gustav':'';}
 function drawMap(ctx,px){
  const cl=(v)=>clamp(v,9,211);let [a,b]=px(x,depot.z);ctx.fillStyle='#ecc16e';ctx.fillRect(cl(a)-3,cl(b)-3,6,6);ctx.font='bold 9px sans-serif';ctx.fillText('G',cl(a)+5,cl(b)-3);
  if(occupied){const p=target(),[tx,tz]=px(p.x,p.z),xx=cl(tx),zz=cl(tz);ctx.strokeStyle='#ffb85c';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(cl(a),cl(b));ctx.lineTo(xx,zz);ctx.stroke();ctx.beginPath();ctx.arc(xx,zz,6,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffdf9a';ctx.fillText('TARGET',cl(xx-15),cl(zz+13));}
 }
 function snapshot(){return{x,yaw,elevation,reload,boardSide};}
 function restore(s){if(occupied){occupied=false;climb=0;aimMode=false;marker.visible=false;}if(shell){scene.remove(shell.m);shell.m.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material!==gunMetal)o.material.dispose();}});shell=null;}boardSide=s?.boardSide===-1?-1:1;x=clamp(Number.isFinite(s?.x)?s.x:275,depot.min,depot.max);yaw=Number.isFinite(s?.yaw)?s.yaw:0;elevation=clamp(Number.isFinite(s?.elevation)?s.elevation:.42,.14,.95);reload=clamp(Number(s?.reload)||0,0,10);drive=0;recoil=0;applyPose();}
 applyPose();
 return {root,depot,interact,look,action,tick,fire,collide,cameraOverride,hud,hint,drawMap,snapshot,restore,safeExit,access,target,stats,get occupied(){return occupied},get climb(){return climb},get reload(){return reload},get aimMode(){return aimMode},get shell(){return shell},get x(){return x},get yaw(){return yaw},get elevation(){return elevation}};
}
