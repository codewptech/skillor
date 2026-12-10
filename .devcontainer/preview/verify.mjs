import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {homedir} from 'node:os';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {ports} from './policy.mjs';

const sha=process.env.GITHUB_SHA;
assert.match(sha??'',/^[a-f0-9]{40}$/);
assert.equal(process.env.GITHUB_ACTIONS,'true');
assert.equal(process.env.GITHUB_REF,'refs/heads/review/rebuild-clean');
const statusFile=join(homedir(),'.cache/skillor-review-clean/status.json');
const supervisor=spawn(process.execPath,['.devcontainer/preview/service.mjs','review/rebuild-clean'],{env:{...process.env,CODESPACES:'true'},stdio:'inherit'});
const exited=once(supervisor,'exit');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
  const end=Date.now()+18*60*1000;
  let status;
  while(Date.now()<end){
    if(supervisor.exitCode!==null||supervisor.signalCode!==null)throw Error('Supervisor exited before readiness');
    status=await readFile(statusFile,'utf8').then(JSON.parse,()=>null);
    if(status?.state==='blocked'||status?.syncError||status?.profiles?.some(p=>p.state==='failed'))throw Error(JSON.stringify(status));
    if(status?.desiredRevision&&status.desiredRevision!==sha)throw Error('Candidate moved during test');
    if(status?.desiredRevision===sha&&status.profiles.length===7&&status.profiles.every(p=>p.state==='ready-local'))break;
    await sleep(3000);
  }
  assert.equal(status?.desiredRevision,sha);
  assert.equal(status?.profiles?.length,7);
  for(const [id,port] of Object.entries(ports)){
    const profile=status.profiles.find(p=>p.id===id);
    assert.equal(profile?.state,'ready-local');assert.equal(profile.port,port);assert.equal(profile.servingRevision,sha);
    const home=await fetch('http://127.0.0.1:'+port+'/',{signal:AbortSignal.timeout(3000),redirect:'manual'});
    assert.equal(home.status,200);
    const html=await home.text();assert.ok(html.includes('data-review-profile="'+id+'"'));assert.ok(html.includes('data-review-revision="'+sha+'"'));
    const health=await fetch('http://127.0.0.1:'+port+'/api/v1/health',{signal:AbortSignal.timeout(3000)});
    assert.ok(health.ok);await health.arrayBuffer();
    console.log(id+': exact revision, homepage and health verified on '+port);
  }
}finally{
  supervisor.kill('SIGTERM');
  const closed=await Promise.race([exited.then(()=>true),sleep(12000).then(()=>false)]);
  if(!closed){supervisor.kill('SIGKILL');throw Error('Supervisor shutdown timed out');}
}
for(const port of Object.values(ports))await assert.rejects(fetch('http://127.0.0.1:'+port+'/api/v1/health',{signal:AbortSignal.timeout(2000)}));
console.log('All seven listeners stopped. Codespaces forwarding and privacy require separate live verification.');
