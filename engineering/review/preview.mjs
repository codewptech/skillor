// Owner-only launcher; no server, DB, Controller, API key, or permanent review branch.
import {execFileSync} from 'node:child_process';
import {candidate,currentSpace,REPO} from './policy.mjs';
const args=process.argv.slice(2);
const gh=(a)=>execFileSync('gh',a,{encoding:'utf8',stdio:['ignore','pipe','inherit'],timeout:120000}).trim();
const api=(p,a=[])=>JSON.parse(gh(['api',p,...a]));
const usage=()=>{throw Error('Usage: node engineering/review/preview.mjs open <PR> <head SHA> <base SHA> --free-quota-verified --trusted-candidate | delete <codespace name>');};
try {
  const [cmd,...v]=args;
  if(cmd==='delete'){
    if(v.length!==1 || !/^[a-z0-9-]+$/.test(v[0]))usage();
    const s=api('user/codespaces/'+v[0]);
    if(s.repository?.full_name!==REPO || !/^skillor-review-pr[1-9][0-9]*-[a-f0-9]{12}$/.test(s.display_name))throw Error('Refusing to delete unrelated environment');
    if(s.git_status?.has_uncommitted_changes || s.git_status?.has_unpushed_changes)throw Error('Unpreserved changes; refusing deletion');
    gh(['codespace','delete','-c',v[0],'--force']);console.log('Deleted '+v[0]);process.exit(0);
  }
  if(cmd!=='open' || v.length!==5 || v[3]!=='--free-quota-verified' || v[4]!=='--trusted-candidate' || !/^[1-9][0-9]*$/.test(v[0]))usage();
  const c=candidate(api('repos/'+REPO+'/pulls/'+v[0]),v[1],v[2]);
  const listing=JSON.parse(gh(['api','--paginate','--slurp','user/codespaces?per_page=100']));
  const active=listing.flatMap(x=>x.codespaces||[]).filter(s=>s.repository?.full_name===REPO && /^skillor-review-pr/.test(s.display_name));
  if(active.length)throw Error('Existing Skillor review environment: retire it first; no duplicate creation');
  // Pin to exact head, not a mutable branch. API errors are fail-closed, never retried blindly.
  const s=api('repos/'+REPO+'/codespaces',['-X','POST','-f','ref='+c.head,'-f','display_name='+c.name,'-F','idle_timeout_minutes=5','-F','retention_period_minutes=60','-F','multi_repo_permissions_opt_out=true','-f','machine=basicLinux32gb','-f','devcontainer_path=.devcontainer/review/devcontainer.json']);
  if(!currentSpace(s,c)||!s.name)throw Error('Provider response not verified. Inspect your Codespaces list before retrying.');
  console.log('Created '+s.name+' for '+c.head);
  console.log('Open owner-only workspace: '+s.web_url);
  console.log('Wait for creation, then verify git rev-parse HEAD equals '+c.head+' and port 3000 is Private before using preview.');
  console.log('Deletion: node engineering/review/preview.mjs delete '+s.name);
} catch(e){console.error(e.message);process.exitCode=1;}
