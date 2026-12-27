// Local procedural aircraft and a bounded, game-time event director.
// No network assets; these are fictional period-inspired aircraft.
export function createAerialSystem(T,scene,{player,colliders,spatial=null,spawnTrooper,landTrooper,retireTrooper,impact,alert,sound,quality=()=> 'High',random=Math.random,interval=120,firstDelay=12}){
 const G={sphere:new T.SphereGeometry(1,22,14),box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,16),prop:new T.BoxGeometry(.12,2.15,.045)};
 const material=(color,roughness=.72,metalness=.12)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const olive=material(0x596455),under=material(0x84939a),metal=material(0x4f5758,.48,.55),dark=material(0x292f31),glass=material(0x4d7489,.22,.25),fabric=material(0xb9b09a,.97,0),ivory=material(0xd6cebc,.88,0),red=material(0x8a2e28),tip=material(0xc4b886);
 const mesh=(g,geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;};
 function panel(g,points,mat,thick=.09){const sh=new T.Shape();sh.moveTo(...points[0]);for(const p of points.slice(1))sh.lineTo(...p);sh.closePath();const geo=new T.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:false});const m=new T.Mesh(geo,mat);m.rotation.x=-Math.PI/2;g.add(m);return m;}
 function makeProp(g,x,y,z,size=1){const p=new T.Group();p.position.set(x,y,z);p.scale.setScalar(size);g.add(p);mesh(p,G.prop,dark,0,0,0);const blade=mesh(p,G.prop,dark,0,0,0);blade.rotation.z=Math.PI/2;mesh(p,G.box,tip,0,1,0,.11,.15,.05);mesh(p,G.box,tip,0,-1,0,.11,.15,.05);mesh(p,G.sphere,metal,0,0,0,.2,.2,.17);return p;}
 function makePlane(){const root=new T.Group(),props=[];
   mesh(root,G.sphere,olive,0,0,0,.85,1.0,5.2);mesh(root,G.sphere,under,0,-.34,.2,.79,.67,4.85);
   mesh(root,G.sphere,glass,0,.45,-2.55,.61,.55,1.1);
   for(let i=0;i<6;i++)for(const s of [-1,1])mesh(root,G.box,glass,s*.77,.13,-1.75+i*.64,.045,.28,.33);
   panel(root,[[-6.9,1.0],[-6.8,-.6],[-1.15,-2.0],[1.15,-2.0],[6.8,-.6],[6.9,1.0],[2.4,2.0],[-2.4,2.0]],olive,.17);
   panel(root,[[-2.4,-3.95],[-2.45,-4.8],[-.6,-5.3],[.6,-5.3],[2.45,-4.8],[2.4,-3.95]],under,.12);
   const fin=mesh(root,G.sphere,olive,0,1.1,4.18,.12,1.23,.9);fin.rotation.x=-.27;
   for(const s of [-1,1]){
    mesh(root,G.sphere,metal,s*2.45,-.03,-.5,.59,.65,1.65);
    const cow=mesh(root,G.cyl,metal,s*2.45,-.03,-1.82,.54,.40,.54);cow.rotation.x=Math.PI/2;
    props.push(makeProp(root,s*2.45,-.03,-2.09,1.14));
    mesh(root,G.sphere,dark,s*2.45,-.64,.23,.19,.34,.33);
    mesh(root,G.sphere,s<0?red:tip,s*6.8,.11,0,.15,.09,.15);
   }
   root.name='V4 Period Transport';return {root,props};
 }
 function makeAirship(){const root=new T.Group(),props=[];
   mesh(root,G.sphere,ivory,0,0,0,4.4,4.7,25);
   // longitudinal hull panels and seam ribs, converging naturally toward nose/tail.
   for(let i=1;i<12;i++){const z=-25+i*50/12,r=Math.sqrt(Math.max(0,1-(z/25)**2));const tor=new T.Mesh(new T.TorusGeometry(1,.009,4,28),material(0xb8b2a1,.8,0));tor.position.z=z;tor.scale.set(4.4*r,4.7*r,1);root.add(tor);}
   mesh(root,G.sphere,metal,0,-4.5,-4.3,1.2,.8,4.6);
   for(const s of [-1,1])for(let i=0;i<5;i++)mesh(root,G.box,glass,s*1.1,-4.39,-7.2+i*1.3,.04,.38,.65);
   for(const s of [-1,1]){mesh(root,G.sphere,ivory,s*2.0,-3.55,1.2,.62,.53,1.65);props.push(makeProp(root,s*2.0,-3.55,2.6,.7));}
   panel(root,[[-6,-17],[-5,-22],[-.5,-24],[.5,-24],[5,-22],[6,-17]],ivory,.16);
   mesh(root,G.sphere,ivory,0,4.5,19.5,.16,3.4,3.7);
   mesh(root,G.sphere,ivory,0,-4.3,19.5,.16,2.3,3.4);
   root.name='V4 Zeppelin';return {root,props};
 }
 const planeModel=makePlane(),ship=makeAirship();scene.add(ship.root);
 // Model templates are detached when dormant and reused, never recreated each event.
 const canopyGeo=new T.SphereGeometry(3.1,32,14,0,Math.PI*2,0,Math.PI*.53);
 const chute=(i)=>{const g=new T.Group();const cloth=mesh(g,canopyGeo,i%2?ivory:fabric,0,4.7,0,1,.55,1);
   const points=[];for(let k=0;k<12;k++){const a=k*Math.PI/6;const x=Math.cos(a)*3.08,z=Math.sin(a)*3.08;points.push(x,4.6,z,Math.sign(x)*.33,1.4,0);}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));g.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0x514e44})));return {g,cloth,lineGeo:geo};};
 const chutePool=Array.from({length:4},(_,i)=>chute(i));
 const bomb=mesh(new T.Group(),G.sphere,dark,0,0,0,.23,.63,.23);const bombRoot=bomb.parent;
 for(let i=0;i<4;i++){const f=mesh(bombRoot,G.box,metal,0,.55,0,.055,.34,.55);f.rotation.y=i*Math.PI/2;}
 const shadowMat=new T.MeshBasicMaterial({color:0x13181b,transparent:true,opacity:.14,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const shade=new T.Mesh(new T.PlaneGeometry(16,10),shadowMat);shade.rotation.x=-Math.PI/2;scene.add(shade);shade.visible=false;
 const shadowCanvas=typeof document!=='undefined'?document.createElement('canvas'):null;
 if(shadowCanvas){shadowCanvas.width=shadowCanvas.height=64;const ctx=shadowCanvas.getContext('2d');if(ctx?.createRadialGradient){const grad=ctx.createRadialGradient(32,32,2,32,32,30);grad.addColorStop(0,'rgba(0,0,0,.8)');grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);shadowMat.map=new T.CanvasTexture(shadowCanvas);shadowMat.needsUpdate=true;}}
 let active=null,falling=null,time=0,next=firstDelay,seq=0,sirens=0;let shipBase=clampBase(player.pos.x);
 const clampBaseValue=(v)=>Math.max(-900,Math.min(550,v));
 function clampBase(v){return Math.max(-900,Math.min(550,v));}const drops=[],reinforcements=[],flak=[];
 const stats={flights:0,bombs:0,landed:0,aborted:0,flak:0};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const clear=(x,z,pad=1.25)=>!(spatial?spatial.near(x,z,pad):colliders).some(c=>c.max.y>.4&&x>c.min.x-pad&&x<c.max.x+pad&&z>c.min.z-pad&&z<c.max.z+pad);
 function safeSpot(x,z,reserved=[]){for(let i=0;i<85;i++){const a=i*2.399963,r=i===0?0:3+Math.sqrt(i)*3.1;
   const px=clamp(x+Math.cos(a)*r,-950,590),pz=clamp(z+Math.sin(a)*r,-100,100);
   if(clear(px,pz)&&reserved.every(p=>Math.hypot(px-p.x,pz-p.z)>4))return new T.Vector3(px,0,pz);
 }return null;}
 function startFlight(){
  if(active)return false;
  const px=clamp(player.pos.x,-950,580),pz=clamp(player.pos.z,-95,95),angle=seq%2?Math.PI/2+.3:Math.PI/2-.15;
  const d=new T.Vector3(Math.sin(angle),0,Math.cos(angle));if(seq%2)d.negate();
  const center=new T.Vector3(px,78+random()*28,pz+(random()-.5)*44);
  const start=center.clone().addScaledVector(d,-330);
  active={start,center,dir:d,elapsed:0,duration:32,dropped:false,flak:false,bomb:seq%3!==2,para:seq%3===0};
  seq++;stats.flights++;planeModel.root.position.copy(start);planeModel.root.rotation.y=Math.atan2(-d.x,-d.z);scene.add(planeModel.root);
  if(seq%2===1){sound?.siren?.();sirens++;alert?.('Air raid siren in the distance',center,65);}
  return true;
 }
 function deploy(){
  if(!active?.para||reinforcements.length>=8)return;
  const amount=Math.min(2+Math.floor(random()*3),8-reinforcements.length,4-drops.length);
  if(amount<2)return;
  const p=planeModel.root.position,targets=[];
  for(let i=0;i<amount;i++){const target=safeSpot(p.x+(i-(amount-1)/2)*8,p.z+14+(i%2)*8,targets);if(target)targets.push(target);}
  if(targets.length<2)return;
  for(let i=0;i<targets.length;i++){const target=targets[i],ch=chutePool.find(c=>!c.used);if(!ch)break;
    const origin=p.clone().add(new T.Vector3(0,-3,i*2));const n=spawnTrooper(origin);if(!n)continue;
    ch.used=true;ch.g.position.copy(origin);scene.add(ch.g);
    const d={npc:n,target,origin,ch,age:0,duration:Math.max(9,origin.y/5.1),phase:random()*6.28};drops.push(d);reinforcements.push(n);
  }
 }
 function releaseBomb(){
  if(!active?.bomb||falling)return;
  const p=planeModel.root.position;
  // The visual event uses a preselected street-side location, never targets the player.
  const side=player.pos.z>=0?-1:1;let target=null;
  for(let i=0;i<10;i++){const x=player.pos.x+active.dir.x*(52+i*8),z=side*(34+i*2);if(Math.hypot(x-player.pos.x,z-player.pos.z)>38&&Math.abs(x)<950){target=new T.Vector3(x,0,z);break;}}
  if(!target)return;
  const b={origin:p.clone().add(new T.Vector3(0,-2,0)),target,age:0,duration:4.4};falling=b;bombRoot.position.copy(b.origin);scene.add(bombRoot);
 }
 function popFlak(p){if(flak.length>=4)return;const m=new T.Mesh(G.sphere, new T.MeshBasicMaterial({color:0x494743,transparent:true,opacity:.58,depthWrite:false}));m.position.copy(p);m.scale.setScalar(1.1);scene.add(m);flak.push({m,age:0});stats.flak++;}
 function tick(dt,paused=false){
  if(paused||!Number.isFinite(dt)||dt<=0){sound?.update?.(null,null,player.pos,true);return;}
  dt=Math.min(dt,.2);time+=dt;
  if(time>=next){if(!active)startFlight();next=time+interval;}
  if(Math.abs(shipBase-player.pos.x)>620)shipBase=clampBaseValue(player.pos.x);
  const shipX=shipBase+Math.sin(time*.014)*195,shipZ=-155+Math.cos(time*.014)*35;
  ship.root.position.set(shipX,122+Math.sin(time*.006)*7,shipZ);
  ship.root.rotation.y=Math.atan2(-Math.cos(time*.014),Math.sin(time*.014)*.18);
  for(const prop of ship.props)prop.rotation.z+=dt*9;
  if(active){
   const a=active;a.elapsed+=dt;const t=clamp(a.elapsed/a.duration,0,1);
   planeModel.root.position.copy(a.start).addScaledVector(a.dir,t*660);
   planeModel.root.position.y+=Math.sin(t*Math.PI)*4;
   planeModel.root.rotation.z=Math.sin(t*Math.PI*2)*.065;
   for(const prop of planeModel.props)prop.rotation.z+=dt*48;
   shade.visible=planeModel.root.position.distanceTo(player.pos)<260&&quality()!=='Low';
   shade.position.set(planeModel.root.position.x,.17,planeModel.root.position.z);shade.rotation.z=planeModel.root.rotation.y;
   if(!a.dropped&&t>=.46){a.dropped=true;deploy();releaseBomb();}
   if(!a.flak&&t>=.67&&seq%2===0){a.flak=true;popFlak(planeModel.root.position.clone().add(new T.Vector3(10,7,15)));}
   if(t>=1){scene.remove(planeModel.root);active=null;shade.visible=false;}
  }
  if(falling){const b=falling;b.age+=dt;const t=clamp(b.age/b.duration,0,1);
   bombRoot.position.copy(b.origin).lerp(b.target,t);bombRoot.position.y=b.origin.y*(1-t*t);
   bombRoot.rotation.z=.4+t*.7;
   if(t>=1){scene.remove(bombRoot);falling=null;stats.bombs++;impact?.(b.target);alert?.('Distant explosion',b.target,34);}
  }
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.age+=dt;const t=clamp(d.age/d.duration,0,1),glide=1-(1-t)**2;
   const n=d.npc;n.pos.copy(d.origin).lerp(d.target,glide);n.pos.y=d.origin.y*(1-t);
   const sway=Math.sin(time*1.7+d.phase)*(1-t)*.42;n.group.rotation.z=sway*.07;
   d.ch.g.position.copy(n.pos);d.ch.g.rotation.z=sway*.16;d.ch.cloth.scale.y=.55+Math.sin(time*3+d.phase)*.022;
   if(t>=1){
    const p=clear(d.target.x,d.target.z)?d.target:safeSpot(d.target.x,d.target.z);
    scene.remove(d.ch.g);d.ch.used=false;drops.splice(i,1);
    if(p){n.pos.copy(p);n.group.rotation.z=0;landTrooper(n);stats.landed++;}
    else{retireTrooper(n);reinforcements.splice(reinforcements.indexOf(n),1);stats.aborted++;}
   }
  }
  for(let i=reinforcements.length-1;i>=0;i--){const n=reinforcements[i];if(n.airborne)continue;n.aerialAge=(n.aerialAge||0)+dt;
   if((n.dead&&n.aerialAge>18)||(!n.dead&&n.aerialAge>150&&n.pos.distanceTo(player.pos)>100)){retireTrooper(n);reinforcements.splice(i,1);}
  }
  for(let i=flak.length-1;i>=0;i--){const f=flak[i];f.age+=dt;f.m.scale.setScalar(1+f.age*2);f.m.material.opacity=Math.max(0,.58-f.age*.22);if(f.age>2.7){scene.remove(f.m);f.m.material.dispose();flak.splice(i,1);}}
  sound?.update?.(active?planeModel.root.position:null,ship.root.position,player.pos,false);
 }
 return {tick,stats,safeSpot,startFlight,get active(){return active;},get drops(){return drops;},get reinforcements(){return reinforcements;},get ship(){return ship.root;},get plane(){return planeModel.root;},get falling(){return falling;},get time(){return time;},get next(){return next;}};
}
