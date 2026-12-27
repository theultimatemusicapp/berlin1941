// Original period-inspired street-front shops with real walk-through architecture.
export function createShops(A,{spatial,player,msg,voice}){
 const {THREE:T,scene,M,box,std}=A,shops=[];
 const styles=[
  {id:'bakery',name:'Bäckerei',sub:'BROT · BRÖTCHEN',paint:0x73503e,trim:0x824b36,type:'bread',heal:12,offer:'Bread and rolls'},
  {id:'grocery',name:'Kolonialwaren',sub:'KAFFEE · LEBENSMITTEL',paint:0x555b40,trim:0x3f5e50,type:'food',heal:8,offer:'Food and ration supplies'},
  {id:'apothecary',name:'Apotheke',sub:'ARZNEIMITTEL',paint:0x6f6554,trim:0x46624c,type:'medicine',heal:30,offer:'First-aid supplies'},
  {id:'cafe',name:'Café',sub:'KAFFEE · KUCHEN',paint:0x7b6858,trim:0x864c50,type:'cafe',heal:10,offer:'Coffee and cake'},
  {id:'bookshop',name:'Buchhandlung',sub:'BÜCHER · ZEITSCHRIFTEN',paint:0x655948,trim:0x4d5866,type:'books',heal:0,offer:'Books and newspapers'},
  {id:'radio',name:'Radiohaus',sub:'RADIO · ELEKTRO',paint:0x62665f,trim:0x5a5746,type:'radio',heal:0,offer:'Radios and electrical goods'}
 ];
 const materials={wood:std(0x67452c,{roughness:.8}),dark:std(0x3d2a20),wall:std(0xc5b59e),cream:std(0xe6d6b7),bread:std(0xc18b43),glass:std(0x87a2a5,{transparent:true,opacity:.22,roughness:.15}),black:std(0x292623),white:std(0xe6e0d2),red:std(0x91483e),green:std(0x738566),brass:std(0x9b7950,{metalness:.45,roughness:.5})};
 const floorCanvas=document.createElement('canvas');floorCanvas.width=floorCanvas.height=128;const fc=floorCanvas.getContext('2d');fc.fillStyle='#513e31';fc.fillRect(0,0,128,128);for(let i=0;i<8;i++){fc.fillStyle=i%2?'#765b43':'#866950';fc.fillRect(i*16+1,1,14,126);fc.fillStyle='#65503e';fc.fillRect(i*16+2,(i%3)*38,12,1);}
 const floorTex=new T.CanvasTexture(floorCanvas);floorTex.wrapS=floorTex.wrapT=T.RepeatWrapping;floorTex.repeat.set(4,4);floorTex.colorSpace=T.SRGBColorSpace;
 const floorMat=std(0xffffff,{map:floorTex,roughness:.82});
 const signMat=(title,sub,col)=>{const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#'+col.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,128);ctx.strokeStyle='#d2bd91';ctx.lineWidth=5;ctx.strokeRect(7,7,498,114);ctx.fillStyle='#f5e7c8';ctx.font='bold 44px Georgia';ctx.textAlign='center';ctx.fillText(title,256,54);ctx.font='18px Georgia';ctx.fillText(sub,256,96);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshBasicMaterial({map:t});};
 const clear=(x,z,w,d)=>!spatial.query(x-w/2-1,z-d/2-1,x+w/2+1,z+d/2+1).some(c=>c.max.y>.4&&c.min.y<5);
 const point=(s,x,z,y=0)=>new T.Vector3(s.x+x,y,s.z+z*s.dir);
 function build(style,x,z){
  const dir=z>0?1:-1,w=13,d=10,h=4.5;
  const s={...style,x,z,dir,w,d,used:false,front:z-dir*d/2,interior:new T.Group()};s.interior.name=style.name+' interior';scene.add(s.interior);
  const ext=std(style.paint,{roughness:.85}),trim=std(style.trim),local=(ww,hh,dd,lx,y,lz,mat,col=false,inside=false)=>{
   const p=point(s,lx,lz);const o=box(ww,hh,dd,p.x,y,p.z,mat,col);if(inside)s.interior.add(o);return o;
  };
  const display=(geo,mat,lx,y,lz)=>{const o=new T.Mesh(geo,mat);o.position.copy(point(s,lx,lz,y));o.castShadow=false;s.interior.add(o);return o;};
  // Side and back walls, a real 2.8m clear front opening, windows and roof.
  local(.32,h,d,-w/2,0,0,ext,true);local(.32,h,d,w/2,0,0,ext,true);local(w,h,.32,0,0,d/2,ext,true);
  for(const side of [-1,1]){
   local(3.95,.85,.3,side*3.43,0,-d/2,ext,true);
   local(3.95,1.20,.3,side*3.43,3.3,-d/2,ext,true);
   local(.72,h,.3,side*6.0,0,-d/2,ext,true);
   local(.24,h,.3,side*1.52,0,-d/2,trim,true);
   local(.20,2.50,.28,side*3.43,.85,-d/2,trim,true);
   local(3.75,2.45,.055,side*3.43,.85,-d/2,materials.glass,'shopGlass');
   local(4.04,.22,.55,side*3.43,.73,-d/2,trim);
  }
  local(3.1,1.25,.32,0,3.25,-d/2,ext,true);
  local(w+.45,.25,d+.45,0,h,0,trim,true);
  local(w-.35,.075,d-.35,0,.045,0,floorMat,false);
  local(w, .20, .54,0,.02,-d/2-.2,materials.dark,false);
  const sign=new T.Mesh(new T.PlaneGeometry(8,.95),signMat(style.name,style.sub,style.trim));sign.position.copy(point(s,0,-d/2-.19,3.84));sign.rotation.y=dir===1?Math.PI:0;scene.add(sign);
  // striped fabric awnings on both display windows; the doorway stays visibly open.
  for(const side of [-1,1])for(let i=0;i<7;i++){const a=local(.60,.075,1.15,side*3.6+(i-3)*.6,2.95,-d/2-.56,i%2?materials.cream:trim);a.rotation.x=dir*.17;}
  // shop counter at the rear, display shelving along either side; leave a clear central walking aisle.
  local(5.4,1.0,.82,0,0,d/2-1.95,materials.wood,'shopFurniture',true);
  local(5.55,.10,.97,0,1.0,d/2-1.95,materials.dark,false,true);
  for(const side of [-1,1]){
   local(.67,2.5,5.8,side*5.6,.03,.5,materials.dark,'shopFurniture',true);
   for(let row=0;row<4;row++){local(.84,.08,5.9,side*5.25,.35+row*.52,.5,materials.wood,false,true);
    for(let i=0;i<9;i++){const zz=-2+i*.61,y=.48+row*.52;
     if(style.type==='bread')display(new T.SphereGeometry(.19,8,6),materials.bread,side*5.1,y,zz).scale.set(.9,.6,1.5);
     else if(style.type==='books')local(.25,.33,.09,side*5.12,y-.15,zz,[materials.red,materials.green,materials.cream][i%3],false,true);
     else if(style.type==='radio')local(.37,.28,.37,side*5.1,y-.1,zz,materials.wood,false,true);
     else display(new T.CylinderGeometry(.095,.11,.27,7),[materials.white,materials.green,materials.red][(i+row)%3],side*5.1,y,zz);
    }
   }
  }
  if(style.type==='cafe'){
   for(const side of [-1,1]){local(1,.08,1,side*3,.78,-1,materials.wood,false,true);local(.13,.78,.13,side*3,0,-1,materials.dark,'shopFurniture',true);for(const dz of [-.85,.85])local(.55,.45,.55,side*3,0,-1+dz,materials.wood,'shopFurniture',true);}
  }else{
   for(const side of [-1,1]){local(3,.55,.62,side*3.4,0,-3.8,materials.wood,'shopFurniture',true);for(let i=0;i<6;i++)local(.28,.22,.32,side*3.4+(i-2.5)*.44,.55,-3.8,style.type==='bread'?materials.bread:materials.cream,false,true);}
  }
  local(.28,.18,.28,0,3.55,.4,materials.brass,false,true);local(1.8,.10,.38,0,3.42,.4,M.emissiveWin,false,true);
  s.counter=point(s,0,1.7);s.entry=point(s,0,-d/2-2);s.interior.visible=false;shops.push(s);return s;
 }
 // Select usable real street spaces. Search outward from distinct local districts.
 const desired=[350,210,70,-135,-325,-510];
 for(let i=0;i<styles.length;i++){let chosen=null;
  for(let delta=0;delta<=100&&!chosen;delta+=8)for(const sx of delta===0?[0]:[delta,-delta])for(const side of [i%2===0?1:-1,i%2===0?-1:1]){
   const x=desired[i]+sx,z=side*59;if(clear(x,z,13,10)&&!shops.some(o=>Math.hypot(o.x-x,o.z-z)<20)){chosen=[x,z];break;}
  }
  if(chosen)build(styles[i],...chosen);
 }
 const light=new T.PointLight(0xffd2a0,0,12,2);scene.add(light);
 function inside(p=player.pos){return shops.find(s=>Math.abs(p.x-s.x)<s.w*.5-.15&&Math.abs(p.z-s.z)<s.d*.5-.15&&p.y<4.5)||null;}
 function tick(){let nearest=null,dist=26;for(const s of shops){const d=Math.hypot(player.pos.x-s.x,player.pos.z-s.z);s.interior.visible=d<35;if(d<dist){dist=d;nearest=s;}}light.intensity=nearest?22:0;if(nearest)light.position.copy(point(nearest,0,.3,3.15));}
 function interact(){const s=inside();if(!s||player.inCar||player.inTram||player.pos.distanceTo(s.counter)>2.8)return false;
  if(s.keeper&&!s.keeper.dead)voice?.(s.keeper,["Guten Tag!","Willkommen."]);
  if(s.heal&&!s.used&&player.hp<100){player.hp=Math.min(100,player.hp+s.heal);s.used=true;msg(s.name+': '+s.offer+' · health restored',2600);}
  else msg(s.name+': '+s.offer+(s.used?' · supplies collected':s.heal?' · supplies available when injured':''),2700);return true;
 }
 function hint(){if(player.inCar||player.inTram)return '';const s=inside();if(s)return s.name+(player.pos.distanceTo(s.counter)<2.8?' · E: browse counter':' · walk to the counter');const n=shops.find(s=>player.pos.distanceTo(s.entry)<7);return n?n.name+' · open shop':'';}
 return {shops,tick,inside,interact,hint,snapshot:()=>shops.filter(s=>s.used).map(s=>s.id),restore(ids){for(const s of shops)s.used=Array.isArray(ids)&&ids.includes(s.id);}};
}
