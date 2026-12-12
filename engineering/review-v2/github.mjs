import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {REPO, SPACE, label, SHA} from './policy.mjs';
const exec=promisify(execFile);
export class GitHub {
  constructor(token){if(!token)throw Error('Missing review token');this.token=token;}
  async api(path,{method='GET',body,missing=false}={}){
    if(!/^\/(repos\/codewptech\/skillor\/|user\/codespaces(?:[/?]|$)|user$)/.test(path))throw Error('Disallowed provider endpoint');
    const res=await fetch('https://api.github.com'+path,{method,headers:{Authorization:'Bearer '+this.token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'skillor-review-v2',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(25000),redirect:'error'});
    if(missing&&res.status===404)return null;
    if(!res.ok)throw Error('GitHub '+method+' '+path.split('?')[0]+' returned '+res.status);
    const text=await res.text();return text?JSON.parse(text):null;
  }
  async pages(path,field){const all=[];for(let page=1;page<=20;page++){const data=await this.api(path+(path.includes('?')?'&':'?')+'per_page=100&page='+page);const items=field?data[field]:data;if(!Array.isArray(items))throw Error('Invalid paginated response');all.push(...items);if(items.length<100)return all;}throw Error('Pagination limit exceeded; refusing incomplete inventory');}
  pulls(){return this.pages('/repos/'+REPO+'/pulls?state=open&base=development');}
  pr(n){return this.api('/repos/'+REPO+'/pulls/'+n,{missing:true});}
  reviews(n){return this.pages('/repos/'+REPO+'/pulls/'+n+'/reviews');}
  spaces(){return this.pages('/user/codespaces','codespaces');}
  space(n){if(!SPACE.test(n))throw Error('Invalid Codespace name');return this.api('/user/codespaces/'+n,{missing:true});}
  create(c){return this.api('/repos/'+REPO+'/codespaces',{method:'POST',body:{ref:c.head,display_name:label(c),machine:'basicLinux32gb',idle_timeout_minutes:5,retention_period_minutes:1440,multi_repo_permissions_opt_out:true,devcontainer_path:'.devcontainer/review-v2/devcontainer.json'}});}
  action(n,a){if(!SPACE.test(n)||!['start','stop','delete'].includes(a))throw Error('Invalid lifecycle action');return this.api('/user/codespaces/'+n+(a==='delete'?'':'/'+a),{method:a==='delete'?'DELETE':'POST',missing:a==='delete'});}
  async baseline(c,authors){
    const exact=p=>p?.number===c.number&&p.head?.sha===c.head&&p.base?.sha===c.base&&p.base?.ref==='development';
    const checks=await this.pages('/repos/'+REPO+'/commits/'+c.head+'/check-runs','check_runs');
    const matches=checks.filter(r=>r.name==='Development baseline'&&r.app?.id===15368&&r.head_sha===c.head&&r.pull_requests?.some(exact));
    matches.sort((a,b)=>b.id-a.id); const r=matches[0];
    if(!r||r.status!=='completed'||r.conclusion!=='success')return false;
    const m=String(r.details_url||'').match(/^https:\/\/github\.com\/codewptech\/skillor\/actions\/runs\/([0-9]+)\/job\/[0-9]+$/);if(!m)return false;
    const run=await this.api('/repos/'+REPO+'/actions/runs/'+m[1]);
    return run.head_sha===c.head&&run.event==='pull_request'&&run.status==='completed'&&run.conclusion==='success'&&run.path==='.github/workflows/engineering-review-v1.yml'&&run.check_suite_id===r.check_suite?.id&&run.pull_requests?.some(exact)&&authors.has(String(run.triggering_actor?.login||'').toLowerCase());
  }
  async baseDate(c){const x=await this.api('/repos/'+REPO+'/commits/'+c.base);const d=Date.parse(x.commit?.committer?.date);if(!Number.isFinite(d))throw Error('Cannot establish base date');return d;}
  async ready(name,head){if(!SPACE.test(name)||!SHA.test(head))throw Error('Invalid candidate');const env={PATH:process.env.PATH,HOME:process.env.HOME,GH_TOKEN:this.token,GH_PROMPT_DISABLED:'1'};
    // No shell interpretation on the gateway. The only interpolated value is a validated SHA.
    const result=await exec('gh',['codespace','ssh','-c',name,'--','bash -lc '+"'cd /workspaces/skillor && test \"$(git rev-parse HEAD)\" = "+head+" && curl -fsS --max-time 5 http://127.0.0.1:3000/api/v1/health >/dev/null && printf SKILLOR_READY'"],{env,timeout:45000,maxBuffer:65536});
    if(!result.stdout.includes('SKILLOR_READY'))throw Error('Exact checkout/readiness check failed');
    await exec('gh',['codespace','ports','visibility','3000:private','-c',name],{env,timeout:30000,maxBuffer:65536});
    const ports=await exec('gh',['codespace','ports','-c',name,'--json','sourcePort,visibility'],{env,timeout:30000,maxBuffer:65536});
    if(!JSON.parse(ports.stdout).some(p=>Number(p.sourcePort)===3000&&String(p.visibility).toLowerCase()==='private'))throw Error('Private port not verified');
  }
  tunnel(name,port){if(!SPACE.test(name)||!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid tunnel');return spawn('gh',['codespace','ports','forward','3000:'+port,'-c',name],{env:{PATH:process.env.PATH,HOME:process.env.HOME,GH_TOKEN:this.token,GH_PROMPT_DISABLED:'1'},stdio:['ignore','ignore','ignore']});}
}
