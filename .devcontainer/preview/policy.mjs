export const ports = Object.freeze({combined:3000,"pr-18":3001,"pr-6":3002,"pr-12":3003,"pr-23":3004,"pr-24":3005,"pr-25":3006});
export const isSha = s => typeof s === "string" && /^[0-9a-f]{40}$/.test(s);
export function validate(plan) {
  if (plan?.schema !== 1 || !isSha(plan.applicationBase) || !Array.isArray(plan.profiles)) throw Error("Invalid registry");
  const seen = new Set();
  for (const p of plan.profiles) {
    if (!Object.hasOwn(ports,p.id) || seen.has(p.id) || p.port !== ports[p.id] ||
        typeof p.active !== "boolean" || typeof p.title !== "string" || !p.title || p.title.length > 100)
      throw Error("Invalid or duplicate profile");
    seen.add(p.id);
    if (p.id === "combined" ? p.source !== "combined" || p.implementation !== null : !isSha(p.implementation))
      throw Error("Invalid implementation");
    if (p.source !== "combined" && (!isSha(p.source) || !isSha(p.combinedBase)))
      throw Error("Unpinned distinct source");
  }
  if (seen.size !== Object.keys(ports).length) throw Error("Registry must enumerate every slot, including retired slots");
  if (!plan.profiles.find(p => p.id === "combined")?.active && plan.profiles.some(p => p.active))
    throw Error("Combined base must be active while feature review is active");
  return plan.profiles;
}
