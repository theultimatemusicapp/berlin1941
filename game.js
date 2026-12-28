import {upgradeMaterials,tileGround,createCinematicRenderer,createVisualEffects} from './graphics-v10.js?v=10';
import {buildRailYard,createRailCannon} from './railway-v9.js?v=10';
import {createDestruction} from './destruction-v9.js?v=10';
import * as THREE from './three.module.js';
import { GLTFLoader } from './GLTFLoader.js';
import * as SkeletonUtils from './SkeletonUtils.js';
import { buildCity } from './city.js?v=10';
import { buildLandmarks } from './buildings.js?v=10';
import { setupBossesAndQuests } from './bosses_quests.js?v=10';
import { installControls } from './controls.js?v=10';
import { buildSedan } from './vehicle-v3.js?v=10';
import { createCharacterFactory, animateCharacter } from './character-v3.js?v=10';
import { initializeDamage, applyRegionDamage, injuryMobility, canFire, segmentBox, segmentSphere, regionAt, splitWall } from './combat-v3.js?v=10';
import { createAerialSystem } from './aerial-v4.js?v=10';
import { buildFortifications } from './fortifications-v4.js?v=10';
import { createAtmosphere } from './atmosphere-v5.js?v=10';
import { createCityLife } from './city-life-v5.js?v=10';
import { LocalPlaylist, WorldSound, AerialSound, WeatherSound } from './audio-remaster.js?v=10';
import { createColliderStore } from './spatial-v51.js?v=10';
import { buildRenderSectors } from './render-v51.js?v=10';
import { createShops } from './shops-v6.js?v=10';
import { createTrams } from './trams-v6.js?v=10';
import { createMetro } from './metro-v7.js?v=10';
import { createFacadeBatcher } from './static-batches.js?v=10';
const mobile=matchMedia('(pointer:coarse)').matches;
const storage={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}},remove(k){try{localStorage.removeItem(k)}catch{}}};

// ------------------------------------------------------------------ renderer/scene
const renderer = new THREE.WebGLRenderer({antialias:!mobile, powerPreference:'high-performance'});
renderer.setSize(innerWidth, innerHeight);
// macOS/browser-stable settings (WebGL/Three.js; browser controls Metal/VSync/present mode)
const postFX={enabled:true};
const cinematic=createCinematicRenderer(THREE,renderer);
let visualFX=null;
const QUALITY = {
  mode: (['Low','Medium','High','Ultra'].includes(storage.get('berlin_quality_v10'))?storage.get('berlin_quality_v10'):(mobile?'Low':'High')),
  apply(){
    const dpr = Math.min(window.devicePixelRatio || 1, mobile?(this.mode==='Low'?0.85:1.15):(this.mode==='Ultra'?2:this.mode==='High'?1.35:this.mode==='Medium'?1.10:1));
    renderer.setPixelRatio(dpr);
    storage.set('berlin_quality_v10',this.mode);
    renderer.shadowMap.enabled = this.mode!=='Low';
    renderer.shadowMap.autoUpdate=this.mode==='Ultra';
    scene.fog.near=this.mode==='Low'?80:140;scene.fog.far=this.mode==='Ultra'?820:this.mode==='High'?510:this.mode==='Medium'?350:240; camera.far=scene.fog.far+160;camera.updateProjectionMatrix();
    sun.castShadow = renderer.shadowMap.enabled;
    const sm = this.mode==='Ultra'?Math.min(4096,renderer.capabilities.maxTextureSize||4096):this.mode==='High'?2048:1024;
    if(sun.shadow.map&&sun.shadow.mapSize.x!==sm){sun.shadow.map.dispose();sun.shadow.map=null;}
    sun.shadow.mapSize.set(sm,sm);
    const r = this.mode==='Ultra'?180:this.mode==='High'?105:this.mode==='Medium'?100:90;
    sun.shadow.camera.left=-r; sun.shadow.camera.right=r; sun.shadow.camera.top=r; sun.shadow.camera.bottom=-r;
    renderer.toneMappingExposure = this.mode==='Low'?1.15:1.0;
    renderer.shadowMap.needsUpdate = true;
  }
};
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xaec8e2);
scene.fog = new THREE.Fog(0xc6d6e6, 160, 950);
const camera = new THREE.PerspectiveCamera(68, innerWidth/innerHeight, 0.1, 1100);

const hemisphere=new THREE.HemisphereLight(0xe4ebf0, 0x625446, 1.08);scene.add(hemisphere);
// sky dome
const skyGeo=new THREE.SphereGeometry(200,24,16);
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false, uniforms:{top:{value:new THREE.Color(0x7eaee8)},horizon:{value:new THREE.Color(0xd9e7f5)},bottom:{value:new THREE.Color(0xb7c3ad)},cloudLight:{value:.77},overcast:{value:0}}, vertexShader:`varying vec3 vPos; void main(){vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`, fragmentShader:`uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; uniform float cloudLight; uniform float overcast; varying vec3 vPos; void main(){float h=normalize(vPos).y; vec3 col = h>0.0 ? mix(horizon, top, pow(h,0.6)) : mix(horizon,bottom, min(1.0,-h*2.0)); vec3 n=normalize(vPos); float cloud=sin(n.x*13.0+n.z*7.0)+0.55*sin(n.z*23.0-n.x*9.0)+0.3*sin(n.x*47.0+n.z*35.0);float cover=smoothstep(0.55,1.25,cloud)*smoothstep(0.02,0.23,h)*(1.0-smoothstep(0.55,0.95,h));col=mix(col,vec3(cloudLight,cloudLight*1.02,cloudLight*1.06),cover*(0.40+overcast*0.38));gl_FragColor=vec4(col,1.0);}`});
const sky=new THREE.Mesh(skyGeo,skyMat);sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);
const sun = new THREE.DirectionalLight(0xfff0cc, 3.0);
sun.position.set(120, 220, 100);
sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-140; sun.shadow.camera.right=140;
sun.shadow.camera.top=140; sun.shadow.camera.bottom=-140;
sun.shadow.camera.near=10; sun.shadow.camera.far=420;
sun.shadow.bias = -0.00025;
sun.shadow.normalBias = 0.035;
sun.shadow.radius=3;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight(0xdbe8ff, 0.35); fill.position.set(-140,90,-80); scene.add(fill);
QUALITY.apply();


// ------------------------------------------------------------------ helpers/materials
// Render a small procedural sky reflection environment once on real WebGL.
if(renderer.isWebGLRenderer){try{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');const grad=x.createLinearGradient(0,0,0,128);grad.addColorStop(0,'#6292ba');grad.addColorStop(.47,'#dae1dd');grad.addColorStop(.55,'#9c9a8c');grad.addColorStop(1,'#493f37');x.fillStyle=grad;x.fillRect(0,0,256,128);x.fillStyle='#fff3ca';x.fillRect(155,32,10,9);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(t).texture;t.dispose();pmrem.dispose();}catch(e){console.warn('Reflection environment unavailable',e);}}
const collisionGrid=createColliderStore(32);
const colliders=collisionGrid.items;
const facadeBatcher=createFacadeBatcher(THREE,scene);
const breaches = []; // explosion-made holes in walls
function makeTex(draw,w=256,h=256,repeatX=1,repeatY=1){
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  const ctx=c.getContext('2d'); draw(ctx,w,h);
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(repeatX,repeatY);
  t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=1; return t;
}
const tex = {
  cobble: makeTex((ctx,w,h)=>{ ctx.fillStyle='#7a766f'; ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=32){ for(let x=0;x<w;x+=32){ const v=150+Math.floor(Math.random()*35); ctx.fillStyle=`rgb(${v},${v-4},${v-10})`; ctx.fillRect(x+2,y+2,28,28); ctx.strokeStyle='rgba(40,35,30,0.35)'; ctx.strokeRect(x+2,y+2,28,28);} }
    for(let i=0;i<2500;i++){ const v=90+Math.random()*80; ctx.fillStyle=`rgba(${v},${v},${v},0.12)`; ctx.fillRect(Math.random()*w,Math.random()*h,2,2);} },1024,1024,18,8),
  road: makeTex((ctx,w,h)=>{ ctx.fillStyle='#5a5a5a'; ctx.fillRect(0,0,w,h);
    for(let i=0;i<5000;i++){ const v=60+Math.random()*60; ctx.fillStyle=`rgba(${v},${v},${v},0.10)`; ctx.fillRect(Math.random()*w,Math.random()*h,2,2);} 
    ctx.fillStyle='rgba(255,255,255,0.03)'; for(let i=0;i<120;i++) ctx.fillRect(Math.random()*w,Math.random()*h,20,2);
  },1024,1024,20,2),
  grass: makeTex((ctx,w,h)=>{ ctx.fillStyle='#5f7a4a'; ctx.fillRect(0,0,w,h);
    for(let i=0;i<6000;i++){ const g=90+Math.random()*70; ctx.fillStyle=`rgba(${30+Math.random()*30},${g},${30+Math.random()*20},0.18)`; ctx.fillRect(Math.random()*w,Math.random()*h,2,2);} },1024,1024,24,16),
  concrete: makeTex((ctx,w,h)=>{ ctx.fillStyle='#9a9690'; ctx.fillRect(0,0,w,h); for(let i=0;i<4000;i++){ const v=110+Math.random()*60; ctx.fillStyle=`rgba(${v},${v},${v},0.10)`; ctx.fillRect(Math.random()*w,Math.random()*h,2,2);} for(let y=0;y<h;y+=64){ ctx.strokeStyle='rgba(70,65,60,0.2)'; ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); } },1024,1024,10,4),
  brick: makeTex((ctx,w,h)=>{ ctx.fillStyle='#7a4a3a'; ctx.fillRect(0,0,w,h);
    const bh=24,bw=48; for(let y=0;y<h;y+=bh){ const off=(Math.floor(y/bh)%2)*bw/2; for(let x=-bw;x<w+bw;x+=bw){ const v=100+Math.random()*30; ctx.fillStyle=`rgb(${v+20},${Math.floor(v*0.55)},${Math.floor(v*0.45)})`; ctx.fillRect(x+off+2,y+2,bw-4,bh-4); } }
    for(let i=0;i<2000;i++){ const v=80+Math.random()*60; ctx.fillStyle=`rgba(${v},${v},${v},0.08)`; ctx.fillRect(Math.random()*w,Math.random()*h,2,2);} },512,512,4,4),
  plaster: makeTex((ctx,w,h)=>{ ctx.fillStyle='#cfc6b2'; ctx.fillRect(0,0,w,h); for(let i=0;i<3000;i++){ const v=160+Math.random()*40; ctx.fillStyle=`rgba(${v},${v-5},${v-15},0.10)`; ctx.fillRect(Math.random()*w,Math.random()*h,3,3);} },512,512,4,4),
  facade: makeTex((ctx,w,h)=>{
    ctx.fillStyle='#9a958d'; ctx.fillRect(0,0,w,h);
    for(let i=0;i<2500;i++){ const v=120+Math.random()*50; ctx.fillStyle=`rgba(${v},${v-2},${v-8},0.10)`; ctx.fillRect(Math.random()*w,Math.random()*h,2,2); }
    // floors/windows
    const rows=5, cols=6; const padX=28,padY=28; const ww=(w-padX*2)/cols, wh=(h-padY*2)/rows;
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const x=padX+c*ww+6, y=padY+r*wh+6, bw=ww-12, bh=wh-12;
      ctx.fillStyle = Math.random()<0.25 ? '#b98a52' : '#6f8fa3';
      ctx.fillRect(x,y,bw,bh);
      ctx.strokeStyle='#d8d2c8'; ctx.lineWidth=4; ctx.strokeRect(x,y,bw,bh);
      ctx.beginPath(); ctx.moveTo(x+bw/2,y); ctx.lineTo(x+bw/2,y+bh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x,y+bh/2); ctx.lineTo(x+bw,y+bh/2); ctx.stroke();
    }
    // ground doors
    ctx.fillStyle='#4a3a2a'; ctx.fillRect(w*0.42,h-70,w*0.16,70);
  },1024,1024,2,2),
  facade2: makeTex((ctx,w,h)=>{
    ctx.fillStyle='#b2aa9c'; ctx.fillRect(0,0,w,h);
    for(let i=0;i<2500;i++){ const v=140+Math.random()*50; ctx.fillStyle=`rgba(${v},${v-3},${v-10},0.10)`; ctx.fillRect(Math.random()*w,Math.random()*h,2,2); }
    const rows=6, cols=5; const padX=30,padY=24; const ww=(w-padX*2)/cols, wh=(h-padY*2)/rows;
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const x=padX+c*ww+7, y=padY+r*wh+6, bw=ww-14, bh=wh-10;
      ctx.fillStyle = Math.random()<0.2 ? '#c89a5a' : '#7ea0b8';
      ctx.fillRect(x,y,bw,bh);
      ctx.strokeStyle='#e6dfd2'; ctx.lineWidth=3; ctx.strokeRect(x,y,bw,bh);
      ctx.beginPath(); ctx.moveTo(x+bw/2,y); ctx.lineTo(x+bw/2,y+bh); ctx.stroke();
    }
    ctx.fillStyle='#3f3328'; ctx.fillRect(w*0.45,h-64,w*0.12,64);
  },1024,1024,2,2),
};
const std = (c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.82,metalness:0.06,envMapIntensity:0.5},o));
// Seamless tileable old cold-grey concrete PBR set (albedo + normal + roughness)
const imgLoader = new THREE.TextureLoader();
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
Object.values(tex).forEach(t=>{ if(t && t.isTexture) t.anisotropy = maxAniso; });
function loadPBR(name, repeatX=3, repeatY=2, isColor=false){
  const t = imgLoader.load('./textures/'+name);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = maxAniso;
  if(isColor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const concreteMaps = {
  map: loadPBR('concrete_wall_albedo.png',3,2,true),
  normalMap: loadPBR('concrete_wall_normal.png',3,2),
  roughnessMap: loadPBR('concrete_wall_roughness.png',3,2),
  normalScale: new THREE.Vector2(0.55,0.55),
};
// Local relief maps reuse the existing material patterns, without network assets.
function relief(t){const r=t.clone();r.colorSpace=THREE.NoColorSpace;r.needsUpdate=true;return r;}
const roofTexture=makeTex((ctx,w,h)=>{ctx.fillStyle='#625044';ctx.fillRect(0,0,w,h);for(let y=0;y<h;y+=20){for(let x=-24;x<w;x+=24){const o=(y/20%2)*12;ctx.fillStyle=['#795d49','#715748','#675041','#80604b'][Math.floor(Math.random()*4)];ctx.fillRect(x+o+1,y+1,22,17);ctx.fillStyle='#44352b';ctx.fillRect(x+o,y+18,24,2);}}},256,256,5,5);
// Additional patterned stone and plaster wear. UV relief remains tileable.
function weather(t,strength=.16){const c=t.image;if(!c?.getContext)return;const x=c.getContext('2d');for(let i=0;i<360;i++){const w=2+Math.random()*16,h=1+Math.random()*35;x.fillStyle='rgba(53,43,30,'+(Math.random()*strength)+')';x.fillRect(Math.random()*c.width,Math.random()*c.height,w,h);}t.needsUpdate=true;}
weather(tex.plaster,.13);weather(tex.cobble,.12);weather(tex.brick,.09);
const M = {
  stone: std(0xb4b8bc,{...concreteMaps}), stoneLight: std(0xd6dae0,{...concreteMaps}), stoneDark: std(0x70747a,{...concreteMaps}),
  brick: std(0xffffff,{map:tex.brick,bumpMap:relief(tex.brick),bumpScale:.13,roughness:0.95}), plaster: std(0xffffff,{map:tex.plaster,bumpMap:relief(tex.plaster),bumpScale:.08,roughness:0.9}),
  concrete: std(0xc8ced4,{...concreteMaps,roughness:1.0}),
  facade: std(0xd5cdb9,{map:tex.plaster,bumpMap:relief(tex.plaster),bumpScale:.065,roughness:.94}), facade2: std(0xc5b4a0,{map:tex.plaster,bumpMap:relief(tex.plaster),bumpScale:.09,roughness:.94}),
  roof: std(0xd1b3a1,{map:roofTexture,bumpMap:relief(roofTexture),bumpScale:.14}), roofDark: std(0x3f2f28),
  road: std(0xffffff,{roughness:0.93,map:tex.road,bumpMap:relief(tex.road),bumpScale:.045}), cobble: std(0xffffff,{roughness:.89,map:tex.cobble,bumpMap:relief(tex.cobble),bumpScale:.10}),
  grass: std(0xffffff,{roughness:1,map:tex.grass}), dirt: std(0x7a6a52,{roughness:1}),
  water: new THREE.MeshStandardMaterial({color:0x4a6a7a,roughness:0.2,metalness:0.1,transparent:true,opacity:0.82}),
  glass: new THREE.MeshStandardMaterial({color:0x93a7b8,roughness:0.12,metalness:0.45,transparent:true,opacity:0.63}),
  steel: std(0x8e9498,{roughness:0.35,metalness:0.7}), darkSteel: std(0x4a4f55,{roughness:0.4,metalness:0.75}),
  gold: std(0xc8a44a,{roughness:0.3,metalness:0.8}),
  wood: std(0x6a4a2f,{roughness:0.9}), woodTex: std(0x7a5a3a,{roughness:0.92}),
  red: std(0xb02a1f), white: std(0xe8e2d8), black: std(0x1a1a1a),
  skin: std(0xd8c0a0,{roughness:0.65}), uniform: std(0x5f6757,{roughness:0.9}),
  uniformDark: std(0x3e443b,{roughness:0.92}), leather: std(0x2a2520,{roughness:0.7}),
  lampGlow: new THREE.MeshBasicMaterial({color:0xfff2c8}),
  emissiveWin: new THREE.MeshStandardMaterial({color:0xb28a4a,emissive:0xffd28a,emissiveIntensity:0.7,roughness:0.35}),
  blood: std(0x8a1a12,{roughness:0.7}), flesh: std(0x9a5a4a,{roughness:0.8}),
  smoke: new THREE.MeshStandardMaterial({color:0x666666,transparent:true,opacity:0.35,roughness:1}),
  flash: new THREE.MeshBasicMaterial({color:0xfff0b0,transparent:true,opacity:0.9}),
};
const visualMaterials=upgradeMaterials(THREE,M,tex,renderer);
function shadow(m){ m.castShadow=true; m.receiveShadow=true; return m; }
function box(w,h,d,x,y,z,mat,col=false){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y+h/2,z); shadow(m); scene.add(m);
  if(col) colliders.push({min:new THREE.Vector3(x-w/2,y,z-d/2), max:new THREE.Vector3(x+w/2,y+h,z+d/2), tag:col===true?'wall':col,mesh:m,box:true});
  return m;
}
function cyl(rt,rb,h,x,y,z,mat,seg=10,col=false){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);
  m.position.set(x,y+h/2,z); shadow(m); scene.add(m);
  if(col) colliders.push({min:new THREE.Vector3(x-rt,y,z-rt), max:new THREE.Vector3(x+rt,y+h,z+rt), tag:col===true?'wall':col});
  return m;
}
function cone(r,h,x,y,z,mat,seg=8){ const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg),mat); m.position.set(x,y+h/2,z); shadow(m); scene.add(m); return m; }
function addCollider(min,max,tag='wall'){ colliders.push({min,max,tag}); }
function inBreach(x,y,z){
  for(const b of breaches){ if(Math.hypot(x-b.pos.x,y-b.pos.y,z-b.pos.z) < b.r) return true; }
  return false;
}
function resolve(pos,radius=0.7,canStepSmall=false){
  for(let pass=0;pass<3;pass++){let moved=false;for(const c of collisionGrid.near(pos.x,pos.z,radius)){
    if(c.tag==='small' && canStepSmall) continue;
    if(pos.x>c.min.x-radius && pos.x<c.max.x+radius && pos.z>c.min.z-radius && pos.z<c.max.z+radius && pos.y < c.max.y && pos.y+1.8 > c.min.y){
      // V3 openings replace the original collider with solid wall fragments.
      const dx1 = (c.max.x+radius)-pos.x, dx2 = pos.x-(c.min.x-radius);
      const dz1 = (c.max.z+radius)-pos.z, dz2 = pos.z-(c.min.z-radius);
      moved=true;const m = Math.min(dx1,dx2,dz1,dz2);
      if(m===dx1) pos.x=c.max.x+radius; else if(m===dx2) pos.x=c.min.x-radius;
      else if(m===dz1) pos.z=c.max.z+radius; else pos.z=c.min.z-radius;
    }
  }if(!moved)break;}
}
function groundBumpHeight(x,z){
  let h=0;
  for(const c of collisionGrid.near(x,z,.4)){
    if(c.tag!=='small') continue;
    if(x>c.min.x-0.4 && x<c.max.x+0.4 && z>c.min.z-0.4 && z<c.max.z+0.4) h=Math.max(h,c.max.y);
  }
  return h;
}

// ------------------------------------------------------------------ world base
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400,1400), M.grass);
const guv=ground.geometry.attributes.uv;for(let i=0;i<guv.count;i++)guv.setXY(i,guv.getX(i)*240,guv.getY(i)*140);guv.needsUpdate=true;
ground.rotation.x=-Math.PI/2; ground.position.y=-0.02; ground.receiveShadow=true; scene.add(ground);
// big plaza/road base
tileGround(box(1800,0.06,420,-250,-0.02,0,M.cobble,false),1800,420,2.8);
tileGround(box(1800,0.08,70,-250,0.02,0,M.road,false),1800,70,5); // main road
// sidewalks
box(1800,0.14,16,-250,0.04, 43,M.stoneLight,false);
box(1800,0.14,16,-250,0.04,-43,M.stoneLight,false);
// curbs
box(1800,0.22,0.6,-250,0.04, 35,M.stoneDark,false);
box(1800,0.22,0.6,-250,0.04,-35,M.stoneDark,false);
// road markings
const markMat = std(0xd8d2b8,{polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2});
for(let x=-1000;x<700;x+=18){ box(6,0.01,0.5,x,0.105,0,markMat,false); }
for(let x=-900;x<600;x+=220){ box(0.6,0.01,22,x,0.105,0,markMat,false); }
// crosswalks
for(const cx of [260,-120,-420,-760]){
  for(let i=-5;i<=5;i++) box(2.4,0.01,6,cx,0.105,i*3.2,markMat,false);
}

// simple park grass patches / flower beds
for(const [gx,gz,gw,gd] of [[-20,85,40,20],[ -20,-85,40,20],[-860,90,60,30],[-860,-90,60,30],[180,120,80,30],[180,-120,80,30]]){
  box(gw,0.06,gd,gx,0.06,gz,std(0x6a8a52,{roughness:1}),false);
  for(let i=0;i<10;i++){ const fx=gx+(Math.random()-0.5)*gw*0.8, fz=gz+(Math.random()-0.5)*gd*0.8;
    const fl=new THREE.Mesh(new THREE.CircleGeometry(0.35+Math.random()*0.25,7),std([0xc85a6a,0xd8c45a,0xd8d8d0,0xc86a4a][i%4]));
    fl.rotation.x=-Math.PI/2; fl.position.set(fx,0.13,fz); scene.add(fl);
  }
}

// Spree river (approx)
const river = new THREE.Mesh(new THREE.BoxGeometry(260,2.2,120), M.water);
river.position.set(-110,-0.6, -150); river.receiveShadow=true; scene.add(river);
box(260,1.2,2,-110,0,-210,M.stoneLight,false);
box(260,1.2,2,-110,0,-90,M.stoneLight,false);

// ------------------------------------------------------------------ helpers used by modules
function windows(x,y0,z,w,h,cols,rows,faceZ=1,litChance=0.16){
  const ww=Math.min(1.15, w/(cols*1.75)), wh=Math.min(1.75, h/(rows*1.75));
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
    const wx=x-w/2+(c+0.5)*w/cols, wy=y0+(r+0.5)*h/rows;
    const lit=Math.random()<litChance;
    const glass=lit?M.emissiveWin:M.glass;
    facadeBatcher.add(wx,wy,z+faceZ*.09,ww,wh,.1,glass,true);
    facadeBatcher.add(wx,wy,z+faceZ*.06,ww+.08,wh+.08,.06,M.stoneDark);
  }
}
function makeBannerTexture(){
  const c=document.createElement('canvas'); c.width=256; c.height=384;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#b01010'; ctx.fillRect(0,0,256,384);
  // white circle
  ctx.fillStyle='#f2ead8'; ctx.beginPath(); ctx.arc(128,192,86,0,Math.PI*2); ctx.fill();
  // swastika-like historical emblem (environment prop in anti-Nazi game)
  ctx.save(); ctx.translate(128,192); ctx.rotate(Math.PI/4);
  ctx.fillStyle='#111';
  ctx.fillRect(-60,-12,120,24);
  ctx.fillRect(-12,-60,24,120);
  // arms
  ctx.fillRect(36,-60,24,48);
  ctx.fillRect(-60,12,24,48);
  ctx.fillRect(-60,-60,48,24);
  ctx.fillRect(12,36,48,24);
  ctx.restore();
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t;
}
const bannerTex = makeBannerTexture();
function banner(x,y,z,rotY=0,w=2.2,h=4.2){
  const pole=cyl(0.05,0.05,4.5,x,y,z,M.darkSteel,8,false);
  const cloth=new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshStandardMaterial({map:bannerTex,side:THREE.DoubleSide,roughness:0.9}));
  cloth.position.set(x,y+2.2,z+0.08); cloth.rotation.y=rotY; scene.add(cloth);
  return {pole,cloth};
}
function wallBanner(x,y,z,rotY,w,h){
  // banner draped on wall facade
  const cloth=new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshStandardMaterial({map:bannerTex,side:THREE.DoubleSide,roughness:0.92}));
  cloth.position.set(x,y+h/2,z); cloth.rotation.y=rotY; scene.add(cloth);
  return cloth;
}
const lampPositions=[];
function lamp(x,z){
  const pole=cyl(0.08,0.1,4.2,x,0,z,M.darkSteel,8,false);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.08,0.08),M.darkSteel); arm.position.set(x+0.35,4.1,z); shadow(arm); scene.add(arm);
  const head=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.36,0.35,8),M.darkSteel); head.position.set(x+0.75,3.95,z); shadow(head); scene.add(head);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.16,8,6),M.lampGlow); bulb.position.set(x+0.75,3.82,z); scene.add(bulb);
  lampPositions.push(bulb.position.clone());
  return pole;
}

