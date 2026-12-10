import {createHash} from "node:crypto";
export const repo="codewptech/skillor";
export const validSha=value=>typeof value==="string"&&/^[0-9a-f]{40}$/.test(value);
export const eligibleBranch=name=>typeof name==="string"&&/^sde0[1-4]\/[a-zA-Z0-9][a-zA-Z0-9._/-]{0,150}$/.test(name)&&!name.includes("..")&&!name.includes("//")&&!name.endsWith("/")&&name!=="sde04/issue-34-review-lifecycle";
export const previewRef=name=>"review-auto/preview-"+createHash("sha256").update(name).digest("hex").slice(0,24);
export const managedRef=name=>typeof name==="string"&&/^review-auto\/preview-[0-9a-f]{24}$/.test(name);
export function desiredBranches(branches,prs,baseline,activatedAt){
  const existing=new Set(baseline),result=[];
  for(const b of branches){
    if(!eligibleBranch(b.name)||!validSha(b.commit?.sha))continue;
    const related=prs.filter(p=>p.head?.repo?.full_name===repo&&p.head?.ref===b.name&&p.base?.repo?.full_name===repo&&["development","main"].includes(p.base.ref));
    const open=related.filter(p=>p.state==="open");
    // Do not backfill old work unless a new PR has opened since activation.
    const newlyOpened=open.some(p=>Date.parse(p.created_at)>=Date.parse(activatedAt));
    if(existing.has(b.name)&&!newlyOpened)continue;
    // Once a branch has had a PR, a closed-only branch is retired.
    if(related.length&&!open.length)continue;
    result.push({branch:b.name,head:b.commit.sha,ref:previewRef(b.name),prs:open.filter(p=>p.head.sha===b.commit.sha).map(p=>p.number)});
  }
  return result.sort((a,b)=>a.branch.localeCompare(b.branch));
}
export function isClean(space){
  const g=space?.git_status;
  return !!g&&g.has_uncommitted_changes===false&&g.has_unpushed_changes===false&&g.ahead===0;
}
export function candidateSpace(space,ref){
  return space?.repository?.full_name===repo&&space?.git_status?.ref===ref&&managedRef(ref)&&typeof space.name==="string"&&/^[a-z0-9-]+$/.test(space.name);
}
export function links(space){
  if(!/^[a-z0-9-]+$/.test(space?.name||"")||space.web_url!=="https://"+space.name+".github.dev")throw Error("Invalid provider Codespace link");
  return {editor:space.web_url,website:"https://"+space.name+"-3000.app.github.dev"};
}
export function integer(value,min,max,label){
  const n=Number(value);if(!Number.isInteger(n)||n<min||n>max)throw Error("Invalid "+label);return n;
}
