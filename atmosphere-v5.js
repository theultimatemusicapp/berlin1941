// Bounded local weather particles, smooth lighting and pooled lamp lights.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const presets={Clear:[0,0,0,0],Rain:[.65,.78,.18,0],Storm:[1,1,.36,0],Fog:[.65,0,.74,0],Snow:[.55,0,.30,.75]};
export function createAtmosphere(T,{scene,sky,skyMat,sun,hemisphere,fill,renderer,player,materials,lamps,quality,sound,random=Math.random}){
 let t=.37,mode='Auto',weather='Clear',timer=48,cloud=0,rain=0,mist=0,snow=0,wet=0,flash=0,lightning=0,lampTimer=0;
 const states=['Clear','Rain','Fog','Clear','Storm','Clear','Snow'];
 const max=1100,particles=new Float32Array(max*3),lines=new Float32Array(max*6);
 const drops=Array.from({length:max},()=>({x:(random()-.5)*56,y:random()*24,z:(random()-.5)*56}));
 const rg=new T.BufferGeometry(),sg=new T.BufferGeometry();
 rg.setAttribute('position',new T.BufferAttribute(lines,3));sg.setAttribute('position',new T.BufferAttribute(particles,3));
 const rm=new T.LineBasicMaterial({color:0xb6d2e7,transparent:true,opacity:.4,depthWrite:false});
 const sm=new T.PointsMaterial({color:0xe9f6ff,size:.095,transparent:true,opacity:.85,depthWrite:false,sizeAttenuation:true});
 const rainMesh=new T.LineSegments(rg,rm),snowMesh=new T.Points(sg,sm);rainMesh.frustumCulled=snowMesh.frustumCulled=false;scene.add(rainMesh,snowMesh);
 const lights=Array.from({length:4},()=>{const l=new T.PointLight(0xffcb84,0,17,2);scene.add(l);return l;});
 const colorA=new T.Color(),colorB=new T.Color(),mix=(target,a,b,k)=>target.copy(colorA.setHex(a)).lerp(colorB.setHex(b),k);
 function select(m){if(m!=='Auto'&&!presets[m])return;mode=m;if(m!=='Auto')weather=m;else timer=15;}
 function setTime(h){if(Number.isFinite(h))t=((h/24)%1+1)%1;}
 function tick(dt,paused=false,sheltered=false){
  if(paused){sound?.update?.(0,0,true);return;}
  dt=Math.min(.2,Math.max(0,dt));t=(t+dt/720)%1;timer-=dt;
  if(mode==='Auto'&&timer<=0){weather=states[Math.floor(random()*states.length)];timer=65+random()*55;}
  const p=presets[weather],k=1-Math.exp(-dt*.65);
  cloud+=(p[0]-cloud)*k;rain+=(p[1]-rain)*k;mist+=(p[2]-mist)*k;snow+=(p[3]-snow)*k;wet+=(Math.max(rain,snow*.25)-wet)*dt*.12;
  flash=Math.max(0,flash-dt*4);lightning-=dt;
  if(weather==='Storm'&&rain>.5&&lightning<=0){lightning=10+random()*18;flash=1;sound?.thunder?.();}
  const ang=t*2*Math.PI-Math.PI/2,elev=Math.sin(ang),day=clamp((elev+.12)/.42),twilight=clamp(1-Math.abs(elev)*3)*day;
  sky.position.copy(player.pos);
  const lx=Math.cos(ang)*.82,ly=Math.max(.25,Math.abs(elev)),lz=.38;
  sun.position.set(player.pos.x+lx*210,player.pos.y+ly*210,player.pos.z+lz*210);sun.target.position.copy(player.pos);sun.target.updateMatrixWorld();
  sun.castShadow=!!renderer.shadowMap?.enabled&&day>.22;
  sun.intensity=(.08+day*3.0)*(1-cloud*.57)+flash*1.6;
  mix(sun.color,0x99b9ff,0xffe4c0,day);if(twilight>.1)sun.color.lerp(colorB.setHex(0xffad78),twilight*.65);
  hemisphere.intensity=.25+day*.49;mix(hemisphere.color,0x718ab5,0xc8d5df,day);fill.intensity=.12+day*.14;
  mix(skyMat.uniforms.top.value,0x101c35,0x7893ab,day);skyMat.uniforms.top.value.lerp(colorB.setHex(0x60717e),cloud*.72);
  mix(skyMat.uniforms.horizon.value,0x35445a,0xc4ccd0,day);skyMat.uniforms.horizon.value.lerp(colorB.setHex(0xc19178),twilight*.38);skyMat.uniforms.horizon.value.lerp(colorB.setHex(0x89939c),cloud*.60);
  mix(skyMat.uniforms.bottom.value,0x253348,0xb2bbae,day);
  skyMat.uniforms.cloudLight.value=.12+day*.65;skyMat.uniforms.overcast.value=cloud;
  scene.background.copy(skyMat.uniforms.horizon.value);scene.fog.color.copy(scene.background);
  const q=quality(),base=q==='Ultra'?820:q==='High'?510:q==='Medium'?350:240;
  scene.fog.near=Math.max(15,(q==='Low'?75:110)*(1-mist*.87));scene.fog.far=Math.max(70,base*(1-mist*.83));
  renderer.toneMappingExposure=(q==='Low'?1.12:1.0)*(.82+day*.20)+flash*.16;
  materials.road.roughness=.83-wet*.43;materials.cobble.roughness=.87-wet*.44;materials.road.color?.setScalar(1-wet*.36);materials.cobble.color?.setScalar(1-wet*.27);materials.road.envMapIntensity=.58+wet*.56;materials.cobble.envMapIntensity=.5+wet*.52;
  const brightness=clamp(1-day*1.4);mix(materials.lampGlow.color,0x48484a,0xffd59a,brightness);materials.emissiveWin.emissiveIntensity=.08+brightness*.60;
  lampTimer-=dt;
  if(lampTimer<=0){lampTimer=.65;const near=lamps.map(p=>({p,d:Math.hypot(p.x-player.pos.x,p.z-player.pos.z)})).sort((a,b)=>a.d-b.d);lights.forEach((l,i)=>{const item=near[i];l.intensity=0;if(item&&i<(q==='Low'?1:q==='Medium'?2:4)&&item.d<35){l.position.copy(item.p);l.intensity=brightness*28;}});}
  const count=q==='Low'?230:q==='Medium'?480:q==='High'?800:max;
  const nr=Math.floor(count*rain),ns=Math.floor(count*snow);
  rainMesh.visible=nr>0&&!sheltered;snowMesh.visible=ns>0&&!sheltered;rg.setDrawRange(0,nr*2);sg.setDrawRange(0,ns);
  rainMesh.position.set(player.pos.x,player.pos.y,player.pos.z);snowMesh.position.copy(rainMesh.position);
  for(let i=0;i<Math.max(nr,ns);i++){const d=drops[i];d.y-=dt*(rain>.1?17:1.4);d.x+=dt*(rain>.1?3:1.25);d.z+=dt*.55;if(d.y<-.5){d.y=23;d.x=(random()-.5)*56;d.z=(random()-.5)*56;}if(d.x>28)d.x-=56;if(d.z>28)d.z-=56;
   if(i<nr){const o=i*6;lines[o]=d.x;lines[o+1]=d.y;lines[o+2]=d.z;lines[o+3]=d.x-.1;lines[o+4]=d.y+.62;lines[o+5]=d.z-.035;}
   if(i<ns){const o=i*3;particles[o]=d.x;particles[o+1]=d.y;particles[o+2]=d.z;}
  }
  if(nr)rg.attributes.position.needsUpdate=true;if(ns)sg.attributes.position.needsUpdate=true;
  sound?.update?.(sheltered?rain*.25:rain,cloud,false);
 }
 return {tick,select,setTime,snapshot:()=>({t,mode,weather}),restore(s){if(!s)return;if(Number.isFinite(s.t))t=s.t>=0&&s.t<1?s.t:((s.t%1)+1)%1;if(s.mode==='Auto'||presets[s.mode])mode=s.mode;if(presets[s.weather])weather=s.weather;},get hour(){return t*24},get weather(){return weather},get mode(){return mode},get wet(){return wet},get rainCount(){return rg.drawRange.count/2},get snowCount(){return sg.drawRange.count},lights};
}