// street lamps
for(let x=-900;x<=500;x+=45){ lamp(x, 48); lamp(x,-48); }

// HUGE historical banners on buildings/street (anti-Nazi game, period setting)
for(let x=-900;x<=450;x+=90){
  wallBanner(x,8,70,0,5.5,10);
  wallBanner(x+20,8,-70,Math.PI,5.5,10);
}

// trees with shadows
function makeTree(x,z,scale=1){
  const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(scale);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.42,2.8,10),std(0x5a3f2a,{roughness:1}));
  trunk.position.y=1.4; trunk.castShadow=true; trunk.receiveShadow=true; g.add(trunk);
  const foliageMat=std(0x4f6a3a,{roughness:1});
  for(const [px,py,pz,s] of [[0,3.2,0,1.5],[0.7,2.8,0.3,1.0],[-0.7,2.9,-0.2,1.05],[0.1,3.9,0.1,0.9],[0.5,3.4,-0.5,0.8]]){
    const f=new THREE.Mesh(new THREE.IcosahedronGeometry(s,1),foliageMat);
    f.position.set(px,py,pz); f.castShadow=true; f.receiveShadow=true; g.add(f);
  }
  scene.add(g); return g;
}
for(let x=-950;x<=520;x+=40){ if(Math.abs(x+110)<90) continue; makeTree(x, 72, 0.9+Math.random()*0.45); makeTree(x,-72,0.9+Math.random()*0.45); }
for(const [x,z] of [[-40,110],[-10,120],[20,105],[150,140],[190,130],[-850,130],[-900,120],[-930,140],[-860,-130],[-900,-120],[-500,120],[-560,-130],[-300,125],[-260,-125],[-700,140],[80,110],[120,-120]]){
  makeTree(x,z,1.0+Math.random()*0.5);
}

// benches
function makeBench(x,z,rot=0){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot;
  const seat=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.12,0.7),M.woodTex); seat.position.y=0.55; seat.castShadow=true; seat.receiveShadow=true; g.add(seat);
  const back=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.8,0.12),M.woodTex); back.position.set(0,1.0,-0.28); back.castShadow=true; g.add(back);
  for(const sx of [-0.9,0.9]){ const leg=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.55,0.6),M.darkSteel); leg.position.set(sx,0.28,0); leg.castShadow=true; g.add(leg); }
  for(const sx of [-0.9,0.9]){ const arm=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.12,0.55),M.darkSteel); arm.position.set(sx,0.72,-0.02); g.add(arm); }
  scene.add(g);
  addCollider(new THREE.Vector3(x-1.1,0,z-0.4), new THREE.Vector3(x+1.1,1.2,z+0.4),'small');
}
for(const [x,z,r] of [[-60,60,0],[-140,60,0],[-260,60,0],[-380,60,0],[-460,60,0],[-560,60,0],[-660,60,0],[-760,60,0],[60,60,0],[180,60,0],[-60,-60,Math.PI],[-140,-60,Math.PI],[-260,-60,Math.PI],[-380,-60,Math.PI],[-460,-60,Math.PI],[-560,-60,Math.PI],[-660,-60,Math.PI],[-760,-60,Math.PI],[60,-60,Math.PI],[180,-60,Math.PI]]){
  makeBench(x,z,r);
}

// street clutter / cover
function makeSandbag(x,z,rot=0){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot;
  for(let row=0;row<3;row++) for(let i=0;i<5;i++){
    const b=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.25,0.35),std(0x8a7a5a,{roughness:1}));
    b.position.set(-1.4+i*0.7,0.13+row*0.26,(row%2)*0.05); b.castShadow=true; b.receiveShadow=true; g.add(b);
  }
  scene.add(g);
  addCollider(new THREE.Vector3(x-1.8,0,z-0.6), new THREE.Vector3(x+1.8,0.9,z+0.6),'small');
}
for(const [x,z,r] of [[-740,10,0.2],[-780,-15,-0.1],[-500,20,0],[-300,-22,0.1],[120,18,-0.2],[-640,30,0.3],[-860,15,0.4],[-420,-25,-0.2],[-180,22,0.1],[40,-18,-0.15]]) makeSandbag(x,z,r);
function makeCrate(x,z,s=1){ const c=box(1.2*s,1.1*s,1.2*s,x,0,z,M.woodTex,true); c.userData.small=true; }
for(const [x,z] of [[-520,26],[-510,24],[-180,-30],[90,28],[-860,-30],[-350,24],[-355,26],[-700,-24],[220,26],[-610,18]]) makeCrate(x,z,0.9+Math.random()*0.4);
function makeBarrel(x,z){ const b=cyl(0.45,0.5,1.1,x,0,z,std(0x5a5f52,{roughness:0.8,metalness:0.2}),12,true); const ring1=cyl(0.52,0.52,0.06,x,0.2,z,M.darkSteel,12,false); const ring2=cyl(0.52,0.52,0.06,x,0.8,z,M.darkSteel,12,false); }
for(const [x,z] of [[-515,28],[-175,-28],[95,30],[-705,-22],[-345,28],[225,-28]]) makeBarrel(x,z);
// debris/rubble
for(let i=0;i<26;i++){ const x=-900+Math.random()*1400, z=(Math.random()<0.5?1:-1)*(55+Math.random()*25); const d=new THREE.Mesh(new THREE.BoxGeometry(0.4+Math.random()*1.2,0.2+Math.random()*0.5,0.4+Math.random()*1.2),std(0x7a746a,{roughness:1})); d.position.set(x,0.12,z); d.rotation.y=Math.random()*Math.PI; d.castShadow=true; d.receiveShadow=true; scene.add(d); }

// signage
function sign(x,y,z,text,w=4,h=1.2,bg=0x3a4a3a,fg='#f2ead8'){
  const board=new THREE.Mesh(new THREE.BoxGeometry(w,h,0.15),std(bg));
  board.position.set(x,y,z); board.castShadow=true; scene.add(board);
  const c=document.createElement('canvas'); c.width=256; c.height=96;
  const ctx=c.getContext('2d'); ctx.fillStyle=bg===0xd8d2c2?'#d8d2c2':'#2f3f33'; ctx.fillRect(0,0,256,96);
  ctx.strokeStyle='#b8a878'; ctx.lineWidth=6; ctx.strokeRect(6,6,244,84);
  ctx.fillStyle=fg; ctx.font='bold 28px Georgia'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(text,128,50);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  const label=new THREE.Mesh(new THREE.PlaneGeometry(w-0.2,h-0.25), new THREE.MeshBasicMaterial({map:t}));
  label.position.set(x,y,z+0.09); scene.add(label);
}
sign(-430,3.2,52,'UNTER DEN LINDEN',5.2,1.1,0x3a4a3a);
sign(-760,3.2,58,'PARISER PLATZ',4.2,1.1,0x3a4a3a);
sign(260,3.2,55,'ALEXANDERPLATZ',4.8,1.1,0x3a4a3a);
sign(-120,3.2,-55,'MUSEUMSINSEL',4.2,1.1,0x3a4a3a);
sign(-880,3.2,55,'REICHSKANZLEI',4.6,1.1,0x4a3a2a);
sign(-560,3.0,52,'FRIEDRICHSTRASSE',5.0,1.0,0x3a4a3a);
sign(-250,3.0,-52,'SPREE',3.0,1.0,0x3a4a3a);
sign(120,2.8,52,'BAHNHOF',3.2,1.0,0x4a3a2a);
sign(-980,3.0,-52,'TIERGARTEN',3.8,1.0,0x3a4a3a);
// posters/kiosks
function poster(x,y,z,text){
  const p=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.8,0.08),std(0xd8d2c2)); p.position.set(x,y,z); p.castShadow=true; scene.add(p);
  sign(x,y,z+0.05,text,1.1,0.6,0xd8d2c2,'#2a2a2a');
}
for(const [x,z] of [[-300,52],[-540,-52],[-720,52],[40,-52],[200,52],[-860,52]]) poster(x,2.2,z,'BERLIN');
function kiosk(x,z){
  const g=new THREE.Group(); g.position.set(x,0,z);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(0.9,1.0,2.4,10),std(0x6a6a62,{roughness:0.9})); base.position.y=1.2; base.castShadow=true; base.receiveShadow=true; g.add(base);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(1.2,0.8,10),M.roof); roof.position.y=2.8; roof.castShadow=true; g.add(roof);
  for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; const post=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.2,6),M.darkSteel); post.position.set(Math.cos(a)*0.75,1.1,Math.sin(a)*0.75); g.add(post); }
  scene.add(g);
}
for(const [x,z] of [[-260,58],[ -640,-58],[120,58],[-820,-58]]) kiosk(x,z);

// ------------------------------------------------------------------ CC0 PBR registry (declared early for vehicle wheel hooks)
const PBR = {ready:{}, scenes:{}, onReady:[]};
function whenPBR(names, cb){
  if(names.every(n=>PBR.ready[n])) { cb(); return; }
  PBR.onReady.push({names, cb});
}

// ------------------------------------------------------------------ vehicles
const vehicles=[];
const CAR_MODELS={milkTruck:null, ready:false};
function attachTruckModel(car){
  if(!CAR_MODELS.ready || !CAR_MODELS.milkTruck || car._modelAttached || car.style!=='truck') return false;
  const m = SkeletonUtils.clone(CAR_MODELS.milkTruck);
  m.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; if(o.material){ o.material=o.material.clone(); o.material.metalness=Math.min(0.4,o.material.metalness??0.2); o.material.roughness=Math.max(0.5,o.material.roughness??0.7); } }});
  m.scale.set(1.2,1.2,1.2);
  m.rotation.y = Math.PI;
  m.position.set(0,0,0);
  car.group.traverse(o=>{ if(o.isMesh && o.geometry && o.geometry.type!=='CircleGeometry') o.visible=false; });
  car.group.add(m);
  car._model=m; car._modelAttached=true;
  return true;
}
function makeCar(x,z,color=0x2f3b2f, style='sedan', rotY=0){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rotY;
  const paint=std(color,{roughness:0.36,metalness:0.48,envMapIntensity:1.1,roughnessMap:visualMaterials.metal.roughnessMap,normalMap:visualMaterials.metal.normalMap,normalScale:new THREE.Vector2(.18,.18)});
  const paintDark=std(new THREE.Color(color).multiplyScalar(0.7).getHex(),{roughness:0.5,metalness:0.2});
  const chrome=std(0xb8bcc0,{roughness:0.2,metalness:0.85});
  const wheelMat=std(0x1a1a1a,{roughness:0.9});
  const bodyH=style==='truck'?1.1:0.78;
  const bodyL=style==='truck'?4.8:3.9;
  const bodyW=style==='truck'?1.9:1.75;
  const body=new THREE.Mesh(new THREE.BoxGeometry(bodyW,bodyH,bodyL),paint); body.position.y=0.9; body.castShadow=true; body.receiveShadow=true; g.add(body);
  const lower=new THREE.Mesh(new THREE.BoxGeometry(bodyW+0.08,0.25,bodyL+0.1),paintDark); lower.position.y=0.48; lower.castShadow=true; g.add(lower);
  const cabinH=style==='truck'?0.95:0.78;
  const hideSedan=[body,lower];
  const cabinL=style==='truck'?1.6:1.7;
  const cabinZ=style==='truck'?-1.2:-0.1;
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(bodyW*0.9,cabinH,cabinL),paint); cabin.position.set(0,1.45+(style==='truck'?0.15:0), cabinZ); cabin.castShadow=true; cabin.receiveShadow=true; g.add(cabin);hideSedan.push(cabin);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(bodyW*0.86,0.1,cabinL*0.96),paintDark); roof.position.set(0,1.88+(style==='truck'?0.15:0), cabinZ); roof.castShadow=true; g.add(roof);hideSedan.push(roof);
  for(const sx of [-1,1]){
    const win=new THREE.Mesh(new THREE.BoxGeometry(0.04,cabinH*0.55,cabinL*0.72),M.glass);
    win.position.set(sx*bodyW*0.455,1.48+(style==='truck'?0.15:0),cabinZ); g.add(win);hideSedan.push(win);
  }
  const frontWin=new THREE.Mesh(new THREE.BoxGeometry(bodyW*0.72,cabinH*0.55,0.05),M.glass);
  frontWin.position.set(0,1.5+(style==='truck'?0.15:0), cabinZ + cabinL*0.45); frontWin.rotation.x=-0.35; g.add(frontWin);hideSedan.push(frontWin);
  const rearWin=frontWin.clone(); rearWin.position.z=cabinZ - cabinL*0.45; rearWin.rotation.x=0.35; g.add(rearWin);hideSedan.push(rearWin);
  const hood=new THREE.Mesh(new THREE.BoxGeometry(bodyW*0.95,0.18,bodyL*0.32),paint); hood.position.set(0,1.12,-bodyL*0.28); hood.rotation.x=0.08; hood.castShadow=true; g.add(hood);hideSedan.push(hood);
  const trunk=new THREE.Mesh(new THREE.BoxGeometry(bodyW*0.92,0.18,bodyL*0.26),paint); trunk.position.set(0,1.12,bodyL*0.3); trunk.rotation.x=-0.06; trunk.castShadow=true; g.add(trunk);hideSedan.push(trunk);
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    const f=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.5,1.1),paintDark); f.position.set(sx*(bodyW/2+0.02),0.58,sz*1.25); f.castShadow=true; g.add(f);hideSedan.push(f);
  }
  for(const sz of [-1,1]){ const b=new THREE.Mesh(new THREE.BoxGeometry(bodyW+0.3,0.16,0.18),chrome); b.position.set(0,0.42,sz*(bodyL/2+0.05)); b.castShadow=true; g.add(b); }
  for(const sx of [-1,1]){ const trim=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.06,bodyL*0.75),chrome); trim.position.set(sx*(bodyW/2+0.01),0.72,0); g.add(trim); }
  for(const sx of [-1,1]){
    const h=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.14,0.08,12),new THREE.MeshStandardMaterial({color:0xfff6c8,emissive:0xfff2b0,emissiveIntensity:0.8})); h.rotation.x=Math.PI/2; h.position.set(sx*0.55,0.72,-bodyL/2-0.02); g.add(h);
    const bezel=new THREE.Mesh(new THREE.TorusGeometry(0.14,0.02,8,16),chrome); bezel.position.set(sx*0.55,0.72,-bodyL/2-0.01); g.add(bezel);
    const tail=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.12,0.05),new THREE.MeshStandardMaterial({color:0xb03020,emissive:0x661010,emissiveIntensity:0.4})); tail.position.set(sx*0.6,0.72,bodyL/2+0.02); g.add(tail);
  }
  const grille=new THREE.Mesh(new THREE.BoxGeometry(bodyW*0.62,0.38,0.08),std(0x2a2a2a,{roughness:0.7,metalness:0.4})); grille.position.set(0,0.78,-bodyL/2-0.01); g.add(grille);
  for(let i=0;i<5;i++){ const slat=new THREE.Mesh(new THREE.BoxGeometry(bodyW*0.55,0.02,0.09),chrome); slat.position.set(0,0.64+i*0.07,-bodyL/2-0.01); g.add(slat); }
  const wheelGeo=new THREE.CylinderGeometry(0.44,0.44,0.32,24);
  const tireMat=std(0x171717,{roughness:0.96,metalness:0.03});
  const wheels=[]; const wheelPivots=[];
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    const pivot=new THREE.Group(); pivot.position.set(sx*(bodyW/2+0.1),0.44,sz*1.25); pivot.userData.side=sx; g.add(pivot);
    // procedural fallback (replaced by real CC0 PBR tyre + rim when loaded)
    const w=new THREE.Mesh(wheelGeo,tireMat); w.rotation.z=Math.PI/2; w.castShadow=true; w.receiveShadow=true; pivot.add(w);
    const tread=new THREE.Mesh(new THREE.TorusGeometry(0.44,0.05,10,24),tireMat); tread.rotation.y=Math.PI/2; pivot.add(tread);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.34,14),chrome); hub.rotation.z=Math.PI/2; pivot.add(hub);
    const hubCap=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.12,0.36,10),std(0xd0d4d8,{roughness:0.25,metalness:0.8})); hubCap.rotation.z=Math.PI/2; pivot.add(hubCap);
    for(let i=0;i<5;i++){ const spoke=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.26,0.02),chrome); spoke.position.x += sx*0.01; spoke.rotation.y=Math.PI/2; spoke.rotation.x=(i/5)*Math.PI; pivot.add(spoke); }
    wheelPivots.push(pivot); wheels.push(pivot);
  }
  for(const sx of [-1,1]){ const rb=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.06,bodyL*0.72),std(0x2a2a2a)); rb.position.set(sx*(bodyW/2+0.14),0.28,0); g.add(rb); }
  for(const sx of [-1,1]){ const m=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.08,0.18),paintDark); m.position.set(sx*(bodyW/2+0.18),1.35,cabinZ+cabinL*0.28); g.add(m); }
  // Period trim: door seams, handles, rounded wheel arches, radiator slats.
  for(const sx of [-1,1]){
    for(const zz of [-.48,.52]){const seam=new THREE.Mesh(new THREE.BoxGeometry(.014,.63,.018),paintDark);seam.position.set(sx*(bodyW/2+.012),1.03,zz);g.add(seam);}
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.035,.035,.18),chrome);handle.position.set(sx*(bodyW/2+.04),1.25,.47);g.add(handle);
    for(const sz of [-1,1]){const arch=new THREE.Mesh(new THREE.TorusGeometry(.49,.075,8,24,Math.PI),paint);arch.rotation.y=Math.PI/2;arch.position.set(sx*(bodyW/2+.06),.46,sz*1.25);g.add(arch);}
  }
  scene.add(g);
  const car={group:g,pos:g.position.clone(),yaw:rotY,speed:0,steer:0,style, hp:100, dead:false, radius:2.2, occupied:false, wheels, wheelPivots};
  if(style==='sedan')car.visual=buildSedan(THREE,g,paint,chrome,M.glass,hideSedan);
  vehicles.push(car);
  if(style==='truck') attachTruckModel(car);
  whenPBR(['old_tyre','rusted_wheel_rim_01'],()=>attachRealWheels(car));
  return car;
}

// starter vehicles
makeCar(290, 10, 0x3a3f35,'sedan', -0.1);
makeCar(240,-18, 0x5a3a2a,'sedan', 0.1);
makeCar(-60, 16, 0x2f3a4a,'sedan', 0.05);
makeCar(-220,-14,0x6a5a3a,'truck', -0.08);
makeCar(-520, 18,0x3a2f2a,'sedan', 0.12);
makeCar(-700,-16,0x4a4d45,'truck', 0.0);
makeCar(-840, 20,0x2f3a2f,'sedan', 0.05);
makeCar(-360, 18,0x5a4a3a,'sedan', -0.06);
makeCar(120,-18,0x3a3a3a,'truck', 0.02);
makeCar(-150, 16,0x6a3a2a,'sedan', 0.08);
makeCar(-760,-20,0x2f2f3a,'sedan', -0.04);
makeCar(20, 18,0x4a4a3a,'sedan', 0.1);

// barricades / fences
for(const [x,z,ry] of [[-760,30,0.2],[-780,-35,-0.1],[-480,28,0],[-520,-30,0.05],[-200,30,-0.1]]){
  for(let i=0;i<4;i++){ const p=cyl(0.06,0.06,1.2,x+i*0.5,0,z,M.woodTex,6,false); p.rotation.z=0.15; p.castShadow=true; }
  const bar=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.12,0.12),M.woodTex); bar.position.set(x+0.75,0.8,z); bar.rotation.y=ry; bar.castShadow=true; scene.add(bar);
  const bar2=bar.clone(); bar2.position.y=0.45; scene.add(bar2);
}
// tram rails suggestion
for(const z of [-4,4]){ box(1600,0.04,0.18,-200,0.12,z,std(0x777777,{roughness:0.4,metalness:0.6}),false); }
for(let x=-950;x<600;x+=30){ box(0.2,0.03,8.5,x,0.11,0,std(0x6a5a42,{roughness:1}),false); }

// ------------------------------------------------------------------ tanks
const tanks=[];
function makeTank(x,z,rotY=0,opts={}){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rotY;
  const giant=!!opts.giant;
  const s = giant ? 2.4 : 1;
  const armor=std(giant?0x5f6654:0x6a6f58,{roughness:0.82,metalness:0.22});
  const dark=std(0x3f443c,{roughness:0.9,metalness:0.18});
  const metal=std(0x6f757a,{roughness:0.35,metalness:0.7});
  // lower hull
  const hull=new THREE.Mesh(new THREE.BoxGeometry(3.2*s,1.0*s,5.8*s),armor); hull.position.y=0.9*s; hull.castShadow=true; hull.receiveShadow=true; g.add(hull);
  const front=new THREE.Mesh(new THREE.BoxGeometry(2.8*s,0.8*s,1.4*s),armor); front.position.set(0,1.05*s,-2.6*s); front.rotation.x=-0.35; front.castShadow=true; g.add(front);
  const rear=new THREE.Mesh(new THREE.BoxGeometry(2.8*s,0.7*s,1.0*s),armor); rear.position.set(0,1.0*s,2.7*s); rear.rotation.x=0.2; rear.castShadow=true; g.add(rear);
  const upper=new THREE.Mesh(new THREE.BoxGeometry(2.6*s,0.7*s,3.8*s),armor); upper.position.y=1.65*s; upper.castShadow=true; upper.receiveShadow=true; g.add(upper);
  // turret
  const turret=new THREE.Group(); turret.position.y=2.2*s; g.add(turret);
  const turretBase=new THREE.Mesh(new THREE.CylinderGeometry(1.05*s,1.25*s,0.75*s,14),armor); turretBase.position.y=0.05*s; turretBase.castShadow=true; turret.add(turretBase);
  const turretTop=new THREE.Mesh(new THREE.BoxGeometry(1.8*s,0.45*s,2.2*s),armor); turretTop.position.set(0,0.45*s,0); turretTop.castShadow=true; turret.add(turretTop);
  // main barrel
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(0.12*s,0.18*s,3.8*s,12),dark); barrel.rotation.x=Math.PI/2; barrel.position.set(0,0.2*s,-2.8*s); barrel.castShadow=true; turret.add(barrel);
  const mantlet=new THREE.Mesh(new THREE.BoxGeometry(0.8*s,0.6*s,0.9*s),dark); mantlet.position.set(0,0.2*s,-0.9*s); mantlet.castShadow=true; turret.add(mantlet);

  // gatling gun
  const gat=new THREE.Group(); gat.position.set(giant?0.95*s:0.55*s,0.45*s,-0.4*s); turret.add(gat);
  const gatBody=new THREE.Mesh(new THREE.CylinderGeometry(0.16*s,0.16*s,0.8*s,12),metal); gatBody.rotation.x=Math.PI/2; gat.add(gatBody);
  for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; const b=new THREE.Mesh(new THREE.CylinderGeometry(0.035*s,0.035*s,1.5*s,8),metal); b.rotation.x=Math.PI/2; b.position.set(Math.cos(a)*0.09*s, Math.sin(a)*0.09*s, -0.7*s); gat.add(b); }
  const gatMotor=new THREE.Mesh(new THREE.BoxGeometry(0.28*s,0.28*s,0.35*s),dark); gatMotor.position.set(0,0,0.25*s); gat.add(gatMotor);

  // rocket pods (giant only)
  let rocketPods=null;
  if(giant){
    rocketPods=new THREE.Group(); rocketPods.position.set(-1.05*s,0.55*s,-0.2*s); turret.add(rocketPods);
    const podBox=new THREE.Mesh(new THREE.BoxGeometry(0.7*s,0.7*s,1.4*s),dark); rocketPods.add(podBox);
    for(let row=0;row<3;row++) for(let col=0;col<3;col++){
      const tube=new THREE.Mesh(new THREE.CylinderGeometry(0.07*s,0.07*s,1.5*s,8),metal);
      tube.rotation.x=Math.PI/2;
      tube.position.set(-0.18*s+col*0.18*s, -0.18*s+row*0.18*s, -0.05*s);
      rocketPods.add(tube);
    }
  }

  // tracks / road wheels (real PBR tyre+rim assemblies + individual track links)
  const tankWheelPivots=[];
  const linkGeo=new THREE.BoxGeometry(0.78*s,0.10*s,0.34*s);
  for(const sx of [-1,1]){
    const track=new THREE.Mesh(new THREE.BoxGeometry(0.70*s,0.78*s,6.0*s),std(0x242422,{roughness:0.95,metalness:0.35}));
    track.position.set(sx*1.6*s,0.44*s,0); track.castShadow=true; track.receiveShadow=true; g.add(track);
    // individual track shoe links along top, bottom, and around the ends
    const linkMat=std(0x353634,{roughness:0.82,metalness:0.55});
    for(let i=0;i<17;i++){
      const z=-2.85*s+i*0.355*s;
      for(const y of [0.08*s,0.88*s]){
        const lk=new THREE.Mesh(linkGeo,linkMat); lk.position.set(sx*1.6*s,y,z); lk.castShadow=true; g.add(lk);
      }
    }
    for(const end of [-1,1]) for(let i=0;i<4;i++){
      const ang=(i/3)*Math.PI;
      const lk=new THREE.Mesh(linkGeo,linkMat);
      lk.position.set(sx*1.6*s, 0.48*s+Math.cos(ang)*0.40*s, end*(2.95*s+Math.sin(ang)*0.30*s));
      lk.rotation.x=ang*end; lk.castShadow=true; g.add(lk);
    }
    for(let i=0;i<7;i++){
      const pivot=new THREE.Group(); pivot.position.set(sx*1.6*s,0.38*s,-2.4*s+i*0.8*s);
      const w=new THREE.Mesh(new THREE.CylinderGeometry(0.34*s,0.34*s,0.78*s,14),std(0x2a2a2a,{roughness:0.95}));
      w.rotation.z=Math.PI/2; w.castShadow=true; pivot.add(w); g.add(pivot);
      tankWheelPivots.push(pivot);
    }
    // large drive sprocket + idler
    for(const z of [-2.75*s,2.75*s]){
      const sp=new THREE.Mesh(new THREE.CylinderGeometry(0.42*s,0.42*s,0.72*s,12),metal);
      sp.rotation.z=Math.PI/2; sp.position.set(sx*1.6*s,0.52*s,z); sp.castShadow=true; g.add(sp);
    }
    const skirt=new THREE.Mesh(new THREE.BoxGeometry(0.12*s,0.55*s,5.2*s),armor); skirt.position.set(sx*2.0*s,0.75*s,0); g.add(skirt);
  }
  // details
  const hatch=new THREE.Mesh(new THREE.CylinderGeometry(0.35*s,0.35*s,0.12*s,12),dark); hatch.position.set(0.25*s,0.78*s,-0.1*s); turret.add(hatch);
  const antenna=new THREE.Mesh(new THREE.CylinderGeometry(0.02*s,0.02*s,2.2*s,6),metal); antenna.position.set(-0.7*s,1.5*s,0.8*s); turret.add(antenna);

  scene.add(g);
  const tank={group:g,pos:g.position.clone(),yaw:rotY, turretYaw:0, hp:giant?1400:320, dead:false, cooldown:2+Math.random()*2, radius:giant?6.5:3.2, giant, turret, gat, rocketPods, gatCooldown:0, rocketCooldown:giant?2.5:999, occupied:false, speed:0, driveable:true, wheelPivots:tankWheelPivots};
  whenPBR(['old_tyre','rusted_wheel_rim_01'],()=>attachRealTankWheels(tank));
  tanks.push(tank);
  return tank;
}
makeTank(-520,-75,0.4);
makeTank(-820,-120,-0.2);
const playerTank = makeTank(330,18,Math.PI/2,{giant:true});
playerTank.friendlyToPlayer = true;

