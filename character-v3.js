// Original articulated meshes. The topology is generated locally, not copied from a game.
// Each region has a real transform hierarchy, shared UV geometry, and its own hit volume.
export function createCharacterFactory(T, document) {
  const cache=new Map(), materials=new Map();
  const clothCanvas=document.createElement('canvas');clothCanvas.width=clothCanvas.height=96;
  const ctx=clothCanvas.getContext('2d');ctx.fillStyle='#bcb7af';ctx.fillRect(0,0,96,96);
  for(let y=0;y<96;y++)for(let x=0;x<96;x++){const v=164+((x*17+y*43+x*y*7)%42)+(x%3===0?15:0)-(y%3===0?12:0);ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(x,y,1,1);}
  const fabric=new T.CanvasTexture(clothCanvas);fabric.colorSpace=T.SRGBColorSpace;fabric.wrapS=fabric.wrapT=T.RepeatWrapping;fabric.repeat.set(3,3);
  const bump=fabric.clone();bump.colorSpace=T.NoColorSpace;bump.needsUpdate=true;
  const mat=(color,kind='cloth')=>{const k=color+kind;if(!materials.has(k)){materials.set(k,new T.MeshStandardMaterial({color,roughness:kind==='metal'?.45:kind==='skin'?.72:.88,metalness:kind==='metal'?.5:0,...(kind==='cloth'?{map:fabric,bumpMap:bump,bumpScale:.023}:{})}));}return materials.get(k);};
  // Elliptical ring topology with profile-defined depth, width, and forward offset.
  function loft(key,rings,segments=24,sculpt=null){
    if(cache.has(key))return cache.get(key);
    const p=[],uv=[],idx=[];
    for(let r=0;r<rings.length;r++){
      const [y,rx,rz,z0=0]=rings[r];
      for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2;let x=Math.sin(a)*rx,z=Math.cos(a)*rz+z0;
        if(sculpt){const d=sculpt(y,a,x,z);x+=d[0];z+=d[1];}
        p.push(x,y,z);uv.push(i/segments,r/(rings.length-1));
      }
    }
    for(let r=0;r<rings.length-1;r++)for(let i=0;i<segments;i++){const a=r*(segments+1)+i,b=a+segments+1;idx.push(a,a+1,b,b,a+1,b+1);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();cache.set(key,g);return g;
  }
  const ellipsoid=(key,x,y,z)=>{if(!cache.has(key)){const g=new T.SphereGeometry(1,16,12);g.scale(x,y,z);cache.set(key,g);}return cache.get(key);};
  const box=(key,x,y,z)=>{if(!cache.has(key))cache.set(key,new T.BoxGeometry(x,y,z));return cache.get(key);};
  const piece=(parent,geo,m,x=0,y=0,z=0,detail=false)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=!detail;o.receiveShadow=true;parent.add(o);if(detail)o.userData.detail=true;return o;};
  function bone(parent,name,x,y,z){const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);return b;}
  const maleTorso=loft('male torso',[[-.13,.01,.01],[-.12,.16,.103],[-.03,.18,.12],[.08,.165,.117],[.24,.19,.13],[.39,.225,.125],[.48,.21,.098],[.535,.09,.079],[.54,.001,.001]],24);
  const femaleTorso=loft('female torso',[[-.13,.01,.01],[-.12,.18,.115],[-.04,.18,.12],[.06,.137,.099],[.2,.156,.123,.017],[.34,.187,.113],[.44,.183,.093],[.49,.077,.071],[.50,.001,.001]],24);
  const headGeo=loft('sculpted head',[[0,.015,.02,.02],[.017,.052,.058,.027],[.045,.076,.073,.019],[.08,.093,.087,.009],[.115,.105,.093,.005],[.145,.109,.094],[.175,.107,.092],[.205,.104,.093,-.002],[.235,.093,.087,-.008],[.26,.060,.058,-.009],[.275,.001,.001,-.01]],40,(y,a,x,z)=>{
    if(Math.cos(a)<.3)return [0,0];const ga=(cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));
    return [0,.038*ga(0,.135,.027,.047)+.021*ga(0,.112,.032,.022)-.014*(ga(-.045,.166,.029,.021)+ga(.045,.166,.029,.021))+.012*(ga(-.064,.117,.035,.035)+ga(.064,.117,.035,.035))+.009*ga(0,.067,.052,.019)];
  });
  const neckGeo=loft('neck',[[0,.05,.049],[.08,.052,.046],[.13,.057,.045]],16);
  const folds=(y,a)=>[Math.sin(y*56+a*3)*.003,Math.sin(y*48-a*3)*.004];
  const upperArm=loft('upper sleeve',[[-.315,.047,.048],[-.27,.063,.062],[-.14,.078,.073],[-.025,.086,.079],[.04,.057,.049],[.07,.001,.001]],24,folds);
  const lowerArm=loft('lower sleeve',[[-.26,.038,.041],[-.235,.044,.047],[-.11,.057,.052],[0,.061,.058],[.04,.035,.037]],24,folds);
  const thigh=loft('trousers thigh',[[-.45,.069,.069],[-.36,.083,.077],[-.17,.105,.09],[-.02,.115,.104],[.07,.08,.075]],24,folds);
  const shin=loft('trousers shin',[[-.42,.054,.056],[-.35,.064,.066],[-.16,.078,.075],[0,.074,.069],[.04,.055,.052]],24,folds);
  const hand=loft('hand',[[-.125,.016,.014,.009],[-.106,.033,.016,.006],[-.063,.039,.021],[0,.025,.023],[.012,.02,.02]],16);
  const shoe=loft('leather shoe',[[0,.001,.001,.04],[.015,.068,.142,.047],[.051,.074,.143,.046],[.102,.061,.105,.014],[.145,.048,.055,-.005],[.16,.001,.001]],20);
  const skirtGeo=loft('tailored skirt',[[-.58,.235,.18],[-.56,.23,.177],[-.32,.20,.15],[-.07,.18,.124],[.02,.153,.105],[.04,.001,.001]],26);
  const helmet=loft('steel helmet',[[0,.124,.136,-.009],[.045,.128,.136,-.009],[.072,.118,.124,-.012],[.115,.091,.101,-.014],[.142,.047,.056,-.013],[.148,.001,.001,-.012]],28);
  const hairGeo=loft('hair cap',[[0,.111,.098,-.008],[.061,.113,.102,-.014],[.108,.107,.099,-.017],[.144,.077,.075,-.01],[.16,.001,.001,-.012]],26);
  const skinColors=[0xdbb79a,0xe3c3a9,0xc5a086,0xd2a88a,0xbb967d], hairColors=[0x31271f,0x5c4736,0x74604b,0x3c3029,0x827972], civColors=[0x59646b,0x6b554b,0x64565a,0x435449,0x65604c,0x514a42];
  const pick=(a,i)=>a[i%a.length];
  return function create(n,index){
    const female=!!n.female,civ=n.civilian||n.friendly,skin=mat(pick(skinColors,index),'skin'),hair=mat(pick(hairColors,index*3),'leather');
    const uniform=mat(civ?pick(civColors,index*3+1):pick([0x596456,0x606655,0x515b4b],index),'cloth');
    const pants=mat(civ?pick(civColors,index+2):0x5a6053),leather=mat(0x322a25,'leather'),black=mat(0x282a27,'leather'),white=mat(0xd8d0c0,'skin'),iris=mat(pick([0x544234,0x3e555b,0x414b35],index),'skin'),metal=mat(0x565b55,'metal');
    const root=new T.Group();root.name='PeriodCharacterV3';
    const h=(female?.96:1)*(0.97+(index%5)*.015);root.scale.set((female?.94:1)*(0.94+(index%4)*.04),h,h);
    const hip=bone(root,'Pelvis',0,.96,0),spine=bone(hip,'Spine',0,0,0);
    piece(spine,female?femaleTorso:maleTorso,uniform);
    piece(hip,ellipsoid('hips',.165,.125,.106),pants,0,-.065,0);
    const regions={torso:{node:spine,center:new T.Vector3(0,.23,0),radius:.24}};
    const head=bone(spine,'Head',0,.555,0);
    piece(spine,neckGeo,skin,0,.46,0);
    const face=piece(head,headGeo,skin,0,0,0);face.scale.set(.95+(index%4)*.03,1+(index%3)*.018,1);
    regions.head={node:head,center:new T.Vector3(0,.14,0),radius:.14};
    for(const side of [-1,1]){
      piece(head,ellipsoid('ear',.019,.044,.025),skin,side*.109,.135,-.012,true);
      const eye=piece(head,ellipsoid('eye',.025,.011,.012),white,side*.045,.166,.086,true);
      piece(head,ellipsoid('iris',.009,.009,.006),iris,side*.045,.166,.097,true);
      const brow=piece(head,ellipsoid('brow',.025,.004,.004),hair,side*.045,.185,.092,true);brow.rotation.z=-side*.08;
    }
    piece(head,ellipsoid('mouth',.033,.005,.009),mat(0x946356,'skin'),0,.066,.094,true);
    if(civ){
      piece(head,hairGeo,hair,0,.124,-.006);
      if(female){piece(head,ellipsoid('bun',.066,.065,.055),hair,0,.135,-.111);for(const side of [-1,1])piece(head,ellipsoid('side curls',.022,.074,.057),hair,side*.096,.154,-.026);}
      else if(index%3===0){piece(head,ellipsoid('felt hat brim',.153,.012,.126),uniform,0,.218,-.003);piece(head,ellipsoid('felt hat crown',.096,.064,.098),uniform,0,.258,-.006);}
    }else{piece(head,helmet,mat(0x525b4f,'metal'),0,.172,-.006);}
    piece(spine,box('waist belt',.345,.055,.236),leather,0,.008,0);
    piece(spine,box('buckle',.055,.048,.025),metal,0,.008,.127,true);
    for(const side of [-1,1]){
      const lapel=piece(spine,box('lapel',.065,.17,.018),civ?mat(0xc3bba7):mat(0x454f43),side*.075,.42,.102,true);lapel.rotation.z=side*.31;
      if(!civ){piece(spine,box('pocket',.12,.12,.027),uniform,side*.105,.3,.131,true);piece(spine,box('ammo pouch',.107,.12,.075),leather,side*.13,.015,.117,true);}
    }
    for(const side of [-1,1]){piece(spine,box('coat welt seam',.015,.29,.016),uniform,side*.14,.21,.126,true);if(!civ)piece(spine,box('shoulder seam',.12,.024,.09),metal,side*.16,.465,.025,true);}
    for(let i=0;i<5;i++)piece(spine,ellipsoid('button',.012,.012,.007),metal,0,.07+i*.067,.137,true);
    if(female&&civ)piece(hip,skirtGeo,pants,0,-.01,0);
    const joints={hip,spine,head};
    for(const [side,suffix] of [[-1,'L'],[1,'R']]){
      const shoulder=bone(spine,'Shoulder'+suffix,side*(female?.193:.23),.44,0);
      shoulder.rotation.z=side*.13;
      piece(shoulder,upperArm,uniform);
      const elbow=bone(shoulder,'Elbow'+suffix,0,-.295,0);
      piece(elbow,lowerArm,uniform);
      const wrist=bone(elbow,'Hand'+suffix,0,-.25,0);
      piece(wrist,hand,skin);piece(wrist,ellipsoid('thumb',.013,.036,.016),skin,-side*.033,-.047,0,true);
      for(let i=0;i<4;i++)piece(wrist,ellipsoid('finger',.008,.033,.01),skin,(i-1.5)*.016,-.104+(i===0?.009:0),.003,true);
      regions['arm'+suffix]={node:shoulder,center:new T.Vector3(0,-.22,0),radius:.18,desc:['hand'+suffix]};
      regions['hand'+suffix]={node:wrist,center:new T.Vector3(0,-.074,0),radius:.075};
      const thighB=bone(hip,'Thigh'+suffix,side*.104,-.05,0);
      piece(thighB,thigh,female&&civ?mat(0x706359,'leather'):pants);
      const knee=bone(thighB,'Knee'+suffix,0,-.42,0);
      piece(knee,shin,civ?(female?mat(0x9c816f,'leather'):pants):black);
      const ankle=bone(knee,'Foot'+suffix,0,-.415,0);
      piece(ankle,shoe,leather,0,-.086,0);
      regions['leg'+suffix]={node:thighB,center:new T.Vector3(0,-.25,0),radius:.21,desc:['foot'+suffix]};
      regions['foot'+suffix]={node:ankle,center:new T.Vector3(0,-.02,.045),radius:.10};
      Object.assign(joints,{['shoulder'+suffix]:shoulder,['elbow'+suffix]:elbow,['wrist'+suffix]:wrist,['thigh'+suffix]:thighB,['knee'+suffix]:knee,['ankle'+suffix]:ankle});
    }
    n.group.add(root);
    return {root,joints,regions,phase:0,detail:true,restHip:.96};
  };
}
export function animateCharacter(n,dt,motion,dist){
 const r=n.rig;if(!r)return;r.smoothMotion=(r.smoothMotion??motion)+(motion-(r.smoothMotion??motion))*(1-Math.exp(-dt*12));motion=r.smoothMotion;const j=r.joints,p=r.phase+=dt*(3+motion*5),stride=Math.sin(p)*Math.min(1,motion);
 r.root.visible=dist<435;
 const detail=dist<27;if(detail!==r.detail){r.detail=detail;r.root.traverse(o=>{if(o.userData.detail)o.visible=detail;});}
 if(dist>125)return;
 const missing=n.damage?.regions||{},disabled=key=>missing[key]?.severed;
 const impaired=disabled('legL')||disabled('legR')||disabled('footL')||disabled('footR');
 j.hip.position.y=r.restHip+(impaired?-.2:Math.abs(stride)*.026);
 j.spine.rotation.z=impaired?Math.sin(p)*.12:stride*.035;
 j.spine.rotation.x=impaired?.24:.045*motion;
 j.head.rotation.y=Math.sin(p*.31)*.085;j.head.rotation.x=-j.spine.rotation.x*.5;
 for(const [side,s] of [[-1,'L'],[1,'R']]){
   const a=stride*side;
   if(!disabled('leg'+s)){j['thigh'+s].rotation.x=a*.48;j['knee'+s].rotation.x=Math.max(0,-a)*.66;}if(!disabled('foot'+s)&&!disabled('leg'+s))j['ankle'+s].rotation.x=-a*.12;
   if(!disabled('arm'+s)){j['shoulder'+s].rotation.x=n.civilian?-a*.40:(motion>.1?-a*.23:-.35);j['elbow'+s].rotation.x=n.civilian?-.13-Math.max(0,a)*.28:-.55;}
 }
}
