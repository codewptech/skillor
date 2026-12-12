import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {Engine,blank,SHA} from './engine.mjs';
import {GitHub} from './github.mjs';
const env=process.env,repo=env.GITHUB_REPOSITORY;
if(!repo||!repo.endsWith('/skillor-review-control-v1')||env.GITHUB_REF!=='refs/heads/main')throw Error('Only trusted private control main may execute');
const actor=env.GITHUB_ACTOR,owner=env.REVIEW_OWNER;
const event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
const mode=env.GITHUB_EVENT_NAME==='schedule'?'reconcile':event.inputs?.operation;
if(!['reconcile','open','accept'].includes(mode)||mode!=='reconcile'&&actor!==owner)throw Error('Unauthorized operation');
if(env.REVIEW_ZERO_OVERAGE!=='yes')throw Error('Hard zero-overage billing block not confirmed');
const gh=(a,input)=>execFileSync('gh',a,{encoding:'utf8',env:{...env,GH_TOKEN:env.GITHUB_TOKEN,GH_PROMPT_DISABLED:'1'},input,stdio:['pipe','pipe','pipe'],timeout:30000}).trim();
const path='repos/'+repo+'/contents/review-state.json';
let file=JSON.parse(gh(['api',path+'?ref=main']));
const state=JSON.parse(Buffer.from(file.content,'base64').toString('utf8'));
const save=async s=>{const content=Buffer.from(JSON.stringify(s,null,2)+'\n').toString('base64');const result=JSON.parse(gh(['api',path,'-X','PUT','--input','-'],JSON.stringify({message:'Update private review registry',content,sha:file.sha,branch:'main'})));file={sha:result.content.sha};};
const api=new GitHub(env.REVIEW_CODESPACES_TOKEN),engine=new Engine({api,state,save,enabled:true,authors:(env.REVIEW_TRUSTED_AUTHORS||owner||'').split(',').filter(Boolean)});
const id=event.inputs?.review_id,head=event.inputs?.head,base=event.inputs?.base;
try{if(mode==='open'||mode==='accept'){if(!/^(combined|[1-9][0-9]*)$/.test(id||'')||!SHA.test(head||'')||!SHA.test(base||''))throw Error('Exact review ID/head/base required');if(mode==='open')await engine.open(id,head,base);else await engine.accept(id,head,base);}else await engine.reconcile();}
finally{const lines=['# Skillor review index','','One combined entry; independent specific candidates. Start a stopped preview using the owner-only Run workflow action.',''];for(const r of Object.values(state.rows)){lines.push('- '+r.id+' — '+r.status+' — head `'+(r.targetHead||r.head)+'`, base `'+(r.targetHead||r.base)+'`'+(r.status==='verified'&&r.url?' — '+r.url:''));}const md=lines.join('\n')+'\n';gh(['api','repos/'+repo+'/issues/'+env.REVIEW_INDEX_ISSUE,'-X','PATCH','--input','-'],JSON.stringify({body:md}));if(env.GITHUB_STEP_SUMMARY)requireSummary(md);}
function requireSummary(md){console.log(md);}