// ------------------------------------------------------------------ NPCs / civilians / gore
const npcs=[];
const gibs=[]; // blood/gibs/ragdoll chunks/decals particles
const MODEL={soldier:null, ready:false, mixerTemplates:null};

function makeLimbGeo(rTop,rBot,len){ return new THREE.CapsuleGeometry((rTop+rBot)/2, Math.max(0.05,len- (rTop+rBot)), 4, 6); }
function bloodMat(){ return new THREE.MeshStandardMaterial({color:0x8a1a12,roughness:0.75,metalness:0.05}); }

function makeNPC(x,z,elite=false){
  const g=new THREE.Group(); g.position.set(x,0,z);
  const uniform=std(elite?0x444b42:[0x677061,0x5b6659,0x64695b][Math.floor(Math.random()*3)]);
  const skin=std([0xd8b89c,0xc5a98d,0xe1c6af,0xcaad96][Math.floor(Math.random()*4)],{roughness:.76});
  const legL=new THREE.Mesh(makeLimbGeo(0.1,0.08,0.95),uniform); legL.position.set(-0.12,0.48,0); legL.castShadow=true; g.add(legL);
  const legR=legL.clone(); legR.position.x=0.12; g.add(legR);
  const bootL=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.16,0.32),M.leather); bootL.position.set(-0.12,0.08,0.04); bootL.castShadow=true; g.add(bootL);
  const bootR=bootL.clone(); bootR.position.x=0.12; g.add(bootR);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(0.26,0.55,6,12),uniform); torso.scale.set(1.05,1,0.75); torso.position.y=1.38; torso.castShadow=true; g.add(torso);
  const belt=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.1,0.28),M.leather); belt.position.y=1.05; g.add(belt);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.2,18,14),skin); head.scale.set(0.9,1.05,0.9); head.position.y=1.92; head.castShadow=true; g.add(head);
  const helm=new THREE.Mesh(new THREE.SphereGeometry(0.215,18,12,0,Math.PI*2,0,Math.PI*0.6),std(0x55604d,{roughness:0.8,metalness:0.2})); helm.position.y=1.98; helm.castShadow=true; g.add(helm);
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.218,.247,.082,20),helm.material);brim.scale.z=1.09;brim.position.y=1.966;g.add(brim);
  const skirt=new THREE.Mesh(new THREE.CylinderGeometry(.218,.24,.125,20,1,true,Math.PI*.15,Math.PI*1.7),helm.material);skirt.position.set(0,1.93,-.01);g.add(skirt);
  const nose=new THREE.Mesh(new THREE.SphereGeometry(.038,10,8),skin);nose.scale.set(.68,1.25,.8);nose.position.set(0,1.895,.176);g.add(nose);
  const mouth=new THREE.Mesh(new THREE.BoxGeometry(.06,.011,.012),std(0x886b61));mouth.position.set(0,1.845,.169);g.add(mouth);
  for(const side of [-1,1]){
    const ear=new THREE.Mesh(new THREE.SphereGeometry(.043,8,6),skin);ear.scale.set(.6,1.2,.75);ear.position.set(side*.172,1.9,0);g.add(ear);
    const epaulette=new THREE.Mesh(new THREE.BoxGeometry(.13,.035,.24),M.uniformDark);epaulette.position.set(side*.20,1.64,.02);g.add(epaulette);
    const pocket=new THREE.Mesh(new THREE.BoxGeometry(.15,.16,.035),uniform);pocket.position.set(side*.12,1.43,.179);g.add(pocket);
    const pouch=new THREE.Mesh(new THREE.BoxGeometry(.14,.17,.10),M.leather);pouch.position.set(side*.15,1.02,.18);g.add(pouch);
  }
  for(let i=0;i<4;i++){const btn=new THREE.Mesh(new THREE.SphereGeometry(.017,6,5),M.darkSteel);btn.position.set(0,1.16+i*.12,.185);g.add(btn);}
  const strap=new THREE.Mesh(new THREE.BoxGeometry(.047,.61,.025),M.leather);strap.position.set(.03,1.37,.202);strap.rotation.z=-.53;g.add(strap);
  for(const sx of [-0.075,0.075]){ const eye=new THREE.Mesh(new THREE.SphereGeometry(0.018,6,5),std(0x2a2a2a)); eye.position.set(sx,1.94,0.17); g.add(eye); }
  const armL=new THREE.Mesh(makeLimbGeo(0.07,0.06,0.55),uniform); armL.position.set(-0.36,1.35,0); armL.rotation.z=0.25; armL.castShadow=true; g.add(armL);
  const armR=armL.clone(); armR.position.x=0.36; armR.rotation.z=-0.25; g.add(armR);
  const handL=new THREE.Mesh(new THREE.SphereGeometry(0.065,7,6),skin); handL.position.set(-0.44,1.02,0.05); handL.castShadow=true; g.add(handL);
  const handR=handL.clone(); handR.position.x=0.44; g.add(handR);
  // rifle
  const rifle=new THREE.Group();
  const stock=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.14,0.7),M.woodTex); stock.position.set(0,0,-0.2); rifle.add(stock);
  const barrel=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.9,8),M.darkSteel); barrel.rotation.x=Math.PI/2; barrel.position.set(0,0.03,0.55); rifle.add(barrel);
  rifle.position.set(0.28,1.18,0.35); rifle.rotation.y=-0.2; g.add(rifle);
  scene.add(g);
  const npc={group:g,pos:g.position,vel:new THREE.Vector3(),yaw:Math.random()*Math.PI*2,speed:1.1+Math.random()*0.4,
    hp:elite?150:100,maxHp:elite?150:100,dead:false,elite, cooldown:1+Math.random()*1.5, fireRange:30, dmg:8,
    legL,legR,armL,armR,head,helm,torso,bootL,bootR,handL,handR,rifle, phase:Math.random()*Math.PI*2,
    parts:{head:true,armL:true,armR:true,legL:true,legR:true}, civilian:false,friendly:false,female:false,name:null,boss:false,villain:false,label:null};
  npcs.push(npc);
  attachSoldierModel(npc);
  return npc;
}

// ------------------------------------------------------------------ GLTF soldier model (animated)
const loader = new GLTFLoader();
loader.load('./MilkTruck.glb',(gltf)=>{
  CAR_MODELS.milkTruck=gltf.scene;
  CAR_MODELS.ready=true;
  for(const v of vehicles){ if(v.style==='truck') attachTruckModel(v); }
  console.log('MilkTruck model loaded');
},undefined,(e)=>console.warn('MilkTruck load failed',e));
loader.load('./Soldier.glb', (gltf)=>{
  MODEL.soldier = gltf.scene;
  MODEL.animations = gltf.animations || [];
  MODEL.ready = true;
  // attach to existing soldiers/male civilians
  for(const n of npcs){ attachSoldierModel(n); }
  console.log('Soldier model loaded');
}, undefined, (e)=>{ console.warn('Soldier model failed to load', e); MODEL.ready=false; });

// ------------------------------------------------------------------ CC0 PBR models (Poly Haven) + real wheel attachment
function pbrClone(name){
  const src = PBR.scenes[name]; if(!src) return null;
  const m = SkeletonUtils.clone(src);
  m.traverse(o=>{ if(o.isMesh){
    o.castShadow=true; o.receiveShadow=true;
    if(o.material){
      const mats = Array.isArray(o.material)?o.material:[o.material];
      for(const mt of mats){
        for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])
          if(mt[k]) mt[k].anisotropy = maxAniso;
      }
    }
  }});
  return m;
}
for(const name of ['old_tyre','rusted_wheel_rim_01','wooden_military_crate','old_military_crate',
                   'metal_jerrycan_green','stick_grenade','vintage_radio_transceiver','crowbar_01','ammo_box']){
  loader.load('./assets/models/'+name+'/'+name+'_1k.gltf',(gltf)=>{
    PBR.scenes[name]=gltf.scene; PBR.ready[name]=true;
    for(let i=PBR.onReady.length-1;i>=0;i--){
      const q=PBR.onReady[i];
      if(q.names.every(n=>PBR.ready[n])){ PBR.onReady.splice(i,1); q.cb(); }
    }
  },undefined,(e)=>console.warn('PBR model load failed:',name,e));
}
// real PBR tyre + steel rim wheel assembly, spinning around local X axis
function buildRealWheel(radius=0.44, width=0.30, steel=false){
  const pivot = new THREE.Group();
  const tyre = pbrClone('old_tyre');
  if(tyre){
    tyre.rotation.y = Math.PI/2; // model axis Z -> X
    const s = (radius*2)/0.6;
    tyre.scale.set(s, s, s * (width/0.165) * 0.62);
    pivot.add(tyre);
  } else {
    const fb = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,width,24),std(0x171717,{roughness:0.96}));
    fb.rotation.z=Math.PI/2; pivot.add(fb);
  }
  const rim = pbrClone('rusted_wheel_rim_01');
  if(rim){
    rim.rotation.y = Math.PI/2;
    const s = (radius*1.45)/0.405;
    rim.scale.set(s, s, s * (width/0.15) * 0.55);
    rim.position.x = steel ? 0 : (Math.sign(pivot.userData.side||1) * width*0.15);
    pivot.add(rim);
  }
  if(!steel){
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius*0.20,radius*0.22,width+0.02,14),
      std(0xc4c8cc,{roughness:0.25,metalness:0.85}));
    cap.rotation.z=Math.PI/2; pivot.add(cap);
  }
  return pivot;
}
function attachRealWheels(car){
  if(!car || car._realWheels || !PBR.ready.old_tyre || !PBR.ready.rusted_wheel_rim_01) return;
  for(const w of car.wheelPivots){
    while(w.children.length) w.remove(w.children[0]);
    const rw = buildRealWheel(0.44,0.30,false);
    rw.userData.side = w.userData.side;
    w.add(rw);
  }
  car._realWheels = true;
}
function attachRealTankWheels(tank){
  if(!tank || tank._realWheels || !PBR.ready.old_tyre || !PBR.ready.rusted_wheel_rim_01) return;
  for(const w of tank.wheelPivots){
    while(w.children.length) w.remove(w.children[0]);
    const s = tank.giant ? 2.4 : 1;
    const rw = buildRealWheel(0.34*s, 0.55*s, true);
    w.add(rw);
  }
  tank._realWheels = true;
}

// scattered CC0 PBR wartime props (crates, jerrycans, ammo boxes, field radio, tools)
function placePBR(name,x,z,scale=1,rotY=0,solid=false){
  const m=pbrClone(name); if(!m) return null;
  m.scale.setScalar(scale); m.rotation.y=rotY;
  const bb=new THREE.Box3().setFromObject(m);
  m.position.set(x, -bb.min.y+0.06, z);
  scene.add(m);
  if(solid){
    const b=new THREE.Box3().setFromObject(m);
    colliders.push({min:new THREE.Vector3(b.min.x,b.min.y,b.min.z),max:new THREE.Vector3(b.max.x,b.max.y,b.max.z)});
  }
  return m;
}
whenPBR(['wooden_military_crate','old_military_crate','metal_jerrycan_green','ammo_box',
         'vintage_radio_transceiver','crowbar_01','stick_grenade'],()=>{
  const props=[
    ['wooden_military_crate',290,26,1.5,0.2,true],['old_military_crate',286,29,1.5,-0.3,true],
    ['metal_jerrycan_green',293,25,1.6,0.5,false],['ammo_box',282,25,1.7,-0.4,false],
    ['vintage_radio_transceiver',287,32,1.4,0.4,false],
    ['wooden_military_crate',-215,-36,1.5,0.4,true],['old_military_crate',-220,-38,1.6,-0.2,true],
    ['metal_jerrycan_green',-210,-34,1.6,0.1,false],['ammo_box',-225,-32,1.7,0.8,false],
    ['wooden_military_crate',-500,32,1.6,0.0,true],['metal_jerrycan_green',-496,30,1.6,0.6,false],
    ['old_military_crate',-700,34,1.5,0.3,true],['ammo_box',-704,31,1.7,-0.2,false],
    ['crowbar_01',296,22,1.6,0.9,false],['stick_grenade',284,27,1.8,0.2,false],
    // detention yard / Schindler area props
    ['wooden_military_crate',-520,196,1.5,0.3,true],['metal_jerrycan_green',-525,199,1.6,0.0,false],
    ['old_military_crate',-505,210,1.5,-0.4,true],['ammo_box',-512,214,1.7,0.5,false],
    ['vintage_radio_transceiver',-518,213,1.4,-0.3,false],
  ];
  for(const [n,x,z,s,r,solid] of props) placePBR(n,x,z,s,r,solid);
  console.log('CC0 PBR props placed');
});

function findClip(namePart){
  if(!MODEL.animations) return null;
  namePart=namePart.toLowerCase();
  return MODEL.animations.find(a=>a.name.toLowerCase().includes(namePart)) || null;
}
function attachSoldierModel(n){
  if(n.rig||!MODEL.ready || !MODEL.soldier || n._modelAttached || !MODEL.periodVerified) return false;
  if(n.civilian || n.friendly || n.female) return false; // civilians and friendlies keep their own clothing
  if(n.villain || n.boss || n.name) return false; // keep procedural for named villains/bosses (custom props)
  const m = SkeletonUtils.clone(MODEL.soldier);
  m.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; o.frustumCulled=false;
    // hide rifle on civilians
    if(n.civilian && /gun|rifle|weapon/i.test(o.name||'')) { o.visible=false; }
    if(o.material){ o.material = o.material.clone();
      if(n.civilian){ o.material.color.setHSL(Math.random()*0.15+0.05,0.10,0.38+Math.random()*0.12); }
      else {
        if(o.material.map) { o.material.color.setHex(n.elite?0xbabfb2:0xc7ccb8); }
        else { o.material.color.multiplyScalar(n.elite?0.75:0.9); }
      }
      o.material.metalness=0.05; o.material.roughness=0.9;
    }
  }});
  // scale/position soldier model to match world
  m.scale.set(1.0,1.0,1.0);
  m.position.set(0,0,0);
  // hide procedural body parts but keep group for physics/logic
  n.group.traverse(o=>{ if(o.isMesh) o.visible=false; });
  // keep shadow blob visible
  n.group.children.forEach(c=>{ if(c.isMesh && c.geometry && c.geometry.type==='CircleGeometry') c.visible=true; });
  n.group.add(m);
  n._model = m;
  n._modelAttached = true;
  // animations
  const idle = findClip('Idle') || MODEL.animations[0];
  const run = findClip('Run') || findClip('Walk') || idle;
  const walk = findClip('Walk') || run;
  if(idle){
    n._mixer = new THREE.AnimationMixer(m);
    n._actions = {
      idle: n._mixer.clipAction(idle),
      run: n._mixer.clipAction(run),
      walk: n._mixer.clipAction(walk),
    };
    n._actions.idle.play();
    n._currentAction = 'idle';
  }
  return true;
}
function setNPCAction(n, name){
  if(!n._actions || !n._actions[name] || n._currentAction===name) return;
  const prev=n._actions[n._currentAction];
  const next=n._actions[name];
  if(prev) prev.fadeOut(0.2);
  next.reset().fadeIn(0.2).play();
  n._currentAction=name;
}

function makeNameLabel(text){
  const c=document.createElement('canvas'); c.width=256; c.height=64;
  const ctx=c.getContext('2d');
  ctx.fillStyle='rgba(0,0,0,0.45)'; ctx.fillRect(0,0,256,64);
  ctx.strokeStyle='rgba(255,80,60,0.9)'; ctx.lineWidth=4; ctx.strokeRect(2,2,252,60);
  ctx.fillStyle='#ffe6d8'; ctx.font='bold 28px Georgia'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(text.slice(0,22),128,32);
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
  sp.scale.set(2.6,0.65,1);
  sp.visible=true;
  return sp;
}
function ensureLabel(n){
  if(!n.name || n.civilian || n.friendly || n.label) return;
  n.label = makeNameLabel(n.name);
  n.label.position.copy(n.pos).add(new THREE.Vector3(0,2.6,0));
  scene.add(n.label);
}
function updateLabels(){
  for(const n of npcs){
    if(n.mecha){if(n.label)n.label.visible=false;continue;}
    if(n.name && !n.civilian && !n.friendly) ensureLabel(n);
    if(!n.label) continue;
    if(n.dead){ n.label.visible=false; continue; }
    n.label.position.copy(n.pos).add(new THREE.Vector3(0, n.mechHeight?n.mechHeight+1.3:n.boss?2.9:2.5, 0));
    if(n.mecha)n.label.scale.set(5.5,1.2,1);
    n.label.visible = n.pos.distanceTo(player.pos) < 120;
  }
}

// ------------------------------------------------------------------ decals (pooled)
const decalPool=[];
function getDecal(size=0.4, color=0x222222, opacity=0.8){
  let d = decalPool.find(x=>!x.active);
  if(!d && decalPool.length>=384)d=decalPool.reduce((a,b)=>a.life<b.life?a:b);
  if(!d){
    const m=new THREE.Mesh(new THREE.CircleGeometry(1,10), new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
    m.visible=false; scene.add(m); d={m,active:false,life:0}; decalPool.push(d);
  }
  d.active=true; d.life=20; d.m.visible=true; d.m.material.color.setHex(color); d.m.material.opacity=opacity; d.m.scale.set(size,size,size);
  return d;
}
function spawnDecal(pos, normal=new THREE.Vector3(0,0,1), opts={}){
  const d=getDecal(opts.size||0.35, opts.color||0x1f1d1a, opts.opacity??0.85);
  d.m.position.copy(pos).addScaledVector(normal,0.02);
  d.m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), normal.clone().normalize());
  d.m.rotation.z += Math.random()*Math.PI*2;
  d.life = opts.life || 20;
  return d;
}
function updateDecals(dt){
  for(const d of decalPool){ if(!d.active) continue; d.life-=dt; if(d.life<3) d.m.material.opacity = Math.max(0, d.m.material.opacity-dt*0.2); if(d.life<=0){ d.active=false; d.m.visible=false; } }
}

// ------------------------------------------------------------------ gore / dismemberment / ragdoll
let goreLevel=storage.get('berlin1941_gore')||'Full';
const goreSelect=document.getElementById('goreSel');if(goreSelect){goreSelect.value=goreLevel;goreSelect.onchange=()=>{goreLevel=goreSelect.value;storage.set('berlin1941_gore',goreLevel);};}
const bloodParticles=[],bloodGeo=new THREE.SphereGeometry(1,5,4);
const bloodMaterial=new THREE.MeshBasicMaterial({color:0x871612});
const bloodPool=new THREE.InstancedMesh(bloodGeo,bloodMaterial,256);bloodPool.count=0;bloodPool.frustumCulled=false;scene.add(bloodPool);
const bloodTransform=new THREE.Object3D();
function spawnBlood(pos,count=10,spread=1.2,direction=null){
 if(goreLevel==='Off')return;
 const cap=QUALITY.mode==='Low'?80:256;count=Math.min(Math.round(count*(goreLevel==='Reduced'?.35:1)),cap-bloodParticles.length);
 for(let i=0;i<count;i++){const v=new THREE.Vector3((Math.random()-.5)*spread*2,1+Math.random()*2,(Math.random()-.5)*spread*2);if(direction)v.addScaledVector(direction,2+Math.random()*2);
 bloodParticles.push({p:pos.clone(),v,life:.4+Math.random()*.7,size:.018+Math.random()*.034});}
 if(goreLevel==='Full'&&Math.random()<.35)spawnDecal(new THREE.Vector3(pos.x,.14,pos.z),new THREE.Vector3(0,1,0),{size:.12+Math.random()*.24,color:0x581612,opacity:.7,life:80});
}
function updateBlood(dt){
 for(let i=bloodParticles.length-1;i>=0;i--){const b=bloodParticles[i];b.life-=dt;b.v.y-=9.8*dt;b.p.addScaledVector(b.v,dt);if(b.life<=0||b.p.y<.02){bloodParticles.splice(i,1);}}
 bloodParticles.forEach((b,i)=>{bloodTransform.position.copy(b.p);bloodTransform.scale.set(b.size,b.size*.65,b.size);bloodTransform.updateMatrix();bloodPool.setMatrixAt(i,bloodTransform.matrix);});bloodPool.count=bloodParticles.length;bloodPool.instanceMatrix.needsUpdate=true;
}
function spawnChunk(pos, mat=M.flesh, scale=1){
  const m=new THREE.Mesh(new THREE.BoxGeometry(0.18*scale,0.18*scale,0.28*scale), mat);
  m.position.copy(pos); m.castShadow=true; scene.add(m);
  gibs.push({mesh:m, vel:new THREE.Vector3((Math.random()-0.5)*5,2.5+Math.random()*4,(Math.random()-0.5)*5), spin:new THREE.Vector3((Math.random()-0.5)*10,(Math.random()-0.5)*10,(Math.random()-0.5)*10), life:4+Math.random()*3, part:'chunk'});
}
function addWoundDecal(n, boneName, offset=new THREE.Vector3()){
  const decal=new THREE.Mesh(new THREE.CircleGeometry(0.07+Math.random()*0.06,8), new THREE.MeshBasicMaterial({color:0x7a1010,transparent:true,opacity:0.9}));
  decal.position.copy(offset);
  decal.rotation.y=Math.random()*Math.PI;
  const target = n._model?.getObjectByName?.(boneName) || n.group;
  target.add(decal);
  setTimeout(()=>{ if(decal.parent) decal.parent.remove(decal); }, 8000);
}
function hideBone(n, names){
  if(!n._model) return;
  const list = Array.isArray(names)?names:[names];
  n._model.traverse(o=>{
    const nm=(o.name||'').toLowerCase();
    if(list.some(x=>nm.includes(x.toLowerCase()))) { o.visible=false; o.scale.set(0.001,0.001,0.001); }
  });
}
function severLimb(n, limb, origin){
  if(!n.parts[limb]) return;
  n.parts[limb]=false;
  const map={
    head:{bones:['head','neck'], chunkPos:()=>n.pos.clone().add(new THREE.Vector3(0,1.8,0))},
    armL:{bones:['leftarm','leftforearm','lefthand'], chunkPos:()=>n.pos.clone().add(new THREE.Vector3(-0.35,1.3,0))},
    armR:{bones:['rightarm','rightforearm','righthand'], chunkPos:()=>n.pos.clone().add(new THREE.Vector3(0.35,1.3,0))},
    legL:{bones:['leftupleg','leftleg','leftfoot'], chunkPos:()=>n.pos.clone().add(new THREE.Vector3(-0.12,0.5,0))},
    legR:{bones:['rightupleg','rightleg','rightfoot'], chunkPos:()=>n.pos.clone().add(new THREE.Vector3(0.12,0.5,0))},
  };
  const info=map[limb]; if(!info) return;
  hideBone(n, info.bones);
  const p=info.chunkPos();
  for(let i=0;i<4;i++) spawnChunk(p, limb==='head'?M.flesh:bloodMat(), limb==='head'?1.1:0.9);
  spawnBlood(p, 14, 0.6);
  addWoundDecal(n, info.bones[0], new THREE.Vector3());
  // hide procedural mesh too
  if(n[limb]) n[limb].visible=false;
  if(limb==='head' && n.helm) n.helm.visible=false;
  if(limb==='head' && n.head) n.head.visible=false;
}
function dismemberNPC(n, origin, force=1){
  // pick region based on hit height
  const localY = ((origin?.y ?? 1.2) - n.pos.y);
  let limb;
  if(localY > 1.55) limb='head';
  else if(localY > 0.9) limb = (Math.random()<0.5?'armL':'armR');
  else limb = (Math.random()<0.5?'legL':'legR');
  if(!n.parts[limb]) {
    const order=['head','armL','armR','legL','legR'].filter(k=>n.parts[k]);
    limb = order[0];
  }
  if(limb) severLimb(n, limb, origin);
}

