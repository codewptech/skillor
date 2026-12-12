export const REPO = 'codewptech/skillor';
export const IDLE_MS = 300_000;
export const SHA = /^[0-9a-f]{40}$/;
export const SPACE = /^[a-z0-9][a-z0-9-]{0,125}$/;
export const key = c => `${c.number}:${c.head}:${c.base}`;
export const label = c => `skrv2-pr${c.number}-${c.head.slice(0,16)}-${c.base.slice(0,12)}`;
export function candidate(pr) {
  if (!pr || pr.state !== 'open' || pr.base?.ref !== 'development' || pr.base?.repo?.full_name !== REPO || pr.head?.repo?.full_name !== REPO || !Number.isSafeInteger(pr.number) || pr.number < 1 || !SHA.test(pr.head.sha) || !SHA.test(pr.base.sha) || ['main','development'].includes(pr.head.ref)) return null;
  return {number:pr.number, head:pr.head.sha, base:pr.base.sha, branch:pr.head.ref, title:String(pr.title||''), draft:!!pr.draft, author:pr.user?.login||''};
}
export function route(host, domain) {
  if (host===domain) return {type:'combined'};
  const suffix='.'+domain;
  if (!host.endsWith(suffix)) return null;
  const m=host.slice(0,-suffix.length).match(/^pr-([1-9][0-9]{0,9})$/);
  return m?{type:'specific',number:Number(m[1])}:null;
}
export function ownerApproved(reviews, owner, c, seenAt) {
  // Retirement only, never permission to merge. A new head or observed base invalidates it.
  const meaningful=reviews.filter(r=>r.user?.login?.toLowerCase()===owner.toLowerCase() && ['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state));
  meaningful.sort((a,b)=>Number(a.id)-Number(b.id));
  const r=meaningful.at(-1);
  return !!(r?.state==='APPROVED' && r.commit_id===c.head && Number.isFinite(Date.parse(r.submitted_at)) && Date.parse(r.submitted_at)>=seenAt);
}
export function owned(s,row) {return !!(s && row && s.repository?.full_name===REPO && SPACE.test(s.name||'') && s.display_name===label(row) && (!row.name||row.name===s.name));}
export function safeDelete(s) {return !!(s?.git_status && s.git_status.has_uncommitted_changes===false && s.git_status.has_unpushed_changes===false);}
export function idle(row,now) {return row.lastActivity>0 && now-row.lastActivity>=IDLE_MS;}
export function canWake(req) {return req.method==='GET' && !/prefetch|prerender/i.test(String(req.headers['sec-purpose']||req.headers.purpose||'')) && (!req.headers['sec-fetch-dest'] || req.headers['sec-fetch-dest']==='document') && (!req.headers['sec-fetch-mode'] || req.headers['sec-fetch-mode']==='navigate');}
export function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
