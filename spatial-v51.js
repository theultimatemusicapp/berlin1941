// Static-world broad phase. Handles large colliders separately and wall mutations immediately.
export function createColliderStore(cellSize=32){
 const items=[],cells=new Map(),oversized=new Set(),entries=new WeakMap();
 let serial=0,queries=0,candidates=0,baseline=0;
 const key=(x,z)=>x+','+z;
 function index(c){const x0=Math.floor(c.min.x/cellSize),x1=Math.floor(c.max.x/cellSize),z0=Math.floor(c.min.z/cellSize),z1=Math.floor(c.max.z/cellSize);
  const e={order:serial++,keys:[]};entries.set(c,e);
  if((x1-x0+1)*(z1-z0+1)>128){oversized.add(c);return;}
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=key(x,z);let bucket=cells.get(k);if(!bucket)cells.set(k,bucket=new Set());bucket.add(c);e.keys.push(k);}
 }
 function remove(c){const e=entries.get(c);if(!e)return;for(const k of e.keys){const b=cells.get(k);b?.delete(c);if(!b?.size)cells.delete(k);}oversized.delete(c);entries.delete(c);}
 Object.defineProperties(items,{
  push:{value:function(...added){for(const c of added)index(c);return Array.prototype.push.apply(this,added);}},
  splice:{value:function(...args){const gone=Array.prototype.splice.apply(this,args);for(const c of gone)remove(c);for(const c of args.slice(2))index(c);return gone;}}
 });
 function query(x0,z0,x1,z1){
  queries++;baseline+=items.length;
  const minX=Math.min(x0,x1),maxX=Math.max(x0,x1),minZ=Math.min(z0,z1),maxZ=Math.max(z0,z1);
  const ax=Math.floor(minX/cellSize),bx=Math.floor(maxX/cellSize),az=Math.floor(minZ/cellSize),bz=Math.floor(maxZ/cellSize);
  const result=new Set();
  const accept=c=>{if(c.max.x>=minX&&c.min.x<=maxX&&c.max.z>=minZ&&c.min.z<=maxZ)result.add(c);};
  if((bx-ax+1)*(bz-az+1)>1024){for(const c of items)accept(c);}
  else{for(let x=ax;x<=bx;x++)for(let z=az;z<=bz;z++){const bucket=cells.get(key(x,z));if(bucket)for(const c of bucket)accept(c);}for(const c of oversized)accept(c);}
  const out=Array.from(result);out.sort((a,b)=>entries.get(a).order-entries.get(b).order);candidates+=out.length;return out;
 }
 return {items,query,near:(x,z,r)=>query(x-r,z-r,x+r,z+r),stats:()=>({queries,candidates,baseline,cells:cells.size,colliders:items.length}),resetStats(){queries=candidates=baseline=0;}};
}