function ragdollNPC(n, impulse=new THREE.Vector3()){
  // spawn a few body chunks that settle (cheap ragdoll)
  const base=n.pos.clone();
  const pieces=[
    {s:[0.35,0.35,0.35],o:[0,1.6,0],mat:M.skin},
    {s:[0.45,0.55,0.28],o:[0,1.1,0],mat:n.elite?M.uniformDark:M.uniform},
    {s:[0.18,0.5,0.18],o:[-0.12,0.45,0],mat:M.uniform},
    {s:[0.18,0.5,0.18],o:[0.12,0.45,0],mat:M.uniform},
    {s:[0.14,0.45,0.14],o:[-0.38,1.1,0],mat:M.uniform},
    {s:[0.14,0.45,0.14],o:[0.38,1.1,0],mat:M.uniform},
  ];
  for(const p of pieces){
    const m=new THREE.Mesh(new THREE.BoxGeometry(...p.s),p.mat);
    m.position.copy(base).add(new THREE.Vector3(...p.o));
    m.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI);
    m.castShadow=true; scene.add(m);
    gibs.push({mesh:m, vel:new THREE.Vector3((Math.random()-0.5)*2+impulse.x*0.2, 1.5+Math.random()*2+impulse.y*0.1, (Math.random()-0.5)*2+impulse.z*0.2), spin:new THREE.Vector3((Math.random()-0.5)*4,(Math.random()-0.5)*4,(Math.random()-0.5)*4), life:8+Math.random()*4, part:'rag', settle:true});
  }
}

function detachRegion(n,key,origin){
 const r=n.rig?.regions[key];if(!r||!r.node.parent)return;
 if(goreLevel==='Off'){r.node.visible=false;return;}
 const node=r.node;node.updateWorldMatrix(true,true);const p=node.getWorldPosition(new THREE.Vector3());
 if(key==='armR'||key==='handR'){if(n.rifle){scene.attach(n.rifle);gibs.push({mesh:n.rifle,vel:new THREE.Vector3(0,1.2,0),spin:new THREE.Vector3(1,2,1),life:16,part:'detached',settle:true});}}
 if(goreLevel==='Full'){
   scene.attach(node);node.visible=true;
   gibs.push({mesh:node,vel:new THREE.Vector3((Math.random()-.5)*1.5,1.2,(Math.random()-.5)*1.5),spin:new THREE.Vector3(1.6,1.1,.9),life:18,part:'detached',settle:true});
 }else node.visible=false;
 spawnBlood(p,12,.65,p.clone().sub(origin).normalize());
 if(key!=='head')n.damage.bleeding.push({region:key,anchor:p.clone().sub(n.pos),remaining:3.5,next:0});
}
function killNPC(n,cause=''){
 if(n.dead)return;n.dead=true;n.hp=0;
 if(!n.civilian&&!n.friendly)player.kills=(player.kills||0)+1;
 if(n.mecha){n.mecha.defeat();if(window.__dbg?.questApi?.onNPCKilled)window.__dbg.questApi.onNPCKilled(n);return;}
 if(n.onDeath)try{n.onDeath(cause);}catch(e){console.error(e);}
 if(window.__dbg?.questApi?.onNPCKilled)try{window.__dbg.questApi.onNPCKilled(n);}catch(e){console.error(e);}
 // Preserve the character silhouette instead of spawning unrelated geometric chunks.
 if(n.rig){n.rig.root.visible=true;const corpse=n.rig.root;scene.attach(corpse);corpse.position.y=Math.max(.13,n.pos.y+.18);gibs.push({mesh:corpse,vel:new THREE.Vector3(0,.2,0),spin:new THREE.Vector3(),life:26,part:'corpse',settle:true,fall:0});}
 n.group.visible=false;msgKill(n);
}
function msgKill(n){if(n.name){msg(n.name+' neutralized!');speak(n.name+' down.','de-DE');}}
function hitNPC(n,dmg,opts={}){
 if(n.dead)return;
 if(n.mecha){n.mecha.damage(dmg,opts);return;}
 if(opts.mode==='melee')cityLife.report(player.pos,1.1);
 npcVoice(n,n.civilian?["Hilfe!","Was ist los?"]:["Nein! Nein!","Hilfe!","Achtung!"]);
 const origin=opts.origin||n.pos.clone().add(new THREE.Vector3(0,1.15,0));
 if(!n.rig){n.hp-=dmg;spawnBlood(origin,5,.3);if(n.hp<=0)killNPC(n,opts.mode);return;}
 const key=opts.region||regionAt(THREE,n,origin);
 const res=applyRegionDamage(n,key,dmg,opts.mode||'shot',opts.weapon||'');
 if(res.ignored)return;
 const direction=opts.direction||origin.clone().sub(n.pos.clone().add(new THREE.Vector3(0,1,0))).normalize();
 spawnBlood(origin,opts.mode==='blast'?14:6,.4,direction);
 if(res.severed){
   if(key==='head'&&opts.weapon==='sniper'&&goreLevel==='Full'){
     const r=n.rig.regions.head;if(r?.node)r.node.visible=false;
     spawnBlood(origin,28,.85,direction);
     for(let i=0;i<5&&gibs.length<150;i++)spawnChunk(origin, M.flesh, .32+Math.random()*.22);
     msg('Headshot!');
   }else detachRegion(n,key,origin);
 }
 else if(goreLevel==='Full'){
   const r=n.rig.regions[key],target=r?.node;if(target&&target.children.filter(x=>x.userData.wound).length<3){
     const wound=new THREE.Mesh(new THREE.CircleGeometry(.035,8),new THREE.MeshBasicMaterial({color:0x6c201c,polygonOffset:true,polygonOffsetFactor:-4,side:THREE.DoubleSide}));wound.position.copy(target.worldToLocal(origin.clone()));wound.userData.wound=true;target.add(wound);
   }
 }
 if(res.killed)killNPC(n,opts.mode);
}
function updateInjury(n,dt){if(!n.damage)return;for(let i=n.damage.bleeding.length-1;i>=0;i--){const b=n.damage.bleeding[i];b.remaining-=dt;b.next-=dt;if(b.remaining<=0){n.damage.bleeding.splice(i,1);continue;}if(b.next<=0){spawnBlood(n.pos.clone().add(b.anchor),2,.2);b.next=.16;}}}
const impactMaterial=new THREE.MeshStandardMaterial({color:0xb8aa95,roughness:.96});
function environmentImpact(pos,normal,heavy=false){
 visualFX?.impact(pos);
 spawnDecal(pos,normal,{size:heavy?.24:.065+Math.random()*.035,color:0x231f19,opacity:.96,life:240});
 spawnDecal(pos,normal,{size:heavy?.43:.13,color:0x746a59,opacity:.45,life:180});
 worldSound.burst(heavy?300:1000,.09,.045);
 for(let i=0;i<(heavy?7:3)&&gibs.length<175;i++){
  const m=new THREE.Mesh(new THREE.BoxGeometry(.025+Math.random()*.045,.035,.035),impactMaterial);
  m.position.copy(pos).addScaledVector(normal,.04);scene.add(m);
  gibs.push({mesh:m,vel:normal.clone().multiplyScalar(1+Math.random()*2).add(new THREE.Vector3((Math.random()-.5),1+Math.random(),(Math.random()-.5))),spin:new THREE.Vector3(2,3,1),life:.65,part:'debris'});
 }
}
function addBuildingHole(pos,radius=2.2,collider=null){
 const c=collider||collisionGrid.near(pos.x,pos.z,.3).find(c=>c.box&&c.mesh&&pos.x>=c.min.x-.3&&pos.x<=c.max.x+.3&&pos.y>=c.min.y-.3&&pos.y<=c.max.y+.3&&pos.z>=c.min.z-.3&&pos.z<=c.max.z+.3);
 if(!c||c.broken||breaches.length>=90)return;
 const center=c.min.clone().add(c.max).multiplyScalar(.5);
 const normal=new THREE.Vector3();const xDist=Math.min(Math.abs(pos.x-c.min.x),Math.abs(pos.x-c.max.x)),zDist=Math.min(Math.abs(pos.z-c.min.z),Math.abs(pos.z-c.max.z));
 if(xDist<zDist)normal.x=pos.x<center.x?-1:1;else normal.z=pos.z<center.z?-1:1;
 const p=pos.clone();if(normal.x)p.x=normal.x<0?c.min.x:c.max.x;else p.z=normal.z<0?c.min.z:c.max.z;
 // Repeated impacts in the same area do not create unbounded visual objects.
 if(breaches.some(b=>b.pos.distanceTo(p)<.65))return;
 const cut=c.box&&c.mesh?.parent?splitWall(c.min,c.max,p,radius):null;
 if(cut){const material=c.mesh.material;c.broken=true;c.mesh.parent?.remove(c.mesh);const idx=colliders.indexOf(c);if(idx>=0)colliders.splice(idx,1);
   for(const q of cut.pieces){const w=q.max.x-q.min.x,h=q.max.y-q.min.y,d=q.max.z-q.min.z;
     box(w,h,d,(q.min.x+q.max.x)/2,q.min.y,(q.min.z+q.max.z)/2,material,c.tag||true);
   }
   breaches.push({pos:p.clone(),r:radius,open:true});
 }else{spawnDecal(p,normal,{size:Math.min(radius,.95),color:0x29231d,opacity:.9,life:240});breaches.push({pos:p.clone(),r:radius,open:false});}
 environmentImpact(p,normal,true);
}
function destroyTank(tk){
  if(tk.dead) return;
  tk.dead=true; tk.hp=0;
  explode(tk.pos.clone().add(new THREE.Vector3(0,1.2,0)), 7, 120);
  // turret chunk
  const turret=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.6,1.8), std(0x555a4a));
  turret.position.copy(tk.pos).add(new THREE.Vector3(0,2.2,0)); turret.castShadow=true; scene.add(turret);
  gibs.push({mesh:turret, vel:new THREE.Vector3((Math.random()-0.5)*5,4+Math.random()*3,(Math.random()-0.5)*5), spin:new THREE.Vector3((Math.random()-0.5)*3,(Math.random()-0.5)*3,(Math.random()-0.5)*3), life:10, part:'debris'});
  tk.group.visible=false;
  msg('Tank destroyed!');
}
function explode(pos, radius=8, dmg=140){
  visualFX?.blast(pos,Math.min(2.5,radius/6));
  const flash=new THREE.Mesh(new THREE.SphereGeometry(1,10,8), M.flash);
  flash.position.copy(pos); scene.add(flash);
  gibs.push({mesh:flash, vel:new THREE.Vector3(), spin:new THREE.Vector3(), life:0.28, part:'flash', grow:8});
  for(let i=0;i<9;i++){
    const sm=new THREE.Mesh(new THREE.SphereGeometry(0.8+Math.random()*0.9,6,5), M.smoke.clone());
    sm.position.copy(pos).add(new THREE.Vector3((Math.random()-0.5)*2,Math.random()*2,(Math.random()-0.5)*2));
    sm.castShadow=true; scene.add(sm);
    gibs.push({mesh:sm, vel:new THREE.Vector3((Math.random()-0.5)*3,1.5+Math.random()*2,(Math.random()-0.5)*3), spin:new THREE.Vector3(), life:2.2, part:'smoke', grow:1.5});
  }
  spawnBlood(pos, 12, 5);
  sfxExplosion();
  for(const n of npcs){
    if(n.dead) continue;
    const d=n.mecha?Math.hypot(Math.max(0,Math.hypot(n.pos.x-pos.x,n.pos.z-pos.z)-n.mechRadius), Math.max(0,pos.y-n.mechHeight,-pos.y)):Math.hypot(n.pos.x-pos.x, n.pos.z-pos.z, (n.pos.y+1)-pos.y);
    if(d<radius){ hitNPC(n, dmg*(1-d/radius*0.45), {mode:'blast', origin:pos}); }
  }
  for(const tk of tanks){
    if(tk.dead) continue;
    const d=Math.hypot(tk.pos.x-pos.x, tk.pos.z-pos.z);
    if(d<radius+2){ tk.hp -= dmg*(1-Math.min(1,d/(radius+2))*0.5); if(tk.hp<=0) destroyTank(tk); else msg('Tank hit!'); }
  }
  // holes in buildings / destructible walls
  for(const c of collisionGrid.near(pos.x,pos.z,radius)){
    if(c.max.y < 1.0) continue; // skip ground/curbs
    const cx = Math.max(c.min.x, Math.min(pos.x, c.max.x));
    const cy = Math.max(c.min.y, Math.min(pos.y, c.max.y));
    const cz = Math.max(c.min.z, Math.min(pos.z, c.max.z));
    const dx=pos.x-cx, dy=pos.y-cy, dz=pos.z-cz;
    const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
    if(d < radius*0.8){
      const hp=new THREE.Vector3(cx,cy,cz);
      if(Math.abs(dx)>Math.abs(dz)) hp.x += Math.sign(dx||1)*0.15; else hp.z += Math.sign(dz||1)*0.15;
      addBuildingHole(hp, Math.max(2.4, radius*0.35) + Math.random()*1.4,c);
    }
  }
}

// ------------------------------------------------------------------ player / input / weapons
const player = { pos:new THREE.Vector3(350,0,28), vel:new THREE.Vector3(), yaw:Math.PI, pitch:0, hp:100, onGround:true, inCar:null,inTram:null,underground:false, speed:0, weapon:'rifle', ammo:{pistol:60, rifle:180, smg:120, grenade:6, rocket:12, gatling:400,sniper:24}, mag:{pistol:12, rifle:30, smg:30, rocket:1, gatling:100,sniper:5}, cooldown:0, reloading:0, score:0, kills:0, spawnProtect:4, camMode:'first' };
const keys={};
let controllerFire=false;
let menuOpen=true, gameStarted=false, pointerLocked=false, mouseDown=false,scopeZoom=false;
function setScope(on){scopeZoom=!!on&&player.weapon==='sniper'&&!player.inCar&&!player.inTram&&!player.underground&&!menuOpen;if(scopeZoom)player.camMode='first';camera.fov=scopeZoom?20:68;camera.updateProjectionMatrix();document.getElementById('scope').style.display=scopeZoom?'block':'none';document.getElementById('cross').style.display=scopeZoom?'none':'';}
function toggleScope(){if(player.weapon==='sniper')setScope(!scopeZoom);}
addEventListener('keydown',e=>{
  if(e.code==='Escape'){ if(menuOpen && gameStarted) hideMenu(); else if(!menuOpen)showMenu(); return; }
  if(menuOpen) return;
  keys[e.code]=true; if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
  if(!e.repeat) action(e.code);
});
function action(code){
  if(menuOpen)return;
  if(railSystem.action(code))return;
  if(code==='KeyE'&&railSystem.interact()){setScope(false);return;}
  if(code==='prevWeapon'||code==='nextWeapon'){const names=['hands','knife','crowbar','pickaxe','pistol','rifle','rocket','gatling','sniper'];const i=(Math.max(0,names.indexOf(player.weapon))+(code==='prevWeapon'?names.length-1:1))%names.length;code='Digit'+(i+1);}
  if(code==='Digit1') { player.weapon='hands'; buildFPWeapon(); }
  if(code==='Digit2') { player.weapon='knife'; buildFPWeapon(); }
  if(code==='Digit3') { player.weapon='crowbar'; buildFPWeapon(); }
  if(code==='Digit4') { player.weapon='pickaxe'; buildFPWeapon(); }
  if(code==='Digit5') { player.weapon='pistol'; buildFPWeapon(); }
  if(code==='Digit6') { player.weapon='rifle'; buildFPWeapon(); }
  if(code==='Digit7') { player.weapon='rocket'; buildFPWeapon(); }
  if(code==='Digit8') { player.weapon='gatling'; buildFPWeapon(); }
  if(code==='Digit9') { player.weapon='sniper'; buildFPWeapon(); }
  if(code==='KeyZ')toggleScope();
  if(code==='F8'){const el=document.getElementById('perfStats');el.style.display=el.style.display==='block'?'none':'block';}
  if(player.weapon!=='sniper'&&scopeZoom)setScope(false);
  if(code==='KeyR') reload();
  if(code==='KeyE'){if(player.underground)metroSystem.interact();else if(player.inCar)toggleCar();else if(player.inTram)tramSystem.interact();else if(!window.__dbg?.questApi?.interact?.()&&!metroSystem.interact()&&!shopSystem.interact()&&!tramSystem.interact())toggleCar();}
  if(code==='KeyF' || code==='Enter' || code==='NumpadEnter') melee();
  if(code==='KeyM') toggleMusic();
  if(code==='KeyN') nextTrack();
  if(code==='KeyL'){ renderer.shadowMap.enabled=!renderer.shadowMap.enabled; sun.castShadow=renderer.shadowMap.enabled; renderer.shadowMap.needsUpdate=true; msg(renderer.shadowMap.enabled?'Shadows ON':'Shadows OFF'); }
  if(code==='KeyG'){ const modes=['Low','Medium','High','Ultra']; QUALITY.mode=modes[(modes.indexOf(QUALITY.mode)+1)%modes.length]; QUALITY.apply(); document.getElementById('qualitySel').value=QUALITY.mode; msg('Quality: '+QUALITY.mode); }
  if(code==='KeyV'){if(player.underground){msg('First-person view in the U-Bahn.');return;}if(scopeZoom)setScope(false); player.camMode = player.camMode==='first' ? 'third' : 'first'; msg(player.camMode==='first'?'First-person':'Third-person'); }
  if(code==='KeyP'){ postFX.enabled=!postFX.enabled; document.getElementById('vignette').style.opacity = postFX.enabled?'1':'0';  msg(postFX.enabled?'Post FX ON':'Post FX OFF'); }
}

addEventListener('keyup',e=>{ keys[e.code]=false; });
function showMenu(){
  if(menuOpen) return;
  menuOpen=true;setScope(false); mouseDown=false; controllerFire=false; input.reset();
  for(const k in keys) keys[k]=false;
  document.getElementById('menu').classList.remove('hidden');
  document.getElementById('btnResume').textContent='RESUME GAME';
  document.getElementById('btnRestart').style.display='';
  document.getElementById('qualitySel').value=QUALITY.mode;
  if(document.pointerLockElement===renderer.domElement) document.exitPointerLock?.();
}
function hideMenu(){
  menuOpen=false; gameStarted=true;
  document.getElementById('menu').classList.add('hidden');
  ensureAudio(); startMusic();
  if(mobile)return;
  try{ const p=renderer.domElement.requestPointerLock?.(); if(p && p.catch) p.catch(()=>{}); }catch(e){}
}
document.getElementById('btnResume').onclick=()=>hideMenu();
document.getElementById('menuBtn').onclick=()=>showMenu();
document.getElementById('btnNew').onclick=()=>{ try{ localStorage.removeItem('berlin1941_save'); }catch(e){} location.reload(); };
document.getElementById('btnRestart').onclick=()=>{ saveGame(); location.reload(); };
document.getElementById('qualitySel').onchange=e=>{ QUALITY.mode=e.target.value; QUALITY.apply(); msg('Quality: '+QUALITY.mode); };
addEventListener('pointerdown', e=>{
  if(menuOpen) return;
  ensureAudio(); startMusic();
  if(!mobile && e.target===renderer.domElement && !pointerLocked){
    try{ const p=renderer.domElement.requestPointerLock?.(); if(p && p.catch) p.catch(()=>{}); }catch(err){}
  }
}, {once:false});
document.addEventListener('pointerlockchange',()=>{
  pointerLocked=document.pointerLockElement===renderer.domElement;
  if(!mobile && !pointerLocked && gameStarted && !menuOpen) showMenu();
});
function look(dx,dy){if(menuOpen)return;if(railSystem.look(dx,dy))return;const sens=scopeZoom?.29:1;player.yaw-=dx*.0024*sens;player.pitch=Math.max(-1.2,Math.min(1.2,player.pitch-dy*.002*sens));}
document.addEventListener('mousemove',e=>{if(pointerLocked&&!mobile)look(e.movementX,e.movementY);});
addEventListener('mousedown',e=>{ if(menuOpen || e.target!==renderer.domElement) return; if(e.button===2){e.preventDefault();toggleScope();return;} if(e.button===0) { mouseDown=true; if(pointerLocked) shoot(); }});

// simple third-person avatar with animated arms + held weapon
const playerAvatar = new THREE.Group();
const pBody=new THREE.Mesh(new THREE.CapsuleGeometry(0.28,0.7,6,10),std(0x5f6757,{roughness:0.9})); pBody.position.y=1.1; pBody.castShadow=true; playerAvatar.add(pBody);
const pHead=new THREE.Mesh(new THREE.SphereGeometry(0.2,14,12),std(0xd8c0a0,{roughness:0.6})); pHead.position.y=1.85; pHead.castShadow=true; playerAvatar.add(pHead);
const pHelm=new THREE.Mesh(new THREE.SphereGeometry(0.22,14,10,0,Math.PI*2,0,Math.PI*0.6),std(0x55604d,{roughness:0.8})); pHelm.position.y=1.9; playerAvatar.add(pHelm);
const pLegL=new THREE.Mesh(new THREE.CapsuleGeometry(0.1,0.55,4,8),std(0x4a5148)); pLegL.position.set(-0.12,0.45,0); playerAvatar.add(pLegL);
const pLegR=pLegL.clone(); pLegR.position.x=0.12; playerAvatar.add(pLegR);
const pArmL=new THREE.Group(); pArmL.position.set(-0.34,1.52,0);
const pArmLMesh=new THREE.Mesh(new THREE.CapsuleGeometry(0.075,0.46,4,8),std(0x5f6757,{roughness:0.9})); pArmLMesh.position.set(-0.04,-0.24,0.16); pArmLMesh.rotation.x=-0.55; pArmLMesh.castShadow=true; pArmL.add(pArmLMesh);
const pHandL=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),std(0x34373b)); pHandL.position.set(-0.06,-0.42,0.34); pArmL.add(pHandL); playerAvatar.add(pArmL);
const pArmR=new THREE.Group(); pArmR.position.set(0.34,1.52,0);
const pArmRMesh=new THREE.Mesh(new THREE.CapsuleGeometry(0.075,0.46,4,8),std(0x5f6757,{roughness:0.9})); pArmRMesh.position.set(0.04,-0.24,0.16); pArmRMesh.rotation.x=-0.55; pArmRMesh.castShadow=true; pArmR.add(pArmRMesh);
const pHandR=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),std(0x34373b)); pHandR.position.set(0.06,-0.42,0.34); pArmR.add(pHandR); playerAvatar.add(pArmR);
// held weapon (swapped by current weapon type)
const pWeapon=new THREE.Group(); pWeapon.position.set(0.20,1.18,0.48); playerAvatar.add(pWeapon);
function updateAvatarWeapon(){
  while(pWeapon.children.length) pWeapon.remove(pWeapon.children[0]);
  const w=player.weapon;
  const dark=std(0x2d3134,{roughness:0.5,metalness:0.7});
  const yellow=std(0xf0bd24,{roughness:0.5});
  if(['hands','knife','crowbar','pickaxe'].includes(w)){
    if(w==='crowbar'){
      const s=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,0.85,8),std(0x8a2a1e,{roughness:0.5,metalness:0.6}));
      s.rotation.x=Math.PI/2; s.position.z=0.25; pWeapon.add(s);
      const h=new THREE.Mesh(new THREE.TorusGeometry(0.07,0.024,6,10,Math.PI),std(0x8a2a1e,{roughness:0.5,metalness:0.6}));
      h.position.set(0,0.05,0.66); h.rotation.y=Math.PI/2; pWeapon.add(h);
    } else if(w==='pickaxe'){
      const s=new THREE.Mesh(new THREE.CylinderGeometry(0.026,0.026,0.95,8),std(0x4f3522,{roughness:0.85}));
      s.rotation.x=Math.PI/2; s.position.z=0.25; pWeapon.add(s);
      const h=new THREE.Mesh(new THREE.BoxGeometry(0.45,0.06,0.07),dark); h.position.set(0,0,-0.18); pWeapon.add(h);
    } else if(w==='knife'){
      const b=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.008,0.30),dark); b.position.set(0,0.02,0.36); pWeapon.add(b);
      const g=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.028,0.16,8),std(0x4f3522)); g.rotation.x=Math.PI/2; g.position.z=0.16; pWeapon.add(g);
    }
  } else {
    const len = w==='rocket'?1.0:(w==='gatling'?0.95:(w==='pistol'?0.30:0.80));
    const body=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.11,len*0.55),dark); body.position.z=len*0.15; pWeapon.add(body);
    if(w==='rifle'||w==='gatling'){ const yl=new THREE.Mesh(new THREE.BoxGeometry(0.095,0.05,0.20),yellow); yl.position.set(0,-0.08,len*0.15); pWeapon.add(yl); }
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,len*0.65,8),dark); bar.rotation.x=Math.PI/2; bar.position.z=len*0.58; pWeapon.add(bar);
    if(w==='sniper'){const scope=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.31,12),dark);scope.rotation.x=Math.PI/2;scope.position.set(0,.13,.24);pWeapon.add(scope);}
    if(w==='rocket'){ const tube=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.10,1.0,12),std(0x55604d)); tube.rotation.x=Math.PI/2; tube.position.z=0.35; pWeapon.add(tube); }
  }
}
updateAvatarWeapon();
playerAvatar.visible=false; scene.add(playerAvatar);
addEventListener('mouseup',e=>{ if(e.button===0) mouseDown=false; });
addEventListener('contextmenu',e=>e.preventDefault());

function msg(text,ms=2200){ const el=document.getElementById('msg'); el.textContent=text; el.classList.add('show'); clearTimeout(msg._t); msg._t=setTimeout(()=>el.classList.remove('show'),ms); }

