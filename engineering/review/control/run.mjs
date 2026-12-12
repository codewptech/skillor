import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {Engine,blank,SHA} from './engine.mjs';
import {GitHub} from './github.mjs';
import {validId,title,marker,requestId,entryBody} from './review-links.mjs';
const env=process.env,repo=env.GITHUB_REPOSITORY;
if(!repo||!repo.endsWith('/skillor-review-control-v1')||env.GITHUB_REF!=='refs/heads/main')throw Error('Only trusted private control main may execute');
const actor=env.GITHUB_ACTOR,owner=env.REVIEW_OWNER;
const event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
const comment=env.GITHUB_EVENT_NAME==='issue_comment';
const mode=env.GITHUB_EVENT_NAME==='schedule'?'reconcile':comment?'open':event.inputs?.operation;
if(!['reconcile','open','accept'].includes(mode)||mode!=='reconcile'&&actor!==owner)throw Error('Unauthorized operation');
if(env.REVIEW_ZERO_OVERAGE!=='yes')throw Error('Hard zero-overage billing block not confirmed');
const gh=(a,input)=>execFileSync('gh',a,{encoding:'utf8',env:{...env,GH_TOKEN:env.GITHUB_TOKEN,GH_PROMPT_DISABLED:'1'},input,stdio:['pipe','pipe','pipe'],timeout:30000}).trim();
const path='repos/'+repo+'/contents/review-state.json';
let file=JSON.parse(gh(['api',path+'?ref=main']));
const state=JSON.parse(Buffer.from(file.content,'base64').toString('utf8'));
const save=async s=>{const content=Buffer.from(JSON.stringify(s,null,2)+'\n').toString('base64');const result=JSON.parse(gh(['api',path,'-X','PUT','--input','-'],JSON.stringify({message:'Update private review registry',content,sha:file.sha,branch:'main'})));file={sha:result.content.sha};};
const api=new GitHub(env.REVIEW_CODESPACES_TOKEN),engine=new Engine({api,state,save,enabled:true,authors:(env.REVIEW_TRUSTED_AUTHORS||owner||'').split(',').filter(Boolean)});
state.reviewIssues??={};
let id=event.inputs?.review_id,head=event.inputs?.head,base=event.inputs?.base;
const issuePath='repos/'+repo+'/issues';
const index=Number(env.REVIEW_INDEX_ISSUE);if(!Number.isSafeInteger(index)||index<1)throw Error('Invalid review index');
for(const [k,n] of Object.entries(state.reviewIssues))if(!validId(k)||!Number.isSafeInteger(n)||n<1||n===index)throw Error('Invalid review issue registry');
if(new Set(Object.values(state.reviewIssues)).size!==Object.keys(state.reviewIssues).length)throw Error('Duplicate review issue mapping');
try{
 if(comment){id=requestId(event,owner,state.reviewIssues);await engine.reconcile();const row=state.rows[id];if(!row||row.status.startsWith('retired'))throw Error('Review retired');head=row.targetHead||row.head;base=row.targetHead||row.base;}
 if(mode==='open'||mode==='accept'){if(!validId(id)||!SHA.test(head||'')||!SHA.test(base||''))throw Error('Exact review ID/head/base required');if(mode==='open')await engine.open(id,head,base);else await engine.accept(id,head,base);}else await engine.reconcile();
}finally{
 const issues=JSON.parse(gh(['api','--paginate','--slurp',issuePath+'?state=all&per_page=100'])).flat();
 const entries=[];
 for(const key of new Set([...Object.keys(state.rows),...Object.keys(state.reviewIssues)])){
  const row=state.rows[key],active=!!row&&!row.status.startsWith('retired');
  let number=state.reviewIssues[key];let issue=number?issues.find(i=>i.number===number):null;
  if(number&&(!issue||issue.pull_request||issue.title!==title(key)||!issue.body?.includes(marker(key))))throw Error('Review entry identity mismatch');
  if(!number&&active){
   const matches=issues.filter(i=>!i.pull_request&&i.title===title(key)&&i.body?.includes(marker(key))&&i.user?.login==='github-actions[bot]');
   if(matches.length>1)throw Error('Duplicate review entries');
   issue=matches[0]||JSON.parse(gh(['api',issuePath,'-X','POST','--input','-'],JSON.stringify({title:title(key),body:entryBody(key,row)})));
   number=issue.number;if(!Number.isSafeInteger(number)||number===index)throw Error('Invalid created review entry');state.reviewIssues[key]=number;await save(state);
  }
  if(!number)continue;
  const body=entryBody(key,row),desired=active?'open':'closed';
  if(issue.body!==body||issue.state!==desired)gh(['api',issuePath+'/'+number,'-X','PATCH','--input','-'],JSON.stringify({body,state:desired}));
  if(active)entries.push({key,number,row});
 }
 entries.sort((a,b)=>a.key==='combined'?-1:b.key==='combined'?1:Number(a.key)-Number(b.key));
 const md=['# Skillor review index','','Open a stable review entry. If sleeping, comment /open; use the verified private application link. Both use five-minute idle shutdown.','',''+entries.map(({key,number,row})=>'- ['+title(key)+'](https://github.com/'+repo+'/issues/'+number+') — '+row.status).join('\n')].join('\n')+'\n';
 gh(['api',issuePath+'/'+index,'-X','PATCH','--input','-'],JSON.stringify({body:md}));console.log(md);
}
