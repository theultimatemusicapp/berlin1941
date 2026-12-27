// Local living-city simulation: bounded state, no incremental NPC spawning.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function createCityLife(T,{npcs,colliders,player,spatial=null,random=Math.random}){
 let clock=0,heat=0,lastThreat=-100,threat=null,scan=0;
 const seen=new WeakSet(),states=new WeakMap();
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function state(n){let s=states.get(n);if(!s){s={home:n.pos.clone(),goal:null,next:0,mode:'idle',lastSeen:-100,known:null,leader:null,canSee:false};states.set(n,s);}return s;}
 function clear(x,z,pad=.75){return !(spatial?spatial.near(x,z,pad):colliders).some(c=>c.max.y>.6&&c.min.y<2&&x>c.min.x-pad&&x<c.max.x+pad&&z>c.min.z-pad&&z<c.max.z+pad);}
 function visible(a,b){const dx=b.x-a.x,dz=b.z-a.z,dy=(b.y+1.4)-(a.y+1.4);
  const len=Math.hypot(dx,dz);if(len<.1)return true;
  // Segment vs AABB, not sample points: thin walls really block sight.
  for(const c of (spatial?spatial.query(a.x,a.z,b.x,b.z):colliders)){let lo=.015,hi=.985;let valid=true;
   for(const k of ['x','y','z']){const origin=a[k]+(k==='y'?1.4:0),delta=k==='x'?dx:k==='z'?dz:dy;
    if(Math.abs(delta)<1e-6){if(origin<c.min[k]||origin>c.max[k]){valid=false;break;}}
    else{let m=(c.min[k]-origin)/delta,n=(c.max[k]-origin)/delta;if(m>n)[m,n]=[n,m];lo=Math.max(lo,m);hi=Math.min(hi,n);if(lo>hi){valid=false;break;}}
   }if(valid)return false;
  }return true;
 }
 function target(origin,center,radius,away=null){
  for(let i=0;i<22;i++){const angle=away?Math.atan2(origin.z-away.z,origin.x-away.x)+(random()-.5)*1.9:random()*Math.PI*2;
   const r=radius*(.35+random()*.65),x=clamp(center.x+Math.cos(angle)*r,-945,580),z=clamp(center.z+Math.sin(angle)*r,-96,96);
   if(clear(x,z)&&visible(origin,{x,y:origin.y,z}))return new T.Vector3(x,0,z);
  }return null;
 }
 function report(pos,amount=1){threat=pos.clone();lastThreat=clock;heat=clamp(heat+amount,0,5);}
 function tick(dt,bullets=[]){clock+=dt;for(const b of bullets){if(!b.enemy&&!seen.has(b)){seen.add(b);report(b.pos,.65);}}
  if(clock-lastThreat>16)heat=Math.max(0,heat-dt*.10);scan-=dt;
  if(scan<=0){scan=.4;
   for(const n of npcs){if(n.dead||n.airborne||n.civilian||n.friendly||n.boss||n.villain)continue;
    const s=state(n),d=dist(n.pos,player.pos);
    s.canSee=heat>.05&&d<30+heat*9&&visible(n.pos,player.pos);if(s.canSee){s.lastSeen=clock;s.known=player.pos.clone();}
    if(!s.leader||s.leader.dead){s.leader=npcs.find(o=>o!==n&&!o.dead&&!o.airborne&&!o.civilian&&!o.friendly&&!o.boss&&!o.villain&&!o.towerGuard&&dist(o.pos,n.pos)<13&&npcs.indexOf(o)<npcs.indexOf(n))||null;}
   }
  }
 }
 function civilian(n,dt,hour){const s=state(n),night=hour<6||hour>=20;
  const nearby=threat&&clock-lastThreat<12&&dist(n.pos,threat)<38;
  const panic=nearby||n.airAlarm>0||n.fear>0;
  const mode=panic?'flee':night?'home':(hour>=11&&hour<15?'errands':'stroll');
  if(mode!==s.mode){s.mode=mode;s.goal=null;s.next=0;}
  s.next-=dt;
  if(s.next<=0||(s.goal&&dist(n.pos,s.goal)<1.2)){
   s.next=panic?2.5:7+random()*9;
   if(panic)s.goal=target(n.pos,n.pos,19,n.dangerPoint&&n.airAlarm>0?n.dangerPoint:nearby?threat:player.pos);
   else if(night)s.goal=dist(n.pos,s.home)>2&&visible(n.pos,s.home)?s.home:null;
   else s.goal=target(n.pos,s.home,mode==='errands'?26:16);
  }
  if(!s.goal)return {speed:0,mode};
  return {yaw:Math.atan2(n.pos.x-s.goal.x,n.pos.z-s.goal.z),speed:panic?2.4:night?.85:.75,mode};
 }
 function guard(n,dt){const s=state(n),d=dist(n.pos,player.pos);
  if(n.friendly)return {attack:false,speed:0};
  if(n.boss||n.villain)return {attack:true,canShoot:true,target:player.pos};
  const attack=heat>.05&&clock-s.lastSeen<5+heat*2&&d<45+heat*8;
  if(attack)return {attack:true,canShoot:s.canSee,target:s.known||player.pos};
  if(n.towerGuard)return {attack:false,speed:0};
  const investigate=heat>.05&&threat&&clock-lastThreat<14&&dist(n.pos,threat)<55;
  const mode=investigate?'investigate':'patrol';if(s.mode!==mode){s.mode=mode;s.goal=null;s.next=0;}
  s.next-=dt;
  if(s.next<=0||(s.goal&&dist(n.pos,s.goal)<1.4)){s.next=4+random()*5;
   if(investigate)s.goal=visible(n.pos,threat)?threat:target(n.pos,n.pos,12);
   else if(s.leader&&!s.leader.dead&&dist(n.pos,s.leader.pos)>3&&visible(n.pos,s.leader.pos))s.goal=s.leader.pos;
   else s.goal=target(n.pos,s.home,17);
  }
  return {attack:false,mode,speed:s.goal?(investigate?1.3:.8):0,yaw:s.goal?Math.atan2(n.pos.x-s.goal.x,n.pos.z-s.goal.z):n.yaw};
 }
 function restore(s){if(!s)return;heat=clamp(Number(s.heat)||0,0,5);if(heat>0)lastThreat=clock;}
 return {tick,report,civilian,guard,visible,state,restore,snapshot:()=>({heat}),get level(){return Math.ceil(heat)},get heat(){return heat}};
}