// ------------------------------------------------------------------ audio / speech / music
let audioCtx=null;
const worldSound=new WorldSound();
let musicVolume=Math.max(0,Math.min(1,Number(storage.get('berlin1941_musicvol')??35)/100));
const playlist=new LocalPlaylist({volume:musicVolume,enabled:storage.get('berlin1941_music_enabled')!=='0',onStatus:m=>msg(m)});
function bindVolume(id,key,fallback,apply){
  const el=document.getElementById(id);if(!el)return;
  const value=Number(storage.get(key)??fallback);el.value=String(value);apply(value/100);
  el.addEventListener('input',()=>{const v=Number(el.value);storage.set(key,String(v));apply(v/100);});
}
bindVolume('musicVol','berlin1941_musicvol',35,v=>{musicVolume=v;playlist.setVolume(v);document.getElementById('volVal').textContent=Math.round(v*100)+'%';});
bindVolume('sfxVol','berlin1941_sfxvol',70,v=>worldSound.level(v));
bindVolume('voiceVol','berlin1941_voicevol',85,v=>worldSound.voiceVolume=v);
function ensureAudio(){try{const AudioCtor=window.AudioContext||window.webkitAudioContext;if(!AudioCtor)return;if(!audioCtx){audioCtx=new AudioCtor();worldSound.init(audioCtx);}if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});}catch(e){console.warn('Audio unavailable',e);}}
function beep(freq=220,dur=0.08,type='square',gain=0.04){ if(!audioCtx) return; const o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.type=type; o.frequency.value=freq; g.gain.value=gain; o.connect(g).connect(worldSound.bus||audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+dur); }
function sfxShot(){ worldSound.burst(1700,.18,.19,'lowpass'); beep(120,0.06,'sawtooth',0.05); beep(60,0.08,'square',0.03); }
function sfxSwing(){ if(!audioCtx) return; const o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.type='triangle'; o.frequency.setValueAtTime(420,audioCtx.currentTime); o.frequency.exponentialRampToValueAtTime(110,audioCtx.currentTime+0.16); g.gain.setValueAtTime(0.001,audioCtx.currentTime); g.gain.linearRampToValueAtTime(0.055,audioCtx.currentTime+0.03); g.gain.exponentialRampToValueAtTime(0.001,audioCtx.currentTime+0.17); o.connect(g).connect(worldSound.bus||audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+0.18); }
function sfxHit(){ worldSound.burst(350,.12,.09); beep(95,0.09,'square',0.06); beep(210,0.04,'sawtooth',0.04); }
function sfxExplosion(){ worldSound.burst(220,.65,.24); beep(40,0.25,'sawtooth',0.08); setTimeout(()=>beep(30,0.3,'square',0.06),40); }
function sfxReload(){ worldSound.burst(2200,.12,.09,'highpass'); beep(500,0.05,'square',0.03); setTimeout(()=>beep(700,0.05,'square',0.03),80); }
function sfxEmpty(){ beep(220,0.04,'square',0.02); }

function speak(text,lang='de-DE'){worldSound.say(text,{lang});}
function npcVoice(n,lines){
 const d=n.pos.distanceTo(player.pos),now=performance.now()/1000;
 if(d>25||now<(n._voiceAt||0))return;
 n._voicePitch??=.78+Math.random()*.42;
 if(worldSound.say(lines[Math.floor(Math.random()*lines.length)],{distance:d,pitch:n._voicePitch,rate:.88+Math.random()*.22})){n._voiceAt=now+8+Math.random()*10;return true;}return false;
}
function startMusic(){playlist.start();}
function toggleMusic(){playlist.toggle();storage.set('berlin1941_music_enabled',playlist.enabled?'1':'0');}
function nextTrack(){playlist.enabled=true;storage.set('berlin1941_music_enabled','1');playlist.next();}
playlist.load();
const deviceMusic=document.getElementById('deviceMusic');
if(deviceMusic)deviceMusic.onchange=()=>{if(playlist.useDeviceFiles(deviceMusic.files)){storage.set('berlin1941_music_enabled','1');document.getElementById('deviceMusicStatus').textContent=deviceMusic.files.length+' selected · stays on device';}deviceMusic.value='';};
let stepTimer=0;
// ------------------------------------------------------------------ guns / bullets
const bullets=[];
function weaponStats(){
  if(player.weapon==='sniper') return {rpm:55,dmg:112,speed:220,spread:scopeZoom?.0006:.009,ammo:'sniper',pellets:1};
  if(player.weapon==='pistol') return {rpm:280, dmg:34, speed:120, spread:0.01, ammo:'pistol', pellets:1};
  if(player.weapon==='smg') return {rpm:800, dmg:18, speed:130, spread:0.03, ammo:'smg', pellets:1};
  if(player.weapon==='grenade') return {rpm:60, dmg:0, speed:28, spread:0.01, ammo:'grenade', pellets:1, grenade:true};
  if(player.weapon==='rocket') return {rpm:50, dmg:0, speed:38, spread:0.008, ammo:'rocket', pellets:1, rocket:true};
  if(player.weapon==='gatling') return {rpm:1200, dmg:16, speed:160, spread:0.04, ammo:'gatling', pellets:1};
  if(player.weapon==='knife') return {melee:true, dmg:80, range:2.0, cooldown:0.35};
  if(player.weapon==='crowbar') return {melee:true, dmg:95, range:2.2, cooldown:0.5};
  if(player.weapon==='pickaxe') return {melee:true, dmg:120, range:2.3, cooldown:0.65};
  if(player.weapon==='hands') return {melee:true, dmg:35, range:1.8, cooldown:0.3};
  return {rpm:520, dmg:42, speed:150, spread:0.012, ammo:'rifle', pellets:1};
}
function magCap(a){ return a==='sniper'?5:a==='pistol'?12:(a==='rocket'?1:(a==='gatling'?100:30)); }
function reload(){
  if(player.reloading>0)return;
  const st=weaponStats(); const a=st.ammo; if(!a || a==='grenade') return;
  const cap = magCap(a);
  if((player.mag[a]||0)>=cap || (player.ammo[a]||0)<=0) return;
  player.reloadAmmo=a; player.reloading= a==='rocket'?1.8:1.2; sfxReload(); startFPAnim('reload',player.reloading); msg('Reloading...');
  updateAvatarWeapon();
}
function shoot(){
  if(railSystem.occupied){railSystem.fire();return;}
  if(questApi?.robo?.intro>0||player.underground||player.inTram||player.hp<=0 || player.reloading>0 || player.cooldown>0) return;
  // tank weapon fire when driving giant tank
  if(player.inCar && player.inCar.giant){
    const tk=player.inCar;
    if((tk.cannonCd||0)<=0){
      tk.cannonCd=0.8;
      const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0,'YXZ')).normalize();
      const muzzle=tk.pos.clone().add(new THREE.Vector3(0,4.0,0)).add(dir.clone().multiplyScalar(7.5));
      const tracer=new THREE.Mesh(new THREE.SphereGeometry(0.28,10,8), new THREE.MeshBasicMaterial({color:0xffcc55}));
      tracer.position.copy(muzzle); scene.add(tracer);
      bullets.push({pos:muzzle, vel:dir.multiplyScalar(60), life:4.0, dmg:160, grenade:true, enemy:false, mesh:tracer});
      sfxExplosion();
    }
    return;
  }
  if(player.inCar) return;
  const st=weaponStats();
  if(st.melee){ player.cooldown=st.cooldown; melee(st); return; }
  const a=st.ammo;
  if(st.grenade){
    if((player.ammo.grenade||0)<=0){ sfxEmpty(); return; }
    player.ammo.grenade--; player.cooldown=0.7;
    startFPAnim('throw',0.55);
    const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0,'YXZ')).normalize();
    const bpos=player.pos.clone().add(new THREE.Vector3(0,1.5,0));
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(0.12,10,8), std(0x55604d));
    mesh.position.copy(bpos); scene.add(mesh);
    bullets.push({pos:bpos, vel:dir.multiplyScalar(st.speed).add(new THREE.Vector3(0,6,0)), life:2.2, dmg:0, grenade:true, enemy:false, mesh});
    msg('Grenade out!');
    return;
  }
  if(st.rocket){
    if((player.mag.rocket||0)<=0){ if((player.ammo.rocket||0)>0) reload(); else sfxEmpty(); return; }
    player.mag.rocket--; player.cooldown=0.9;
    startFPAnim('rocket',0.6);
    const dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0,'YXZ')).normalize();
    const bpos=player.pos.clone().add(new THREE.Vector3(0,1.5,0));
    const tracer=new THREE.Mesh(new THREE.SphereGeometry(0.16,10,8), new THREE.MeshBasicMaterial({color:0xff8844}));
    tracer.position.copy(bpos); scene.add(tracer);
    bullets.push({pos:bpos, vel:dir.multiplyScalar(st.speed), life:4.0, dmg:180, grenade:true, enemy:false, mesh:tracer});
    sfxExplosion(); msg('Rocket fired!');
    return;
  }
  if((player.mag[a]||0)<=0){ sfxEmpty(); reload(); return; }
  player.mag[a]--; player.cooldown=60/st.rpm; sfxShot();
  fpRecoil = Math.min(0.09, fpRecoil + (player.weapon==='gatling'?0.010:0.030));
  startFPAnim('recoil', Math.min(0.28, Math.max(0.10, 60/st.rpm*1.15)));
  if(gibs.length<140){const casing=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.055,8),M.gold);casing.position.copy(player.pos).add(new THREE.Vector3(.27,1.46,-.3).applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw));scene.add(casing);gibs.push({mesh:casing,vel:new THREE.Vector3(1.4,1.4,.4).applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw),spin:new THREE.Vector3(6,4,2),life:2.8,part:'casing',settle:true});}
  // muzzle flash light + flash mesh
  const muzzlePos=player.pos.clone().add(new THREE.Vector3(0,1.55,0))
    .add(new THREE.Vector3(0,0,-0.9).applyEuler(new THREE.Euler(player.pitch,player.yaw,0,'YXZ')));
  visualFX?.muzzle(muzzlePos);
  const flash=new THREE.Mesh(new THREE.ConeGeometry(0.10,0.28,7),new THREE.MeshBasicMaterial({color:0xffd878,transparent:true,opacity:0.9}));
  flash.position.copy(muzzlePos); flash.rotation.set(player.pitch,player.yaw,0,'YXZ'); flash.rotation.x+=Math.PI/2;
  scene.add(flash); gibs.push({mesh:flash,vel:new THREE.Vector3(),spin:new THREE.Vector3(),life:0.06,part:'flash'});
  // The fixed cinematic light pool handles muzzle lighting without invalidating scene shaders.
  for(let i=0;i<st.pellets;i++){
    const dir=new THREE.Vector3((Math.random()-0.5)*st.spread,(Math.random()-0.5)*st.spread,-1)
      .applyEuler(new THREE.Euler(player.pitch, player.yaw, 0,'YXZ')).normalize();
    const bpos=player.pos.clone().add(new THREE.Vector3(0,scopeZoom?1.7:1.55,0));
    let tracer;
    if(player.weapon==='gatling') tracer=new THREE.Mesh(new THREE.BoxGeometry(0.035,0.035,0.42),new THREE.MeshBasicMaterial({color:0xfff066}));
    else if(player.weapon==='pistol') tracer=new THREE.Mesh(new THREE.SphereGeometry(0.048,8,6),new THREE.MeshBasicMaterial({color:0xffe7a0}));
    else if(player.weapon==='smg') tracer=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.26,6),new THREE.MeshBasicMaterial({color:0xffd070}));
    else tracer=new THREE.Mesh(new THREE.CylinderGeometry(0.026,0.026,0.48,6),new THREE.MeshBasicMaterial({color:0xfff2a0}));
    tracer.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir.clone().normalize());
    tracer.position.copy(bpos); scene.add(tracer);
    bullets.push({pos:bpos, vel:dir.multiplyScalar(st.speed), life:1.5, dmg:st.dmg, grenade:false, enemy:false, weapon:player.weapon, mesh:tracer});
  }
}
function melee(stOverride=null){
  if(railSystem.occupied){railSystem.fire();return;}
  if(player.underground||player.inCar||player.inTram) return;
  const st = stOverride || weaponStats();
  const w=player.weapon;
  const animType = w==='hands' ? 'punch' : (w==='pickaxe' ? 'overhead' : (w==='knife' ? 'stab' : 'swing'));
  startFPAnim(animType, Math.max(0.26, st.cooldown||0.4), {punchSide: fpAnim.punchSide>0?-1:1});
  sfxSwing();
  if(window.__dbg?.questApi?.interact){ try{ if(window.__dbg.questApi.interact()) return; }catch(e){} }
  let best=null,bestD=(st.range||2.2),hitPoint=null;
  const start=player.pos.clone().add(new THREE.Vector3(0,1.6,0)),dir=new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(player.pitch,player.yaw,0,'YXZ')).normalize(),end=start.clone().addScaledVector(dir,bestD);
  for(const n of npcs){if(n.dead)continue;if(n.mecha){const h=n.mecha.segment(start,end);if(h&&h.t*start.distanceTo(end)<bestD){bestD=h.t*start.distanceTo(end);best=n;hitPoint=start.clone().lerp(end,h.t);}continue;}const d=n.pos.distanceTo(player.pos);if(d>bestD+.5)continue;const t=segmentBox(start,end,{x:n.pos.x-.62,y:n.pos.y,z:n.pos.z-.62},{x:n.pos.x+.62,y:n.pos.y+2.1,z:n.pos.z+.62});if(t!==null&&d<bestD){bestD=d;best=n;hitPoint=start.clone().lerp(end,t);}}
  if(best){ hitNPC(best, st.dmg||70, {mode:'melee', origin:hitPoint,weapon:w,direction:dir}); sfxHit(); msg((player.weapon||'Melee').toUpperCase()+' hit!'); }
  else msg(w==='hands'?'Punch!':w.toUpperCase()+' swing!');
}

const fp = new THREE.Group();
camera.add(fp); scene.add(camera);
// viewmodel animation state (swings, punches, recoil, reload)
const fpAnim={type:'', t:0, dur:0, punchSide:1, bob:0};
function startFPAnim(type,dur,extra={}){
  fpAnim.type=type; fpAnim.t=0; fpAnim.dur=Math.max(0.08,dur);
  if(extra.punchSide) fpAnim.punchSide=extra.punchSide;
}
function easeSmooth(t){ return t*t*(3-2*t); }
function animCurve(p,keys){
  if(p<=keys[0][0]) return keys[0][1];
  for(let i=1;i<keys.length;i++){
    if(p<=keys[i][0]){ const [t0,v0]=keys[i-1],[t1,v1]=keys[i]; return v0+(v1-v0)*easeSmooth((p-t0)/(t1-t0)); }
  }
  return keys[keys.length-1][1];
}

// scuffed dark gunmetal + snow-dusted off-white field jacket fabrics for viewmodels
const fpScuffTex = makeTex((ctx,w,h)=>{
  ctx.fillStyle='#3b3e42'; ctx.fillRect(0,0,w,h);
  for(let i=0;i<1800;i++){ const v=30+Math.random()*70; ctx.fillStyle=`rgba(${v},${v+2},${v+5},0.12)`; ctx.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*2); }
  for(let i=0;i<90;i++){ ctx.strokeStyle=`rgba(170,175,180,${0.08+Math.random()*0.18})`; ctx.lineWidth=0.7; const x=Math.random()*w,y=Math.random()*h; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+(Math.random()-0.5)*40,y+(Math.random()-0.5)*12); ctx.stroke(); }
},256,256,1,1);
const fpSleeveTex = makeTex((ctx,w,h)=>{
  ctx.fillStyle='#dedbd0'; ctx.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=3){ ctx.strokeStyle='rgba(120,118,110,0.09)'; ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }
  for(let x=0;x<w;x+=3){ ctx.strokeStyle='rgba(120,118,110,0.06)'; ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,h); ctx.stroke(); }
  for(let i=0;i<1400;i++){ const x=Math.random()*w,y=Math.random()*h, r=0.7+Math.random()*2.2;
    ctx.fillStyle=Math.random()<0.75?'rgba(248,251,255,0.55)':'rgba(176,190,204,0.30)';
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); }
},256,256,2,2);

function buildFPWeapon(){
  while(fp.children.length) fp.remove(fp.children[0]);
  const metal=std(0xb4b8bc,{map:fpScuffTex,roughness:0.52,metalness:0.72});
  const metalDark=std(0x24282c,{roughness:0.42,metalness:0.82});
  const yellow=std(0xf0bd24,{roughness:0.46,metalness:0.16});
  const wood=std(0x6b4a2f,{roughness:0.78,metalness:0.05});
  const woodDark=std(0x4f3522,{roughness:0.82});
  const glove=std(0x34373b,{roughness:0.94,metalness:0.02});
  const gloveDark=std(0x26292d,{roughness:0.96});
  const sleeve=std(0xffffff,{map:fpSleeveTex,roughness:0.96,metalness:0.0});
  const g=new THREE.Group();
  g.userData.hands=[];
  // slight angle so the rifle's side profile + bright yellow panel read clearly
  g.rotation.set(0.02,0.20,-0.03);
  g.userData.baseRot=g.rotation.clone();

  function makeGlovedHand(x,y,z,pose='grip',side=1){
    const hg=new THREE.Group(); hg.position.set(x,y,z);
    hg.userData.side=side; hg.userData.basePos=hg.position.clone(); hg.userData.baseRot=hg.rotation.clone();
    g.userData.hands.push(hg);
    // gloved palm
    const palm=new THREE.Mesh(new THREE.BoxGeometry(0.105,0.075,0.135),glove); hg.add(palm);
    const back=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.022,0.13),gloveDark); back.position.y=0.048; hg.add(back);
    for(let i=0;i<4;i++){
      const fx=-0.036+i*0.024;
      const extended = pose==='grip' && i===0; // index finger along trigger guard
      const f1=new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, extended?0.075:0.048,4,8),glove);
      f1.position.set(fx, extended?-0.018:-0.028, extended?-0.105:-0.092);
      f1.rotation.x=extended?0.10:0.62; hg.add(f1);
      const f2=new THREE.Mesh(new THREE.CapsuleGeometry(0.011, extended?0.055:0.038,4,8),gloveDark);
      f2.position.set(fx, extended?-0.022:-0.055, extended?-0.165:-0.125);
      f2.rotation.x=extended?0.16:1.25; hg.add(f2);
    }
    const thumb=new THREE.Mesh(new THREE.CapsuleGeometry(0.015,0.055,4,8),glove);
    thumb.position.set(side*0.062,0.002,-0.035); thumb.rotation.z=-side*0.7; thumb.rotation.x=0.35; hg.add(thumb);
    // wrist cuff + off-white snow-dusted field jacket sleeve extending back/down to the right, ending cleanly at the elbow
    const cuff=new THREE.Mesh(new THREE.CylinderGeometry(0.058,0.064,0.08,14),sleeve);
    cuff.rotation.x=Math.PI/2; cuff.position.set(0.01,-0.015,0.10); hg.add(cuff);
    const fore=new THREE.Mesh(new THREE.CylinderGeometry(0.062,0.082,0.38,14),sleeve);
    fore.position.set(0.07,-0.11,0.30); fore.rotation.set(-1.15,0.0,-0.32); hg.add(fore);
    const elbow=new THREE.Mesh(new THREE.CylinderGeometry(0.082,0.086,0.20,14),sleeve);
    elbow.position.set(0.15,-0.27,0.45); elbow.rotation.set(-1.26,0.0,-0.32); hg.add(elbow);
    const seam=new THREE.Mesh(new THREE.TorusGeometry(0.064,0.008,6,14),gloveDark);
    seam.position.set(0.01,-0.015,0.14); seam.rotation.x=Math.PI/2; hg.add(seam);
    g.add(hg); return hg;
  }

  if(player.weapon==='hands'){
    makeGlovedHand(0.28,-0.32,-0.35,'open',1); makeGlovedHand(-0.05,-0.32,-0.35,'open',-1);
  } else if(player.weapon==='knife'){
    makeGlovedHand(0.23,-0.30,-0.24,'grip',1);
    const blade=new THREE.Mesh(new THREE.BoxGeometry(0.036,0.008,0.32),metal); blade.position.set(0.24,-0.24,-0.55); g.add(blade);
    const tip=new THREE.Mesh(new THREE.ConeGeometry(0.018,0.08,4),metal); tip.rotation.x=Math.PI/2; tip.position.set(0.24,-0.24,-0.75); g.add(tip);
    const handle=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.032,0.18,10),woodDark); handle.rotation.x=Math.PI/2; handle.position.set(0.24,-0.26,-0.36); g.add(handle);
  } else if(player.weapon==='crowbar'){
    makeGlovedHand(0.23,-0.30,-0.24,'grip',1);
    const red=std(0x8a2a1e,{roughness:0.5,metalness:0.6});
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.026,0.026,0.9,10),red); shaft.rotation.x=Math.PI/2; shaft.position.set(0.26,-0.22,-0.55); g.add(shaft);
    const hook=new THREE.Mesh(new THREE.TorusGeometry(0.08,0.026,8,12,Math.PI),red); hook.position.set(0.26,-0.18,-0.98); hook.rotation.y=Math.PI/2; g.add(hook);
  } else if(player.weapon==='pickaxe'){
    makeGlovedHand(0.23,-0.30,-0.24,'grip',1);
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.028,0.028,0.95,10),woodDark); shaft.rotation.x=Math.PI/2; shaft.position.set(0.26,-0.22,-0.55); g.add(shaft);
    const head=new THREE.Mesh(new THREE.BoxGeometry(0.55,0.07,0.08),metalDark); head.position.set(0.26,-0.16,-0.9); g.add(head);
    const spike=new THREE.Mesh(new THREE.ConeGeometry(0.05,0.25,8),metal); spike.rotation.z=-Math.PI/2; spike.position.set(0.56,-0.16,-0.9); g.add(spike);
    const spike2=spike.clone(); spike2.rotation.z=Math.PI/2; spike2.position.x=-0.04; g.add(spike2);
  } else if(player.weapon==='sniper'){
    makeGlovedHand(.23,-.30,-.24,'grip',1);makeGlovedHand(.15,-.29,-.66,'support',-1);
    const wood=std(0x6f492d,{roughness:.83,map:tex.plaster}),rx=.24;
    const stock=new THREE.Mesh(new THREE.CapsuleGeometry(.074,.46,6,12),wood);stock.rotation.x=Math.PI/2;stock.position.set(rx,-.25,-.04);g.add(stock);
    const grip=new THREE.Mesh(new THREE.BoxGeometry(.105,.16,.21),wood);grip.rotation.x=.2;grip.position.set(rx,-.28,-.32);g.add(grip);
    const receiver=new THREE.Mesh(new THREE.BoxGeometry(.11,.105,.44),metalDark);receiver.position.set(rx,-.18,-.48);g.add(receiver);
    const fore=new THREE.Mesh(new THREE.CapsuleGeometry(.062,.48,6,12),wood);fore.rotation.x=Math.PI/2;fore.position.set(rx,-.23,-.89);g.add(fore);
    const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.019,.027,.79,14),metal);barrel.rotation.x=Math.PI/2;barrel.position.set(rx,-.165,-1.26);g.add(barrel);
    for(const z of [-.30,-.65]){const mount=new THREE.Mesh(new THREE.BoxGeometry(.075,.085,.055),metalDark);mount.position.set(rx,-.08,z);g.add(mount);}
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(.040,.040,.43,16),metalDark);tube.rotation.x=Math.PI/2;tube.position.set(rx,-.017,-.48);g.add(tube);
    for(const z of [-.24,-.72]){const bell=new THREE.Mesh(new THREE.CylinderGeometry(.058,.058,.12,18),metal);bell.rotation.x=Math.PI/2;bell.position.set(rx,-.017,z);g.add(bell);const lens=new THREE.Mesh(new THREE.CircleGeometry(.044,18),std(0x486778,{metalness:.6,roughness:.12}));lens.position.set(rx,-.017,z+(z>-.5?.061:-.061));if(z<-.5)lens.rotation.y=Math.PI;g.add(lens);}
  } else if(player.weapon==='rocket'){
    makeGlovedHand(0.23,-0.30,-0.24,'grip',1); makeGlovedHand(0.14,-0.28,-0.62,'support',-1);
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(0.105,0.115,1.0,16),std(0x55604d,{roughness:0.72,metalness:0.25})); tube.rotation.x=Math.PI/2; tube.position.set(0.24,-0.2,-0.6); g.add(tube);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.12,0.08,16),metalDark); cap.rotation.x=Math.PI/2; cap.position.set(0.24,-0.2,-1.1); g.add(cap);
    const sight=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.11,0.12),metalDark); sight.position.set(0.24,-0.08,-0.45); g.add(sight);
  } else if(player.weapon==='gatling'){
    makeGlovedHand(0.23,-0.30,-0.24,'grip',1); makeGlovedHand(0.13,-0.28,-0.62,'support',-1);
    const body=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.18,0.5),metalDark); body.position.set(0.24,-0.2,-0.45); g.add(body);
    const panel=new THREE.Mesh(new THREE.BoxGeometry(0.188,0.075,0.22),yellow); panel.position.set(0.24,-0.27,-0.45); g.add(panel);
    for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; const b=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.7,8),metal); b.rotation.x=Math.PI/2; b.position.set(0.24+Math.cos(a)*0.05,-0.2+Math.sin(a)*0.05,-0.85); g.add(b); }
    const boxm=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.24,0.22),std(0x4a5a3a,{roughness:0.8})); boxm.position.set(0.24,-0.42,-0.45); g.add(boxm);
  } else {
    // Fictional rifle: scuffed dark gunmetal, bright yellow lower receiver panel, slotted handguard
    const pistol=player.weapon==='pistol';
    const scale=pistol?0.62:1;
    const r=new THREE.Group(); r.scale.setScalar(scale); g.add(r);
    const rx=0.24;
    // upper receiver
    const upper=new THREE.Mesh(new THREE.BoxGeometry(0.105,0.105,0.44),metal); upper.position.set(rx,-0.185,-0.42); r.add(upper);
    const topRail=new THREE.Mesh(new THREE.BoxGeometry(0.088,0.025,0.40),metalDark); topRail.position.set(rx,-0.125,-0.42); r.add(topRail);
    // bright yellow lower receiver panel (right side visible)
    const lower=new THREE.Mesh(new THREE.BoxGeometry(0.112,0.075,0.25),yellow); lower.position.set(rx,-0.255,-0.42); r.add(lower);
    const lowerBody=new THREE.Mesh(new THREE.BoxGeometry(0.10,0.06,0.26),metalDark); lowerBody.position.set(rx,-0.255,-0.42); r.add(lowerBody);
    // ejection port + charging handle
    const port=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.042,0.13),metalDark); port.position.set(rx+0.056,-0.17,-0.40); r.add(port);
    const handle=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.012,0.07,8),metal); handle.rotation.z=Math.PI/2; handle.position.set(rx+0.08,-0.16,-0.22); r.add(handle);
    // slotted handguard
    const guard=new THREE.Mesh(new THREE.BoxGeometry(0.095,0.095,0.36),metal); guard.position.set(rx,-0.185,-0.80); r.add(guard);
    for(let i=0;i<6;i++){
      const s=new THREE.Mesh(new THREE.BoxGeometry(0.10,0.022,0.026),metalDark);
      s.position.set(rx,-0.17,-0.66-i*0.052); r.add(s);
      const s2=s.clone(); s2.position.y=-0.21; r.add(s2);
    }
    // barrel + gas tube + muzzle brake
    const barrel=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.026,0.58,16),metalDark);
    barrel.rotation.x=Math.PI/2; barrel.position.set(rx,-0.185,-1.16); r.add(barrel);
    const gas=new THREE.Mesh(new THREE.CylinderGeometry(0.010,0.010,0.42,8),metal);
    gas.rotation.x=Math.PI/2; gas.position.set(rx,-0.135,-0.95); r.add(gas);
    const brake=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.030,0.11,12),metalDark);
    brake.rotation.x=Math.PI/2; brake.position.set(rx,-0.185,-1.44); r.add(brake);
    for(let i=0;i<3;i++){ const sl=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.012,0.014),metal); sl.position.set(rx,-0.185,-1.40-i*0.03); r.add(sl); }
    // sights
    const rear=new THREE.Mesh(new THREE.BoxGeometry(0.055,0.045,0.035),metalDark); rear.position.set(rx,-0.09,-0.28); r.add(rear);
    const front=new THREE.Mesh(new THREE.BoxGeometry(0.014,0.055,0.014),metalDark); front.position.set(rx,-0.105,-1.32); r.add(front);
    // pistol grip, trigger guard, trigger, and stock
    const grip=new THREE.Mesh(new THREE.BoxGeometry(0.078,0.19,0.095),metalDark); grip.position.set(rx,-0.36,-0.29); grip.rotation.x=0.30; r.add(grip);
    const guardLoop=new THREE.Mesh(new THREE.TorusGeometry(0.048,0.008,6,12,Math.PI),metalDark); guardLoop.position.set(rx,-0.305,-0.36); guardLoop.rotation.y=Math.PI/2; r.add(guardLoop);
    const trigger=new THREE.Mesh(new THREE.BoxGeometry(0.008,0.04,0.010),metal); trigger.position.set(rx,-0.30,-0.36); trigger.rotation.x=0.25; r.add(trigger);
    if(!pistol){
      const stock=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.13,0.42),metal); stock.position.set(rx,-0.23,-0.05); stock.rotation.x=0.06; r.add(stock);
      const butt=new THREE.Mesh(new THREE.BoxGeometry(0.10,0.17,0.045),gloveDark); butt.position.set(rx,-0.245,0.17); r.add(butt);
      const cheek=new THREE.Mesh(new THREE.BoxGeometry(0.085,0.03,0.28),metalDark); cheek.position.set(rx,-0.155,-0.07); r.add(cheek);
      const mag=new THREE.Mesh(new THREE.BoxGeometry(0.068,0.24,0.125),metalDark); mag.position.set(rx,-0.41,-0.50); mag.rotation.x=-0.10; r.add(mag);
    } else {
      const mag=new THREE.Mesh(new THREE.BoxGeometry(0.062,0.17,0.09),metalDark); mag.position.set(rx,-0.40,-0.33); r.add(mag);
    }
    // rivets along receiver
    for(const rz of [-0.56,-0.46,-0.36,-0.26]) for(const ry of [-0.15,-0.24]){
      const rv=new THREE.Mesh(new THREE.SphereGeometry(0.007,6,5),metalDark); rv.position.set(rx+0.056,ry,rz); r.add(rv);
    }
    // near hand on the grip behind the yellow panel, index finger along trigger guard
    makeGlovedHand(rx,-0.34,-0.265 * scale,'grip',1);
    // far hand supporting the slotted handguard from below
    if(!pistol) makeGlovedHand(rx-0.055,-0.265,-0.78,'support',-1);
  }
  fp.add(g);
  updateAvatarWeapon();
}
let lastWeapon='';
let fpRecoil=0;

