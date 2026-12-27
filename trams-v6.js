// Period-inspired double-ended streetcars, reversible parallel shuttle tracks.
export function createTrams(A,{spatial,player,msg,sound,vehicles=[]}){
 const {THREE:T,scene,M,box,std}=A;
 const mat={cream:std(0xe5d7b7),red:std(0x8d443b,{roughness:.48,metalness:.2}),steel:std(0x4e5152,{metalness:.65,roughness:.4}),wood:std(0x67492c),black:std(0x222628),glass:std(0x91adb5,{transparent:true,opacity:.22,roughness:.17}),seat:std(0x58614b),roof:std(0x5e605c),lamp:new T.MeshBasicMaterial({color:0xffe2ac})};
 // Find a long genuine free corridor across the old city, excluding static walls and road clutter.
 let route=null;
 for(const center of [0,8,-8,14,-14,20,-20]){
  const z0=center-3,z1=center+3;const obstacles=spatial.query(-700,z0-1.9,470,z1+1.9).filter(c=>c.max.y>.42&&c.min.y<3.8).map(c=>[c.min.x-12,c.max.x+12]).sort((a,b)=>a[0]-b[0]);
  for(const v of vehicles){if(!v.dead&&v.pos.z>z0-2&&v.pos.z<z1+2)obstacles.push([v.pos.x-13,v.pos.x+13]);}obstacles.sort((a,b)=>a[0]-b[0]);
  let lo=-680;const sections=[];for(const [a,b] of obstacles){if(a>lo)sections.push([lo,Math.min(a,450)]);lo=Math.max(lo,b);}if(lo<450)sections.push([lo,450]);
  for(const [a,b] of sections){const length=b-a;if(length<130)continue;const score=length-Math.max(0,350-b)*.7;if(!route||score>route.score)route={min:a,max:b,z0,z1,score};}
 }
 const trams=[],stops=[];
 if(!route)return {trams,stops,route:null,tick(){},interact(){return false;},hint(){return '';}};
 const {min,max,z0,z1}=route;
 const n=Math.max(3,Math.min(5,Math.floor((max-min)/90)+1));const stopNames=["Westplatz","Rathaus","Markt","Bahnhof","Ostplatz"];for(let i=0;i<n;i++)stops.push(min+(max-min)*i/(n-1));
 const rail=std(0x5d6264,{metalness:.7,roughness:.32}),paving=std(0x706965,{roughness:.92});
 for(const z of [z0,z1]){
  // segmented rails so the existing sector renderer can cull them.
  for(let x=min-9;x<max+9;x+=60){const len=Math.min(60,max+9-x);for(const side of [-1,1])box(len,.032,.065,x+len/2,.12,z+side*.68,rail,false);}
  for(let x=min;x<=max;x+=42){box(.13,5.5,.13,x,0,z+2.15,mat.steel,false);box(.10,.10,2.2,x,5.42,z+1.1,mat.steel,false);const len=Math.min(42,max-x);if(len>0)box(len,.025,.025,x+len/2,5.37,z,mat.steel,false);}
 }
 const labelMaterial=text=>{const c=document.createElement('canvas');c.width=256;c.height=96;const q=c.getContext('2d');q.fillStyle='#eee1ba';q.fillRect(0,0,256,96);q.fillStyle='#34302a';q.textAlign='center';q.font='bold 30px Georgia';q.fillText(text,128,55);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:t});};
 for(const [idx,x] of stops.entries())for(const [z,side] of [[z0,-1],[z1,1]]){const pz=z+side*3.3;
  box(8,.12,1.5,x,.105,pz,paving,false);box(.10,2.8,.10,x+3,0,pz,mat.steel,false);
  const sign=new T.Mesh(new T.PlaneGeometry(1.7,.64),labelMaterial(stopNames[idx]));sign.position.set(x+3,2.63,pz);sign.rotation.y=side===1?Math.PI:0;scene.add(sign);
 }
 const geom=new Map(),cube=(w,h,d)=>{const k=[w,h,d].join(',');if(!geom.has(k))geom.set(k,new T.BoxGeometry(w,h,d));return geom.get(k);};
 function build(z,dir,id){
  const g=new T.Group();g.name='Straßenbahn '+id;scene.add(g);const wheelGeo=new T.CylinderGeometry(.40,.40,.18,14);
  const add=(w,h,d,x,y,z,m)=>{const o=new T.Mesh(cube(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
  add(11.5,.18,2.5,0,.53,0,mat.black);for(const side of [-1,1])for(const end of [-1,1])add(5.0,.82,.13,end*3.28,1.03,side*1.23,mat.red);add(11.5,.19,2.58,0,2.83,0,mat.cream);
  add(10.9,.30,2.5,0,3.05,0,mat.roof);add(9.9,.12,1.95,0,3.26,0,mat.roof);
  for(const end of [-1,1]){add(.22,.80,2.5,end*5.64,1.02,0,mat.red);add(.22,.34,2.5,end*5.64,2.65,0,mat.cream);for(const side of [-1,1])add(.22,1.12,.33,end*5.64,2.03,side*1.04,mat.cream);add(.055,.91,1.7,end*5.77,2.14,0,mat.glass);add(.24,.18,2.55,end*5.85,.52,0,mat.steel);for(const side of [-1,1])add(.06,.24,.24,end*5.98,1.0,side*.69,mat.lamp);}
  const doors=[];for(const side of [-1,1]){
   for(let i=0;i<7;i++){const x=-4.5+i*1.5;if(Math.abs(x)<.7)continue;add(.10,1.33,.10,x+.7,2.05,side*1.23,mat.cream);add(1.33,1.02,.065,x,2.10,side*1.24,mat.glass);}
   for(const end of [-1,1]){const panel=add(.72,2.13,.085,end*.38,1.68,side*1.255,mat.cream);const win=add(.55,.85,.10,end*.38,2.08,side*1.26,mat.glass);doors.push({panel,win,x:end*.38,end});}
   for(const x of [-4,-2,2,4]){add(1.4,.14,.47,x,1.05,side*.79,mat.seat);add(1.4,.55,.10,x,1.34,side*1.03,mat.seat);}
   add(.055,1.95,.055,0,1.65,side*.72,mat.steel);
  }
  const wheels=[];for(const x of [-3.4,3.4])for(const side of [-1,1]){const wheel=new T.Mesh(wheelGeo,mat.black);wheel.rotation.x=Math.PI/2;wheel.position.set(x,.43,side*.76);g.add(wheel);wheels.push(wheel);}
  add(.20,.14,2.3,0,3.3,0,mat.steel);
  const pole=add(.07,2.3,.07,.6,4.28,0,mat.steel);pole.rotation.z=.55;add(.46,.065,.12,0,5.37,0,mat.steel);
  const routeMat=labelMaterial('LINIE 1 · BERLIN');for(const side of [-1,1]){const lab=new T.Mesh(new T.PlaneGeometry(3.7,.30),routeMat);lab.position.set(-2.5,2.69,side*1.29);lab.rotation.y=side<0?Math.PI:0;g.add(lab);}
  const first=dir>0?0:n-1;
  const t={id,g,z,x:stops[first],dir,speed:0,stopIndex:first,dwell:5,doors,wheels,open:1,arrivals:1};g.position.set(t.x,.12,z);trams.push(t);return t;
 }
 build(z0,1,1);build(z1,-1,2);
 const directionSide=t=>t.z===z0?-1:1;
 function safeExit(t){const side=directionSide(t);for(const off of [0,2,-2,4,-4]){const x=t.x+off,z=t.z+side*3.3;if(!spatial.near(x,z,.8).some(c=>c.max.y>.7&&c.min.y<1.9))return new T.Vector3(x,0,z);}return null;}
 function ring(){const c=sound?.ctx;if(!c||!sound.bus)return;for(const [freq,amp] of [[720,.045],[1420,.018]]){const o=c.createOscillator(),g=c.createGain(),now=c.currentTime;o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(amp,now);g.gain.exponentialRampToValueAtTime(.001,now+.44);o.connect(g).connect(sound.bus);o.start();o.stop(now+.45);}}
 function interact(){
  if(player.inTram){const t=player.inTram;if(t.dwell<=0){msg('Wait for the next tram stop.',1500);return true;}const p=safeExit(t);if(!p){msg('The platform is obstructed.',1500);return true;}player.inTram=null;player.pos.copy(p);player.vel.set(0,0,0);player.onGround=true;msg('Tram: disembarked.',1600);return true;}
  if(player.inCar)return false;
  const t=trams.find(t=>Math.abs(t.x-player.pos.x)<3.5&&Math.abs(t.z-player.pos.z)<4.1);
  if(!t)return false;if(!t.dwell){msg('Tram moving. Board at a stop.',1400);return true;}
  player.inTram=t;player.pos.set(t.x,.6,t.z);player.vel.set(0,0,0);player.onGround=true;player.camMode='first';msg('Line 1 · E to leave at the next stop.',2200);return true;
 }
 function tick(dt,paused=false){
  if(paused)return;for(const t of trams){
   if(t.dwell>0){t.dwell=Math.max(0,t.dwell-dt);if(t.dwell===0){if(t.stopIndex===n-1)t.dir=-1;if(t.stopIndex===0)t.dir=1;t.stopIndex+=t.dir;if(Math.abs(t.x-player.pos.x)<45)ring();}}
   else{const target=stops[t.stopIndex],remaining=Math.abs(target-t.x),desired=Math.min(9,Math.sqrt(2*1.8*remaining));
    // Hold for a vehicle occupying the track, avoiding overlap with moving traffic.
    const obstruction=vehicles.some(v=>!v.dead&&Math.abs(v.pos.z-t.z)<2.0&&(v.pos.x-t.x)*t.dir> -6&&(v.pos.x-t.x)*t.dir<23);
    const objective=obstruction?0:desired;t.speed+=Math.max(-2.5*dt,Math.min(1.6*dt,objective-t.speed));
    const travel=Math.max(0,t.speed*dt);if(!obstruction&&(remaining<=Math.max(.07,travel))){t.x=target;t.speed=0;t.dwell=6;t.arrivals++;if(Math.abs(t.x-player.pos.x)<35)ring();}else t.x+=t.dir*Math.min(travel,remaining);
   }
   t.g.position.x=t.x;t.clack=(t.clack||0)-dt;if(t.speed>2&&t.clack<=0&&Math.hypot(t.x-player.pos.x,t.z-player.pos.z)<30){sound?.burst?.(440,.07,.025);t.clack=.46;}t.open+=(Number(t.dwell>0)-t.open)*Math.min(1,dt*5);
   for(const d of t.doors){d.panel.position.x=d.win.position.x=d.x+d.end*.68*t.open;}
   for(const w of t.wheels)w.rotation.y+=t.dir*t.speed*dt/.4;
   if(player.inTram===t){player.pos.set(t.x,.6,t.z);player.onGround=true;}
   else if(!player.inCar&&Math.abs(player.pos.x-t.x)<6.1&&Math.abs(player.pos.z-t.z)<1.8&&player.pos.y<2.5){player.pos.z=t.z+(player.pos.z<t.z?-1:1)*1.95;}
   t.g.visible=Math.abs(t.x-player.pos.x)<450;
  }
 }
 function hint(){if(player.inTram)return player.inTram.dwell>0?'Line 1 · '+stopNames[player.inTram.stopIndex]+' · E: leave tram':'Line 1 · next: '+stopNames[player.inTram.stopIndex];if(player.inCar)return '';const t=trams.find(t=>Math.abs(t.x-player.pos.x)<4&&Math.abs(t.z-player.pos.z)<4.4);return t?(t.dwell?'Tram · E: board':'Tram approaching'):'';}
 return {trams,stops,route,tick,interact,hint,safeExit};
}
