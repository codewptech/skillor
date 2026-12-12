import net from 'node:net';
import {candidate,ownerApproved,owned,safeDelete,idle,key,label,REPO} from './policy.mjs';
const stopped=s=>['Shutdown','Stopped','Archived'].includes(s?.state);
const stopping=s=>['ShuttingDown','Stopping','Deleting','Archiving'].includes(s?.state);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function freePort(){const s=net.createServer();await new Promise((r,j)=>{s.once('error',j);s.listen(0,'127.0.0.1',r);});const p=s.address().port;await new Promise(r=>s.close(r));return p;}
export class Manager {
  constructor({api,state,owner,authors,limit=4,runningLimit=2,enabled=false,now=Date.now}){Object.assign(this,{api,state,owner,authors,limit,runningLimit,enabled,now});this.tunnels=new Map();this.jobs=new Map();this.list=[];this.serial=Promise.resolve();}
  lock(fn){const run=this.serial.then(fn,fn);this.serial=run.catch(()=>{});return run;}
  async retire(row){this.kill(row.number);row.retired=true;this.state.put(row);if(!row.name){if(!row.intentAt)return true;const found=(await this.api.spaces()).filter(s=>owned(s,row));if(found.length>1)throw Error('Multiple matching environments; manual reconciliation required');if(found.length){row.name=found[0].name;this.state.put(row);}else {return false;}}
    const s=await this.api.space(row.name);if(!s){row.name=null;row.intentAt=null;this.state.put(row);return true;}
    if(!owned(s,row))throw Error('Refusing unrelated environment');
    if(!stopped(s)){if(!stopping(s))await this.api.action(row.name,'stop');return false;}
    if(!safeDelete(s)){row.error='Cleanup blocked: uncommitted or unpushed changes (stopped safely)';this.state.put(row);return false;}
    await this.api.action(row.name,'delete');if(await this.api.space(row.name))return false;row.name=null;row.intentAt=null;this.state.put(row);return true;
  }
  kill(n){const t=this.tunnels.get(n);if(t){this.tunnels.delete(n);t.child.kill('SIGTERM');}}
  async observe(n,pr){const c=candidate(pr);let row=this.state.rows[n];if(!c){if(row?.head)await this.retire(row);else this.state.put({number:n,retired:true,lastActivity:0});return null;}
    let changed=false;if(row&&!row.head){this.state.remove(n);row=null;}if(row&&key(row)!==key(c)){if(!await this.retire(row))return null;this.state.remove(n);row=null;changed=true;}
    if(!row){row={...c,seenAt:changed?Math.max(this.now(),await this.api.baseDate(c)):await this.api.baseDate(c),lastActivity:0,name:null,retired:false,error:null};this.state.put(row);}
    const approved=row.ownerAccepted===key(c)||ownerApproved(await this.api.reviews(n),this.owner,c,row.seenAt);
    if(approved){await this.retire(row);return null;}
    if(row.retired){if(!await this.retire(row))return null;row.retired=false;row.error=null;this.state.put(row);}
    Object.assign(row,c,{lastValidated:this.now()});this.state.put(row);return row;
  }
  async ownerRetire(n,head,base){return this.lock(async()=>{const pr=await this.api.pr(n);const c=candidate(pr);if(!c||c.head!==head||c.base!==base)throw Error('Candidate changed; reload the review index');const row=await this.observe(n,pr);if(!row)throw Error('Review is already retired');row.ownerAccepted=key(c);this.state.put(row);await this.retire(row);this.list=this.list.filter(x=>x.number!==n);return true;});}
  async reconcile(){return this.lock(async()=>{const prs=await this.api.pulls();const found=new Map(prs.map(p=>[p.number,p]));const list=[];for(const [n,p] of found){try{const r=await this.observe(n,p);if(r)list.push(r);}catch(e){console.error('Review reconcile PR',n,e.message);}}
    for(const row of Object.values(this.state.rows)){if(!found.has(row.number)){try{if(row.head)await this.retire(row);}catch(e){console.error('Review cleanup PR',row.number,e.message);}}else if(!row.retired&&row.name&&(row.stopPending||idle(row,this.now()))&&!this.jobs.has(row.number)){try{await this.stop(row);}catch(e){console.error('Review idle stop PR',row.number,e.message);}}}
    this.list=list.map(r=>({number:r.number,title:r.title,branch:r.branch,head:r.head,base:r.base,draft:r.draft,active:!!this.tunnels.get(r.number),error:r.error}));return this.list;});}
  async idleSweep(){return this.lock(async()=>{for(const row of Object.values(this.state.rows)){if(!row.retired&&row.name&&(row.stopPending||idle(row,this.now()))&&!this.jobs.has(row.number)){try{await this.stop(row);}catch(e){console.error('Idle stop failed PR',row.number,e.message);}}}});}
  async stop(row){this.kill(row.number);const s=await this.api.space(row.name);if(!s){row.name=null;row.intentAt=null;row.stopPending=false;this.state.put(row);return;}if(!owned(s,row))throw Error('Refusing unrelated environment');if(stopped(s)){row.lastActivity=0;row.stopPending=false;this.state.put(row);return;}row.stopPending=true;this.state.put(row);if(!stopping(s))await this.api.action(row.name,'stop');}
  activity(n){const row=this.state.rows[n];if(row&&!row.retired){const now=this.now();if(now-row.lastActivity>=1000){row.lastActivity=now;this.state.put(row);}else row.lastActivity=now;}}
  get(n){const row=this.state.rows[n], t=this.tunnels.get(n);return row&&!row.retired&&this.now()-(row.lastValidated||0)<=90000&&t&&t.ready&&t.key===key(row)&&!t.child.killed&&t.child.exitCode===null?t.port:null;}
  request(n){if(this.jobs.has(n))return;const job=this.boot(n).catch(e=>{console.error('Review boot PR',n,e.message);const row=this.state.rows[n];if(row){row.error=e.message;this.state.put(row);if(row.name&&!row.retired){row.stopPending=true;this.state.put(row);}}}).finally(()=>this.jobs.delete(n));this.jobs.set(n,job);}
  async boot(n){const prepared=await this.lock(async()=>{const row=await this.observe(n,await this.api.pr(n));if(!row)return null;if(!this.enabled)throw Error('Preview activation disabled until zero-overage budget is verified');if(!this.authors.has(row.author.toLowerCase()))throw Error('Candidate author is not in trusted review allowlist');if(!await this.api.baseline(row,this.authors))throw Error('Current head/base has no trusted passing Development baseline');row.error=null;row.lastActivity=this.now();this.state.put(row);
      const inventory=await this.api.spaces();let s=row.name?inventory.find(x=>x.name===row.name):null;
      if(s&&!owned(s,row))throw Error('Environment ownership mismatch');if(!s){row.name=null;const matches=inventory.filter(x=>owned(x,row));if(matches.length>1)throw Error('Duplicate provider environments; manual reconciliation needed');s=matches[0];if(s){row.name=s.name;this.state.put(row);}}
      const managed=inventory.filter(x=>x.repository?.full_name===REPO&&String(x.display_name).startsWith('skrv2-pr'));const active=managed.filter(x=>!stopped(x));
      if(!s){if(row.intentAt)throw Error('Previous create outcome uncertain; administrator must reconcile provider inventory before retry');if(managed.length>=this.limit||active.length>=this.runningLimit)throw Error('Review quota/concurrency cap reached; stop or retire another preview');row.intentAt=this.now();this.state.put(row);s=await this.api.create(row);if(!owned(s,row))throw Error('Provider create response not verified');row.name=s.name;row.intentAt=null;this.state.put(row);}
      if(s.idle_timeout_minutes!==5)throw Error('Provider did not accept five-minute idle setting');
      if(stopping(s))throw Error('Codespace is still stopping; retry shortly');row.stopPending=false;this.state.put(row);if(stopped(s)){if(active.length>=this.runningLimit)throw Error('Review concurrency cap reached');await this.api.action(s.name,'start');}
      return {number:n,head:row.head,base:row.base,name:s.name};});if(!prepared)return;
    // Await provider startup only for a requested review. Reconciliation never creates a tunnel.
    let verified=false;const deadline=this.now()+360000;for(let i=0;i<36&&this.now()<deadline;i++){const row=this.state.rows[n];if(!row||row.retired||key(row)!==key(prepared))return;const s=await this.api.space(prepared.name);if(!owned(s,row))throw Error('Provider environment missing or changed');if(s.idle_timeout_minutes!==5)throw Error('Idle setting changed');if(s.state==='Available'){try{await this.api.ready(s.name,prepared.head);verified=true;break;}catch(e){if(i===35)throw e;}}await sleep(5000);}
    if(!verified)throw Error('Codespace did not become healthy');
    await this.lock(async()=>{const row=await this.observe(n,await this.api.pr(n));if(!row||key(row)!==key(prepared)||row.name!==prepared.name)return;if(this.get(n))return;const port=await freePort();const child=this.api.tunnel(prepared.name,port);const t={key:key(row),port,child,ready:false};this.tunnels.set(n,t);child.once('error',()=>{if(this.tunnels.get(n)===t)this.tunnels.delete(n);});child.once('exit',()=>{if(this.tunnels.get(n)===t)this.tunnels.delete(n);});let healthy=false;for(let i=0;i<20;i++){if(child.exitCode!==null||child.killed)break;try{const res=await fetch('http://127.0.0.1:'+port+'/api/v1/health',{signal:AbortSignal.timeout(1000),redirect:'error'});if(res.ok){healthy=true;break;}}catch{}await sleep(500);}if(!healthy){this.kill(n);throw Error('Private tunnel did not become healthy');}t.ready=true;row.lastActivity=this.now();row.error=null;this.state.put(row);});
  }
}
