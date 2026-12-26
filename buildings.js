// Detailed 1941 Berlin landmark architecture (procedural Three.js)
// Called by index.html with shared scene/materials/helpers.

export function buildLandmarks(A){
  const { THREE, scene, M, box, cyl, cone, shadow, colliders, windows, wallBanner } = A;

  function mesh(geo, mat, x, y, z, cast=true){
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); if(cast) shadow(m); scene.add(m); return m;
  }
  function block(w,h,d,x,y,z,mat,col=true){
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
    m.position.set(x, y+h/2, z); shadow(m); scene.add(m);
    if(col) colliders.push({min:new THREE.Vector3(x-w/2,y,z-d/2), max:new THREE.Vector3(x+w/2,y+h,z+d/2)});
    return m;
  }
  function cornice(cx,y,cz,w,d,mat=M.stoneLight,over=1.6){
    mesh(new THREE.BoxGeometry(w+over,0.8,d+over), mat, cx, y+0.4, cz);
    mesh(new THREE.BoxGeometry(w+over*1.6,0.45,d+over*1.6), M.stoneLight, cx, y+1.0, cz);
    return y+1.25;
  }
  function balustrade(cx,y,cz,w,d){
    mesh(new THREE.BoxGeometry(w+1,0.35,d+1), M.stoneLight, cx, y+0.18, cz);
    const n=Math.max(4,Math.floor(w/3));
    for(let i=0;i<=n;i++){
      const x=cx-w/2+i*(w/n);
      mesh(new THREE.BoxGeometry(0.35,1.0,0.35), M.stoneLight, x, y+0.85, cz+d/2);
      mesh(new THREE.BoxGeometry(0.35,1.0,0.35), M.stoneLight, x, y+0.85, cz-d/2);
    }
    mesh(new THREE.BoxGeometry(w+1,0.25,d+1), M.stoneLight, cx, y+1.5, cz);
    return y+1.7;
  }
  // Triangular pediment (front in XY plane, extruded along Z)
  function pediment(cx, y, cz, w, h, d, mat=M.stoneLight, rotY=0){
    const sh = new THREE.Shape();
    sh.moveTo(-w/2,0); sh.lineTo(w/2,0); sh.lineTo(0,h); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth:d, bevelEnabled:false});
    g.translate(0,0,-d/2);
    const m = mesh(g, mat, cx, y, cz);
    m.rotation.y = rotY;
    // tympanum recess
    const r = mesh(new THREE.ConeGeometry(w*0.34,h*0.55,3), M.stoneDark, cx, y+h*0.30, cz, false);
    r.rotation.y = rotY; r.scale.set(1,1,0.08);
    return m;
  }
  function column(x,y,z,h,r=0.9,mat=M.stoneLight){
    mesh(new THREE.BoxGeometry(r*2.8,0.45,r*2.8), mat, x, y+0.22, z);
    mesh(new THREE.CylinderGeometry(r*0.86,r,h-0.9,12), mat, x, y+h/2, z);
    // fluting suggestion
    mesh(new THREE.BoxGeometry(r*2.6,0.4,r*2.6), mat, x, y+h-0.2, z);
    mesh(new THREE.BoxGeometry(r*3.0,0.22,r*3.0), M.stone, x, y+h+0.05, z);
  }
  function colonnade(cx,cz,n,spacing,y,h,r=0.85,axis='x',mat=M.stoneLight){
    for(let i=0;i<n;i++){
      const off=(i-(n-1)/2)*spacing;
      column(axis==='x'?cx+off:cx, y, axis==='z'?cz+off:cz, h, r, mat);
    }
  }
  function dome(cx,y,cz,r,drumH,capH,mat,ribs=16,lantern=true){
    // drum
    mesh(new THREE.CylinderGeometry(r,r*1.03,drumH,ribs), M.stoneLight, cx, y+drumH/2, cz);
    // drum pilasters
    for(let i=0;i<ribs;i++){
      const a=i/ribs*Math.PI*2;
      mesh(new THREE.BoxGeometry(0.8,drumH-1,0.8), M.stone, cx+Math.cos(a)*r, y+drumH/2, cz+Math.sin(a)*r, false);
    }
    // hemispherical cap
    const cap = mesh(new THREE.SphereGeometry(r, ribs, 10, 0, Math.PI*2, 0, Math.PI/2), mat, cx, y+drumH, cz);
    cap.scale.y = capH/r;
    // ribs on dome
    for(let i=0;i<ribs;i++){
      const a=i/ribs*Math.PI*2;
      const rib=mesh(new THREE.BoxGeometry(0.35,capH*1.1,0.35), M.stoneLight,
        cx+Math.cos(a)*r*0.92, y+drumH+capH*0.42, cz+Math.sin(a)*r*0.92, false);
      rib.rotation.z = Math.cos(a)*0.25; rib.rotation.x = -Math.sin(a)*0.25;
    }
    if(lantern){
      mesh(new THREE.CylinderGeometry(r*0.22,r*0.26,capH*0.4,10), M.stoneLight, cx, y+drumH+capH+capH*0.2, cz);
      const lcap=mesh(new THREE.ConeGeometry(r*0.26,capH*0.35,10), mat, cx, y+drumH+capH+capH*0.55, cz);
      mesh(new THREE.SphereGeometry(0.9,8,6), M.gold, cx, y+drumH+capH+capH*0.8, cz);
    }
  }
  function mansard(cx,y,cz,w,d,h,mat=M.roof){
    const g=new THREE.BoxGeometry(w,h,d);
    const m=mesh(g,mat,cx,y+h/2,cz);
    // sloped sides via rotated planes/boxes
    const s1=mesh(new THREE.BoxGeometry(w*0.94,0.4,d*0.9),mat,cx,y+h*0.5,cz);
    s1.rotation.x=0.35;
    const s2=mesh(new THREE.BoxGeometry(w*0.94,0.4,d*0.9),mat,cx,y+h*0.5,cz);
    s2.rotation.x=-0.35;
    mesh(new THREE.BoxGeometry(w*0.78,0.35,d*0.72),M.stoneLight,cx,y+h+0.15,cz);
    return m;
  }
  function pilasters(cx,y,cz,w,h,d,cols,axis='x',mat=M.stoneLight){
    for(let i=0;i<=cols;i++){
      const off=-w/2+i*(w/cols);
      const px=axis==='x'?cx+off:cx, pz=axis==='z'?cz+off:cz;
      const bw=axis==='x'?0.9:d+0.4, bd=axis==='x'?d+0.4:0.9;
      mesh(new THREE.BoxGeometry(bw,h,bd), mat, px, y+h/2, pz);
    }
  }

  // =================================================================
  // ALEXANDERPLATZ — 1941 office blocks (Berolinahaus / Alexanderhaus)
  // =================================================================
  function alexBlock(x,z,w,h,d){
    block(w,h,d,x,0,z,M.stoneDark);
    mesh(new THREE.BoxGeometry(w+1,1.2,d+1),M.stoneLight,x,h+0.6,z);
    mesh(new THREE.BoxGeometry(w+2,0.5,d+2),M.roof,x,h+1.4,z);
    // rounded corner towers (period 1920s modernist)
    for(const sx of [-w/2,w/2]) for(const sz of [-d/2,d/2]){
      mesh(new THREE.CylinderGeometry(3.2,3.2,h+2,10), M.stone, x+sx*0.9, (h+2)/2, z+sz*0.9);
      mesh(new THREE.CylinderGeometry(3.4,3.4,0.7,10), M.stoneLight, x+sx*0.9, h+2.2, z+sz*0.9);
    }
    // horizontal banding + window strips
    for(let f=1;f<6;f++){
      mesh(new THREE.BoxGeometry(w+0.4,0.22,d+0.4),M.stoneLight,x,f*(h/6),z);
    }
    windows(x,3,z-d/2-0.1,w-6,h-4,7,5,1);
    windows(x,3,z+d/2+0.1,w-6,h-4,7,5,1);
    balustrade(x,h+1.7,z,w,d);
  }
  alexBlock(330,70,40,26,80);
  alexBlock(330,-70,40,24,80);
  // period street kiosk with hipped roof
  block(10,4,16,190,0,-50,M.stoneLight);
  const kr=mesh(new THREE.ConeGeometry(9,2.6,4),M.roof,190,5.2,-50); kr.rotation.y=Math.PI/4;

  // =================================================================
  // BERLINER DOM (east side of Lustgarten)
  // =================================================================
  {
    const X=30, Z=0, W=46, D=110, H=22;
    // rusticated base + main volume
    block(W,3,D,X,0,Z,M.stoneDark);
    block(W,H-3,D,X,3,Z,M.stone);
    pilasters(X,3,Z+D/2,W-8,H-4,4,8,'x');
    pilasters(X,3,Z-D/2,W-8,H-4,4,8,'x');
    cornice(X,H,Z,W,D,M.stoneLight,2.0);
    balustrade(X,H+1.25,Z,W,D);
    // corner towers with small copper cupolas
    for(const dx of [-W/2+3,W/2-3]) for(const dz of [-D/2+8,D/2-8]){
      block(8,H+6,8,X+dx,0,Z+dz,M.stoneLight);
      dome(X+dx,H+6,Z+dz,3.6,2.2,4.5,M.copper,8,true);
    }
    // semicircular apse on east side
    const apse=mesh(new THREE.CylinderGeometry(16,16,H-2,16,1,false,0,Math.PI), M.stoneDark, X+W/2-2, (H-2)/2, Z);
    apse.rotation.y=Math.PI/2;
    // monumental west portico (faces +x toward Lustgarten)
    colonnade(X-W/2-4,Z,6,7.0,0,16,1.0,'z');
    mesh(new THREE.BoxGeometry(8,2.2,46),M.stoneLight,X-W/2-4,16.2,Z);
    pediment(X-W/2-4,17.3,Z,46,7,8,M.stoneLight,Math.PI/2);
    // central drum + great copper dome
    dome(X,H+1.7,Z,19,15,20,M.copper,16,true);
    // golden cross atop lantern
    mesh(new THREE.BoxGeometry(0.5,5,0.5),M.gold,X,H+1.7+15+20+11,Z);
    mesh(new THREE.BoxGeometry(0.5,0.5,3.2),M.gold,X,H+1.7+15+20+12,Z);
    // arched window arcade on main body
    for(let i=0;i<7;i++){
      const zz=Z-D/2+12+i*14;
      mesh(new THREE.BoxGeometry(0.3,6,3.2),M.glass,X-W/2-0.1,10,zz);
      mesh(new THREE.SphereGeometry(1.6,8,6,0,Math.PI*2,0,Math.PI/2),M.glass,X-W/2-0.1,13,zz);
    }
    for(const z of [-45,-15,15,45]) wallBanner(6,5,z,-Math.PI/2,3.0,8);
    for(const z of [-45,-15,15,45]) wallBanner(54,5,z,Math.PI/2,3.0,8);
  }

  // =================================================================
  // ALTES MUSEUM (south of Lustgarten): 18-column Ionic colonnade
  // =================================================================
  {
    const X=-110, Z=-125, W=110, D=34, H=16;
    block(W,4,D,X,0,Z,M.stoneDark);             // rusticated podium
    block(W-6,H-4,D-6,X,4,Z,M.stone);
    // grand frontal staircase (+z)
    for(let s=0;s<6;s++) block(W-4-s*3,0.7,2.6,X,0,Z+D/2+1+s*2.6,M.stoneLight,false);
    // 18-column colonnade facing Lustgarten (+z)
    colonnade(X,Z+D/2+3,18,5.8,4,12,0.75,'x');
    mesh(new THREE.BoxGeometry(W,2.4,8),M.stoneLight,X,16.2,Z+D/2+3);
    // inscription frieze band
    mesh(new THREE.BoxGeometry(W-4,0.8,8.3),M.stoneDark,X,16.3,Z+D/2+3,false);
    pediment(X,17.4,Z+D/2+3,W,7.5,8,M.stoneLight,0);
    // roof + parapet
    cornice(X,H,Z,W-6,D-6);
    balustrade(X,H+1.3,Z,W-6,D-6);
    pilasters(X,4,Z-D/2+2,W-12,10,2,10,'x');
    for(const x of [-155,-125,-95,-65]) wallBanner(x,5,-107,0,3.0,7.5);
    for(const x of [-150,-110,-70]) wallBanner(x,5,-142,Math.PI,3.0,7);
  }

  // =================================================================
  // NEUES MUSEUM (west side): long N-S block, central risalit, pavilions
  // =================================================================
  {
    const X=-220, Z=-10, W=34, D=120, H=17;
    block(W,4,D,X,0,Z,M.stoneDark);
    block(W,H-4,D,X,4,Z,M.stoneLight);
    pilasters(X,4,Z+D/2,W-6,H-5,2,6,'x');
    pilasters(X+W/2,4,Z,D-8,H-5,2,10,'z');
    // central risalit + pediment facing east
    block(6,8,44,X+W/2,0,Z,M.stone);
    for(let i=0;i<4;i++) column(X+W/2+4,Z-15+i*10,8,9,0.75);
    mesh(new THREE.BoxGeometry(10,1.6,44),M.stoneLight,X+W/2+3,H+0.8,Z);
    pediment(X+W/2+3,H+1.6,Z,44,5,10,M.stoneLight,Math.PI/2);
    cornice(X,H,Z,W,D);
    // end pavilions with low pyramidal roofs
    for(const dz of [-D/2+8,D/2-8]){
      block(W+3,H+3,18,X,0,Z+dz,M.stone);
      const roof=mesh(new THREE.ConeGeometry(17,5,4),M.roof,X,H+5.5,Z+dz);
      roof.rotation.y=Math.PI/4;
    }
    for(const z of [-50,-10,30]) wallBanner(-202,5,z,Math.PI/2,3.0,7.5);
  }

  // =================================================================
  // ALTE NATIONALGALERIE (north of Lustgarten): temple on high plinth
  // =================================================================
  {
    const X=-110, Z=105, W=80, D=44;
    block(W,8,D,X,0,Z,M.stoneDark);              // high rusticated plinth
    block(W-8,12,D-8,X,8,Z,M.stone);
    // grand double staircase (south, -z)
    for(let s=0;s<8;s++) block(W-6-s*2,0.6,2.2,X,0,Z-D/2-1-s*2.2,M.stoneLight,false);
    // 8-column portico + triangular pediment
    colonnade(X,Z-D/2-4,8,8.2,8,12,0.9,'x');
    mesh(new THREE.BoxGeometry(W-6,2.0,8),M.stoneLight,X,20,Z-D/2-4);
    pediment(X,21,Z-D/2-4,W-6,7,8,M.stoneLight,0);
    // upper frieze + roof
    cornice(X,20,Z,W-8,D-8);
    balustrade(X,21.3,Z,W-8,D-8);
    for(const x of [-140,-110,-80]) wallBanner(x,9,82,Math.PI,3.0,7);
  }

  // =================================================================
  // BODE MUSEUM (north tip): neo-baroque wedge + dome + corner turrets
  // =================================================================
  {
    const X=-180, Z=145, W=70, D=40, H=15;
    block(W,H,D,X,0,Z,M.stoneDark);
    // angled prow wings (wedge silhouette on island tip)
    const w1=block(34,H,16,X-22,0,Z+D/2+8,M.stoneDark); w1.rotation.y=-0.45;
    const w2=block(34,H,16,X+22,0,Z+D/2+8,M.stoneDark); w2.rotation.y=0.45;
    // adjust collision of rotated wings conservatively
    cornice(X,H,Z,W,D);
    balustrade(X,H+1.3,Z,W,D);
    // central baroque dome + turret cupolas
    dome(X,H+1.7,Z,11,9,12,M.copper,12,true);
    for(const dx of [-W/2+4,W/2-4]) for(const dz of [-D/2+4,D/2-4]){
      block(7,H+5,7,X+dx,0,Z+dz,M.stoneLight);
      dome(X+dx,H+5,Z+dz,3,2,4,M.copper,8,true);
    }
    // front gables
    pediment(X,H+1.7,Z+D/2,26,5,5,M.stoneLight,0);
    for(const x of [-205,-180,-155]) wallBanner(x,5,124,0,3.0,7);
  }

  // =================================================================
  // PERGAMON MUSEUM (north-west): 3-wing complex with classical portico
  // =================================================================
  {
    const X=-200, Z=-135, W=90, D=30, H=16;
    block(W,H,D,X,0,Z,M.stoneDark);
    // perpendicular wings
    block(26,H-1,44,X-W/2+10,0,Z-16,M.stone);
    block(26,H-1,44,X+W/2-10,0,Z-16,M.stone);
    cornice(X,H,Z,W,D);
    // classical portico facing south (+z toward island center)
    colonnade(X,Z+D/2+3,6,10,0,14,0.95,'x');
    mesh(new THREE.BoxGeometry(68,2.2,8),M.stoneLight,X,14.2,Z+D/2+3);
    pediment(X,15.3,Z+D/2+3,68,6,8,M.stoneLight,0);
    balustrade(X,H+1.3,Z,W,D);
    for(const x of [-230,-200,-170]) wallBanner(x,5,-119,0,3.0,7);
  }

  // =================================================================
  // ZEUGHAUS (north of Unter den Linden): baroque + mansard + cupolas
  // =================================================================
  {
    const X=-420, Z=40, W=70, D=32, H=16;
    block(W,3,D,X,0,Z,M.stoneDark);
    block(W,H-3,D,X,3,Z,M.stone);
    pilasters(X,3,Z-D/2,W-6,H-4,2,8,'x');
    mansard(X,H,Z,W,D,7,M.roof);
    for(const cx of [-W/2+4,W/2-4]){
      block(12,H+3,12,X+cx,0,Z,M.stoneLight);
      dome(X+cx,H+3,Z,4.5,2,5,M.copper,8,true);
    }
    pediment(X,H,Z-D/2,24,5,5,M.stoneLight,Math.PI);
    balustrade(X,H+1,Z,W,D);
    for(const x of [-445,-420,-395]) wallBanner(x,5,24,Math.PI,3.0,7);
  }

  // =================================================================
  // STAATSOPER / BEBELPLATZ (south of Unter den Linden): opera house
  // =================================================================
  {
    const X=-480, Z=-90, W=74, D=36, H=16;
    block(W,3,D,X,0,Z,M.stoneDark);
    block(W,H-3,D,X,3,Z,M.stoneLight);
    colonnade(X,Z+D/2+3,6,11,3,12,0.95,'x');
    mesh(new THREE.BoxGeometry(66,2.0,8),M.stoneLight,X,15,Z+D/2+3);
    pediment(X,16,Z+D/2+3,66,6.5,8,M.stoneLight,0);
    mansard(X,H,Z,W,D,5,M.roof);
    balustrade(X,H+1,Z,W,D);
    for(const x of [-505,-480,-455]) wallBanner(x,5,-71,0,3.0,7);
  }

  // =================================================================
  // ST. HEDWIG'S CATHEDRAL (south side): rotunda + dome + portico
  // =================================================================
  {
    const X=-570, Z=-82;
    block(30,14,30,X,0,Z,M.stoneLight);
    mesh(new THREE.CylinderGeometry(13,13,16,18),M.stoneLight,X,9,Z);
    colonnade(X,Z+15,6,4.4,0,13,0.8,'x');
    pediment(X,13,Z+15,26,5.5,6,M.stoneLight,0);
    dome(X,17,Z,12.5,4,14,M.copper,16,true);
    mesh(new THREE.SphereGeometry(0.8,8,6),M.gold,X,39,Z);
  }

  // =================================================================
  // HUMBOLDT UNIVERSITY (north side): palace with colonnade + pavilions
  // =================================================================
  {
    const X=-570, Z=42, W=80, D=34, H=18;
    block(W,3,D,X,0,Z,M.stoneDark);
    block(W,H-3,D,X,3,Z,M.stoneDark);
    colonnade(X,Z-D/2-3,10,7.4,3,13,0.85,'x');
    mesh(new THREE.BoxGeometry(W,2.0,7),M.stoneLight,X,16,Z-D/2-3);
    for(const dx of [-W/2+6,W/2-6]){
      block(16,H+3,16,X+dx,0,Z,M.stoneLight);
      mansard(X+dx,H+3,Z,16,16,5,M.roof);
    }
    cornice(X,H,Z,W,D);
    for(const x of [-595,-570,-545]) wallBanner(x,5,25,Math.PI,3.0,7);
  }

  // =================================================================
  // BRANDENBURG GATE (Pariser Platz): 12 Doric columns, 5 passages, attic, quadriga
  // =================================================================
  {
    const X=-760, Z=0;
    // 6 pairs of columns across Z (passages include central road z in [-9,9])
    const pairs=[-36,-24,-12,12,24,36];
    for(const z of pairs) for(const dx of [-3.6,3.6]){
      column(X+dx,0,z,20,1.15,M.stoneLight);
    }
    // side pylons / flanking walls
    for(const z of [-42,42]) block(9,22,8,X,0,z,M.stone);
    // entablature + frieze + attic
    mesh(new THREE.BoxGeometry(10,2.6,90),M.stoneDark,X,20.4,Z);
    mesh(new THREE.BoxGeometry(11,1.2,92),M.stoneLight,X,22.2,Z);
    mesh(new THREE.BoxGeometry(9,5.5,84),M.stone,X,25.6,Z);
    mesh(new THREE.BoxGeometry(10.5,0.8,88),M.stoneLight,X,28.7,Z);
    for(const z of [-32,-16,16,32]) wallBanner(X+5.2,6,z,Math.PI/2,3.0,8.5);
    for(const z of [-34,34]) wallBanner(X+4.8,6,z,Math.PI/2,3.0,8.5);
  }

  // =================================================================
  // REICHSTAG DISTRICT: neoclassical parliament + portico + dome + towers
  // =================================================================
  {
    const X=-920, Z=0, W=84, D=64, H=22;
    block(W,4,D,X,0,Z,M.stoneDark);
    block(W,H-4,D,X,4,Z,M.stoneDark);
    pilasters(X,4,Z+D/2,W-8,H-5,2,10,'x');
    cornice(X,H,Z,W,D,M.stoneLight,2.2);
    balustrade(X,H+1.3,Z,W,D);
    // monumental south portico (+z)
    colonnade(X,Z+D/2+4,8,9.2,2,17,1.0,'x');
    mesh(new THREE.BoxGeometry(78,2.4,9),M.stoneLight,X,19.2,Z+D/2+4);
    pediment(X,20.4,Z+D/2+4,78,7.5,9,M.stoneLight,0);
    // inscripted frieze
    mesh(new THREE.BoxGeometry(74,1.0,9.3),M.stone,X,19.4,Z+D/2+4,false);
    // corner towers + cupolas
    for(const dx of [-W/2+7,W/2-7]) for(const dz of [-D/2+7,D/2-7]){
      block(11,H+5,11,X+dx,0,Z+dz,M.stoneLight);
      dome(X+dx,H+5,Z+dz,4.8,2.5,5.5,M.copper,8,true);
    }
    // central domed hall
    dome(X,H+1.7,Z,14,8,13,M.copper,14,true);
    for(const x of [-950,-920,-890]) wallBanner(x,5,33,0,3.2,8.5);
  }

  // =================================================================
  // STREET FURNITURE / TRAM / TREES (period detail)
  // =================================================================
  // Alexanderplatz tram overhead wire + ornate poles
  for(const x of [160,220,280]){
    cyl(0.09,0.12,8,x,0,-36,M.steel,6);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.08,5),M.steel);
    arm.position.set(x,7.9,-33.5); scene.add(arm);
  }
  // overhead tram wire omitted (would cross camera view)
  // Linden trees: layered natural crowns
  for(let x=-370; x>=-680; x-=40){
    for(const z of [-24,24]){
      cyl(0.45,0.7,5.2,x,0,z,M.wood,7);
      const c1=mesh(new THREE.SphereGeometry(3.5,8,6),M.grass,x,7.5,z);
      c1.scale.set(1.2,0.85,1.0);
      const c2=mesh(new THREE.SphereGeometry(2.6,8,6),M.grass,x+1.4,8.6,z+0.5);
      const c3=mesh(new THREE.SphereGeometry(2.4,8,6),M.grass,x-1.3,8.2,z-0.6);
    }
  }

  // Tiergarten beyond gate
  for(let i=0;i<16;i++){
    const tx=-830-i*30, tz=(i%2===0?1:-1)*(35+ (i%3)*18);
    cyl(0.45,0.7,5.2,tx,0,tz,M.wood,7);
    const c1=mesh(new THREE.SphereGeometry(3.2,8,6),M.grass,tx,7.2,tz); c1.scale.set(1.2,0.85,1.0);
  }
  mesh(new THREE.BoxGeometry(260,0.06,320),new THREE.MeshStandardMaterial({color:0x5a6a46,roughness:1}),-950,0.03,0,false);

  // Reich Chancellery (Voßstraße side, monumental)
  const rcX=-760, rcZ=95;
  block(90,18,28,rcX,0,rcZ,M.stoneLight);
  mesh(new THREE.BoxGeometry(94,1.2,32),M.stoneLight,rcX,18.6,rcZ);
  for(let i=-4;i<=4;i++) cyl(0.9,1.0,16,rcX+i*9.5,0,rcZ-14.5,M.stoneLight,12);
  mesh(new THREE.BoxGeometry(92,3,4),M.stoneLight,rcX,17.5,rcZ-14.5);
  wallBanner(rcX-20,4,rcZ-14.8,Math.PI,3.2,7.5);
  wallBanner(rcX+20,4,rcZ-14.8,Math.PI,3.2,7.5);
  wallBanner(rcX,4,rcZ-14.8,Math.PI,4.0,8.5);
  windows(rcX,3,rcZ+14.5,72,12,8,3,1);

  // =================================================================
  // OLYMPIASTADION BERLIN (1936) - simplified replica
  // =================================================================
  const ox=560, oz=180;
  // field
  const field=new THREE.Mesh(new THREE.BoxGeometry(70,0.2,100),new THREE.MeshStandardMaterial({color:0x5f8a4a,roughness:1}));
  field.position.set(ox,0.1,oz); field.receiveShadow=true; scene.add(field);
  const track=new THREE.Mesh(new THREE.RingGeometry(38,48,48),new THREE.MeshStandardMaterial({color:0x8a5a4a,roughness:1,side:THREE.DoubleSide}));
  track.rotation.x=-Math.PI/2; track.position.set(ox,0.12,oz); track.scale.set(1,1.25,1); scene.add(track);

  // oval stands (layered rings)
  for(let ring=0; ring<4; ring++){
    const rX=55+ring*6, rZ=75+ring*6, h=4+ring*2.2;
    const stand=new THREE.Mesh(new THREE.TorusGeometry(1,1,8,48), M.stone); // placeholder not used
  }
  // stands as stepped boxes around oval
  function stadiumBlock(x,y,z,w,h,d,mat){ const m=mesh(new THREE.BoxGeometry(w,h,d),mat,x,y+h/2,z); return m; }
  for(let i=0;i<36;i++){
    const a=i/36*Math.PI*2;
    const cos=Math.cos(a), sin=Math.sin(a);
    for(let tier=0;tier<4;tier++){
      const rx=58+tier*5, rz=82+tier*5;
      const x=ox+cos*rx, z=oz+sin*rz;
      const w = 10 + tier*0.8;
      const d = 8;
      const h = 3 + tier*1.8;
      const b=mesh(new THREE.BoxGeometry(w,h,d), tier%2?M.stoneLight:M.stone, x, h/2, z);
      b.rotation.y = -a;
      b.castShadow=true; b.receiveShadow=true;
      if(tier===3) colliders.push({min:new THREE.Vector3(x-w/2,0,z-d/2),max:new THREE.Vector3(x+w/2,h,z+d/2)});
    }
  }
  // outer wall / colonnade
  for(let i=0;i<48;i++){
    const a=i/48*Math.PI*2;
    const rx=82, rz=106;
    const x=ox+Math.cos(a)*rx, z=oz+Math.sin(a)*rz;
    const col=mesh(new THREE.CylinderGeometry(0.9,1.1,12,10), M.stoneLight, x,6,z);
    col.castShadow=true;
    if(i%6===0){ const arch=mesh(new THREE.BoxGeometry(4,1.2,4),M.stone,x,12.2,z); arch.rotation.y=-a; }
  }
  // upper ring beam
  for(let i=0;i<24;i++){
    const a=i/24*Math.PI*2;
    const rx=82, rz=106;
    const x=ox+Math.cos(a)*rx, z=oz+Math.sin(a)*rz;
    const beam=mesh(new THREE.BoxGeometry(10,1.2,6),M.stoneLight,x,12.8,z); beam.rotation.y=-a;
  }

  // Marathon Gate (west end tower)
  const mgZ = oz - 112;
  block(54,18,10,ox,0,mgZ,M.stoneLight);
  mesh(new THREE.BoxGeometry(58,1.5,14),M.stone,ox,18.5,mgZ);
  // tower
  block(16,34,14,ox,0,mgZ-4,M.stoneLight);
  mesh(new THREE.BoxGeometry(18,1.2,16),M.stone,ox,34.6,mgZ-4);
  // bell tower top
  mesh(new THREE.BoxGeometry(10,8,10),M.stone,ox,39,mgZ-4);
  mesh(new THREE.CylinderGeometry(0.2,0.2,10,8),M.darkSteel,ox,45,mgZ-4);
  // Olympic rings emblem (simplified colored rings)
  const ringColors=[0x3a7bd5,0x222222,0xd04a4a,0xe2c04a,0x4aa35a];
  for(let i=0;i<5;i++){
    const r=1.4; const rxp = ox + (i-2)*2.2; const ryp = 14 + (i%2)*1.2;
    const ring=new THREE.Mesh(new THREE.TorusGeometry(r,0.15,8,20), new THREE.MeshBasicMaterial({color:ringColors[i]}));
    ring.position.set(rxp,ryp,mgZ+5.2); scene.add(ring);
  }
  // gate opening
  block(10,10,12,ox-16,0,mgZ,M.stoneLight);
  block(10,10,12,ox+16,0,mgZ,M.stoneLight);
  mesh(new THREE.BoxGeometry(22,2,12),M.stoneLight,ox,10,mgZ);

  // entrance plaza
  mesh(new THREE.BoxGeometry(70,0.12,30),M.cobble,ox,0.08,mgZ-18,false);
  // banners
  for(const bx of [ox-20,ox-10,ox,ox+10,ox+20]) wallBanner(bx,3,mgZ+5.2,0,2.5,6);
}
