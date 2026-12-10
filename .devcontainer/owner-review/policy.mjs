export const ports=Object.freeze({combined:3000,"pr-18":3001,"pr-6":3002,"pr-12":3003,"pr-23":3004,"pr-24":3005,"pr-25":3006});
export const isSha=x=>typeof x==="string"&&/^[0-9a-f]{40}$/.test(x);
export function validateManifest(m){
  if(m?.schema!==1||!isSha(m.applicationBase)||!Array.isArray(m.profiles))throw Error("Invalid review manifest");
  const seen=new Set();
  for(const p of m.profiles){
    if(!Object.hasOwn(ports,p.id)||seen.has(p.id)||p.port!==ports[p.id]||typeof p.active!=="boolean"||typeof p.title!=="string"||!p.title||p.title.length>100)throw Error("Invalid review slot");
    seen.add(p.id);
    if(p.id==="combined"){
      if(p.ref||p.revision||p.implementation)throw Error("Combined is resolved from its own ref");
    }else if(p.ref!=="review/feature-"+p.id.slice(3)||!isSha(p.revision)||!isSha(p.implementation))throw Error("Unpinned feature");
  }
  if(seen.size!==Object.keys(ports).length)throw Error("Incomplete slots");
  if(!m.profiles.find(p=>p.id==="combined").active&&m.profiles.some(p=>p.active))throw Error("Features require combined review");
  return m;
}
export function validateProfile(p,record,base){
  if(record?.schema!==1||record.id!==p.id||record.port!==p.port||record.implementation!==p.implementation||record.applicationBase!==base||record.title!==p.title)throw Error("Feature profile mismatch");
}