// ------------------------------------------------------------------ car interaction
function nearestCar(maxD=4.5){
  let best=null,bestD=maxD;
  for(const c of vehicles){ if(c.dead) continue; const d=c.pos.distanceTo(player.pos); if(d<bestD){bestD=d; best=c;} }
  for(const t of tanks){ if(t.dead || !t.driveable) continue; const d=t.pos.distanceTo(player.pos); if(d<Math.max(maxD,t.giant?7:4.5)&&(!best||d<bestD)){ bestD=d; best=t; } }
  return best;
}
function toggleCar(){
  if(player.inCar){ const c=player.inCar; player.pos.copy(c.pos).add(new THREE.Vector3((c.giant?6:3),0,0)); c.occupied=false; player.inCar=null; msg('On foot.'); return; }
  const c=nearestCar(); if(c){ c.occupied=true; player.inCar=c; msg(c.giant?'Driving GIANT TANK! W/S move, A/D steer, mouse shoots cannon.':'Driving. W/S accelerate, A/D steer, E exit.'); }
  else msg('No vehicle nearby.');
}

// ------------------------------------------------------------------ spawn enemies/civilians
for(const [x,z,e] of [
  [260,20,false],[200,-15,false],[120,25,true],[-40,-20,false],[-120,25,false],[-220,-28,true],[-320,20,false],
  [-420,-18,false],[-520,24,true],[-620,-22,false],[-700,18,true],[-820,28,true],[-860,-30,false],[-900,10,true]
]) makeNPC(x,z,e);

// civilians
function makeCivilianPed(x,z,opts={}){
  const g=new THREE.Group(); g.position.set(x,0,z);
  const female=!!opts.female;
  const limbs=[];const track=(mesh,side,kind)=>{limbs.push({mesh,side,kind,z:mesh.position.z,y:mesh.position.y});};
  const skinTones=[0xe6cfb8,0xdcc2a8,0xd2b492,0xcaa98a];
  const skin=std(skinTones[Math.floor(Math.random()*skinTones.length)],{roughness:0.65});
  const coatColors=[0x6b5a4a,0x7a6a5f,0x4f5f6a,0x5a4a42,0x8a7a6a,0x3f4a5a,0x6a3f3f,0x59624f,0x7f7668];
  const dressColors=[0x7a4a5a,0x4f6a58,0x5a6488,0x7a6348,0x6a3f4f,0x5f5a6a,0x8a6a5a];
  const coat=std(coatColors[Math.floor(Math.random()*coatColors.length)],{roughness:0.92});
  const pants=std((female?dressColors:coatColors)[Math.floor(Math.random()*(female?dressColors.length:coatColors.length))],{roughness:0.94});
  const shoe=std(0x3a2d24,{roughness:0.85});

  if(female){
    // Adult (25-35) civilian woman: realistic, natural proportions, non-sexualized.
    // 1941-appropriate layered outfit (jacket/coat + blouse + skirt + practical shoes).
    const jacket=coat;
    const blouseMat=std([0xe9e2d6,0xded6c8,0xcfc8bf,0xe6dccf][Math.floor(Math.random()*4)],{roughness:0.88});
    const bottomMat=pants;
    const hairCol=std([0x6b4a2e,0x4a3528,0x8a6a42,0x3a2a1e,0x7a5a3c][Math.floor(Math.random()*5)],{roughness:1});

    const skirt=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.42,0.86,14),bottomMat); skirt.position.y=0.56; shadow(skirt); g.add(skirt);
    const hem=new THREE.Mesh(new THREE.TorusGeometry(0.40,0.025,8,20),std(0x2f2a24,{roughness:0.9})); hem.rotation.x=Math.PI/2; hem.position.y=0.14; g.add(hem);
    for(const sx of [-0.085,0.085]){ const leg=new THREE.Mesh(new THREE.CapsuleGeometry(0.078,0.30,6,10),skin); leg.position.set(sx,0.22,0); g.add(leg); track(leg,sx,"leg"); const sh=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.09,0.24),shoe); sh.position.set(sx,0.04,0.04); sh.castShadow=true; sh.receiveShadow=true; g.add(sh); track(sh,sx,"leg"); }

    const hips=new THREE.Mesh(new THREE.SphereGeometry(0.24,16,12),bottomMat); hips.scale.set(1.05,0.72,0.82); hips.position.y=0.98; shadow(hips); g.add(hips);
    const bodice=new THREE.Mesh(new THREE.CapsuleGeometry(0.23,0.34,6,12),jacket); bodice.scale.set(1.02,1,0.82); bodice.position.y=1.24; shadow(bodice); g.add(bodice);
    const blouse=new THREE.Mesh(new THREE.CapsuleGeometry(0.17,0.18,6,10),blouseMat); blouse.scale.set(1,1,0.8); blouse.position.set(0,1.46,0.03); g.add(blouse);
    const collar=new THREE.Mesh(new THREE.TorusGeometry(0.12,0.028,8,16),blouseMat); collar.rotation.x=Math.PI/2; collar.position.y=1.55; g.add(collar);
    const lapelL=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.18,0.03),jacket); lapelL.position.set(-0.07,1.45,0.16); lapelL.rotation.z=0.25; g.add(lapelL);
    const lapelR=lapelL.clone(); lapelR.position.x=0.07; lapelR.rotation.z=-0.25; g.add(lapelR);
    const belt=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.07,0.26),std(0x2f2a24,{roughness:0.85})); belt.position.y=1.02; g.add(belt);
    const scarf=new THREE.Mesh(new THREE.BoxGeometry(0.20,0.06,0.18),std([0x8a3a3a,0x3a5a7a,0x6a5a3a,0x5a6a5a][Math.floor(Math.random()*4)],{roughness:0.9})); scarf.position.set(0,1.54,0.05); g.add(scarf);

    for(const side of [-1,1]){
      const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(0.07,0.36,6,10),jacket); sleeve.position.set(side*0.34,1.22,0); sleeve.rotation.z=side*0.18; sleeve.castShadow=true; g.add(sleeve); track(sleeve,side,"arm");
      const cuff=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,0.05,10),std(0x4a4642)); cuff.position.set(side*0.39,1.02,0.02); cuff.rotation.z=side*0.18; g.add(cuff); track(cuff,side,"arm");
      const hand=new THREE.Mesh(new THREE.SphereGeometry(0.06,10,8),skin); hand.position.set(side*0.41,0.96,0.05); hand.castShadow=true; g.add(hand); track(hand,side,"arm");
    }

    const head=new THREE.Mesh(new THREE.SphereGeometry(0.19,20,16),skin); head.scale.set(0.9,1.05,0.92); head.position.y=1.78; shadow(head); g.add(head);
    const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.095,0.14,12),skin); neck.position.y=1.60; g.add(neck);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(0.205,20,14,0,Math.PI*2,0,Math.PI*0.72),hairCol); hair.scale.set(0.93,0.95,0.93); hair.position.y=1.84; g.add(hair);
    const bun=new THREE.Mesh(new THREE.SphereGeometry(0.082,10,8),hairCol); bun.position.set(0,1.90,-0.14); g.add(bun);
    const fringe=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.06,0.08),hairCol); fringe.position.set(0,1.86,0.14); g.add(fringe);
    for(const sx of [-0.075,0.075]){
      const eyeW=new THREE.Mesh(new THREE.SphereGeometry(0.022,10,8),std(0xf2efe9)); eyeW.position.set(sx,1.80,0.165); g.add(eyeW);
      const iris=new THREE.Mesh(new THREE.SphereGeometry(0.012,8,6),std([0x4a6a7a,0x5a4632,0x3a5a3a][Math.floor(Math.random()*3)])); iris.position.set(sx,1.80,0.182); g.add(iris);
      const lid=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.008,0.02),skin); lid.position.set(sx,1.815,0.17); g.add(lid);
      const brow=new THREE.Mesh(new THREE.BoxGeometry(0.052,0.01,0.02),hairCol); brow.position.set(sx,1.84,0.16); brow.rotation.z=sx*0.08; g.add(brow);
    }
    const nose=new THREE.Mesh(new THREE.BoxGeometry(0.035,0.07,0.05),skin); nose.position.set(0,1.75,0.185); g.add(nose);
    const noseTip=new THREE.Mesh(new THREE.SphereGeometry(0.018,8,6),skin); noseTip.position.set(0,1.72,0.205); g.add(noseTip);
    const mouth=new THREE.Mesh(new THREE.BoxGeometry(0.065,0.012,0.01),std(0x9a5a5a,{roughness:0.6})); mouth.position.set(0,1.69,0.178); g.add(mouth);
    const cheekL=new THREE.Mesh(new THREE.SphereGeometry(0.03,8,6),std(0xd8b8a8,{roughness:0.8})); cheekL.position.set(-0.09,1.74,0.15); g.add(cheekL);
    const cheekR=cheekL.clone(); cheekR.position.x=0.09; g.add(cheekR);
  } else {
    for(const side of [-1,1]){ const leg=new THREE.Mesh(new THREE.CapsuleGeometry(0.095,0.5,4,8),pants); leg.position.set(side*0.11,0.42,0); shadow(leg); g.add(leg); track(leg,side,"leg"); const boot=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.1,0.26),shoe); boot.position.set(side*0.11,0.05,0.04); boot.castShadow=true; g.add(boot); track(boot,side,"leg"); }
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(0.25,0.5,6,12),coat); torso.scale.set(1.05,1,0.78); torso.position.y=1.35; shadow(torso); g.add(torso);
    const collar=new THREE.Mesh(new THREE.BoxGeometry(0.28,0.08,0.22),std(0xded8cc,{roughness:0.9})); collar.position.set(0,1.65,0.03); g.add(collar);
    for(const side of [-1,1]){ const arm=new THREE.Mesh(new THREE.CapsuleGeometry(0.07,0.4,4,8),coat); arm.position.set(side*0.35,1.25,0); arm.rotation.z=side*0.14; arm.castShadow=true; g.add(arm); track(arm,side,"arm"); const hand=new THREE.Mesh(new THREE.SphereGeometry(0.06,7,6),skin); hand.position.set(side*0.42,1.0,0.05); hand.castShadow=true; g.add(hand); track(hand,side,"arm"); }
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.19,20,16),skin); head.scale.set(0.9,1.08,0.92); head.position.y=1.86; shadow(head); g.add(head);
    const hairCol=std([0x4a3528,0x2f2a24,0x6b4a2e,0x5a4a3a][Math.floor(Math.random()*4)],{roughness:1});
    const hair=new THREE.Mesh(new THREE.SphereGeometry(0.2,20,14,0,Math.PI*2,0,Math.PI*0.58),hairCol); hair.position.y=1.91; g.add(hair);
    for(const sx of [-0.075,0.075]){ const eyeW=new THREE.Mesh(new THREE.SphereGeometry(0.02,7,6),std(0xf2efe9)); eyeW.position.set(sx,1.88,0.165); g.add(eyeW); const iris=new THREE.Mesh(new THREE.SphereGeometry(0.011,6,5),std(0x4a5f72)); iris.position.set(sx,1.88,0.18); g.add(iris); }
    const nose=new THREE.Mesh(new THREE.ConeGeometry(0.032,0.08,5),skin); nose.rotation.x=Math.PI/2; nose.position.set(0,1.83,0.185); g.add(nose);
    const mouth=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.012,0.01),std(0x8a5a5a)); mouth.position.set(0,1.77,0.175); g.add(mouth);
    const hat=new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.23,0.05,10),std(0x4a3f35)); hat.position.y=1.98; hat.castShadow=true; g.add(hat);
    const crown=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.17,0.16,10),std(0x4a3f35)); crown.position.y=2.06; crown.castShadow=true; g.add(crown);
  }
  const sh=new THREE.Mesh(new THREE.CircleGeometry(0.35,10),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.2,depthWrite:false}));
  sh.rotation.x=-Math.PI/2; sh.position.y=0.03; g.add(sh);
  scene.add(g);
  const npc={group:g,pos:g.position,vel:new THREE.Vector3(),yaw:Math.random()*Math.PI*2,speed:0.9+Math.random()*0.5,
    hp:40,maxHp:40,dead:false,elite:false,cooldown:99,fireRange:0,dmg:0,
    legL:null,legR:null,armL:null,armR:null,head:null,helm:null,torso:null,bootL:null,bootR:null,handL:null,handR:null,rifle:null,
    phase:Math.random()*Math.PI*2, parts:{head:true,armL:true,armR:true,legL:true,legR:true}, civilian:true,friendly:false,female,
    limbs, wander:Math.random()*2, name:null,boss:false,villain:false, fear:0};
  npcs.push(npc);
  // Civilians never receive the soldier GLTF.
  return npc;
}
const civSpots=[
  [250,20],[210,-25],[170,30],[-80,18],[-120,-30],[-200,35],[-280,-28],[-360,26],[-430,-22],[-520,28],[-600,-24],
  [260,-18],[140,35],[-60,-35],[-160,40],[-240,-40],[-340,38]
];
civSpots.forEach((p,i)=>makeCivilianPed(p[0],p[1],{female:i%2===0}));
const coupleSpots=[[ -100,20,-98,20],[ -260,25,-258,25],[ -450,-18,-448,-18],[ 180,18,182,18]];
coupleSpots.forEach(([x1,z1,x2,z2])=>{
  const a=makeCivilianPed(x1,z1,{female:true});
  const b=makeCivilianPed(x2,z2,{female:false});
  b.yaw=a.yaw; b.speed=a.speed; b.wander=a.wander; b.partner=a; a.partner=b;
});

// ------------------------------------------------------------------ build world modules
const A = { THREE, scene, M, facadeBatcher, std, box, cyl, cone, shadow, colliders, windows, wallBanner, banner, lamp, makeCar, npcs, player, msg, makeNPC, hitNPC, spawnBlood, killNPC, spatial:collisionGrid, sound:worldSound, gibs, bullets, vehicles, destructibleBuildings:[],visualBlast:(p,s)=>visualFX?.blast(p,s) };
const cityStart=new Set(scene.children);
buildLandmarks(A);
buildCity(A);
const railDepot=buildRailYard(A);
const shopSystem=createShops(A,{spatial:collisionGrid,player,msg,voice:npcVoice});
const tramSystem=createTrams(A,{spatial:collisionGrid,player,msg,sound:worldSound,vehicles});
const metroSystem=createMetro(A,{spatial:collisionGrid,player,msg,sound:worldSound,onLayer:below=>{player.underground=below;setScope(false);(below?metroSystem.scene:scene).add(camera);player.camMode='first';}});
console.log('U-Bahn stations',metroSystem.stations.map(s=>[s.name,s.surface.x,s.surface.z]));
console.log('V6 exploration',shopSystem.shops.map(s=>[s.name,s.x,s.z]),tramSystem.route);
function batchCityBoxes(){
 const groups=new Map(),unit=new THREE.BoxGeometry(1,1,1),dummy=new THREE.Object3D();
 const thin=new Set(colliders.filter(c=>c.box&&Math.min(c.max.x-c.min.x,c.max.z-c.min.z)<=2.8&&c.max.y-c.min.y>=1.8).map(c=>c.mesh));
 for(const o of scene.children){if(o===sky||o===bloodPool||o===ground||o===river||thin.has(o)||!o.isMesh||o.userData.dynamic||o.geometry?.type!=='BoxGeometry'||o.material.transparent||o.children.length||Array.isArray(o.material))continue;
 if(Math.max(o.geometry.parameters.width,o.geometry.parameters.depth)>100)continue;
 const key=[Math.floor(o.position.x/75),Math.floor(o.position.z/75),o.material.uuid,o.castShadow,o.receiveShadow].join('|');
 if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}
 let count=0;
 for(const list of groups.values()){if(list.length<3)continue;const first=list[0],batch=new THREE.InstancedMesh(unit,first.material,list.length);batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;
 list.forEach((o,i)=>{const p=o.geometry.parameters;dummy.position.copy(o.position);dummy.quaternion.copy(o.quaternion);dummy.scale.set(o.scale.x*p.width,o.scale.y*p.height,o.scale.z*p.depth);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);if(o.userData.destructOwner)o.userData.destructOwner.instances.push({mesh:batch,index:i});scene.remove(o);});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();scene.add(batch);count+=list.length-1;}
 console.log('Static city draw objects reduced',count);
}
batchCityBoxes();
console.log('Facade batches',facadeBatcher.flush());
// Group all immutable standalone scenery (including the older central avenue).
const staticWorld=buildRenderSectors(THREE,scene,scene.children.filter(o=>o!==sky&&o!==ground&&o!==river&&o!==bloodPool));
let renderSectorStats={};
function cullStaticCity(){renderSectorStats=staticWorld.update(camera,scene.fog.far,QUALITY.mode,scopeZoom,sun.castShadow?165:0);}
const questApi = setupBossesAndQuests(A);
const destruction=createDestruction(A);
visualFX=createVisualEffects(THREE,scene,()=>QUALITY.mode,destruction.records);
const railSystem=createRailCannon(A,railDepot,destruction);
const createPeriodCharacter=createCharacterFactory(THREE,document);
function upgradeCharacter(n,index){
 if(n.rig||n.name||n.boss||n.villain||n.friendly)return;
 const old=n.group.children.slice();
 if(n._mixer){n._mixer.stopAllAction();if(n._model)n._mixer.uncacheRoot(n._model);n._mixer=null;n._actions=null;n._model=null;n._modelAttached=false;}
 n.rig=createPeriodCharacter(n,index);initializeDamage(n);
 for(const o of old){if(o.isMesh&&o.geometry?.type==='CircleGeometry')continue;o.visible=false;if(o!==n.rifle)n.group.remove(o);}
 if(!n.civilian&&n.rifle){n.rig.joints.wristR.add(n.rifle);n.rifle.visible=true;n.rifle.position.set(0,-.035,.19);n.rifle.rotation.set(.16,0,0);}
}
npcs.forEach(upgradeCharacter);
for(const s of shopSystem.shops){const keeper=makeCivilianPed(s.x,s.z+s.dir*4.05,{female:s.id==="bakery"||s.id==="apothecary"||s.id==="bookshop"});keeper.shopKeeper=true;keeper.yaw=s.dir>0?0:Math.PI;upgradeCharacter(keeper,npcs.length);s.keeper=keeper;}
const fortifications=buildFortifications(THREE,scene,colliders,(x,z,y)=>{const n=makeNPC(x,z,false);upgradeCharacter(n,npcs.length);n.pos.y=y;n.towerGuard=true;n.speed=0;n.fireRange=40;return n;});
const cityLife=createCityLife(THREE,{npcs,colliders,player,spatial:collisionGrid});
const atmosphere=createAtmosphere(THREE,{scene,sky,skyMat,sun,hemisphere,fill,renderer,player,materials:M,lamps:lampPositions,quality:()=>QUALITY.mode,sound:new WeatherSound(worldSound)});
const weatherSelect=document.getElementById("weatherSel");weatherSelect.value="Auto";weatherSelect.onchange=()=>{atmosphere.select(weatherSelect.value);if(gameStarted)saveGame();};
const timeSelect=document.getElementById("timeSel");timeSelect.value="Cycle";timeSelect.onchange=()=>{if(timeSelect.value!=="Cycle")atmosphere.setTime(Number(timeSelect.value));timeSelect.value="Cycle";if(gameStarted)saveGame();};
function aerialAlert(text,point,radius){
 if(player.pos.distanceTo(point)<radius+120)msg(text,2000);
 for(const n of npcs){if(n.dead||n.airborne)continue;if(Math.hypot(n.pos.x-point.x,n.pos.z-point.z)<radius){n.airAlarm=6;n.dangerPoint=point.clone();if(n.civilian)n.fear=Math.max(n.fear||0,6);else n.cooldown=Math.max(n.cooldown,.6);}}
}
const aerial=createAerialSystem(THREE,scene,{
 player,colliders,spatial:collisionGrid,quality:()=>QUALITY.mode,sound:new AerialSound(worldSound),
 spawnTrooper:origin=>{const n=makeNPC(origin.x,origin.z,false);upgradeCharacter(n,npcs.length);n.pos.copy(origin);n.airborne=true;n.aerialAge=0;return n;},
 landTrooper:n=>{n.airborne=false;n.aerialAge=0;n.cooldown=2;n.rig?.root&& (n.rig.root.visible=true);},
 retireTrooper:n=>{n.group.parent?.remove(n.group);const i=npcs.indexOf(n);if(i>=0)npcs.splice(i,1);},
 impact:pos=>{explode(pos,3.2,24);spawnDecal(new THREE.Vector3(pos.x,.15,pos.z),new THREE.Vector3(0,1,0),{size:.85,color:0x342d24,opacity:.75,life:240});},
 alert:aerialAlert
});



