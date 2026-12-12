// Trusted owner-only CLI. No external service; no automatic paid usage.
import {execFileSync} from 'node:child_process';
import {REPO,SHA,NAME,combinedLabel,specificLabel,candidate,owned,clean,stopped,exactReview,previewUrl,selectSpace} from './policy.mjs';
const gh=args=>execFileSync('gh',args,{encoding:'utf8',stdio:['ignore','pipe','inherit'],timeout:120000}).trim();
const api=(path,args=[])=>{const s=gh(['api',path,...args]);return s?JSON.parse(s):null;};
const spaces=()=>JSON.parse(gh(['api','--paginate','--slurp','user/codespaces?per_page=100'])).flatMap(p=>p.codespaces);
const pr=n=>api('repos/'+REPO+'/pulls/'+n);
const inspect=s=>{if(!NAME.test(s.name))throw Error('Invalid name');return api('user/codespaces/'+s.name);};
function retirement(s,label){const v=inspect(s);if(!owned(v,label))throw Error('Unrelated environment');if(!clean(v)){if(!stopped(v))api('user/codespaces/'+v.name+'/stop',['-X','POST']);throw Error('Dirty review stopped; deletion blocked to preserve work');}if(!stopped(v)){api('user/codespaces/'+v.name+'/stop',['-X','POST']);console.log('Stopping '+v.name+'; re-run retirement once stopped.');return false;}api('user/codespaces/'+v.name,['-X','DELETE']);console.log('Deleted '+v.name);return true;}
const usage=()=>{throw Error('Usage: list | open-combined --free-quota-verified | open-specific PR HEAD BASE --free-quota-verified --trusted-candidate | retire-specific PR HEAD BASE');};
try {
 const [cmd,...v]=process.argv.slice(2);
 if(cmd==='list'){for(const s of spaces().filter(x=>x.repository?.full_name===REPO&&/^skillor-review-(combined|pr-[1-9][0-9]*)-v3$/.test(x.display_name)))console.log(s.display_name+' '+s.state+' '+previewUrl(s));}
 else if(cmd==='retire-specific'){
  if(v.length!==3||!/^[1-9][0-9]*$/.test(v[0])||!SHA.test(v[1])||!SHA.test(v[2]))usage();
  const n=Number(v[0]),p=pr(n);if(p.head?.sha!==v[1]||p.base?.sha!==v[2])throw Error('Stale retirement request');
  const label=specificLabel(n),s=selectSpace(spaces(),label);if(s)retirement(s,label);else console.log('No managed environment remains');
 } else {
  let label,ref,idle;
  if(cmd==='open-combined'&&v.length===1&&v[0]==='--free-quota-verified'){label=combinedLabel;ref='development';idle=240;}
  else if(cmd==='open-specific'&&v.length===5&&/^[1-9][0-9]*$/.test(v[0])&&v[3]==='--free-quota-verified'&&v[4]==='--trusted-candidate'){const c=candidate(pr(Number(v[0])),Number(v[0]));if(!exactReview(c,v[1],v[2]))throw Error('Stale candidate');label=specificLabel(c.number);ref=c.head;idle=5;}
  else usage();
  // A hard provider billing block is a prerequisite. No automatic fallback to a larger machine.
  const inventory=spaces();let s=selectSpace(inventory,label);
  if(s){if(s.idle_timeout_minutes!==idle)throw Error('Existing environment has incorrect idle policy');if(cmd==='open-specific'&&s.git_status?.ref!==ref)throw Error('Existing candidate ref is not verified; retire it before opening the new candidate');if(stopped(s))s=api('user/codespaces/'+s.name+'/start',['-X','POST']);}
  else {const running=inventory.filter(x=>x.repository?.full_name===REPO&&/^skillor-review-.*-v3$/.test(x.display_name)&&!stopped(x));if(running.length>=2)throw Error('Two active reviews already; stop one first');s=api('repos/'+REPO+'/codespaces',['-X','POST','-f','ref='+ref,'-f','display_name='+label,'-f','machine=basicLinux32gb','-F','idle_timeout_minutes='+idle,'-F','retention_period_minutes=1440','-F','multi_repo_permissions_opt_out=true','-f','devcontainer_path=.devcontainer/review/devcontainer.json']);}
  if(!owned(s,label)||s.idle_timeout_minutes!==idle)throw Error('Provider response not verified; inspect before retrying');
  console.log('Codespace: '+s.name+' ('+s.state+')');
  console.log('Native review address after runtime verification: '+previewUrl(s));
  console.log('Before opening the app, verify port 3000 is private, exact checkout, and application health using GitHub Codespaces.');
 }
}catch(e){console.error(e.message);process.exitCode=1;}
