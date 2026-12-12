import {execFileSync} from 'node:child_process';
import {REPO,label,NAME,SHA} from './engine.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export class GitHub {
 constructor(token){if(!token)throw Error('Missing dedicated Codespaces token');this.env={...process.env,GH_TOKEN:token,GH_PROMPT_DISABLED:'1',GIT_TERMINAL_PROMPT:'0'};}
 gh(a,timeout=120000){return execFileSync('gh',a,{encoding:'utf8',env:this.env,stdio:['ignore','pipe','pipe'],timeout}).trim();}
 api(p,a=[]){const v=this.gh(['api',p,...a]);return v?JSON.parse(v):null;}
 pages(p,field){return JSON.parse(this.gh(['api','--paginate','--slurp',p+(p.includes('?')?'&':'?')+'per_page=100'])).flatMap(x=>field?x[field]:x);}
 pulls(){return this.pages('repos/'+REPO+'/pulls?state=open&base=development');}
 pr(n){return this.api('repos/'+REPO+'/pulls/'+n);}
 development(){return this.api('repos/'+REPO+'/branches/development').commit.sha;}
 spaces(){return this.pages('user/codespaces','codespaces');}
 space(n){if(!NAME.test(n))throw Error('Invalid provider name');try{return this.api('user/codespaces/'+n);}catch(e){if(/HTTP 404/.test(String(e.stderr)))return null;throw e;}}
 stop(n){return this.api('user/codespaces/'+n+'/stop',['-X','POST']);}
 start(n){return this.api('user/codespaces/'+n+'/start',['-X','POST']);}
 delete(n){return this.api('user/codespaces/'+n,['-X','DELETE']);}
 create(r,expected){if(!SHA.test(expected)||typeof r.branch!=='string'||!r.branch)throw Error('Invalid candidate ref');const current=this.api('repos/'+REPO+'/branches/'+encodeURIComponent(r.branch)).commit.sha;if(current!==expected)throw Error('Branch changed before provisioning');return this.api('repos/'+REPO+'/codespaces',['-X','POST','-f','ref='+r.branch,'-f','display_name='+label(r),'-f','machine=basicLinux32gb','-F','idle_timeout_minutes='+5,'-F','retention_period_minutes=1440','-F','multi_repo_permissions_opt_out=true','-f','devcontainer_path=.devcontainer/review/devcontainer.json']);}
 async waitStopped(n){for(let i=0;i<24;i++){const s=this.space(n);if(!s||['Shutdown','Stopped','Archived'].includes(s.state))return s;await sleep(5000);}throw Error('Stop not confirmed');}
 async waitReady(n){for(let i=0;i<90;i++){const s=this.space(n);if(s?.state==='Available')return s;if(!s||['Failed','Deleted'].includes(s.state))throw Error('Codespace unavailable');await sleep(5000);}throw Error('Startup not confirmed');}
 async baseline(r){const exact=p=>p?.number===Number(r.id)&&p.head?.sha===r.head&&p.base?.sha===r.base&&p.base?.ref==='development';const checks=this.pages('repos/'+REPO+'/commits/'+r.head+'/check-runs','check_runs').filter(c=>c.name==='Development baseline'&&c.app?.id===15368&&c.head_sha===r.head&&c.pull_requests?.some(exact)).sort((a,b)=>b.id-a.id);const c=checks[0];if(!c||c.status!=='completed'||c.conclusion!=='success')return false;const m=String(c.details_url).match(/^https:\/\/github\.com\/codewptech\/skillor\/actions\/runs\/([0-9]+)\/job\/[0-9]+$/);if(!m)return false;const run=this.api('repos/'+REPO+'/actions/runs/'+m[1]);return run.event==='pull_request'&&run.head_sha===r.head&&run.path==='.github/workflows/engineering-review-v1.yml'&&run.check_suite_id===c.check_suite?.id&&run.status==='completed'&&run.conclusion==='success'&&run.pull_requests?.some(exact);}
 ssh(n,command,timeout=120000){if(!NAME.test(n))throw Error('Invalid name');return this.gh(['codespace','ssh','-c',n,'--',command],timeout);}
 async updateCombined(n,h){if(!SHA.test(h))throw Error('Invalid SHA');this.ssh(n,"cd /workspaces/skillor && test -z \"$(git status --porcelain)\" && git fetch origin development && test \"$(git rev-parse origin/development)\" = "+h+" && git checkout --detach "+h+" && npm ci && npx --no-install prisma generate && SKILLOR_REVIEW_PUBLIC_ONLY=1 npm run build && bash engineering/review/start.sh",600000);}
 async verify(n,h){if(!SHA.test(h))throw Error('Invalid SHA');this.ssh(n,"cd /workspaces/skillor && test \"$(git rev-parse HEAD)\" = "+h+" && bash engineering/review/start.sh && test \"$(cat /tmp/skillor-review/commit)\" = "+h+" && curl -fsS --max-time 5 http://127.0.0.1:3000/ >/dev/null");
  this.gh(['codespace','ports','visibility','3000:private','-c',n]);const ports=JSON.parse(this.gh(['codespace','ports','-c',n,'--json','sourcePort,visibility,browseUrl']));return ports.find(x=>x.sourcePort===3000);}
}
