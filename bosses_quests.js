import {createRoboBoss} from './robo-boss-v8.js?v=10';
// Hitler boss, Himmler + henchmen, and the Schindler basement rescue side quest
export function setupBossesAndQuests(A){
  const { THREE, scene, M, std, box, cyl, cone, shadow, npcs, player, msg, makeNPC, makeCar, hitNPC, spawnBlood } = A;

  const targets=[];
  const friendly=[];
  let hitler=null;
  let victory=false;
  const quest={stage:0, guards:[], civilians:[], schindler:null, escapePos:new THREE.Vector3(-470,0,215), cellarPos:new THREE.Vector3(-560,0,205), alarm:false, timer:0, rescuedCount:0};

  // ------------------------------------------------------------ detention yard / hideout (wooden shacks + gate)
  function buildCellar(){
    const X=-560, Z=205, W=110, D=70;
    const wood=M.woodTex || std(0x7a5a3a,{roughness:0.95});
    const dark=std(0x3a332d,{roughness:1});
    // ground yard
    box(W,0.15,D,X,0,Z,dark,false);
    // fence perimeter with gate opening on east side
    const ex=X+W/2, wx=X-W/2, nz=Z-D/2, sz=Z+D/2;
    for(let x=wx; x<=ex; x+=4){ cyl(0.08,0.08,3.2,x,0,nz,std(0x6a6a62),6); cyl(0.08,0.08,3.2,x,0,sz,std(0x6a6a62),6); }
    for(let z=nz; z<=sz; z+=4){ cyl(0.08,0.08,3.2,wx,0,z,std(0x6a6a62),6); }
    // east fence with gate gap
    for(let z=nz; z<=Z-8; z+=4){ cyl(0.08,0.08,3.2,ex,0,z,std(0x6a6a62),6); }
    for(let z=Z+8; z<=sz; z+=4){ cyl(0.08,0.08,3.2,ex,0,z,std(0x6a6a62),6); }
    // horizontal rails
    for(const y of [1.0,2.0,3.0]){ box(W,0.06,0.06,X,y,nz,std(0x777777,{metalness:0.4,roughness:0.6}),false); box(W,0.06,0.06,X,y,sz,std(0x777777,{metalness:0.4,roughness:0.6}),false); box(0.06,0.06,D,wx,y,Z,std(0x777777,{metalness:0.4,roughness:0.6}),false); }
    // gate frame
    box(0.5,3.4,0.5,ex,0,Z-8,M.darkSteel,true); box(0.5,3.4,0.5,ex,0,Z+8,M.darkSteel,true);
    box(0.5,0.4,16,ex,3.0,Z,M.darkSteel,false);
    // train-track entrance (rails on ground leading to gate)
    for(const zz of [Z-2.2, Z+2.2]) box(30,0.08,0.25,ex+15,0.05,zz,std(0x7a7a7a,{metalness:0.6,roughness:0.4}),false);
    for(let x=ex; x<=ex+30; x+=2.2) box(0.35,0.06,5.2,x,0.04,Z,std(0x6a4a2f,{roughness:1}),false);

    // wooden shacks inside
    function shack(sx,sz,sw=14,sd=10){
      box(sw,0.2,sd,sx,0,sz,wood,false);
      box(sw,3.0,0.4,sx,0,sz-sd/2,wood,true);
      box(sw,3.0,0.4,sx,0,sz+sd/2,wood,true);
      box(0.4,3.0,sd,sx-sw/2,0,sz,wood,true);
      box(0.4,3.0,sd,sx+sw/2,0,sz,wood,true);
      // roof
      const roof=new THREE.Mesh(new THREE.BoxGeometry(sw+0.8,0.3,sd+0.8), std(0x5a4634,{roughness:1}));
      roof.position.set(sx,3.2,sz); roof.castShadow=true; roof.receiveShadow=true; scene.add(roof);
      // doorway
      box(1.6,2.4,0.5,sx+sw/2-0.2,0,sz,wood,false);
      // small window
      const win=new THREE.Mesh(new THREE.BoxGeometry(1.2,0.9,0.1), M.glass); win.position.set(sx,1.8,sz+sd/2+0.2); scene.add(win);
    }
    shack(X-25,Z-15,16,10);
    shack(X-25,Z+15,16,10);
    shack(X+10,Z-18,14,9);
    shack(X+10,Z+18,14,9);

    // warning sign (generic)
    box(0.3,2.6,10,ex+1.2,1.4,Z,M.stoneLight,false);
    const signTex = (()=>{ const c=document.createElement('canvas'); c.width=256; c.height=96; const ctx=c.getContext('2d'); ctx.fillStyle='#d8d2c2'; ctx.fillRect(0,0,256,96); ctx.fillStyle='#8a1a1a'; ctx.font='bold 28px Georgia'; ctx.textAlign='center'; ctx.fillText('RESTRICTED AREA',128,58); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; })();
    const sm=new THREE.Mesh(new THREE.PlaneGeometry(6,1.2), new THREE.MeshBasicMaterial({map:signTex})); sm.position.set(ex+1.4,2.8,Z); sm.rotation.y=Math.PI/2; scene.add(sm);

    // escape truck outside gate
    makeCar(quest.escapePos.x,quest.escapePos.z,0x4a4d45,'truck',Math.PI/2);
  }
  buildCellar();

  // ------------------------------------------------------------ named villain builder
  function makeVillain(name,x,z,opts={}){
    const n=makeNPC(x,z,true);
    n.name=name; n.boss=!!opts.boss; n.hp=opts.hp||220; n.maxHp=n.hp;
    n.villain=true; n.speed=opts.speed||1.5; n.fireCd=1.0;
    n.fireRange=opts.range||34; n.dmg=opts.dmg||8;
    targets.push(n);
    const hg=n.head;
    if(opts.hitler){
      hitler=n;
      // remove steel helmet -> parted hair + toothbrush moustache + red armband
      n.helm.visible=false;
      const hair=std(0x2b241d);
      const cap=new THREE.Mesh(new THREE.SphereGeometry(0.205,12,8,0,Math.PI*2,0,Math.PI*0.55),hair);
      cap.position.set(0,0.07,0.01); cap.scale.set(0.95,0.7,1.0); hg.add(cap);
      const part=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.05,0.16),hair);
      part.position.set(-0.05,0.13,0.15); part.rotation.y=0.25; hg.add(part);
      const stache=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.035,0.03),hair);
      stache.position.set(0,-0.075,0.205); hg.add(stache);
      // red swastika armband on left sleeve (historical)
      const band=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.10,0.12,10),M.red);
      band.position.set(0,0.42,0); n.armL.add(band);
      // remove rifle, attach MG42 "battling gun"
      n.group.remove(n.group.children.find(c=>c.children && c.children.length>2 && c.position.z>0.2));
      const mg=new THREE.Group(); mg.position.set(0.30,1.28,0.55);
      const body=new THREE.Mesh(new THREE.BoxGeometry(0.18,0.18,0.95),M.steelTex); mg.add(body);
      const barrel=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,1.35,8),M.darkSteel);
      barrel.rotation.x=Math.PI/2; barrel.position.set(0,0.03,1.05); mg.add(barrel);
      const bipod1=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.55,6),M.darkSteel);
      bipod1.position.set(-0.16,-0.25,0.95); bipod1.rotation.z=0.5; mg.add(bipod1);
      const bipod2=bipod1.clone(); bipod2.position.x=0.16; bipod2.rotation.z=-0.5; mg.add(bipod2);
      const drum=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.14,0.10,10),M.steelTex);
      drum.rotation.z=Math.PI/2; drum.position.set(0.14,-0.08,0.1); mg.add(drum);
      const sight=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.09,0.18),M.darkSteel);
      sight.position.set(0,0.14,0.35); mg.add(sight);
      n.group.add(mg); n.gun=mg;
      n.group.scale.setScalar(1.06);
      n.mecha=createRoboBoss(A,n); n.name='ROBO-HITLER';
    } else if(opts.himmler){
      // round glasses + black collar + MP40
      for(const sx of [-0.09,0.09]){
        const rim=new THREE.Mesh(new THREE.TorusGeometry(0.045,0.008,6,12),M.steelTex);
        rim.position.set(sx,0.04,0.205); hg.add(rim);
      }
      const mp=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.75,8),M.steelTex);
      mp.rotation.x=Math.PI/2; mp.position.set(0.30,1.25,0.65); n.group.add(mp);
    } else if(opts.goering){
      // Luftwaffe blue-grey + decorations + heavy build
      n.group.scale.set(1.18,1.04,1.18);
      for(let i=0;i<3;i++){
        const medal=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.08,0.02),M.gold);
        medal.position.set(-0.14+i*0.10,1.52,0.27); n.group.add(medal);
      }
    } else {
      // MP40 for henchmen
      const mp=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.65,8),M.steelTex);
      mp.rotation.x=Math.PI/2; mp.position.set(0.30,1.24,0.60); n.group.add(mp);
    }
    return n;
  }

  // Hitler at the Brandenburg Gate (final boss)
  makeVillain('ADOLF HITLER', -710, 0, {boss:true,hitler:true,hp:2200,dmg:14,range:70,speed:1.35});
  // Himmler & henchmen spread along the route
  makeVillain('HEINRICH HIMMLER', -890, 12, {himmler:true,hp:320,dmg:9,range:40});
  makeVillain('HERMANN GÖRING', -700, 45, {goering:true,hp:300,dmg:9,range:38});
  makeVillain('RUDOLF HESS', -560, -35, {hp:220,dmg:8});
  makeVillain('MARTIN BORMANN', -790, -55, {hp:240,dmg:8});
  makeVillain('JOACHIM VON RIBBENTROP', -420, -35, {hp:200,dmg:7});
  makeVillain('WILHELM KEITEL', -620, 35, {hp:230,dmg:8});
  makeVillain('JOSEF GOEBBELS', -150, -20, {hp:190,dmg:7});
  makeVillain('ALBERT SPEER', 40, 25, {hp:190,dmg:7});

  // ------------------------------------------------------------ Schindler + hidden Jewish civilians
  function makeCivilian(name,x,z,scale=1,suit=false,armband=false){
    const g=new THREE.Group(); g.position.set(x,0,z); g.scale.setScalar(scale);
    const coat=std(suit?0x2b2c30:(Math.random()<0.5?0x5b5348:0x4a5560),{roughness:0.95});
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(0.26,0.48,4,8),coat);
    torso.scale.set(1,1,0.75); torso.position.y=1.36; shadow(torso); g.add(torso);
    const legs=new THREE.Mesh(new THREE.CapsuleGeometry(0.20,0.62,4,8),std(0x3d3a35));
    legs.position.y=0.56; shadow(legs); g.add(legs);
    const head=new THREE.Mesh(new THREE.SphereGeometry(0.19,10,8),M.skin);
    head.scale.set(0.92,1.1,0.95); head.position.y=1.92; shadow(head); g.add(head);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(0.20,10,6,0,Math.PI*2,0,Math.PI*0.55),std(0x2a201a));
    hair.position.y=1.97; g.add(hair);
    for(const sx of [-0.09,0.09]){
      const eye=new THREE.Mesh(new THREE.SphereGeometry(0.022,6,5),std(0x1d1b18));
      eye.position.set(sx,1.94,0.175); g.add(eye);
    }
    const nose=new THREE.Mesh(new THREE.ConeGeometry(0.035,0.08,6),M.skin);
    nose.rotation.x=Math.PI/2; nose.position.set(0,1.88,0.19); g.add(nose);
    if(suit){
      // fedora + tie
      const brim=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.27,0.03,12),std(0x242426));
      brim.position.y=2.10; g.add(brim);
      const crown=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.19,0.16,12),std(0x242426));
      crown.position.y=2.19; g.add(crown);
      const tie=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.30,0.02),std(0x6e2020));
      tie.position.set(0,1.55,0.21); g.add(tie);
    }
    const sd=new THREE.Mesh(new THREE.CircleGeometry(0.4,10),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:0.25,depthWrite:false}));
    sd.rotation.x=-Math.PI/2; sd.position.y=0.03; g.add(sd);
    // forced identification armband (historical, anti-Nazi rescue context)
    if(armband){
      const band=new THREE.Mesh(new THREE.CylinderGeometry(0.085,0.085,0.14,12), new THREE.MeshStandardMaterial({color:0xf2e7c6,roughness:0.9}));
      band.position.set(-0.30,1.18,0); band.rotation.z=0.25; g.add(band);
      const starMat=new THREE.MeshBasicMaterial({color:0x2a4fa8});
      const t1=new THREE.Mesh(new THREE.CircleGeometry(0.045,3), starMat); t1.position.set(-0.30,1.18,0.09); t1.rotation.z=0.25; g.add(t1);
      const t2=new THREE.Mesh(new THREE.CircleGeometry(0.045,3), starMat); t2.position.set(-0.30,1.18,0.091); t2.rotation.z=Math.PI+0.25; g.add(t2);
    }
    scene.add(g);
    const ent={group:g,pos:new THREE.Vector3(x,0,z),name,hp:9999,dead:false,friendly:true,
               angle:Math.random()*Math.PI*2,speed:2.2,phase:Math.random()*6,follow:false};
    npcs.push(ent); return ent;
  }
  quest.schindler=makeCivilian('OSKAR SCHINDLER',-585,0.0+205,1.02,true);
  quest.civilians=[
    makeCivilian('HIDDEN FAMILY',-590,194,0.98,false,true),
    makeCivilian('HIDDEN FAMILY',-585,216,1.0,false,true),
    makeCivilian('HIDDEN CHILD',-600,208,0.68,false,true),
    makeCivilian('HIDDEN FAMILY',-570,220,1.02,false,true),
    makeCivilian('HIDDEN FAMILY',-565,190,0.96,false,true),
  ];
  // Cellar guards
  for(const [x,z] of [[-520,205],[-545,190],[-535,222],[-610,205]]){
    const gd=makeNPC(x,z,true);
    gd.name='CELLAR GUARD'; gd.hp=95; gd.maxHp=95; gd.villain=false; gd.guard=true;
    gd.speed=1.4; gd.fireCd=1.2; gd.fireRange=28; gd.dmg=6;
    quest.guards.push(gd);
  }

  // ------------------------------------------------------------ boss / villain AI & quest update
  function fireAt(n,target,dmg,tracerColor=0xffc04a){
    const from=new THREE.Vector3(n.pos.x,1.55,n.pos.z);
    const to=new THREE.Vector3(target.pos.x,1.45,target.pos.z);
    const dist=from.distanceTo(to);
    const dir=to.clone().sub(from).normalize();
    const spread=n.boss?0.045:0.075;
    dir.x+=(Math.random()-0.5)*spread; dir.z+=(Math.random()-0.5)*spread; dir.normalize();
    const tr=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.05,Math.min(dist,45)),new THREE.MeshBasicMaterial({color:tracerColor}));
    tr.position.copy(from.clone().addScaledVector(dir,Math.min(dist,45)/2));
    tr.lookAt(from.clone().add(dir)); scene.add(tr);
    A.gibs.push({mesh:tr,life:0.09,part:'flash'});
    if(!(player.spawnProtect>0)&&Math.random()<(n.boss?0.62:0.42)){
      player.hp=Math.max(0,player.hp-dmg);
      msg('Hit by '+(n.boss?'MG42!':'gunfire!')+' HP '+Math.round(player.hp),700);
    }
  }
  function update(dt){
    // rescue alarm when player enters detention yard
    const inCamp = Math.abs(player.pos.x-quest.cellarPos.x) < 75 && Math.abs(player.pos.z-quest.cellarPos.z) < 50;
    if(inCamp && !quest.alarm && quest.stage < 4){
      quest.alarm=true; quest.timer=60; msg('ALARM! Tag each captive with HANDS (press 1, then F) and get them out in 60s!', 4000);
      try{ const u=new SpeechSynthesisUtterance('Schnell! Rette sie!'); u.lang='de-DE'; speechSynthesis.speak(u);}catch(e){}
    }
    if(quest.alarm && quest.timer>0 && quest.stage < 4 && quest.stage !== 2){
      quest.timer -= dt;
      if(quest.timer <= 0){
        quest.timer=0;
        for(const c of quest.civilians){ if(!c.rescued && !c.dead && !c.captured){ c.captured=true; c.group.visible=false; } }
        if(quest.stage < 4) msg('Time ran out! Some captives were taken by guards.', 3000);
      }
    }
    // hostile named villains + guards fire
    for(const n of targets.concat(quest.guards)){
      if(n.dead||n.mecha) continue;
      const d=Math.hypot(player.pos.x-n.pos.x,player.pos.z-n.pos.z);
      if(d<n.fireRange && (player.wanted>0 || n.boss || n.guard)){
        n.angle=Math.atan2(player.pos.x-n.pos.x,player.pos.z-n.pos.z);
        n.fireCd-=dt;
        if(n.fireCd<=0){
          n.fireCd=n.boss?0.42:(n.guard?1.3:0.95);
          if(n.boss){ if(Math.random()<0.08 && window.speakGerman) window.speakGerman('boss');
            fireAt(n,player,n.dmg*0.55);
            setTimeout(()=>{ if(!n.dead && player.hp>0) fireAt(n,player,n.dmg*0.55); },90);
          } else fireAt(n,player,n.dmg);
        }
      }
    }
    hitler.mecha.tick(dt);
    // quest state machine
    const aliveGuards=quest.guards.filter(g=>!g.dead).length;
    const inCellar=Math.abs(player.pos.x-quest.cellarPos.x)<52 && Math.abs(player.pos.z-quest.cellarPos.z)<28;
    if(quest.stage===0 && inCellar){
      quest.stage=1;
      msg(aliveGuards>0?`SECRET BASEMENT FOUND — clear ${aliveGuards} guards!`:'SECRET BASEMENT FOUND — speak to Schindler (E)',2500);
    }
    if(quest.stage===1 && aliveGuards===0){
      quest.stage=2;
      msg('Guards cleared! Speak to Oskar Schindler (E)',2500);
    }
    if(quest.stage===3){
      // civilians follow player
      for(const c of quest.civilians){
        if(!c.rescued||!c.follow||c.dead||c.captured||c.saved)continue;
        if(Math.hypot(c.pos.x-quest.escapePos.x,c.pos.z-quest.escapePos.z)<12){c.saved=true;c.follow=false;continue;}
        const d=Math.hypot(player.pos.x-c.pos.x,player.pos.z-c.pos.z);
        if(d>4.5 && d<120){
          const a=Math.atan2(player.pos.x-c.pos.x,player.pos.z-c.pos.z);
          c.pos.x+=Math.sin(a)*c.speed*dt; c.pos.z+=Math.cos(a)*c.speed*dt;
          c.angle=a; c.group.position.set(c.pos.x,0,c.pos.z); c.group.rotation.y=a;
        }
      }
      const allSafe=quest.civilians.every(c=>c.saved);
      if(allSafe){
        quest.stage=4; player.score+=1000;
        msg('SIDE QUEST COMPLETE: Familien gerettet! Families saved! +1000',4000);
      }
    }
  }
  function interact(){
    if(player.inCar) return false;
    // tag captives with hands
    for(const c of quest.civilians){
      if(c.dead || c.rescued || c.captured) continue;
      const d=Math.hypot(player.pos.x-c.pos.x,player.pos.z-c.pos.z);
      if(d<2.4){
        if(player.weapon !== 'hands'){ msg('Use HANDS (press 1) then press F to tag/rescue.'); return true; }
        c.rescued=true; c.follow=true; quest.rescuedCount=(quest.rescuedCount||0)+1;
        quest.stage=Math.max(quest.stage,3);
        msg('Rescued: '+c.name+' ('+quest.civilians.filter(x=>x.rescued).length+'/'+quest.civilians.length+')');
        return true;
      }
    }
    const d=Math.hypot(player.pos.x-quest.schindler.pos.x,player.pos.z-quest.schindler.pos.z);
    if(d<5){
      if(quest.civilians.some(c=>c.rescued && !c.saved)){
        for(const c of quest.civilians){ if(c.rescued) c.follow=true; }
        quest.stage=3;
        msg('SCHINDLER: "Schnell — zum Lastwagen! Die Familien müssen raus!"',4000);
        if(window.speakGerman) window.speakGerman('schindler', true);
      } else {
        msg('SCHINDLER: "Im Hof sind sie versteckt. Geh rein, Hände (1), dann F um jeden zu retten!"',3500);
        if(window.speakGerman) window.speakGerman('schindler', true);
      }
      return true;
    }
    return false;
  }
  function onNPCKilled(n){
    if(!n.name) return;
    if(n===hitler && !victory){
      victory=true; player.score+=3000;
      msg('ADOLF HITLER ELIMINATED — BERLIN BEFREIT / BERLIN LIBERATED! +3000',6000);
    } else if(targets.includes(n)){
      player.score+=500;
      msg(n.name+' ELIMINATED! +500',3000);
    } else if(n.guard){
      const left=quest.guards.filter(g=>!g.dead).length;
      if(left>0) msg('Cellar guard down — '+left+' remaining',1600);
    }
  }
  function hudHTML(){
    let out='';
    if(hitler && !hitler.dead && Math.hypot(player.pos.x-hitler.pos.x,player.pos.z-hitler.pos.z)<130){
      const pct=Math.max(0,hitler.hp/hitler.maxHp*100);
      out+=`<div style="position:fixed;left:50%;top:128px;transform:translateX(-50%);width:min(360px,90vw);color:#fff;text-shadow:0 1px 3px #000;z-index:10;text-align:center;font-size:13px">
        <b>ROBO-HITLER — PHASE ${hitler.mecha.phase}/3</b>
        <div style="color:#ffcc86;font-size:12px;margin:3px">${hitler.mecha.warning}</div>
        <div style="height:12px;background:#2a2a2a;border:1px solid #888;margin-top:3px"><div style="height:100%;width:${pct}%;background:#c02727"></div></div>
      </div>`;
    }
    const dead=targets.filter(t=>t.dead).length;
    const left=quest.civilians.filter(c=>!c.dead&&!c.rescued&&!c.captured).length;
    const timerTxt = (quest.alarm && quest.stage<4 && left>0) ? ` | TIME ${Math.max(0,Math.ceil(quest.timer))}s` : '';
    const qText=quest.stage===0?'Find Schindler\'s detention yard (yellow S on map)':
                (quest.stage>=1 && left>0)?`Enter yard, use HANDS (1) + F to tag captives (${left} left)${timerTxt}`:
                quest.stage===3?'Escort rescued families to the green escape truck':
                quest.stage===4?'SIDE QUEST COMPLETE: Hidden families saved':
                'Speak to Schindler (E) / rescue captives';
    out+=`<div class="questTargets" style="position:fixed;right:14px;top:36px;color:#f2e9d8;text-shadow:0 1px 2px #000;z-index:10;font-size:11px;line-height:1.35;text-align:right">
      <b>BOSS TARGETS ${dead}/${targets.length}</b><br>`+
      targets.map(t=>`${t.dead?'<span style="color:#7f7">✓</span> <s>':''}${t.name}${t.dead?'</s>':''}`).join('<br>')+
      `<br><br><b>SIDE QUEST</b><br>${qText}</div>`;
    if(Math.hypot(player.pos.x-quest.schindler.pos.x,player.pos.z-quest.schindler.pos.z)<6 && !player.inCar)
      out+=`<div style="position:fixed;left:50%;top:76px;transform:translateX(-50%);color:#ffe9a8;text-shadow:0 1px 3px #000;z-index:12;font-size:15px">Press E to speak with Oskar Schindler</div>`;
    if(victory && hitler.mecha.fall>=2.5) out+=`<div style="position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);color:#ffe9a8;text-shadow:0 2px 8px #000;z-index:15;font-size:34px;font-weight:bold;text-align:center">BERLIN LIBERATED<br><span style="font-size:16px">Hitler defeated — press R to continue exploring</span></div>`;
    return out;
  }
  function drawMinimap(mc,mapX,mapZ){
    // boss + Schindler basement + escape truck markers
    if(hitler && !hitler.dead){ mc.fillStyle='#f33'; mc.fillRect(mapX(hitler.pos.x)-3,mapZ(hitler.pos.z)-3,6,6); }
    if(quest.stage<4){
      mc.fillStyle='#fd0'; mc.font='bold 10px sans-serif'; mc.fillText('S',mapX(quest.cellarPos.x)-3,mapZ(quest.cellarPos.z)+3);
      mc.fillStyle='#3c3'; mc.fillText('E',mapX(quest.escapePos.x)-3,mapZ(quest.escapePos.z)+3);
    }
  }
  function snapshot(){
    const serialize=n=>({x:n.pos.x,z:n.pos.z,hp:n.hp,dead:!!n.dead,rescued:!!n.rescued,follow:!!n.follow,captured:!!n.captured,saved:!!n.saved});
    return {robo:{introduced:hitler.mecha.introduced},stage:quest.stage,alarm:quest.alarm,timer:quest.timer,rescuedCount:quest.rescuedCount,victory,targets:targets.map(serialize),guards:quest.guards.map(serialize),civilians:quest.civilians.map(serialize)};
  }
  function restore(s){
    if(!s||!Number.isInteger(s.stage)||s.stage<0||s.stage>4)return;
    quest.stage=s.stage;quest.alarm=!!s.alarm;quest.timer=Math.max(0,Number(s.timer)||0);quest.rescuedCount=Number(s.rescuedCount)||0;victory=!!s.victory;
    for(const [list,state] of [[targets,s.targets],[quest.guards,s.guards],[quest.civilians,s.civilians]]){
      if(!Array.isArray(state)||state.length!==list.length)continue;
      list.forEach((n,i)=>{const v=state[i];if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z))return;n.pos.x=v.x;n.pos.z=v.z;n.group.position.x=v.x;n.group.position.z=v.z;if(Number.isFinite(v.hp))n.hp=v.hp;for(const k of ['dead','rescued','follow','captured','saved'])n[k]=!!v[k];n.group.visible=!n.dead&&!n.captured;});
    }
    hitler.mecha.restore(s.robo);
  }
  return {update,interact,onNPCKilled,hudHTML,drawMinimap,targets,quest,snapshot,restore,robo:hitler.mecha};
}
