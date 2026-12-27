// Pure damage and intersection logic, independent of the renderer.
export const REGIONS=['head','torso','armL','armR','handL','handR','legL','legR','footL','footR'];
const capacities={head:55,torso:125,armL:48,armR:48,handL:28,handR:28,legL:65,legR:65,footL:33,footR:33};
export function initializeDamage(n){
 if(n.damage)return n.damage;
 const scale=Math.max(.65,Math.min(1.4,(n.maxHp||100)/100));
 n.damage={regions:Object.fromEntries(REGIONS.map(k=>[k,{hp:capacities[k]*scale,severed:false}])),bleeding:[],stagger:0};
 return n.damage;
}
export function applyRegionDamage(n,region,amount,mode='shot',weapon=''){
 const d=initializeDamage(n),r=d.regions[region]||d.regions.torso;
 if(r.severed)return {ignored:true,region};
 const critical=region==='head'||region==='torso';
 r.hp=Math.max(0,r.hp-amount);
 const canSever=mode==='blast'||mode==='shot'||['knife','crowbar','pickaxe'].includes(weapon);
 const severed=region!=='torso'&&r.hp<=0&&canSever;
 if(severed){
   r.severed=true;
   if(region.startsWith('arm'))d.regions['hand'+region.at(-1)].severed=true;
   if(region.startsWith('leg'))d.regions['foot'+region.at(-1)].severed=true;
 }
 const hpLoss=amount*(critical?(region==='head'?1.22:1):.26);
 n.hp=Math.max(0,n.hp-hpLoss);d.stagger=.22;
 if(critical&&r.hp<=0)n.hp=0;
 return {region,severed,critical,killed:n.hp<=0};
}
export function injuryMobility(n){
 const r=n.damage?.regions;if(!r)return 1;
 let count=0;for(const s of ['L','R'])if(r['leg'+s].severed||r['foot'+s].severed)count++;
 return count===2?.07:count===1?.36:1;
}
export function canFire(n){const r=n.damage?.regions;return !r||(!r.armR.severed&&!r.handR.severed);}
export function segmentBox(start,end,min,max){
 let lo=0,hi=1,axis='z',sign=1;
 for(const k of ['x','y','z']){
   const v=end[k]-start[k];
   if(Math.abs(v)<1e-9){if(start[k]<min[k]||start[k]>max[k])return null;continue;}
   let a=(min[k]-start[k])/v,b=(max[k]-start[k])/v,sgn=-1;
   if(a>b){const t=a;a=b;b=t;sgn=1;}
   if(a>lo){lo=a;axis=k;sign=sgn;}
   hi=Math.min(hi,b);if(lo>hi)return null;
 }
 return {t:lo,axis,sign};
}
export function segmentSphere(start,end,center,radius){
 const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z,ox=start.x-center.x,oy=start.y-center.y,oz=start.z-center.z;
 const a=dx*dx+dy*dy+dz*dz,c=ox*ox+oy*oy+oz*oz-radius*radius;
 if(c<=0)return 0;if(a<1e-10)return null;
 const b=2*(dx*ox+dy*oy+dz*oz),disc=b*b-4*a*c;if(disc<0)return null;
 const t=(-b-Math.sqrt(disc))/(2*a);return t>=0&&t<=1?t:null;
}
export function regionAt(T,n,point){
 const regions=n.rig?.regions;if(regions){n.group.updateMatrixWorld(true);let best='torso',dist=Infinity;
  for(const [key,r] of Object.entries(regions)){if(n.damage?.regions[key]?.severed)continue;
   const p=r.node.localToWorld(r.center.clone()),v=p.distanceTo(point)/r.radius;if(v<dist){dist=v;best=key;}}
  return best;
 }
 const p=point.clone().sub(n.pos);p.applyAxisAngle(new T.Vector3(0,1,0),-n.group.rotation.y);
 if(p.y>1.55)return 'head';if(p.y<.24)return p.x<0?'footL':'footR';if(p.y<.88)return p.x<0?'legL':'legR';
 if(Math.abs(p.x)>.25)return (p.y<1.15?'hand':'arm')+(p.x<0?'L':'R');return 'torso';
}
// Open a rectangular passage through a thin wall; resulting pieces are solid AABBs.
// A wide building block is handled as a surface impact, never as an invisible tunnel.
export function splitWall(min,max,point,radius){
 const axis=(max.x-min.x)<(max.z-min.z)?'x':'z',along=axis==='x'?'z':'x';
 if(max[axis]-min[axis]>2.8||max.y-min.y<1.8)return null;
 const a=Math.max(min[along],point[along]-radius),b=Math.min(max[along],point[along]+radius);
 const bottom=Math.max(min.y,point.y-radius),top=Math.min(max.y,point.y+radius);
 if(b-a<.6||top-bottom<.8)return null;
 const out=[];
 const add=(aa,bb,yy,zz)=>{if(bb-aa<.025||zz-yy<.025)return;const lo={...min},hi={...max};lo[along]=aa;hi[along]=bb;lo.y=yy;hi.y=zz;out.push({min:lo,max:hi});};
 add(min[along],a,min.y,max.y);add(b,max[along],min.y,max.y);add(a,b,min.y,bottom);add(a,b,top,max.y);
 return {pieces:out,axis,along,a,b,bottom,top};
}
