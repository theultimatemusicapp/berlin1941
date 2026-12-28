// Original local texture synthesis and cinematic presentation, entirely visual.
export function upgradeMaterials(T,M,tex,renderer){
 let seed=6121941;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const maxAniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const size=512;
 function canvas(){const c=document.createElement('canvas');c.width=c.height=size;return c;}
 function rgb(c,n){return 'rgb('+c.map(x=>Math.max(0,Math.min(255,Math.round(x+n)))).join(',')+')';}
 function texture(c,repeatX,repeatY,color){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=maxAniso;return t;}
 function surface(kind,scaleX,scaleY){
  const a=canvas(),h=canvas(),r=canvas(),x=a.getContext('2d'),y=h.getContext('2d'),z=r.getContext('2d');
  const palettes={cobble:[116,115,107],brick:[139,86,65],plaster:[177,170,151],road:[77,78,75],wood:[138,104,72],metal:[146,149,143],roof:[123,87,66],grass:[91,102,70],cloth:[190,184,170]};
  const base=palettes[kind];x.fillStyle=rgb(base,-25);x.fillRect(0,0,size,size);y.fillStyle='#3d3d3d';y.fillRect(0,0,size,size);z.fillStyle='#c0c0c0';z.fillRect(0,0,size,size);
  const masonry=['cobble','brick','roof'].includes(kind);
  if(masonry){
   const w=kind==='cobble'?64:kind==='brick'?128:64, ht=kind==='brick'?64:kind==='roof'?64:64;
   for(let row=0;row<size/ht;row++)for(let col=-1;col<size/w;col++){
    const px=col*w+(row%2)*w/2,py=row*ht;
    const variation=(rnd()-.5)*42,indent=kind==='cobble'?4:3;
    const points=[[px+indent+4,py+indent],[px+w-indent-5,py+indent+1],[px+w-indent,py+indent+6],[px+w-indent-1,py+ht-indent-4],[px+w-indent-5,py+ht-indent],[px+indent+5,py+ht-indent-1],[px+indent,py+ht-indent-5],[px+indent,py+indent+6]];
    function shape(ctx){ctx.beginPath();points.forEach(([u,v],i)=>i?ctx.lineTo(u,v):ctx.moveTo(u,v));ctx.closePath();}
    const g=x.createLinearGradient(px,py,px+w,py+ht);g.addColorStop(0,rgb(base,variation+24));g.addColorStop(.48,rgb(base,variation));g.addColorStop(1,rgb(base,variation-19));x.fillStyle=g;shape(x);x.fill();
    const hg=y.createLinearGradient(px,py,px+w,py+ht);hg.addColorStop(0,'#aaaaaa');hg.addColorStop(.45,'#dfdfdf');hg.addColorStop(1,'#939393');y.fillStyle=hg;shape(y);y.fill();
    z.fillStyle=rgb([185,185,185],variation);shape(z);z.fill();
    x.strokeStyle='rgba(40,31,26,.35)';x.lineWidth=1.5;shape(x);x.stroke();
   }
  }else{
   x.fillStyle=rgb(base,0);x.fillRect(0,0,size,size);y.fillStyle='#9c9c9c';y.fillRect(0,0,size,size);
   if(kind==='wood'){for(let i=0;i<15;i++){let px=i*size/15;x.fillStyle=rgb(base,(rnd()-.5)*32);x.fillRect(px+1,0,size/15-1,size);y.fillStyle='#444';y.fillRect(px,0,1.5,size);}}
   for(let i=0;i<(kind==='wood'?750:160);i++){
    const px=rnd()*size,py=rnd()*size,rad=4+rnd()*48;const g=x.createRadialGradient(px,py,0,px,py,rad);
    g.addColorStop(0,rnd()<.6?'rgba(36,30,20,.13)':'rgba(235,228,205,.12)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px-rad,py-rad,rad*2,rad*2);
    if(kind==='wood'||kind==='metal'){x.strokeStyle=kind==='wood'?'rgba(54,32,19,.19)':'rgba(245,240,230,.16)';x.beginPath();x.moveTo(px,py);x.lineTo(px+(rnd()-.5)*3,py+10+rnd()*85);x.stroke();}
   }
  }
  for(let i=0;i<17000;i++){const px=rnd()*size,py=rnd()*size,sz=.4+rnd()*2.2;const c=rnd()<.48?0:255;x.fillStyle='rgba('+c+','+c+','+c+','+(.025+rnd()*.17)+')';x.fillRect(px,py,sz,sz);y.fillStyle='rgba('+c+','+c+','+c+',.10)';y.fillRect(px,py,sz,sz);}
  for(let i=0;i<180;i++){const px=rnd()*size,py=rnd()*size,rr=2+rnd()*13;const g=z.createRadialGradient(px,py,0,px,py,rr);g.addColorStop(0,'rgba(55,55,55,.42)');g.addColorStop(1,'rgba(55,55,55,0)');z.fillStyle=g;z.fillRect(px-rr,py-rr,rr*2,rr*2);}
  // Derive tangent-space normals from periodic height samples when running in a real canvas.
  let normal=null;
  if(renderer.isWebGLRenderer){const height=y.getImageData(0,0,size,size).data,n=canvas(),nc=n.getContext('2d'),im=nc.createImageData(size,size),d=im.data;const at=(u,v)=>height[4*((v+size)%size*size+(u+size)%size)]/255;
   for(let v=0;v<size;v++)for(let u=0;u<size;u++){const dx=(at(u-1,v)-at(u+1,v))*2.8,dy=(at(u,v+1)-at(u,v-1))*2.8,l=Math.hypot(dx,dy,1),i=(v*size+u)*4;d[i]=128+127*dx/l;d[i+1]=128+127*dy/l;d[i+2]=128+127/l;d[i+3]=255;}nc.putImageData(im,0,0);normal=texture(n,scaleX,scaleY,false);}
  return {map:texture(a,scaleX,scaleY,true),normalMap:normal,roughnessMap:texture(r,scaleX,scaleY,false),normalScale:new T.Vector2(.82,.82),bumpMap:normal?null:texture(h,scaleX,scaleY,false),bumpScale:.04};
 }
 const surfaces={};
 function apply(names,kind,x,y,props={}){const set=surface(kind,x,y);surfaces[kind]=set;for(const name of names)Object.assign(M[name],set,props,{needsUpdate:true});return set;}
 apply(['cobble'],'cobble',1,1,{color:new T.Color(0xffffff),roughness:.94,envMapIntensity:.75});
 apply(['road'],'road',1,1,{color:new T.Color(0xffffff),roughness:.91,envMapIntensity:.95});
 apply(['brick'],'brick',6,6,{roughness:.95});
 apply(['plaster','facade','facade2'],'plaster',5,4,{roughness:.97});
 apply(['roof'],'roof',12,12,{roughness:.95});
 apply(['wood','woodTex'],'wood',2,1,{roughness:.82});
 const metal=apply(['steel','darkSteel'],'metal',2,2,{roughness:.54,metalness:.7,envMapIntensity:1});
 const grass=apply(['grass'],'grass',1,1,{roughness:1});
 const cloth=surface('cloth',3,3);surfaces.cloth=cloth;
 M.glass.envMapIntensity=1.1;M.glass.roughness=.18;
 return surfaces;
}
// UV dimensions for world-sized ground meshes, preserving the mesh and collider.
export function tileGround(mesh,width,depth,meters){const uv=mesh.geometry.attributes.uv;if(!uv)return;const n=mesh.geometry.attributes.normal;for(let i=0;i<uv.count;i++){if(!n||Math.abs(n.getY(i))>.8)uv.setXY(i,uv.getX(i)*width/meters,uv.getY(i)*depth/meters);}uv.needsUpdate=true;}
export function createCinematicRenderer(T,renderer){
 if(!renderer.isWebGLRenderer)return {render:(scene,camera)=>renderer.render(scene,camera)};
 const screen=new T.Scene(),camera2=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const size=new T.Vector2(),target=new T.WebGLRenderTarget(1,1,{type:renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
 target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);target.depthTexture.minFilter=target.depthTexture.magFilter=T.NearestFilter;
 const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{source:{value:target.texture},depth:{value:target.depthTexture},texel:{value:new T.Vector2(1,1)},near:{value:.1},far:{value:750},time:{value:0},quality:{value:2}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 varying vec2 vUv;uniform sampler2D source,depth;uniform vec2 texel;uniform float near,far,time,quality;
 float distanceAt(vec2 uv){float d=texture2D(depth,uv).r;return near*far/(far-d*(far-near));}
 float occ(vec2 uv,float center,vec2 offset){float delta=center-distanceAt(uv+offset);return smoothstep(.045,.30,delta)*(1.-smoothstep(.9,3.0,delta));}
 vec3 glow(vec2 uv){vec3 c=texture2D(source,uv).rgb;return max(c-vec3(.82),vec3(0));}
 void main(){
  vec3 c=texture2D(source,vUv).rgb;
  float center=distanceAt(vUv),ao=0.;
  if(center<far*.90){
   vec2 p=texel*clamp(20./max(center,1.),2.,7.);
   ao=occ(vUv,center,vec2(p.x,0.))+occ(vUv,center,vec2(-p.x,0.))+occ(vUv,center,vec2(0.,p.y))+occ(vUv,center,vec2(0.,-p.y));
   if(quality>1.5)ao+=.65*(occ(vUv,center,p)+occ(vUv,center,-p)+occ(vUv,center,p*vec2(-1.,1.))+occ(vUv,center,p*vec2(1.,-1.)));
  }
  c*=1.-min(.23,ao*.045);
  if(quality>1.5){vec2 b=texel*5.;vec3 bloom=glow(vUv+vec2(b.x,0.))+glow(vUv-vec2(b.x,0.))+glow(vUv+vec2(0.,b.y))+glow(vUv-vec2(0.,b.y))+glow(vUv+b)+glow(vUv-b);c+=bloom*.055;}
  float gray=dot(c,vec3(.2126,.7152,.0722));c=mix(c,vec3(gray),.14);c*=vec3(1.025,1.005,.965);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float vignette=1.-.14*dot(vUv-.5,vUv-.5)*2.;float grain=fract(sin(dot(gl_FragCoord.xy+floor(time*24.),vec2(12.9898,78.233)))*43758.5453)-.5;
  gl_FragColor.rgb=clamp(gl_FragColor.rgb*vignette+grain*.018,0.,1.);
 }`});
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
 return {render(scene,camera,mode,enabled,now){
   if(mode==='Low'||!enabled){renderer.render(scene,camera);return;}
   renderer.getDrawingBufferSize(size);if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y);
   material.uniforms.texel.value.set(1/size.x,1/size.y);material.uniforms.near.value=camera.near;material.uniforms.far.value=camera.far;material.uniforms.time.value=now;material.uniforms.quality.value=mode==='Medium'?1:2;
   renderer.info.autoReset=false;renderer.info.reset();
   renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(screen,camera2);renderer.info.autoReset=true;
 }};
}
// Shared textures, fixed-size sprite pool, no new gameplay particles or physics.
export function createVisualEffects(T,scene,quality,records){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
 const gradient=x.createRadialGradient(64,64,1,64,64,62);gradient.addColorStop(0,'rgba(255,255,255,.95)');gradient.addColorStop(.3,'rgba(255,255,255,.72)');gradient.addColorStop(.65,'rgba(255,255,255,.32)');gradient.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gradient;x.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 let seed=99;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pool=Array.from({length:104},()=>{const material=new T.SpriteMaterial({map,transparent:true,depthWrite:false,opacity:0});const sprite=new T.Sprite(material);sprite.visible=false;scene.add(sprite);return {sprite,life:0,max:1,v:new T.Vector3(),size:1,grow:0,kind:''};});
 const light=new T.PointLight(0xffb060,0,45,2);scene.add(light);let lightLife=0,smokeTime=0;
 function spawn(p,kind,size,life,v){
  const limit=quality()==='Low'?26:quality()==='Medium'?60:pool.length;
  const slot=pool.slice(0,limit).find(s=>s.life<=0);if(!slot)return;
  const {sprite}=slot;slot.life=slot.max=life;slot.kind=kind;slot.size=size;slot.grow=kind==='smoke'?1.1:kind==='fire'?1.5:.2;slot.v.copy(v);sprite.position.copy(p);sprite.scale.setScalar(size);sprite.material.opacity=1;sprite.material.color.setHex(kind==='smoke'?0x68625a:kind==='fire'?0xff9a32:0xffdb7b);sprite.material.blending=kind==='smoke'?T.NormalBlending:T.AdditiveBlending;sprite.material.rotation=rnd()*6.28;sprite.visible=true;
 }
 function blast(p,scale=1){
  const n=quality()==='Low'?4:quality()==='Medium'?9:16;light.position.copy(p);light.intensity=45*scale;light.distance=24*scale;lightLife=.25;
  for(let i=0;i<n;i++){const v=new T.Vector3((rnd()-.5)*8,2+rnd()*5,(rnd()-.5)*8);spawn(p,'fire',(.7+rnd()*1.2)*scale,.22+rnd()*.45,v);spawn(p,'spark',.12*scale,.35+rnd()*.6,v.clone().multiplyScalar(2));}
  for(let i=0;i<n/2;i++)spawn(p,'smoke',1.5*scale,1.4+rnd()*2,new T.Vector3((rnd()-.5)*3,1+rnd()*2,(rnd()-.5)*3));
 }
 function muzzle(p){if(lightLife<.09){light.position.copy(p);light.intensity=9;light.distance=12;lightLife=.075;}spawn(p,'fire',.45,.10,new T.Vector3(0,.2,0));for(let i=0;i<3;i++)spawn(p,'spark',.06,.14+rnd()*.14,new T.Vector3((rnd()-.5)*5,rnd()*2,(rnd()-.5)*5));}
 function impact(p){if(quality()==='Low')return;for(let i=0;i<4;i++)spawn(p,'spark',.09,.25+rnd()*.25,new T.Vector3((rnd()-.5)*4,2+rnd()*3,(rnd()-.5)*4));}
 function tick(dt,player,indoors){
  lightLife=Math.max(0,lightLife-dt);light.intensity*=Math.max(0,1-dt*9);if(!lightLife)light.intensity=0;
  for(const s of pool){if(s.life<=0)continue;s.life-=dt;const f=Math.max(0,s.life/s.max),age=s.max-s.life;s.sprite.visible=f>0&&!indoors;s.sprite.position.addScaledVector(s.v,dt);if(s.kind==='spark')s.v.y-=dt*7;s.sprite.scale.setScalar(s.size*(1+age*s.grow));s.sprite.material.opacity=(s.kind==='smoke'?.32:.85)*Math.min(1,age*12)*f;s.sprite.material.rotation+=dt*.25;}
  if(indoors||quality()==='Low')return;
  smokeTime-=dt;if(smokeTime>0)return;smokeTime=.33;
  const near=records.filter((b,i)=>!b.damaged&&i%3===0&&Math.hypot(b.x-player.x,b.z-player.z)<150).slice(0,quality()==='High'||quality()==='Ultra'?8:4);
  for(const b of near)spawn(new T.Vector3(b.x-b.w*.25,b.h+3.05,b.z-b.d*.18),'smoke',1.4,4.2,new T.Vector3(.8,.8,0.3));
 }
 return {tick,blast,muzzle,impact,pool};
}
