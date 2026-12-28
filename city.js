import {beginBuilding,finishBuilding} from './destruction-v9.js?v=10';
// Surrounding 1941 Berlin city blocks / street dressing (denser, windowed)
export function buildCity(A){
  const {THREE, scene, M, facadeBatcher, box, cyl, cone, shadow, colliders, windows, wallBanner, banner, lamp, makeCar} = A;
  const std = (c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.9,metalness:0.02},o));

  function facadeWindows(x,y0,z,w,h,cols,rows,faceZ=1,litChance=0.14){
    const ww=Math.min(1.15, w/(cols*1.75)), wh=Math.min(1.75, h/(rows*1.75));
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const wx=x-w/2+(c+0.5)*w/cols, wy=y0+(r+0.5)*h/rows;
      const lit=Math.random()<litChance;
      const glass=lit?M.emissiveWin:M.glass;
      facadeBatcher.add(wx,wy,z+faceZ*.055,ww+.17,wh+.16,.10,M.stoneDark,false,true);
      facadeBatcher.add(wx,wy,z+faceZ*.12,ww,wh,.07,glass);
      facadeBatcher.add(wx,wy,z+faceZ*.18,.045,wh,.05,M.stoneLight,false,true);
      facadeBatcher.add(wx,wy-wh*.5-.05,z+faceZ*.17,ww+.23,.10,.22,M.stoneLight,false,true);
      facadeBatcher.add(wx,wy+wh*.5+.065,z+faceZ*.16,ww+.28,.13,.25,M.stoneLight,false,true);
      facadeBatcher.add(wx,wy+.13,z+faceZ*.19,ww,.045,.055,M.stoneDark,false,true);
    }
  }
  function sideWindowsX(x,y0,z,d,h,cols,rows,faceX=1){
    const ww=Math.min(1.1,d/(cols*1.8)), wh=Math.min(1.7,h/(rows*1.75));
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const wz=z-d/2+(c+0.5)*d/cols, wy=y0+(r+0.5)*h/rows;
      const lit=Math.random()<0.12;
      const glass=lit?M.emissiveWin:M.glass;
      facadeBatcher.add(x+faceX*.055,wy,wz,.10,wh+.16,ww+.17,M.stoneDark,false,true);
      facadeBatcher.add(x+faceX*.12,wy,wz,.07,wh,ww,glass);
      facadeBatcher.add(x+faceX*.18,wy,wz,.05,wh,.045,M.stoneLight,false,true);
      facadeBatcher.add(x+faceX*.17,wy-wh*.5-.05,wz,.22,.10,ww+.23,M.stoneLight,false,true);
      facadeBatcher.add(x+faceX*.16,wy+wh*.5+.065,wz,.25,.13,ww+.28,M.stoneLight,false,true);
      facadeBatcher.add(x+faceX*.19,wy+.13,wz,.055,.045,ww,M.stoneDark,false,true);
    }
  }
  function door(x,z,faceZ=1){
    const doorM=M.wood;
    const d=new THREE.Mesh(new THREE.BoxGeometry(1.6,2.8,0.12),doorM); d.position.set(x,1.4,z+faceZ*0.1); scene.add(d);
    const k=new THREE.Mesh(new THREE.SphereGeometry(0.05,6,5),M.gold); k.position.set(x+0.45,1.3,z+faceX(0,faceZ)); scene.add(k);
    const arch=new THREE.Mesh(new THREE.BoxGeometry(2.0,0.22,0.3),M.stoneLight); arch.position.set(x,2.9,z+faceZ*0.14); scene.add(arch);
  }
  function faceX(x,faceZ){return 0;} // dummy

  function makeBlock(x,z,w,d,h,opts={}){
    const record=beginBuilding(A,x,z,w,d,h);
    const style = opts.style || 'apartment';
    const mat = opts.mat || M.stone;
    const fac = (Math.random()<0.5 ? (M.facade||mat) : (M.facade2||mat));
    const b = box(w,h,d,x,0,z,fac,true);
    if(Math.abs(Math.round(x+z))%5===0)b.material=M.brick;
    // Projecting plinth and extra horizontal masonry bands, batched with existing city.
    box(w+.25,.32,d+.25,x,.04,z,M.stoneDark,false);
    for(let yy=3.05;yy<h-1;yy+=3.2){box(w+.24,.12,d+.24,x,yy,z,M.stoneLight,false);}
    // cornice / string courses
    box(w+0.5,0.45,d+0.5,x,h-0.45,z,M.stoneLight,false);
    box(w+0.2,0.18,d+0.2,x,Math.max(3.2,h*0.45),z,M.stoneLight,false);
    // quoins
    for(const sx of [-1,1]) for(const sz of [-1,1]) box(0.35,h,0.35,x+sx*w/2,0,z+sz*d/2,M.stoneLight,false);
    // roof
    const roofH = opts.roofH ?? Math.max(2.4, Math.min(5.5, w*0.18));
    const roofW=w*.5+.38,roofD=d*.5+.38,ridge=Math.max(.4,(w-d)*.5);
    const points=[[-roofW,0,-roofD],[roofW,0,-roofD],[roofW,0,roofD],[-roofW,0,roofD],[-ridge,roofH,0],[ridge,roofH,0]];
    const faces=[[0,4,5,0,5,1],[1,5,2],[2,5,4,2,4,3],[3,4,0]];const rp=[],uv=[];for(const face of faces)for(const i of face){const p=points[i];rp.push(...p);uv.push(p[0]/w+.5,p[2]/d+.5);}
    const roofGeo=new THREE.BufferGeometry();roofGeo.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));roofGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));roofGeo.computeVertexNormals();
    const roof = new THREE.Mesh(roofGeo,M.roof);roof.position.set(x,h,z);shadow(roof);scene.add(roof);
    // ridge
    box(Math.max(.8,ridge*2),0.18,0.25,x,h+roofH-0.12,z,M.roofDark,false);
    // chimneys
    const chimN = opts.chimneys ?? (Math.random()<0.7?2:1);
    for(let i=0;i<chimN;i++){
      const cx=x-w*0.25+i*w*0.35, cz=z-d*0.18;
      box(0.9,2.8,0.9,cx,h,cz,M.stoneDark,true);
      box(1.1,0.2,1.1,cx,h+2.8,cz,std(0x5a5550),false);
    }
    // windows on all 4 facades
    const cols = Math.max(2, Math.floor(w/4.4));
    const rows = Math.max(2, Math.floor((h-3)/3.2));
    facadeWindows(x,3,z-d/2,w,h-3.5,cols,rows,-1);
    facadeWindows(x,3,z+d/2,w,h-3.5,cols,rows, 1);
    const sideCols = Math.max(2, Math.floor(d/4.4));
    sideWindowsX(x-w/2,3,z,d,h-3.5,sideCols,rows,-1);
    sideWindowsX(x+w/2,3,z,d,h-3.5,sideCols,rows, 1);
    // ground floor door + shopfront
    door(x,z+d/2,1);
    for(let i=0;i<Math.max(1,cols-1);i++){
      const wx=x-w/2+(i+0.8)*w/cols;
      const shop=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.8,0.08), new THREE.MeshStandardMaterial({color:0x7ea0b8,roughness:0.2,metalness:0.25,emissive:0x223344,emissiveIntensity:0.2}));
      shop.position.set(wx,1.4,z+d/2+0.08); scene.add(shop);
      const aw=new THREE.Mesh(new THREE.BoxGeometry(2.0,0.12,0.7), std(opts.awning||0x5a3a2a)); aw.position.set(wx,2.45,z+d/2+0.45); aw.rotation.x=0.18; scene.add(aw);
    }
    // dormers
    if(h>10 && Math.random()<0.8){
      const dn=Math.max(2,Math.floor(w/8));
      for(let i=0;i<dn;i++){
        const dx=x-w/2+(i+0.5)*w/dn;
        box(1.8,1.8,1.8,dx,h-0.2,z+d*0.18,M.roof,false);
        const dw=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.8,0.08),M.glass); dw.position.set(dx,h+1.0,z+d*0.18+0.95); scene.add(dw);
      }
    }
    // banner sometimes
    if(opts.banner){
      wallBanner(x,4,z+d/2+0.1,0,Math.min(4,w*0.3),Math.min(h-4,8));
    }
    finishBuilding(A,record);return b;
  }

  // ---- Dense city around the main route ----
  // North of Alexanderplatz / Museum Island
  for(let i=0;i<9;i++) makeBlock(330-i*55, 95, 42, 34, 14+ (i%3)*4, {mat:M.stone, banner:i%3===0, awning:i%2?0x6a3a2a:0x2f4a5a});
  for(let i=0;i<7;i++) makeBlock(260-i*60, 150, 46, 30, 18+ (i%2)*6, {mat:M.stoneLight, banner:i%2===0});
  // South side
  for(let i=0;i<9;i++) makeBlock(330-i*55, -95, 42, 34, 13+ ((i+1)%3)*4, {mat:M.stoneDark, banner:i%4===0});
  for(let i=0;i<7;i++) makeBlock(260-i*60,-150, 46, 30, 17+ (i%2)*5, {mat:M.stone, banner:i%3===1});

  // Around Museum Island perimeter (but outside island water)
  for(let i=0;i<4;i++) makeBlock(130, 95+i*48, 34, 30, 15+i%2*4, {mat:M.stoneLight, banner:i===1});
  for(let i=0;i<4;i++) makeBlock(130,-95-i*48, 34, 30, 14+i%2*5, {mat:M.stone, banner:i===2});
  // West side near Spree
  for(let i=0;i<4;i++) makeBlock(-340, 95+i*50, 36, 32, 16+(i%3)*3, {mat:M.stone, banner:i===0});
  for(let i=0;i<4;i++) makeBlock(-340,-95-i*50, 36, 32, 15+(i%3)*4, {mat:M.stoneDark, banner:i===2});

  // Unter den Linden boulevard streetwalls (set back behind linden trees)
  for(let i=0;i<10;i++) makeBlock(-360-i*46, 88, 38, 30, 16+(i%4)*3, {mat:M.stoneLight, banner:i%2===0, awning:0x3a4a3a});
  for(let i=0;i<10;i++) makeBlock(-360-i*46,-92, 38, 30, 16+((i+1)%4)*3, {mat:M.stone, banner:i%3===0});
  // Far south/north backdrop blocks
  for(let i=0;i<12;i++) makeBlock(320-i*90, 240, 60, 38, 20+(i%3)*8, {mat:M.stoneDark});
  for(let i=0;i<12;i++) makeBlock(320-i*90,-240, 60, 38, 22+((i+2)%3)*7, {mat:M.stoneDark});

  // More Berlin landmarks along route
  // Hotel Adlon (Pariser Platz, south side)
  makeBlock(-700, 62, 54, 28, 22, {mat:M.stoneLight, banner:true});
  box(56,1.0,30,-700,22,62,M.stoneLight,false);
  // French Embassy / corner building north of Pariser Platz
  makeBlock(-700,-66, 46, 26, 20, {mat:M.stone, banner:true});
  // Reich Chancellery / ministry block (Wilhelmstrasse feel, south)
  makeBlock(-820, 110, 80, 36, 18, {mat:M.stoneLight, banner:true});
  for(const bx of [-850,-820,-790]) wallBanner(bx,5,128,0,3.2,7.5);
  // Kroll Opera House (near Reichstag, north)
  makeBlock(-930,-90, 70, 34, 16, {mat:M.stone, banner:true});
  // Friedrichstrasse station-like facade
  const fsX=-320, fsZ=135;
  box(70,16,18,fsX,0,fsZ,M.stoneDark,true);
  box(74,1,20,fsX,16,fsZ,M.stoneLight,false);
  for(let i=0;i<5;i++){ const ax=fsX-28+i*14; box(4,10,1.2,ax,0,fsZ-9.2,M.stoneLight,false); box(3.2,8,0.2,ax,1,fsZ-9.9,new THREE.MeshStandardMaterial({color:0x6f8fa8,transparent:true,opacity:0.35,roughness:0.1})); }
  wallBanner(fsX,5,fsZ-9.6,Math.PI,3.2,7);
  // Gendarmenmarkt suggestion: two domed buildings off Unter den Linden south
  for(const [gx,gz] of [[-520,170],[-450,170]]){
    box(38,18,38,gx,0,gz,M.stoneLight,true);
    cyl(10,12,6,gx,18,gz,M.stoneLight,16);
    const dome=new THREE.Mesh(new THREE.SphereGeometry(10,16,10,0,Math.PI*2,0,Math.PI/2),M.copper); dome.position.set(gx,24,gz); shadow(dome); scene.add(dome);
    cone(1.6,6,gx,29,gz,M.gold);
    windows(gx,3,gz-19,28,12,4,3,-1);
    windows(gx,3,gz+19,28,12,4,3,1);
  }
  // Konzerthaus between them
  box(44,14,30,-485,0,170,M.stone,true);
  box(46,1,32,-485,14,170,M.stoneLight,false);
  for(let i=-4;i<=4;i++) cyl(0.5,0.6,12,-485+i*4.5,0,154,M.stoneLight,10,true);
  // Potsdamer Platz corner buildings (south of gate)
  makeBlock(-760,150,50,36,20,{mat:M.stone,banner:true});
  makeBlock(-700,200,44,32,16,{mat:M.stoneDark});

  // Streetlights & signs
  for(let i=0;i<28;i++) lamp(320-i*45, 13);
  for(let i=0;i<28;i++) lamp(320-i*45,-13);
  for(let x of [-260,-150,40,140,260]) lamp(x, 90);
  for(let x of [-260,-150,40,140,260]) lamp(x,-90);

  // Trash bins / posters / street clutter
  for(const [x,z] of [[230,14],[150,-14],[70,14],[-30,-14],[-140,14],[-260,-14],[-380,14],[-520,-14],[-660,14],[-800,-14]]){
    cyl(0.35,0.42,0.9,x,0,z,std(0x4a5a4a),10,true);
    cyl(0.38,0.38,0.08,x,0.9,z,std(0x3a4a3a),10,false);
  }
  for(const [x,z,ry] of [[210,32,0],[-120,32,0],[-350,-32,Math.PI],[-540,32,0],[-760,-32,Math.PI]]){
    box(1.4,2.0,0.1,x,0,z,std(0x5a5a56),true);
    const poster=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.6,0.12),std([0x8a3a2a,0x2f4f6a,0x6a5a3a,0x7a6a4a][Math.floor(Math.random()*4)]));
    poster.position.set(x,1.1,z+0.06); poster.rotation.y=ry; scene.add(poster);
  }

  // Trees (denser linden rows + parks)
  function tree(x,z,scale=1){
    cyl(0.35*scale,0.5*scale,3.2*scale,x,0,z,std(0x4a3728),8);
    const crown=new THREE.Mesh(new THREE.SphereGeometry(2.4*scale,8,7),std(0x465a34,{roughness:1}));
    crown.position.set(x,4.8*scale,z); shadow(crown); scene.add(crown);
    const crown2=new THREE.Mesh(new THREE.SphereGeometry(1.6*scale,7,6),std(0x526a3a,{roughness:1}));
    crown2.position.set(x+0.5*scale,5.8*scale,z-0.4*scale); shadow(crown2); scene.add(crown2);
  }
  for(let i=0;i<20;i++){ tree(-340-i*22, 24,0.9); tree(-340-i*22,-24,0.9); }
  for(let i=0;i<10;i++){ tree(200-i*34, 55,1.0); tree(200-i*34,-55,1.0); }
  for(const [x,z] of [[-110,-120],[-140,120],[-60,120],[-60,-120],[-170,0],[-40,0],[-760,120],[-700,-130]] ) tree(x,z,1.1);

  // Kiosks / barricades / propaganda / street signs
  for(const [x,z,ry,label] of [[120,24,0,'ZEITUNG'],[60,-24,0.2,'TABAK'],[-20,24,-0.1,'POST'],[-260,26,0,'BLUMEN'],[-640,-28,0.2,'KAFFEE'],[-760,28,-0.2,'WACHTE'],[-500,30,0.1,'BÄCKER']]){
    box(3.6,2.6,2.6,x,0,z,std(0x6a665f),true);
    box(3.8,0.3,2.8,x,2.6,z,M.roof,false);
    box(1.0,2.0,0.08,x,0,z+1.35,std(0x3a2a1a),false);
    // simple colored sign board
    const sb=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.7,0.08),std(0xded8cc));
    sb.position.set(x,2.2,z+1.36); scene.add(sb);
    const sb2=new THREE.Mesh(new THREE.BoxGeometry(2.5,0.8,0.04),std(0x3a2a1a));
    sb2.position.set(x,2.2,z+1.33); scene.add(sb2);
    wallBanner(x,0.5,z+1.36,0,2.2,3.2);
    if(Math.random()<0.5) cyl(0.08,0.1,3,x+2.2,0,z,M.steel,6);
  }

  // More parked vehicles
  makeCar(260,-20,0x4a4d46,'staff',0.2);
  makeCar(-120,20,0x5a3d2a,'truck',-0.1);
  makeCar(-560,26,0x3d4044,'staff',0.05);
  makeCar(-820,-22,0x2f3338,'armored',Math.PI);
  makeCar(-980,15,0x3b3e3a,'truck',0.1);

  // Distant skyline silhouettes (more detail)
  for(let i=0;i<34;i++){
    const h=28+Math.random()*75;
    const w=22+Math.random()*40;
    const x=420-i*95 + (Math.random()-0.5)*30;
    const z=(i%2===0?1:-1)*(290+Math.random()*120);
    box(w,h,24,x,0,z,std(0x6d6a64,{roughness:1}),false);
    box(w+1,1.5,25,x,h-1.5,z,std(0x5a5752),false);
    // lit windows on skyline
    for(let r=0;r<Math.floor(h/8);r++) for(let c=0;c<Math.floor(w/8);c++){
      if(Math.random()<0.25){ const win=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.8,0.2),new THREE.MeshBasicMaterial({color:0xffd48a})); win.position.set(x-w/2+(c+0.5)*w/Math.floor(w/8), 4+r*8, z+(i%2===0?-1:1)*12.2); scene.add(win); }
    }
  }
  // Radio tower (Funkturm-like) in distance
  const tx=-300, tz=-420;
  for(let s=0;s<4;s++){
    const y=s*18; const r=10-s*2;
    for(const [dx,dz] of [[r,r],[r,-r],[-r,r],[-r,-r]]) cyl(0.35,0.35,18,tx+dx,y,tz+dz,M.steel,6);
    box(r*2,0.5,0.5,tx,y+18,tz+r,M.steel,false); box(r*2,0.5,0.5,tx,y+18,tz-r,M.steel,false);
    box(0.5,0.5,r*2,tx+r,y+18,tz,M.steel,false); box(0.5,0.5,r*2,tx-r,y+18,tz,M.steel,false);
  }
  cyl(0.3,0.3,30,tx,72,tz,M.steel,6); cone(1.5,6,tx,102,tz,M.steel);
  // Victory column-like distant marker
  cyl(2.2,2.8,28,-760,0,-420,std(0x8a857c),12); cyl(1.5,1.5,6,-760,28,-420,M.gold,12);

  // Ambient haze planes (distant smog)
  for(let i=0;i<6;i++){
    const p=new THREE.Mesh(new THREE.PlaneGeometry(260,90), new THREE.MeshBasicMaterial({color:0xb7c3cc,transparent:true,opacity:0.08,fog:false,depthWrite:false}));
    p.position.set(-200-i*120,35,(i%2?1:-1)*260); p.rotation.y=(i%2?0:Math.PI); scene.add(p);
  }
}
