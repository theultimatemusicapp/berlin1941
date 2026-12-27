// Standalone subterranean scene; portals connect actual surface entrances to their station below.
export function createMetro(A,{spatial,player,msg,sound,onLayer=()=>{}}){
 const {THREE:T,scene:surface,std,box}=A;
 const underground=new T.Scene();underground.background=new T.Color(0x131718);underground.fog=new T.Fog(0x15191a,35,120);
 const FLOOR=-22,TRACK=-23,TRACKZ=4.8,stations=[],trains=[],chunks=[];
 const palette={tile:std(0xe2d6b9),dark:std(0x2c3234),concrete:std(0x817b70),floor:std(0x817a69),roof:std(0x454849),steel:std(0x4e565b,{metalness:.55,roughness:.48}),green:std(0x486251),wood:std(0x735038),cream:std(0xd8c69c),yellow:std(0xc69e48),glass:std(0x99b0b5,{transparent:true,opacity:.26,roughness:.17}),white:new T.MeshBasicMaterial({color:0xffe9bd}),signal:new T.MeshBasicMaterial({color:0x66aab6})};
 const canvasTexture=(size,draw)=>{const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;};
 const tile=canvasTexture(256,(q,n)=>{q.fillStyle='#c8bba1';q.fillRect(0,0,n,n);for(let r=0;r<8;r++)for(let c=0;c<4;c++){q.fillStyle=(r+c)%3===0?'#d9c9ad':'#dfd1b7';q.fillRect(c*64+2,r*32+2,60,28);q.fillStyle='#b3a68b';q.fillRect(c*64+2,r*32+28,60,2);}});
 tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(5,2);palette.tile.map=tile;
 const floorTex=canvasTexture(128,(q,n)=>{q.fillStyle='#6b665c';q.fillRect(0,0,n,n);for(let r=0;r<8;r++)for(let c=0;c<8;c++){q.fillStyle=(r+c)%2?'#81796b':'#938875';q.fillRect(c*16+1,r*16+1,14,14);}});
 floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(12,2);palette.floor.map=floorTex;
 function signMat(title,subtitle='',bg='#253b43',fg='#f3e7c5'){
  const c=document.createElement('canvas');c.width=512;c.height=128;const q=c.getContext('2d');
  q.fillStyle=bg;q.fillRect(0,0,512,128);q.strokeStyle='#c2bc9e';q.lineWidth=4;q.strokeRect(6,6,500,116);
  q.fillStyle=fg;q.textAlign='center';q.font='bold '+(title.length>18?34:44)+'px Georgia';q.fillText(title,256,subtitle?54:78);
  if(subtitle){q.font='21px Georgia';q.fillText(subtitle,256,97);}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
 }
 const uSign=signMat('U','BAHN','#255a86','#ffffff');
 const geoCache=new Map();function geometry(w,h,d){const k=[w,h,d].join(':');if(!geoCache.has(k))geoCache.set(k,new T.BoxGeometry(w,h,d));return geoCache.get(k);}
 function piece(group,w,h,d,x,y,z,material){const m=new T.Mesh(geometry(w,h,d),material);m.position.set(x,y,z);group.add(m);return m;}
 function label(group,title,sub,w,h,x,y,z,rot=0,bg){const m=new T.Mesh(new T.PlaneGeometry(w,h),signMat(title,sub,bg));m.position.set(x,y,z);m.rotation.y=rot;group.add(m);return m;}
 function surfaceEntrance(s){
  const {x,z,side}=s.surface;const local=(w,h,d,lx,y,lz,m,col=false)=>box(w,h,d,x+lx,y,z+side*lz,m,col);
  // Open-sided U-Bahn pavilion. The E portal is at the top of the short approach steps.
  local(6.4,.20,5.8,0,0,0,palette.concrete);
  for(let i=0;i<4;i++)local(3.1,.13*(i+1),.60,0,.1,-2.5+i*.60,palette.concrete);
  for(const a of [-1,1]){local(.28,1.15,5.2,a*2.5,.16,0,palette.tile,'metroEntrance');local(.10,.12,5.25,a*2.5,1.31,0,palette.steel);local(.18,2.6,.18,a*2.5,1.30,2.1,palette.steel);local(.18,2.6,.18,a*2.5,1.3,-2.1,palette.steel);}
  local(6.2,.28,5.6,0,3.83,0,palette.green);
  local(5.1,2.4,.22,0,.20,2.55,palette.dark,'metroEntrance');
  const board=new T.Mesh(new T.PlaneGeometry(5.4,.78),signMat(s.name,'U-BAHN · EINTRITT','#255a86'));
  board.position.set(x,3.40,z-side*2.77);board.rotation.y=side>0?Math.PI:0;surface.add(board);
  const pole=local(.13,4.5,.13,3.5,0,-2.65,palette.steel);
  const badge=new T.Mesh(new T.PlaneGeometry(1.05,1.05),uSign);badge.position.set(x+3.5,4.35,z-side*2.73);badge.rotation.y=side>0?Math.PI:0;surface.add(badge);
  s.entry=new T.Vector3(x,0,z-side*3.3);
 }
 const desired=[{id:'alexander',name:'Alexanderplatz',x:348},{id:'friedrich',name:'Friedrichstraße',x:-345},{id:'tiergarten',name:'Tiergarten',x:-790}];
 for(const spec of desired){let chosen=null;
  for(let delta=0;delta<=128&&!chosen;delta+=8)for(const off of delta===0?[0]:[delta,-delta])for(const side of [1,-1]){
   const x=spec.x+off,z=side*42;if(!spatial.query(x-4,z-4,x+4,z+4).some(c=>c.max.y>.45&&c.min.y<4)){chosen={x,z,side};break;}
  }
  if(chosen){const s={...spec,x:chosen.x,surface:chosen,exitX:chosen.x+17};surfaceEntrance(s);stations.push(s);}
 }
 stations.sort((a,b)=>a.x-b.x);
 if(stations.length<2)return {stations,scene:underground,trains,active:false,interact(){return false;},hint(){return '';},tick(){},snapshot(){return null;},restore(){},nearest(){return null;}};
 const min=stations[0].x-32,max=stations.at(-1).x+32;
 const ambient=new T.HemisphereLight(0xf4e5c9,0x454c4e,.98);underground.add(ambient);
 const lamps=Array.from({length:4},()=>{const l=new T.PointLight(0xffe3b1,35,22,2);underground.add(l);return l;});
 // Continuous tunnels, track sleepers, a safe central footway. Chunks are culled by distance.
 for(let a=min;a<max;a+=32){const len=Math.min(32,max-a),x=a+len/2,g=new T.Group();g.name='Tunnel '+Math.round(a);underground.add(g);chunks.push({g,x,half:len/2});
  piece(g,len,.25,15.5,x,TRACK-.12,0,palette.dark);
  piece(g,len,.25,15.5,x,FLOOR+4.5,0,palette.roof);
  for(const side of [-1,1]){
   piece(g,len,5.65,.26,x,FLOOR+1.72,side*7.5,palette.tile);
   piece(g,len,.36,.30,x,FLOOR-.65,side*7.34,palette.concrete);
   for(const railSide of [-1,1])piece(g,len,.065,.075,x,TRACK+.14,side*TRACKZ+railSide*.70,palette.steel);
   const sleepers=new T.InstancedMesh(geometry(.20,.09,1.84),palette.wood,Math.ceil(len/.8)),d=new T.Object3D();for(let i=0;i<sleepers.count;i++){d.position.set(a+.4+i*.8,TRACK+.035,side*TRACKZ);d.updateMatrix();sleepers.setMatrixAt(i,d.matrix);}sleepers.instanceMatrix.needsUpdate=true;g.add(sleepers);
   piece(g,len,.055,.05,x,FLOOR+1.8,side*7.25,palette.steel);
  }
  piece(g,len,.32,3.05,x,FLOOR-.16,0,palette.floor);
  for(const side of [-1,1])piece(g,len,.10,.12,x,FLOOR+.06,side*1.49,palette.yellow);
  piece(g,2.2,.08,.38,x,FLOOR+4.18,0,palette.white);
 }
 function station(s){
  const g=new T.Group();g.name=s.name+' platform';underground.add(g);s.group=g;chunks.push({g,x:s.x,half:30});
  piece(g,58,.32,5.80,s.x,FLOOR-.16,0,palette.floor);
  for(const side of [-1,1]){
   piece(g,58,.04,.13,s.x,FLOOR+.025,side*2.78,palette.yellow);
   for(let dx=-24;dx<=24;dx+=8){
    piece(g,.36,4.2,.36,s.x+dx,FLOOR+2.10,side*2.52,palette.green);
    piece(g,.64,.18,.64,s.x+dx,FLOOR+.09,side*2.52,palette.steel);
    piece(g,.84,.18,.84,s.x+dx,FLOOR+4.18,side*2.52,palette.concrete);
    piece(g,3.2,.09,.30,s.x+dx,FLOOR+3.95,side*1.38,palette.white);
   }
   label(g,s.name,'LINIE U · AUSGANG',5.6,.82,s.x,FLOOR+2.8,side*7.33,side===1?Math.PI:0);
  }
  for(const dx of [-19,-10,9]){const z=dx===-10?-1.82:1.82;
   piece(g,4.4,.14,.50,s.x+dx,FLOOR+.49,z,palette.wood);piece(g,4.4,.55,.11,s.x+dx,FLOOR+.92,z+Math.sign(z)*.19,palette.wood);
   for(const q of [-1.7,1.7])piece(g,.16,.43,.34,s.x+dx+q,FLOOR+.215,z,palette.steel);
  }
  label(g,s.name,'AUSGANG ↑',3.8,.85,s.exitX,FLOOR+2.75,0,Math.PI/2);
  // Landing to the street portal, with an actual visible staircase at the platform end.
  for(let i=0;i<5;i++)piece(g,.45,.12*(i+1),2.25,s.exitX+2+i*.45,FLOOR+.06*(i+1),0,palette.concrete);
  piece(g,.12,1.15,.12,s.exitX+1.6,FLOOR+.6,1.23,palette.steel);piece(g,.12,1.15,.12,s.exitX+1.6,FLOOR+.6,-1.23,palette.steel);
  const shelterX=s.x-24;s.shelterX=shelterX;
  label(g,'LUFTSCHUTZ','WARTERAUM · RUHE',3.2,.68,shelterX,FLOOR+2.55,0,Math.PI/2,'#51483c');
  // Shelter alcove: low benches, first-aid cabinet, water supplies.
  for(const z of [-1.82,1.82]){piece(g,3.7,.13,.51,shelterX,FLOOR+.48,z,palette.wood);piece(g,3.7,.46,.10,shelterX,FLOOR+.75,z+Math.sign(z)*.20,palette.wood);}
  piece(g,.70,.82,.48,shelterX-2.1,FLOOR+1.25,-1.98,palette.cream);
  piece(g,.08,.32,.06,shelterX-2.1,FLOOR+1.25,-1.72,new T.MeshBasicMaterial({color:0xaf493e}));
  piece(g,.28,.08,.06,shelterX-2.1,FLOOR+1.25,-1.72,new T.MeshBasicMaterial({color:0xaf493e}));
  s.used=false;
 }
 stations.forEach(station);
 function train(z,dir,id){
  const g=new T.Group();g.name='U-Bahn train '+id;underground.add(g);
  const doors=[],wheels=[];
  // A pair of walk-through-style cars with cream upper bodies and yellow lower sides.
  for(const shift of [-6.25,6.25]){
   piece(g,12.0,.15,2.85,shift,.06,0,palette.dark);
   piece(g,12.0,.22,2.95,shift,2.97,0,palette.cream);piece(g,11.2,.22,2.65,shift,3.16,0,palette.roof);
   for(const side of [-1,1]){
    for(const end of [-1,1]){piece(g,4.9,.94,.13,shift+end*3.55,.62,side*1.38,palette.yellow);piece(g,4.9,.20,.14,shift+end*3.55,2.66,side*1.38,palette.cream);}
    for(const dx of [-4.7,-3,-1.5,1.5,3,4.7]){piece(g,1.30,.92,.052,shift+dx,1.82,side*1.39,palette.glass);piece(g,.15,1.44,.15,shift+dx+.71,1.81,side*1.37,palette.cream);}
    for(const e of [-1,1]){const px=shift+e*.42,panel=piece(g,.82,2.42,.10,px,1.34,side*1.41,palette.yellow),win=piece(g,.62,.75,.055,px,1.94,side*1.47,palette.glass);doors.push({panel,win,px,e});}
    for(const dx of [-4.1,-2.5,2.5,4.1]){piece(g,1.42,.14,.44,shift+dx,.58,side*.94,palette.green);piece(g,1.42,.55,.11,shift+dx,.86,side*1.17,palette.green);}
   }
   for(const end of [-1,1]){
    piece(g,.15,.94,2.85,shift+end*5.94,.62,0,palette.yellow);piece(g,.16,.22,2.85,shift+end*5.94,2.69,0,palette.cream);
    for(const side of [-1,1])piece(g,.14,1.40,.30,shift+end*5.94,1.82,side*1.25,palette.cream);
    piece(g,.045,.91,1.95,shift+end*6.04,1.85,0,palette.glass);
   }
   for(const dx of [-4.1,4.1])for(const side of [-1,1]){const wheel=new T.Mesh(new T.CylinderGeometry(.38,.38,.15,12),palette.dark);wheel.rotation.x=Math.PI/2;wheel.position.set(shift+dx,-.52,side*.81);g.add(wheel);wheels.push(wheel);}
   piece(g,7.9,.08,.22,shift,2.75,0,palette.white);
  }
  for(const end of [-1,1])for(const z of [-.78,.78])piece(g,.10,.24,.24,end*12.35,.52,z,palette.white);
  for(const side of [-1,1])label(g,'U','BERLIN',2.2,.40,2,2.47,side*1.46,side>0?0:Math.PI,'#34556d');
  const stop=dir>0?0:stations.length-1,t={id,g,z,dir,stop,x:stations[stop].x,speed:0,dwell:15,open:1,doors,wheels,arrivals:1};
  g.position.set(t.x,FLOOR,z);trains.push(t);return t;
 }
 train(-TRACKZ,1,1);train(TRACKZ,-1,2);
 let active=false,rider=null,footstep=0;
 function nearest(x=player.pos.x){return stations.reduce((a,b)=>Math.abs(a.x-x)<Math.abs(b.x-x)?a:b);}
 function atStation(){const s=nearest();return Math.abs(player.pos.x-s.x)<29?s:null;}
 function clearSurface(s){for(const offset of [0,2,-2,4,-4]){const p=s.entry.clone();p.x+=offset;if(!spatial.near(p.x,p.z,.8).some(c=>c.max.y>.65&&c.min.y<2))return p;}return s.entry.clone();}
 function enter(s){if(!s||player.inCar||player.inTram)return false;active=true;rider=null;player.pos.set(s.exitX-1.4,FLOOR,0);player.vel.set(0,0,0);player.onGround=true;player.yaw=Math.PI/2;player.pitch=0;player.camMode='first';onLayer(true);msg(s.name+' · U-Bahn platform',2200);return true;}
 function leave(s){if(!s)return false;active=false;rider=null;player.pos.copy(clearSurface(s));player.vel.set(0,0,0);player.onGround=true;player.yaw=s.surface.side>0?0:Math.PI;player.pitch=0;onLayer(false);msg(s.name+' · street level',2000);return true;}
 const surfaceNear=()=>stations.find(s=>player.pos.distanceTo(s.entry)<5.0);
 const doorNear=t=>Math.min(Math.abs(player.pos.x-(t.x-6.25)),Math.abs(player.pos.x-(t.x+6.25)))<2.3&&Math.abs(player.pos.z-t.z)<4.0;
 function interact(){
  if(!active){const s=surfaceNear();return s?enter(s):false;}
  if(rider){if(rider.dwell<=0){msg('Wait for the next U-Bahn stop.',1500);return true;}player.pos.set(rider.x+6.25,FLOOR,Math.sign(rider.z)*1.9);rider=null;msg('Disembarked.',1400);return true;}
  const s=atStation();if(s&&Math.abs(player.pos.x-s.exitX)<3.6)return leave(s);
  const t=trains.find(t=>t.dwell>0&&doorNear(t));if(t){rider=t;player.pos.set(t.x+6.25,FLOOR,t.z);player.yaw=Math.PI/2;player.pitch=0;msg('U-Bahn · press E at the next stop',2000);return true;}
  if(s&&Math.abs(player.pos.x-s.shelterX)<3){if(!s.used&&player.hp<100){s.used=true;player.hp=Math.min(100,player.hp+20);msg('Shelter: first-aid supplies collected.',2000);}else msg('Air-raid shelter · sheltered from the street.',2000);return true;}
  msg('Walk to a train door or the Ausgang sign.',1600);return true;
 }
 function move(dt,keys){if(!active||rider)return;let f=0,r=0;if(keys.KeyW||keys.ArrowUp)f++;if(keys.KeyS||keys.ArrowDown)f--;if(keys.KeyD||keys.ArrowRight)r++;if(keys.KeyA||keys.ArrowLeft)r--;const len=Math.hypot(f,r)||1,speed=(keys.ShiftLeft||keys.ShiftRight)?6.1:4.0;
  player.pos.x+=(-Math.sin(player.yaw)*f+Math.cos(player.yaw)*r)*dt*speed/len;player.pos.z+=(-Math.cos(player.yaw)*f-Math.sin(player.yaw)*r)*dt*speed/len;
  player.pos.x=Math.max(min+1,Math.min(max-1,player.pos.x));const station=atStation(),limit=station?2.05:1.02;player.pos.z=Math.max(-limit,Math.min(limit,player.pos.z));player.pos.y=FLOOR;player.onGround=true;
  footstep-=dt;if((f||r)&&footstep<=0){sound?.burst?.(520,.13,.055);footstep=.36;}
 }
 function bell(){const c=sound?.ctx;if(!c||!sound.bus)return;const o=c.createOscillator(),g=c.createGain(),now=c.currentTime;o.type='sine';o.frequency.value=690;g.gain.setValueAtTime(.035,now);g.gain.exponentialRampToValueAtTime(.001,now+.35);o.connect(g).connect(sound.bus);o.start();o.stop(now+.36);}
 function tick(dt,paused=false){if(!active||paused)return;dt=Math.min(dt,.1);
  for(const t of trains){
   if(t.dwell>0){t.dwell=Math.max(0,t.dwell-dt);if(t.dwell===0){if(t.stop===0)t.dir=1;if(t.stop===stations.length-1)t.dir=-1;t.stop+=t.dir;if(Math.abs(t.x-player.pos.x)<45)bell();}}
   else{const target=stations[t.stop].x,dist=Math.abs(target-t.x),desired=Math.min(19,Math.sqrt(2*2.7*dist));t.speed+=Math.max(-3.2*dt,Math.min(2.0*dt,desired-t.speed));const travel=t.speed*dt;
    if(dist<=Math.max(.06,travel)){t.x=target;t.speed=0;t.dwell=12;t.arrivals++;if(Math.abs(t.x-player.pos.x)<45)bell();}else t.x+=t.dir*Math.min(dist,travel);}
   t.g.position.x=t.x;t.open+=(Number(t.dwell>0)-t.open)*Math.min(1,dt*5);
   for(const d of t.doors)d.panel.position.x=d.win.position.x=d.px+d.e*.8*t.open;for(const w of t.wheels)w.rotation.y+=t.dir*t.speed*dt/.38;
   t.g.visible=Math.abs(t.x-player.pos.x)<150||rider===t;
   if(rider===t)player.pos.set(t.x+6.25,FLOOR,t.z);
   t.rattle=(t.rattle||0)-dt;if(t.speed>1&&t.rattle<=0&&Math.abs(t.x-player.pos.x)<30){sound?.burst?.(280,.17,.035);t.rattle=.32;}
  }
  for(const c of chunks)c.g.visible=Math.abs(c.x-player.pos.x)<135+c.half;
  for(let i=0;i<lamps.length;i++){const x=Math.floor(player.pos.x/9)*9+(i-1)*9;lamps[i].position.set(x,FLOOR+3.7,0);}
 }
 function hint(){
  if(!active){const s=surfaceNear();return s?s.name+' · E: enter U-Bahn':'';}
  if(rider)return rider.dwell>0?stations[rider.stop].name+' · E: disembark':'Next stop: '+stations[rider.stop].name;
  const s=atStation();
  if(s&&Math.abs(player.pos.x-s.exitX)<3.6)return s.name+' · E: return to street';
  if(trains.some(t=>t.dwell>0&&doorNear(t)))return 'U-Bahn · E: board train';
  if(s&&Math.abs(player.pos.x-s.shelterX)<3)return 'Air-raid shelter · E: use supplies';
  return s?s.name+' · platform':'U-Bahn · tunnel footway';
 }
 function snapshot(){return {active,station:active?nearest().id:null,supplies:stations.filter(s=>s.used).map(s=>s.id)};}
 function restore(data){if(active){active=false;rider=null;onLayer(false);}for(const s of stations)s.used=!!data?.supplies?.includes(s.id);if(data?.active)enter(stations.find(s=>s.id===data.station)||stations[0]);}
 return {stations,trains,scene:underground,enter,leave,nearest,interact,move,tick,hint,snapshot,restore,clearSurface,get active(){return active},get rider(){return rider},FLOOR};
}