// ------------------------------------------------------------------ pickups
const pickups=[];
function makePickup(x,z,kind){
  const g=new THREE.Group(); g.position.set(x,0.6,z);
  let mesh;
  if(kind==='health'){ mesh=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.5,0.4),std(0xd8d2c2)); const cross1=new THREE.Mesh(new THREE.BoxGeometry(0.35,0.1,0.42),std(0xc03030)); cross1.position.y=0.05; mesh.add(cross1); const cross2=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.35,0.42),std(0xc03030)); cross2.position.y=0.05; mesh.add(cross2); }
  else { mesh=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.25,0.5),std(0x6a6a55)); }
  mesh.castShadow=true; g.add(mesh); scene.add(g);
  pickups.push({kind,pos:g.position,mesh:g,active:true});
}
for(let i=0;i<10;i++) makePickup(-100-i*70, (i%2?20:-20), i%3===0?'health':'ammo');
[['rocket',-350,12],['gatling',-650,-14],['knife',120,22],['crowbar',-420,-26],['pickaxe',-760,18]].forEach(([k,x,z])=>makePickup(x,z,k));
function tryPickups(){
  for(const p of pickups){ if(!p.active) continue; if(p.pos.distanceTo(player.pos)<1.8){
    p.active=false; scene.remove(p.mesh);
    if(p.kind==='health'){ player.hp=Math.min(100,player.hp+35); msg('Health +35'); }
    else if(p.kind==='ammo'){ player.ammo.pistol+=12; player.ammo.rifle+=30; player.ammo.smg+=24; player.ammo.grenade+=1; player.ammo.rocket+=2; player.ammo.gatling+=60;player.ammo.sniper+=8; msg('Ammo picked up'); }
    else { player.weapon=p.kind; if(player.ammo[p.kind]!==undefined) player.ammo[p.kind]+= (p.kind==='rocket'?4:p.kind==='gatling'?120:0); msg('Picked up '+p.kind.toUpperCase()); }
  }}
}

// ------------------------------------------------------------------ update helpers
function updatePlayer(dt){
  if(player.inCar){
    const c=player.inCar;
    if(keys.Space)c.speed*=Math.max(0,1-dt*6);
  const accel = (keys['KeyW']||keys['ArrowUp']? 18:0) + (keys['KeyS']||keys['ArrowDown']? -10:0);
    const steer = (keys['KeyA']||keys['ArrowLeft']? 1:0) + (keys['KeyD']||keys['ArrowRight']? -1:0);
    c.speed += accel*dt;
    c.speed *= (1-1.8*dt);
    c.speed = Math.max(-10, Math.min(26, c.speed));
    if(Math.abs(c.speed)>0.2) c.yaw += steer*dt*(0.8 + Math.abs(c.speed)*0.03) * Math.sign(c.speed);
    c.pos.x += Math.sin(c.yaw)*c.speed*dt*-1?0:0;
    // forward is -Z local; use yaw so forward = (-sin? ) let's define consistently
  }
}
function damageCar(c,pos,dmg){
 if(c.visual?.windows){const near=c.visual.windows.filter(w=>w.visible);if(near.length&&c.hp<90){near[0].visible=false;worldSound.burst(3300,.17,.07,'highpass');}}
 if(c.hp<45)c.tyreDamaged=true;
 if(c.hp<=0)c.speed*=.3;
 spawnDecal(pos,new THREE.Vector3(0,0,1),{size:.07,color:0x24211c,life:8});
}
function carForward(c){ return new THREE.Vector3(-Math.sin(c.yaw),0,-Math.cos(c.yaw)); } // matches camera look style

function updateDriving(dt){
  if(!player.inCar) return;
  const c=player.inCar;
  const isTank = !!c.turret;
  if(keys.Space)c.speed*=Math.max(0,1-dt*6);
  const accel = (keys['KeyW']||keys['ArrowUp']? (isTank?14:18):0) + (keys['KeyS']||keys['ArrowDown']? (isTank?-8:-10):0);
  const steer = (keys['KeyA']||keys['ArrowLeft']? 1:0) + (keys['KeyD']||keys['ArrowRight']? -1:0);
  c.speed += accel*dt*1.6;
  c.speed *= (1-(isTank?1.6:1.2)*dt);
  const maxSpd = isTank ? (c.giant?20:16) : (c.hp<=0?5:c.tyreDamaged?14:42);
  const minSpd = isTank ? (c.giant?-8:-10) : -16;
  c.speed = Math.max(minSpd, Math.min(maxSpd, c.speed));
  if(Math.abs(c.speed)>0.2) c.yaw += steer*dt*(isTank?0.7:(0.9 + Math.abs(c.speed)*0.025)) * Math.sign(c.speed);
  const f=carForward(c);
  c.pos.addScaledVector(f, c.speed*dt);
  // bump riding
  const bump = groundBumpHeight(c.pos.x, c.pos.z);
  c.pos.y += ((bump) - c.pos.y) * Math.min(1, dt*8);
  // tank/building smash
  if(isTank && Math.abs(c.speed)>2){
    for(const col of collisionGrid.near(c.pos.x,c.pos.z,3)){
      if(col.max.y < 1.0) continue;
      const nearX = c.pos.x > col.min.x-3 && c.pos.x < col.max.x+3;
      const nearZ = c.pos.z > col.min.z-3 && c.pos.z < col.max.z+3;
      if(nearX && nearZ && c.pos.y < col.max.y){
        const hp=new THREE.Vector3(Math.max(col.min.x,Math.min(c.pos.x,col.max.x)), Math.max(1.2,Math.min(3.5,c.pos.y+1.5)), Math.max(col.min.z,Math.min(c.pos.z,col.max.z)));
        if(hp.distanceTo(c.pos) < (c.giant?6.5:4.0)){
          addBuildingHole(hp, c.giant?3.8:2.6,col);
          spawnBlood(hp, 4, 1.0);
          msg('Building smashed!');
        }
      }
    }
  }
  resolve(c.pos, isTank?(c.giant?5.0:2.6):2.0, true);
  c.group.position.copy(c.pos);
  c.group.rotation.y = c.yaw;
  player.pos.copy(c.pos).add(new THREE.Vector3(0, isTank?(c.giant?4.2:2.2):1.4, 0));
  if(c.wheels || c.wheelPivots){ for(const w of (c.wheels||c.wheelPivots)){ w.rotation.x += c.speed*dt*0.8; if(!isTank&&w.position.z<0)w.rotation.y += (steer*.25-w.rotation.y)*Math.min(1,dt*8); } }
  if(c.hp < (isTank? (c.giant?500:120) : 40) && Math.random()<0.2){ const sm=new THREE.Mesh(new THREE.SphereGeometry(0.4+Math.random()*0.4,6,5), M.smoke.clone()); sm.position.copy(c.pos).add(new THREE.Vector3(0, isTank?2.5:1.2, 0)); scene.add(sm); gibs.push({mesh:sm, vel:new THREE.Vector3((Math.random()-0.5)*0.5,1+Math.random()*1.2,(Math.random()-0.5)*0.5), spin:new THREE.Vector3(), life:1.2, part:'smoke', grow:1.2}); }

  // run over NPCs
  for(const n of npcs){
    if(n.dead||n.mecha) continue;
    const d = Math.hypot(n.pos.x-c.pos.x, n.pos.z-c.pos.z);
    const rr = isTank?(c.giant?4.8:2.8):2.0;
    if(d < rr && Math.abs(c.speed) > 2.0){
      hitNPC(n, 260, {mode:'blast', origin:c.pos.clone()});
      if(!n.civilian) player.score = (player.score||0)+1;
    }
  }
}

function updateOnFoot(dt){
  if(player.inCar||player.inTram) return;
  const forward = new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));
  const move=new THREE.Vector3();
  if(keys['KeyW']||keys['ArrowUp']) move.add(forward);
  if(keys['KeyS']||keys['ArrowDown']) move.sub(forward);
  if(keys['KeyD']||keys['ArrowRight']) move.add(right);
  if(keys['KeyA']||keys['ArrowLeft']) move.sub(right);
  if(move.lengthSq()>0) move.normalize();
  const sprint = keys['ShiftLeft']||keys['ShiftRight'] ? 7.2 : 4.2;
  if(keys.Space&&player.onGround){player.vel.y=5.2;player.onGround=false;worldSound.burst(700,.17,.13);}
  stepTimer-=dt;if(move.lengthSq()>0&&player.onGround&&stepTimer<=0){worldSound.burst(sprint>5?470:850,.10,.085);stepTimer=sprint>5?.27:.43;}
  player.pos.addScaledVector(move, sprint*dt);
  // small bump step
  const bump = groundBumpHeight(player.pos.x, player.pos.z);
  const floor=bump>0&&bump<.7?bump:0;
  if(!player.onGround){player.vel.y-=9.8*dt;player.pos.y+=player.vel.y*dt;if(player.pos.y<=floor){player.pos.y=floor;player.vel.y=0;player.onGround=true;worldSound.burst(280,.18,.16);}}else player.pos.y+=(floor-player.pos.y)*Math.min(1,dt*10);
  resolve(player.pos, 0.7, true);
  tryPickups();
}

function updateBullets(dt){
 for(let i=bullets.length-1;i>=0;i--){
  const b=bullets[i];b.life-=dt;const start=b.pos.clone();if(b.grenade)b.vel.y-=9.8*dt;const end=start.clone().addScaledVector(b.vel,dt);
  let best=null;const candidate=(t,kind,obj,extra={})=>{if(t!==null&&t>=0&&t<=1&&(!best||t<best.t))best={t,kind,obj,...extra};};
  if(end.y<=.1 && start.y>.1)candidate((start.y-.1)/(start.y-end.y),'ground',null);
  for(const c of collisionGrid.query(start.x,start.z,end.x,end.z)){const v=segmentBox(start,end,c.min,c.max);if(v)candidate(v.t,'wall',c,v);}
  for(const n of npcs){if(n.dead||n.airborne||b.enemy&&(!n.civilian&&!n.friendly))continue;
    if(n.mecha){const hit=n.mecha.segment(start,end);if(hit)candidate(hit.t,'npc',n,{region:hit.region});continue;}
    // broad phase then articulated hit regions, in world coordinates
    const p=n.pos;const broad=segmentBox(start,end,{x:p.x-.65,y:p.y,z:p.z-.65},{x:p.x+.65,y:p.y+2.15,z:p.z+.65});
    if(!broad)continue;
    if(n.rig){
     n.group.updateMatrixWorld(true);
     let found=false;
     for(const [key,r] of Object.entries(n.rig.regions)){if(n.damage?.regions[key]?.severed)continue;
      const center=r.node.localToWorld(r.center.clone()),t=segmentSphere(start,end,center,r.radius);
      if(t!==null){candidate(t,'npc',n,{region:key});found=true;}}
     if(!found){const p=start.clone().lerp(end,broad.t);const key=regionAt(THREE,n,p);if(!n.damage.regions[key]?.severed)candidate(broad.t,'npc',n,{region:key});}
    }else candidate(broad.t,'npc',n);
  }
  for(const tk of tanks){if(tk.dead||tk.occupied||(!b.enemy&&tk===player.inCar))continue;const t=segmentSphere(start,end,tk.pos.clone().add(new THREE.Vector3(0,1.2*(tk.giant?2.2:1),0)),tk.giant?5:2.6);candidate(t,'tank',tk);}
  if(!b.enemy)for(const car of vehicles){if(car.dead||car===player.inCar)continue;const t=segmentSphere(start,end,car.pos.clone().add(new THREE.Vector3(0,.9,0)),1.25);candidate(t,'car',car);}
  if(b.enemy)candidate(segmentSphere(start,end,player.pos.clone().add(new THREE.Vector3(0,1.4,0)),.75),'player',null);
  b.pos.copy(best?start.clone().lerp(end,best.t):end);if(b.mesh)b.mesh.position.copy(b.pos);
  if(best){
   if(b.grenade)explode(b.pos.clone(),7.5,160);
   else if(best.kind==='npc')hitNPC(best.obj,b.dmg,{mode:'shot',origin:b.pos.clone(),region:best.region,direction:b.vel.clone().normalize(),weapon:b.weapon});
   else if(best.kind==='tank'){const tk=best.obj;tk.hp-=b.dmg*.6;if(tk.hp<=0)destroyTank(tk);else msg('Tank armored!');}
   else if(best.kind==='car'){const c=best.obj;c.hp=Math.max(0,c.hp-b.dmg*.45);damageCar(c,b.pos,b.dmg);}
   else if(best.kind==='player'){if(!(player.spawnProtect>0)){const d=player.inCar?b.dmg*.25:b.dmg;player.hp=Math.max(0,player.hp-d);msg('Hit! -'+Math.round(d));if(player.hp<=0)msg('You were killed. Refresh to retry.',5000);}}
   else{const normal=new THREE.Vector3(0,1,0);if(best.kind==='wall'){normal.set(0,0,0);normal[best.axis]=best.sign;}environmentImpact(b.pos,normal);}
  }
  if(best||b.life<=0){if(b.mesh){scene.remove(b.mesh);b.mesh.geometry?.dispose?.();b.mesh.material?.dispose?.();}bullets.splice(i,1);}
 }
}
function animatePeriodSoldier(n,dt,speed){
  if(n.rig){animateCharacter(n,dt,speed,n.pos.distanceTo(player.pos));return;}
  if(n._modelAttached||n.boss||n.villain||!n.legL)return;
  n.phase+=dt*(3+speed*5);const stride=Math.sin(n.phase)*speed*.22;
  n.legL.rotation.x=stride;n.legR.rotation.x=-stride;
  if(n.bootL)n.bootL.position.z=.04+stride*.42;if(n.bootR)n.bootR.position.z=.04-stride*.42;
  if(n.armL)n.armL.rotation.x=-stride*.6;if(n.armR)n.armR.rotation.x=stride*.3;
}
function updateNPCs(frameDt){
  let npcSteps=0;
  for(const n of npcs){
    if(n.dead||n.airborne||n.friendly||n.mecha) continue;
    const range=Math.hypot(n.pos.x-player.pos.x,n.pos.z-player.pos.z);
    const renderRange=scopeZoom?435:QUALITY.mode==='Ultra'?435:QUALITY.mode==='High'?315:QUALITY.mode==='Medium'?225:160;
    n.group.visible=range<renderRange;
    const step=range<100?0:range<220?.10:.25;
    n.simTime=(n.simTime||0)+frameDt;
    if(n.simTime<step)continue;
    const dt=n.simTime;n.simTime=0;npcSteps++;

    n.airAlarm=Math.max(0,(n.airAlarm||0)-dt);
    updateInjury(n,dt);const mobility=injuryMobility(n);
    if(n._mixer && n.pos.distanceTo(player.pos)<100) n._mixer.update(dt);
    // civilian behavior
    if(n.civilian){
      let danger=(n.airAlarm||0)>0;
      for(const b of bullets){if(b.pos.distanceTo(n.pos)<12){danger=true;break;}}
      if(danger){if(!(n.fear>0))npcVoice(n,["Hilfe!","Was ist passiert?"]);n.fear=2.5;}
      n.fear=Math.max(0,(n.fear||0)-dt);
      const routine=n.shopKeeper&&n.fear<=0&&!n.airAlarm?{speed:0,mode:"shop"}:cityLife.civilian(n,dt,atmosphere.hour);
      if(routine.mode!=="flee"&&cityLife.level===0&&n.pos.distanceTo(player.pos)<8&&Math.random()<dt*.06)npcVoice(n,["Guten Morgen!","Guten Tag.","Wie geht es Ihnen?","Schönen Tag noch."]);
      if(Number.isFinite(routine.yaw))n.yaw=routine.yaw;
      const fwd=new THREE.Vector3(-Math.sin(n.yaw),0,-Math.cos(n.yaw));
      n.pos.addScaledVector(fwd,routine.speed*dt*mobility);
      const bump=groundBumpHeight(n.pos.x,n.pos.z); if(!n.towerGuard&&bump<0.7) n.pos.y += ((bump)-n.pos.y)*Math.min(1,dt*8);
      resolve(n.pos,0.5,true);
      n.group.position.copy(n.pos); n.group.rotation.y=n.yaw+Math.PI;
      n.phase+=dt*(n.fear>0?10:5);
      for(const l of n.limbs||[]){const a=Math.sin(n.phase)*l.side*(l.kind==='arm'?-1:1);l.mesh.position.z=l.z+a*(n.fear>0?.17:.09);l.mesh.position.y=l.y+(l.kind==='leg'?Math.max(0,a)*.035:0);if(l.kind==='leg')l.mesh.rotation.x=a*.24;}
      if(n.rig)animateCharacter(n,dt,routine.speed>1?1:routine.speed>0?.55:0,n.pos.distanceTo(player.pos));
      if(n._mixer) setNPCAction(n,routine.speed>1?'run':routine.speed>0?'walk':'idle');
      continue;
    }
    // enemy soldiers / villains
    const toPlayer = player.pos.clone().sub(n.pos); toPlayer.y=0;
    const dist = toPlayer.length();
    if(dist<7&&!n.friendly&&!n.villain&&!n.boss&&!n._greeted){n._greeted=npcVoice(n,["Heil Hitler!","Guten Tag.","Was wollen Sie?"]);}
    const behavior=cityLife.guard(n,dt);
    const alert=behavior.attack;
    if(alert){
      const goal=behavior.target||player.pos;
      const desiredYaw=Math.atan2(n.pos.x-goal.x,n.pos.z-goal.z);
      // smooth turn
      let dy = desiredYaw - n.yaw; dy=((dy+Math.PI)%(Math.PI*2))-Math.PI; if(dy<-Math.PI) dy+=Math.PI*2;
      n.yaw += Math.max(-2.5*dt, Math.min(2.5*dt, dy));
      if(dist>10&&!n.towerGuard){
        const fwd=new THREE.Vector3(-Math.sin(n.yaw),0,-Math.cos(n.yaw));
        n.pos.addScaledVector(fwd, (n.speed||1.2)*dt*mobility);
        const bump=groundBumpHeight(n.pos.x,n.pos.z); if(!n.towerGuard&&bump<0.7) n.pos.y += ((bump)-n.pos.y)*Math.min(1,dt*8);
        if(!n.towerGuard)resolve(n.pos,0.6,true);
        if(n._mixer) setNPCAction(n,'run');
      } else {
        if(n._mixer) setNPCAction(n,'idle');
      }
      n.group.position.copy(n.pos); n.group.rotation.y=n.yaw+Math.PI;
      animatePeriodSoldier(n,dt,dist>10?1:0);
      n.cooldown -= dt;
      if(behavior.canShoot&&canFire(n)&&n.cooldown<=0 && dist < (n.fireRange||35)){
        n.cooldown = n.boss ? 0.18 : (n.elite?0.25:0.6);
        const dir = player.pos.clone().add(new THREE.Vector3(0,1.4,0)).sub(n.pos.clone().add(new THREE.Vector3(0,1.4,0))).normalize();
        dir.x += (Math.random()-0.5)*0.04; dir.y += (Math.random()-0.5)*0.02; dir.z += (Math.random()-0.5)*0.04; dir.normalize();
        {
          const bpos=n.pos.clone().add(new THREE.Vector3(0,1.4,0)).add(dir.clone().multiplyScalar(0.8));
          const tracer=new THREE.Mesh(new THREE.SphereGeometry(0.06,8,6), new THREE.MeshBasicMaterial({color:0xffaa66}));
          tracer.position.copy(bpos); scene.add(tracer);
          bullets.push({pos:bpos, vel:dir.multiplyScalar(55), life:2.0, dmg:(n.dmg||8), grenade:false, enemy:true, mesh:tracer});
        }
        sfxShot();
        if(n.boss && Math.random()<0.2) speak('Für das Reich!','de-DE');
      }
    } else {
      // Destination-based patrol or investigation; no idle wall-walking.
      if(Number.isFinite(behavior.yaw))n.yaw=behavior.yaw;
      const fwd=new THREE.Vector3(-Math.sin(n.yaw),0,-Math.cos(n.yaw));
      if(!n.towerGuard)n.pos.addScaledVector(fwd,(behavior.speed||0)*dt*mobility);
      const bump=groundBumpHeight(n.pos.x,n.pos.z); if(!n.towerGuard&&bump<0.7) n.pos.y += ((bump)-n.pos.y)*Math.min(1,dt*8);
      if(!n.towerGuard)resolve(n.pos,0.6,true);
      n.group.position.copy(n.pos); n.group.rotation.y=n.yaw+Math.PI;
      n.phase+=dt*(n.fear>0?10:5);
      for(const l of n.limbs||[]){const a=Math.sin(n.phase)*l.side*(l.kind==='arm'?-1:1);l.mesh.position.z=l.z+a*(n.fear>0?.17:.09);l.mesh.position.y=l.y+(l.kind==='leg'?Math.max(0,a)*.035:0);if(l.kind==='leg')l.mesh.rotation.x=a*.24;}
      if(n._mixer) setNPCAction(n,behavior.speed?'walk':'idle');
      animatePeriodSoldier(n,dt,behavior.speed>1?.8:behavior.speed?.45:0);
    }
  }
  perf.npcSteps=npcSteps;
}

function updateTanks(dt){
  for(const tk of tanks){
    if(tk.dead) continue;
    if(tk.occupied) continue;
    if(tk.friendlyToPlayer||cityLife.level<3) continue;
    const toP=player.pos.clone().sub(tk.pos); toP.y=0; const dist=toP.length();
    if(dist<220){
      const desired=Math.atan2(-toP.x,-toP.z);
      let dy=desired-tk.yaw; dy=((dy+Math.PI)%(Math.PI*2))-Math.PI; if(dy<-Math.PI) dy+=Math.PI*2;
      tk.yaw += Math.max(-0.5*dt, Math.min(0.5*dt, dy));
      tk.group.rotation.y=tk.yaw;
      if(tk.turret) tk.turret.rotation.y = 0;

      tk.cooldown -= dt;
      tk.gatCooldown = (tk.gatCooldown||0) - dt;
      tk.rocketCooldown = (tk.rocketCooldown||0) - dt;

      // main cannon
      if(tk.cooldown<=0 && dist<170){
        tk.cooldown = tk.giant ? 2.2 + Math.random()*0.8 : 3.5 + Math.random()*1.5;
        const muzzleH = tk.giant?4.0:1.8;
        const dir=player.pos.clone().add(new THREE.Vector3(0,1.2,0)).sub(tk.pos.clone().add(new THREE.Vector3(0,muzzleH,0))).normalize();
        const muzzle=tk.pos.clone().add(new THREE.Vector3(0,muzzleH,0)).add(dir.clone().multiplyScalar(tk.giant?7.5:3.2));
        const tracer=new THREE.Mesh(new THREE.SphereGeometry(tk.giant?0.28:0.16,10,8), new THREE.MeshBasicMaterial({color:0xffcc55}));
        tracer.position.copy(muzzle); scene.add(tracer);
        bullets.push({pos:muzzle, vel:dir.multiplyScalar(tk.giant?55:42), life:4.0, dmg:tk.giant?140:90, grenade:true, enemy:true, mesh:tracer});
        sfxExplosion(); msg(tk.giant?'GIANT TANK fires!' : 'Tank fires!');
      }

      // gatling
      if(tk.giant && tk.gatCooldown<=0 && dist<150){
        tk.gatCooldown = 0.08;
        const dir=player.pos.clone().add(new THREE.Vector3(0,1.2,0)).sub(tk.pos.clone().add(new THREE.Vector3(0,3.2,0))).normalize();
        dir.x += (Math.random()-0.5)*0.06; dir.y += (Math.random()-0.5)*0.03; dir.z += (Math.random()-0.5)*0.06; dir.normalize();
        const muzzle=tk.pos.clone().add(new THREE.Vector3(0,3.2,0)).add(dir.clone().multiplyScalar(5.0));
        const tracer=new THREE.Mesh(new THREE.SphereGeometry(0.08,8,6), new THREE.MeshBasicMaterial({color:0xfff0a0}));
        tracer.position.copy(muzzle); scene.add(tracer);
        bullets.push({pos:muzzle, vel:dir.multiplyScalar(125), life:1.6, dmg:14, grenade:false, enemy:true, mesh:tracer});
        if(Math.random()<0.3) sfxShot();
      }

      // rockets
      if(tk.giant && tk.rocketCooldown<=0 && dist<190){
        tk.rocketCooldown = 2.8;
        for(let i=0;i<3;i++){
          const dir=player.pos.clone().add(new THREE.Vector3(0,1.0,0)).sub(tk.pos.clone().add(new THREE.Vector3(0,3.6,0))).normalize();
          dir.x += (Math.random()-0.5)*0.14; dir.y += (Math.random()-0.5)*0.05; dir.z += (Math.random()-0.5)*0.14; dir.normalize();
          const muzzle=tk.pos.clone().add(new THREE.Vector3(0,3.6,0)).add(dir.clone().multiplyScalar(5.0));
          const tracer=new THREE.Mesh(new THREE.SphereGeometry(0.14,10,8), new THREE.MeshBasicMaterial({color:0xff8844}));
          tracer.position.copy(muzzle); scene.add(tracer);
          bullets.push({pos:muzzle, vel:dir.multiplyScalar(34), life:4.5, dmg:95, grenade:true, enemy:true, mesh:tracer});
        }
        sfxExplosion(); msg('Giant tank launches rockets!');
      }
    }
  }
}

