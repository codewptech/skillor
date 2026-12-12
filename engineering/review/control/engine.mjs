// Deterministic GitHub-only lifecycle. Provider operations are injected for tests.
export const REPO='codewptech/skillor', SHA=/^[0-9a-f]{40}$/, NAME=/^[a-z0-9][a-z0-9-]{0,125}$/;
export const key=(n,h,b)=>n+':'+h+':'+b;
export function spec(p){if(!p||p.state!=='open'||p.base?.ref!=='development'||p.base?.repo?.full_name!==REPO||p.head?.repo?.full_name!==REPO||['main','development'].includes(p.head.ref)||!Number.isSafeInteger(p.number)||p.number<1||!SHA.test(p.head.sha)||!SHA.test(p.base.sha))return null;return {id:String(p.number),head:p.head.sha,base:p.base.sha,branch:p.head.ref,author:p.user?.login,kind:'specific'};}
export const label=r=>r.kind==='combined'?'skillor-review-combined-v4':'skillor-review-pr-'+r.id+'-'+r.head.slice(0,12)+'-'+r.base.slice(0,12)+'-v4';
export const owns=(s,r)=>s?.repository?.full_name===REPO&&NAME.test(s.name||'')&&s.name===r.name&&s.display_name===label(r);
export const clean=s=>s?.git_status?.has_uncommitted_changes===false&&s?.git_status?.has_unpushed_changes===false;
export const stopped=s=>['Shutdown','Stopped','Archived'].includes(s?.state);
export const identity=r=>key(r.id,r.head,r.base);
export function blank(){return {version:1,rows:{},accepted:{}}}
export function validate(state){if(state?.version!==1||!state.rows||!state.accepted)throw Error('Invalid durable registry');for(const [id,r] of Object.entries(state.rows)){if(r.id!==id||!SHA.test(r.head||'')||!SHA.test(r.base||'')||!['specific','combined'].includes(r.kind)||r.kind==='combined'&&id!=='combined'||r.kind==='specific'&&!/^[1-9][0-9]*$/.test(id)||r.name&&!NAME.test(r.name))throw Error('Invalid registry row');}return state;}
export class Engine {
 constructor({api,state,save,enabled=false,authors=[],maxRunning=2,maxRetained=7}){this.api=api;this.state=validate(state);this.save=save;this.enabled=enabled;this.authors=new Set(authors);this.maxRunning=maxRunning;this.maxRetained=maxRetained;}
 async persist(){await this.save(this.state);}
 async retire(r){r.status='retired';await this.persist();if(!r.name)return true;let s=await this.api.space(r.name);if(!s){r.name=null;await this.persist();return true;}if(!owns(s,r))throw Error('Refusing unrelated Codespace '+r.name);
  if(!stopped(s)){await this.api.stop(s.name);s=await this.api.waitStopped(s.name);if(!s){r.name=null;await this.persist();return true;}if(!owns(s,r)||!stopped(s))throw Error('Stop not confirmed');}
  if(!clean(s)){r.status='retired-preserved';await this.persist();return false;}
  await this.api.delete(s.name);if(await this.api.space(s.name))throw Error('Delete not confirmed');r.name=null;await this.persist();return true;
 }
 async reconcile(){const prs=await this.api.pulls(),live=new Map(prs.map(spec).filter(Boolean).map(r=>[r.id,r]));const head=await this.api.development();if(!SHA.test(head))throw Error('Invalid development head');live.set('combined',{id:'combined',kind:'combined',head,base:head,branch:'development'});
  for(const [id,r] of Object.entries(this.state.rows)){const c=live.get(id),accepted=this.state.accepted[id]===identity(r);
   if(!c||accepted||r.kind==='specific'&&identity(r)!==identity(c)){
    if(await this.retire(r)){delete this.state.rows[id];await this.persist();}
   }else if(r.kind==='combined'&&r.head!==c.head){r.targetHead=c.head;r.status='update-required';await this.persist();}
   else if(r.name){const s=await this.api.space(r.name);if(!s){r.name=null;r.status='not-created';await this.persist();}else if(!owns(s,r))throw Error('Registry ownership mismatch');else if(stopped(s)){r.status='stopped';await this.persist();}}
  }
  for(const [id,r] of live)if(!this.state.rows[id]&&this.state.accepted[id]!==identity(r)){this.state.rows[id]={...r,name:null,status:'not-created'};await this.persist();}
  return this.state;
 }
 async accept(id,h,b){if(id==='combined')throw Error('Combined preview cannot be retired by acceptance');const p=spec(await this.api.pr(Number(id)));if(!p||p.head!==h||p.base!==b)throw Error('Stale acceptance');this.state.accepted[id]=identity(p);await this.persist();if(this.state.rows[id]){const r=this.state.rows[id];if(await this.retire(r)){delete this.state.rows[id];await this.persist();}}}
 async open(id,h,b){if(!this.enabled)throw Error('Provider zero-overage confirmation missing');await this.reconcile();const r=this.state.rows[id];if(!r||r.status.startsWith('retired'))throw Error('No active review');const expected=id==='combined'?await this.api.development():r.head;if(expected!==h||(id==='combined'?expected:r.base)!==b)throw Error('Stale open request');if(r.kind==='specific'&&(!this.authors.has(r.author)||!await this.api.baseline(r)))throw Error('Untrusted or unverified candidate');
  let s=r.name?await this.api.space(r.name):null;if(s&&!owns(s,r))throw Error('Unrelated environment');
  const inventory=await this.api.spaces();const managed=inventory.filter(x=>x.repository?.full_name===REPO&&/^skillor-review-.*-v4$/.test(x.display_name));
  if((!s||stopped(s))&&managed.filter(x=>!stopped(x)).length>=this.maxRunning)throw Error('Concurrency limit');
  if(!s){if(managed.length>=this.maxRetained)throw Error('Retention limit');const dup=managed.filter(x=>x.display_name===label(r));if(dup.length)throw Error('Unregistered environment exists: inspect before retrying');
   // Persist creation intent before mutation; no blind retry after ambiguous provider result.
   r.status='creating';await this.persist();s=await this.api.create(r,expected);if(!NAME.test(s?.name||'')||s.repository?.full_name!==REPO||s.display_name!==label(r))throw Error('Unverified creation response');r.name=s.name;await this.persist();
  }else if(stopped(s))await this.api.start(s.name);
  try{const live=await this.api.waitReady(r.name);if(!owns(live,r)||live.idle_timeout_minutes!==(r.kind==='combined'?240:5))throw Error('Provider policy mismatch');
   if(r.kind==='combined'&&r.head!==expected){if(!clean(live))throw Error('Combined environment has unsaved changes');await this.api.updateCombined(live.name,expected);}
   const port=await this.api.verify(live.name,expected);
   if(!port||port.visibility!=='private'||port.sourcePort!==3000||!port.browseUrl||!/^https:\/\/[a-z0-9-]+-3000\.[a-z0-9.-]+\/?$/.test(port.browseUrl))throw Error('Private application port not verified');
   if(r.kind==='specific'){const p=spec(await this.api.pr(Number(id)));if(!p||identity(p)!==identity(r))throw Error('Candidate changed during startup');}else if(await this.api.development()!==expected)throw Error('Development changed during startup');
   r.head=expected;if(r.kind==='combined')r.base=expected;delete r.targetHead;r.status='verified';r.url=port.browseUrl;await this.persist();return r;
  }catch(e){r.status='verification-failed';delete r.url;await this.persist();const v=await this.api.space(r.name);if(owns(v,r)&&!stopped(v))await this.api.stop(v.name);throw e;}
 }
}