function updateGibs(dt){
  for(let i=gibs.length-1;i>=0;i--){
    const g=gibs[i];
    g.life -= dt;
    if(g.part==="corpse"){g.fall=Math.min(1,g.fall+dt*2.5);g.mesh.rotation.z=-Math.PI/2*Math.sin(g.fall*Math.PI/2);if(g.life<=0){scene.remove(g.mesh);gibs.splice(i,1);}continue;}
    if(g.vel){
      g.vel.y -= 9.8*dt*0.6;
      g.mesh.position.addScaledVector(g.vel, dt);
      if(g.mesh.position.y < 0.05){ g.mesh.position.y=0.05; g.vel.y *= -0.25; g.vel.x*=0.7; g.vel.z*=0.7; if(g.settle && Math.abs(g.vel.y)<0.4) { g.vel.set(0,0,0); g.spin?.set(0,0,0); } }
    }
    if(g.spin){ g.mesh.rotation.x += g.spin.x*dt; g.mesh.rotation.y += g.spin.y*dt; g.mesh.rotation.z += g.spin.z*dt; }
    if(g.grow){ g.mesh.scale.multiplyScalar(1 + g.grow*dt); if(g.mesh.material.opacity!==undefined) g.mesh.material.opacity = Math.max(0, g.mesh.material.opacity - dt*2.5); }
    if(g.part==='smoke' && g.mesh.material.opacity!==undefined){ g.mesh.material.opacity = Math.max(0, g.mesh.material.opacity - dt*0.25); g.mesh.scale.multiplyScalar(1+dt*0.3); }
    if(g.life<=0){ scene.remove(g.mesh); if(g.part!=='detached'&&g.part!=='corpse')g.mesh.geometry?.dispose?.(); if(g.part==='splat'||g.part==='blood'||g.part==='smoke')g.mesh.material?.dispose?.(); gibs.splice(i,1); }
  }
}

// ------------------------------------------------------------------ HUD / minimap
const hud=document.getElementById('hud');
const mini=document.getElementById('minimap');
const mctx=mini.getContext('2d');
function drawHUD(){
  const w=player.weapon;
  const st=weaponStats(); const ammo = (!st.ammo)?'∞':(st.ammo==='grenade'?player.ammo.grenade:`${player.mag[st.ammo]??0}/${player.ammo[st.ammo]??0}`);
  const alive = npcs.filter(n=>!n.dead && !n.civilian).length;
  const hour=atmosphere.hour;const timeLabel=String(Math.floor(hour)).padStart(2,"0")+":"+String(Math.floor((hour%1)*60)).padStart(2,"0");
  const alertLabel=["Quiet","Suspicious","Alert","Pursuit","High alert","Lockdown"][cityLife.level];
  const contextual=railSystem.hint()||metroSystem.hint()||tramSystem.hint()||shopSystem.hint();
  document.getElementById("exploreHint").textContent=contextual;
  const questLine = metroSystem.active?'<b>U-Bahn:</b> Explore the platform, take the train or use an exit.':(window.__dbg?.questApi?.hudHTML?.() || '<b>Mission:</b> Find Oskar Schindler and save the Jews he is hiding.');
  hud.innerHTML = `<b>HP</b> ${Math.max(0,Math.round(player.hp))} &nbsp; <b>Weapon</b> ${w.toUpperCase()} &nbsp; <b>Ammo</b> ${ammo} &nbsp; <b>Kills</b> ${player.kills||0} &nbsp; <b>Enemies</b> ${alive} &nbsp; <b>Q</b> ${QUALITY.mode} · ${fps||'–'} FPS<br>`+
    `<span style="opacity:.95">${questLine}${railSystem.hud()}</span><br><b>${timeLabel}</b> ·  ${metroSystem.active?'Underground':atmosphere.weather} · <b>Alert</b> ${alertLabel} (${cityLife.level}/5)<br>`+
    `<span class="desktopHint" style="opacity:.8">WASD move · Mouse shoot · E enter/exit tank/car · F/Enter melee · R reload · 1 Hands 2 Knife 3 Crowbar 4 Pickaxe 5 Pistol 6 Rifle 7 Rocket 8 Gatling · 9 Sniper · Z/Right-click zoom · M music · Esc menu</span>`;
}
function drawMinimap(){
  mctx.clearRect(0,0,220,220);
  mctx.fillStyle='rgba(30,35,28,0.9)'; mctx.fillRect(0,0,220,220);
  mctx.strokeStyle='rgba(200,190,160,0.5)'; mctx.strokeRect(0,0,220,220);
  const cx=110, cy=110, scale=0.18;
  function px(x,z){ return [cx + (x - player.pos.x)*scale, cy + (z - player.pos.z)*scale]; }
  if(metroSystem.active){
    mctx.strokeStyle='#648ca7';mctx.lineWidth=6;mctx.beginPath();const a=px(metroSystem.stations[0].x,0),b=px(metroSystem.stations.at(-1).x,0);mctx.moveTo(...a);mctx.lineTo(...b);mctx.stroke();
    for(const s of metroSystem.stations){const [x,y]=px(s.x,0);mctx.fillStyle='#b8d8ee';mctx.fillRect(x-4,y-4,8,8);}
    for(const t of metroSystem.trains){const [x,y]=px(t.x,t.z);mctx.fillStyle='#f3bb55';mctx.fillRect(x-3,y-3,6,6);}
    const [x,y]=px(player.pos.x,player.pos.z);mctx.fillStyle='#7f7';mctx.beginPath();mctx.arc(x,y,4,0,Math.PI*2);mctx.fill();return;
  }
  for(const s of metroSystem.stations){const [x,y]=px(s.surface.x,s.surface.z);mctx.fillStyle='#5fabe9';mctx.fillRect(x-4,y-4,8,8);}
  // road
  mctx.strokeStyle='#777'; mctx.lineWidth=6; mctx.beginPath(); let [x1,y1]=px(-950,0), [x2,y2]=px(600,0); mctx.moveTo(x1,y1); mctx.lineTo(x2,y2); mctx.stroke();
  // Transit and enterable businesses
  for(const t of tramSystem.trams){const [x,y]=px(t.x,t.z);mctx.fillStyle='#fa9854';mctx.fillRect(x-3,y-2,6,4);}
  for(const shop of shopSystem.shops){const [x,y]=px(shop.x,shop.z);mctx.fillStyle='#63d7cf';mctx.fillRect(x-3,y-3,6,6);}
  // tanks
  for(const t of tanks){ if(t.dead) continue; const [x,y]=px(t.pos.x,t.pos.z); mctx.fillStyle='#f80'; mctx.fillRect(x-3,y-3,6,6); }
  // npcs
  for(const n of npcs){ if(n.dead) continue; const [x,y]=px(n.pos.x,n.pos.z); mctx.fillStyle=n.civilian?'#7ad':(n.villain?'#f44':'#ff9'); mctx.fillRect(x-2,y-2,4,4); }
  // player
  const [pxp,pyp]=px(player.pos.x,player.pos.z);
  mctx.fillStyle='#7f7'; mctx.beginPath(); mctx.arc(pxp,pyp,4,0,Math.PI*2); mctx.fill();
  mctx.strokeStyle='#7f7'; mctx.beginPath(); mctx.moveTo(pxp,pyp); mctx.lineTo(pxp-Math.sin(player.yaw)*12,pyp-Math.cos(player.yaw)*12); mctx.stroke();
  questApi?.drawMinimap?.(mctx,x=>px(x,player.pos.z)[0],z=>px(player.pos.x,z)[1]);
  railSystem.drawMap(mctx,px);
}

// ------------------------------------------------------------------ wind debris (budgeted)
const debris=[];
function spawnDebris(){
  if(debris.length>40) return;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(0.35+Math.random()*0.3,0.25+Math.random()*0.25), new THREE.MeshStandardMaterial({color:Math.random()<0.5?0xd8d2c2:0x8a7a6a,side:THREE.DoubleSide,roughness:1,transparent:true,opacity:0.8}));
  m.position.set(player.pos.x+(Math.random()-0.5)*60, 0.2+Math.random()*2.5, player.pos.z+(Math.random()-0.5)*60);
  m.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI);
  scene.add(m);
  debris.push({m, vel:new THREE.Vector3(1.5+Math.random()*1.5, 0.2+Math.random()*0.4, (Math.random()-0.5)*0.8), rot:new THREE.Vector3((Math.random()-0.5)*2,(Math.random()-0.5)*2,(Math.random()-0.5)*2), life:8+Math.random()*6});
}
function updateDebris(dt){
  if(Math.random()<0.2) spawnDebris();
  for(let i=debris.length-1;i>=0;i--){
    const d=debris[i]; d.life-=dt;
    d.m.position.addScaledVector(d.vel, dt);
    d.m.rotation.x += d.rot.x*dt; d.m.rotation.y += d.rot.y*dt;
    if(d.m.position.y<0.05){ d.m.position.y=0.05; d.vel.y*=-0.2; }
    if(d.life<=0 || d.m.position.distanceTo(player.pos)>90){ scene.remove(d.m); debris.splice(i,1); }
  }
}

// ------------------------------------------------------------------ main loop
let last=performance.now()/1000;
const TARGET_FPS = mobile ? 30 : 60;
const FRAME_MIN = 1/TARGET_FPS;
// ------------------------------------------------------------------ hand / weapon animation
const fpPose={x:0,y:0,z:0,rx:0,ry:0,rz:0,nx:0,ny:0,nz:0,fx:0,fy:0,fz:0,swing:0};
function updateFPAnim(dt, t, moving){
  fpAnim.bob += dt*(moving?8.5:0);
  const walkBob = moving ? Math.sin(fpAnim.bob)*0.012 : 0;
  const dur=fpAnim.dur||0;
  const p = dur>0 ? Math.min(1, fpAnim.t/dur) : 1;
  if(fpAnim.t < dur) fpAnim.t += dt;
  const type=fpAnim.type;
  let x=0,y=0,z=0,rx=0,ry=0,rz=0,nx=0,ny=0,nz=0,fx=0,fy=0,fz=0;
  if(type==='swing' && p<1){
    ry = animCurve(p,[[0,0],[0.22,-0.50],[0.50,0.85],[0.78,0.22],[1,0]]);
    rz = animCurve(p,[[0,0],[0.22,0.28],[0.50,-0.42],[1,0]]);
    rx = animCurve(p,[[0,0],[0.22,-0.22],[0.50,0.32],[1,0]]);
    x  = animCurve(p,[[0,0],[0.22,-0.09],[0.50,0.14],[1,0]]);
    z  = animCurve(p,[[0,0],[0.22,0.10],[0.50,-0.30],[1,0]]);
    nx = animCurve(p,[[0,0],[0.22,-0.04],[0.50,0.06],[1,0]]);
    nz = animCurve(p,[[0,0],[0.22,0.04],[0.50,-0.10],[1,0]]);
    fx=-nx*0.6; fz=nz*0.5;
  } else if(type==='overhead' && p<1){
    rx = animCurve(p,[[0,0],[0.28,-0.90],[0.52,0.78],[0.80,0.18],[1,0]]);
    y  = animCurve(p,[[0,0],[0.28,0.16],[0.52,-0.20],[1,0]]);
    z  = animCurve(p,[[0,0],[0.28,0.12],[0.52,-0.24],[1,0]]);
    nz = animCurve(p,[[0,0],[0.52,-0.12],[1,0]]);
  } else if(type==='stab' && p<1){
    z  = animCurve(p,[[0,0],[0.25,0.14],[0.48,-0.40],[1,0]]);
    rx = animCurve(p,[[0,0],[0.25,-0.14],[0.48,0.20],[1,0]]);
    ry = animCurve(p,[[0,0],[0.25,-0.12],[0.48,0.14],[1,0]]);
    nz = z*0.4;
  } else if(type==='punch' && p<1){
    const s=fpAnim.punchSide;
    ry = animCurve(p,[[0,0],[0.25,-s*0.35],[0.52,s*0.55],[1,0]]);
    rz = animCurve(p,[[0,0],[0.25,s*0.12],[0.52,-s*0.22],[1,0]]);
    z  = animCurve(p,[[0,0],[0.25,0.08],[0.52,-0.34],[1,0]]);
    if(s>0){ nx=-0.10; nz=animCurve(p,[[0,0],[0.52,-0.24],[1,0]]); }
    else { fx=0.10; fz=animCurve(p,[[0,0],[0.52,-0.24],[1,0]]); }
  } else if(type==='reload' && p<1){
    const bell=Math.sin(p*Math.PI);
    rx=bell*0.55; rz=bell*0.32; y=-bell*0.18; z=bell*0.05; ny=-bell*0.14; nz=bell*0.10;
  } else if(type==='throw' && p<1){
    rx=animCurve(p,[[0,0],[0.35,-0.75],[0.70,0.55],[1,0]]);
    y =animCurve(p,[[0,0],[0.35,0.10],[0.70,-0.12],[1,0]]);
    nz=animCurve(p,[[0,0],[0.35,0.08],[0.70,-0.28],[1,0]]);
  } else if(type==='rocket' && p<1){
    z=animCurve(p,[[0,0],[0.20,0.14],[1,0]]);
    rx=animCurve(p,[[0,0],[0.20,0.24],[1,0]]);
    y =animCurve(p,[[0,0],[0.20,0.06],[1,0]]);
  } else if(type==='recoil' && p<1){
    const k=1-p;
    z=k*0.07; rx=k*0.16; ry=k*(Math.random()-0.5)*0.015; nz=k*0.03; fz=k*0.05;
  }
  fpRecoil=Math.max(0, fpRecoil - dt*0.45);
  Object.assign(fpPose,{
    x:Math.sin(t*1.7)*0.004 + fpRecoil*0.05 + x,
    y:Math.sin(t*2.3)*0.004 + walkBob + fpRecoil*0.16 + y,
    z:fpRecoil*0.35 + z, rx:fpRecoil*1.1 + rx, ry, rz,
    nx,ny,nz,fx,fy,fz,
    swing:['swing','overhead','stab','punch','throw'].includes(type) && p<1 ? 1 : 0
  });
}
function applyFPAnim(){
  const g=fp.children[0]; if(!g) return;
  const br=g.userData.baseRot;
  g.position.set(fpPose.x,fpPose.y,fpPose.z);
  g.rotation.set((br?br.x:0)+fpPose.rx,(br?br.y:0)+fpPose.ry,(br?br.z:0)+fpPose.rz);
  for(const h of (g.userData.hands||[])){
    const bp=h.userData.basePos, near=h.userData.side>0;
    h.position.set(bp.x+(near?fpPose.nx:fpPose.fx),bp.y+(near?fpPose.ny:fpPose.fy),bp.z+(near?fpPose.nz:fpPose.fz));
  }
}
function applyAvatarAnim(moving){
  const stride = moving ? Math.sin(fpAnim.bob)*0.42 : 0;
  pLegL.rotation.x=stride; pLegR.rotation.x=-stride;
  pArmR.rotation.set(-fpPose.swing*0.75 + fpPose.rx*0.4, fpPose.ry*0.6, fpPose.rz*0.6);
  pArmL.rotation.set(fpPose.swing?-0.35:0, -fpPose.ry*0.35, 0);
  pWeapon.position.set(0.20+fpPose.x*1.2, 1.18+fpPose.y*1.6, 0.48+fpPose.z*1.0);
  pWeapon.rotation.set(fpPose.rx,fpPose.ry,fpPose.rz);
}

const perf={npcSteps:0,frameMs:0,updateMs:0,renderMs:0};
let lastPerf=0,lastHud=0,lastShadow=0,lastMenuRender=0,fps=0,fpsFrames=0,fpsTime=0,menuFrameDone=false,lastQuality='';
const input=installControls({keys,look,action,isPaused:()=>menuOpen,setPaused:p=>p?showMenu():hideMenu(),isTouch:mobile,fire:on=>{controllerFire=on;mouseDown=on;if(on&&!menuOpen){ensureAudio();shoot();}}});
function animate(){
  requestAnimationFrame(animate);
  const now=performance.now()/1000;
  const elapsed=now-last;const raw = Math.min(0.1, elapsed);
  if(raw < FRAME_MIN*0.75) return; // cap to ~60fps
  last=now;
  const dt=raw;const frameStart=performance.now();perf.frameMs=elapsed*1000;
  fpsFrames++;fpsTime+=elapsed;if(fpsTime>=1){fps=Math.round(fpsFrames/fpsTime);fpsFrames=0;fpsTime=0;}
  input.poll(dt);
  const moving = !menuOpen && !player.inCar && (keys.KeyW||keys.KeyS||keys.KeyA||keys.KeyD);
  updateFPAnim(menuOpen?0:dt, now, moving);
  if(!menuOpen&&!document.hidden&&metroSystem.active){
    atmosphere.tick(dt,false,true);metroSystem.move(dt,keys);metroSystem.tick(dt);
  }else if(!menuOpen&&!document.hidden){
    atmosphere.tick(dt,false,!!shopSystem.inside()||!!player.inTram);
    cityLife.tick(dt,bullets);
    if(player.hp>0){
      player.spawnProtect=Math.max(0,(player.spawnProtect||0)-dt);
      if(player.weapon!==lastWeapon){ buildFPWeapon(); lastWeapon=player.weapon; }
      if(player.reloading>0){ player.reloading-=dt; if(player.reloading<=0){ const a=player.reloadAmmo; const cap=magCap(a); const need=cap-player.mag[a]; const take=Math.min(need,player.ammo[a]); player.mag[a]+=take; player.ammo[a]-=take; msg('Reloaded'); } }
      player.cooldown=Math.max(0,player.cooldown-dt);
      if(player.inCar && player.inCar.giant) player.inCar.cannonCd=Math.max(0,(player.inCar.cannonCd||0)-dt);
      if(mouseDown && (pointerLocked || mobile || controllerFire)) shoot();
      if(!questApi.robo.intro&&!railSystem.occupied){updateDriving(dt);updateOnFoot(dt);}
      const body=player.inCar?.pos||player.pos;questApi.robo.collide(body,player.inCar?2:.7);railSystem.collide(body,player.inCar?2:.7);if(player.inCar){player.inCar.group.position.copy(body);player.pos.x=body.x;player.pos.z=body.z;}
      tramSystem.tick(dt);shopSystem.tick();
      updateBullets(dt);
      updateNPCs(dt);
      updateTanks(dt);
      updateGibs(dt); updateDecals(dt); updateBlood(dt);
      if(questApi && questApi.update) questApi.update(dt);
    }
  }

  if(!menuOpen&&!document.hidden)railSystem.tick(dt,keys);
  // camera
  if(player.inCar){
    const c=player.inCar;
    const back=carForward(c).clone().multiplyScalar(-(c.giant?14:9));
    camera.position.copy(c.pos).add(back).add(new THREE.Vector3(0,c.giant?8.5:5.2,0));
    const look=c.pos.clone().add(carForward(c).clone().multiplyScalar(12)).add(new THREE.Vector3(0,1.5,0));
    camera.lookAt(look);
    fp.visible=false;
    if(playerAvatar) playerAvatar.visible=false;
  } else if(player.camMode==='third'){
    const behind = new THREE.Vector3(Math.sin(player.yaw)*5.5, 0, Math.cos(player.yaw)*5.5);
    camera.position.copy(player.pos).add(behind).add(new THREE.Vector3(0,3.2,0));
    const look = player.pos.clone().add(new THREE.Vector3(-Math.sin(player.yaw)*8,1.4,-Math.cos(player.yaw)*8));
    camera.lookAt(look);
    fp.visible=false;
    if(playerAvatar){ playerAvatar.visible=true; playerAvatar.position.copy(player.pos); playerAvatar.rotation.y=player.yaw+Math.PI; applyAvatarAnim(moving); }
  } else {
    camera.position.set(player.pos.x, player.pos.y+1.7, player.pos.z);
    camera.rotation.order='YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
    fp.visible=true;
    fp.position.set(0,0,0);
    fp.rotation.set(0,0,0);
    applyFPAnim();
    if(playerAvatar) playerAvatar.visible=false;
  }

  if(!menuOpen&&railSystem.cameraOverride(camera)){fp.visible=false;if(playerAvatar)playerAvatar.visible=false;}
  else if(!menuOpen&&!metroSystem.active&&questApi.robo.cameraOverride(camera)){fp.visible=false;if(playerAvatar)playerAvatar.visible=false;}
  if(!metroSystem.active)updateLabels();
  if(now-lastHud>.125){drawHUD();drawMinimap();lastHud=now;const select=document.getElementById('mobileWeapon');select.value=String(['hands','knife','crowbar','pickaxe','pistol','rifle','rocket','gatling','sniper'].indexOf(player.weapon)+1);}
  aerial.tick(dt,menuOpen||document.hidden||player.hp<=0||metroSystem.active);
  if(menuOpen||document.hidden)atmosphere.tick(0,true);
  if(scopeZoom&&(player.weapon!=='sniper'||player.inCar||player.inTram||metroSystem.active||menuOpen||player.hp<=0))setScope(false);
  if(scopeZoom||player.inTram||metroSystem.active||railSystem.occupied)fp.visible=false;
  playlist.tick(dt);worldSound.motor(player.inCar?.speed||0,!!player.inCar&&!menuOpen);
  perf.updateMs=performance.now()-frameStart;
  if(document.hidden)return;
  if(menuOpen&&menuFrameDone&&lastQuality===QUALITY.mode)return;
  menuFrameDone=menuOpen;lastQuality=QUALITY.mode;lastMenuRender=now;
  if(!metroSystem.active)cullStaticCity();
  if(!metroSystem.active&&sun.castShadow&&now-lastShadow>(QUALITY.mode==='Ultra'?.09:QUALITY.mode==='High'?.20:.32)){renderer.shadowMap.needsUpdate=true;lastShadow=now;}
  if(!menuOpen)visualFX.tick(dt,player.pos,metroSystem.active||!!shopSystem.inside());
  const renderStart=performance.now();cinematic.render(metroSystem.active?metroSystem.scene:scene,camera,QUALITY.mode,postFX.enabled,now);perf.renderMs=performance.now()-renderStart;
  if(now-lastPerf>.5){lastPerf=now;const info=renderer.info?.render;const grid=collisionGrid.stats();document.getElementById("perfStats").textContent= "FPS "+(fps||"–")+" · CPU update "+perf.updateMs.toFixed(1)+" ms · render submit "+perf.renderMs.toFixed(1)+" ms\nDraw calls "+(info?.calls??"–")+" · triangles "+(info?.triangles??"–")+" · visible city "+renderSectorStats.visibleSectors+"/"+renderSectorStats.sectors+" sectors\nNPC steps "+perf.npcSteps+"/"+npcs.length+" · collision candidates "+grid.candidates+"/"+grid.baseline;}
}
// Start after checkpoint and debug API initialization.

// resize
addEventListener('resize',()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); });

// precompile shaders to reduce first-frame stutter
if(!mobile)try{ renderer.compile(scene, camera); }catch(e){ console.warn('shader compile warmup failed', e); }

// checkpoint/save
function saveGame(){
  const savePos=railSystem.occupied?railSystem.safeExit():metroSystem.active?metroSystem.clearSurface(metroSystem.nearest()):player.inTram?(tramSystem.safeExit(player.inTram)||player.pos):player.pos;
  try{ localStorage.setItem('berlin1941_save', JSON.stringify({x:savePos.x,z:savePos.z,hp:player.hp,kills:player.kills,weapon:player.weapon,ammo:player.ammo,mag:player.mag,yaw:player.yaw,pitch:player.pitch,camMode:player.camMode,score:player.score,mission:questApi.snapshot?.(),atmosphere:atmosphere.snapshot(),cityLife:cityLife.snapshot(),shops:shopSystem.snapshot(),metro:metroSystem.snapshot(),rail:railSystem.snapshot(),destruction:destruction.snapshot()})); }catch(e){}
}
function loadGame(){
  try{ const s=JSON.parse(localStorage.getItem('berlin1941_save')||'null'); if(!s) return false; if(!Number.isFinite(s.x)||!Number.isFinite(s.z))return false; player.inTram=null;player.pos.x=s.x; player.pos.z=s.z;player.pos.y=0; player.hp=Number.isFinite(s.hp)?Math.max(1,s.hp):100; player.kills=s.kills||0; player.weapon=['hands','knife','crowbar','pickaxe','pistol','rifle','rocket','gatling','sniper'].includes(s.weapon)?s.weapon:'rifle'; if(Number.isFinite(s.yaw))player.yaw=s.yaw;if(Number.isFinite(s.pitch))player.pitch=s.pitch;if(s.camMode==='third')player.camMode='third'; Object.assign(player.ammo,s.ammo||{}); Object.assign(player.mag,s.mag||{});player.score=Number(s.score)||0;questApi.restore?.(s.mission);atmosphere.restore(s.atmosphere);cityLife.restore(s.cityLife);shopSystem.restore(s.shops);metroSystem.restore(s.metro);railSystem.restore(s.rail);destruction.restore(s.destruction);weatherSelect.value=atmosphere.mode;msg('Checkpoint loaded'); return true; }catch(e){ return false; }
}
setInterval(()=>{ if(!menuOpen && gameStarted) saveGame(); }, 10000);
addEventListener('pagehide',()=>{if(gameStarted)saveGame();});
addEventListener('blur',()=>{if(gameStarted){saveGame();showMenu();}});
addEventListener('keydown',e=>{ if(e.code==='F9'){ saveGame(); msg('Saved'); } if(e.code==='F10'){ loadGame(); } });

// initial menu state + checkpoint
document.getElementById('qualitySel').value=QUALITY.mode;
try{ if(!localStorage.getItem('berlin1941_save')) document.getElementById('btnRestart').style.display='none'; }catch(e){}
if(!loadGame()) msg('Your GIANT TANK is next to you (press E). Weapons: 1-9. Gold G on minimap: railway cannon. Find Schindler, save the Jews.', 5000);
window.__dbg={scene,camera,player,npcs,tanks,vehicles,breaches,colliders,pickups,questApi,fpAnim,fpPose,shoot,melee,reload,showMenu,hideMenu,keys,action,renderer,saveGame,loadGame,hitNPC,addBuildingHole,box,updateBullets,bullets,aerial,fortifications,setScope,weaponStats,atmosphere,cityLife,updateNPCs,collisionGrid,staticWorld,perf,shopSystem,tramSystem,metroSystem,railSystem,destruction,resolve,visualFX,visualMaterials,quality:QUALITY};
document.getElementById('bootStatus').textContent=''; document.getElementById('btnResume').disabled=false;
if('serviceWorker' in navigator && location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(console.warn);
shopSystem.tick();atmosphere.tick(0,false,!!shopSystem.inside()||metroSystem.active);if(metroSystem.active)metroSystem.tick(0);
animate();
console.log('Berlin 1941 loaded', {npcs:npcs.length,tanks:tanks.length,vehicles:vehicles.length});
