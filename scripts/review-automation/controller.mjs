import {execFileSync} from "node:child_process";
import {readFileSync,mkdtempSync,rmSync,appendFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {repo,validSha,desiredBranches,candidateSpace,isClean,links,integer,managedRef} from "./policy.mjs";
const cfg=JSON.parse(readFileSync(new URL("./config.json",import.meta.url),"utf8"));
const token=process.env.GH_TOKEN,ownerToken=process.env.CODESPACES_TOKEN,mode=process.argv[2];
if(process.env.GITHUB_ACTIONS!=="true"||process.env.GITHUB_REPOSITORY!==repo||process.env.GITHUB_REF!=="refs/heads/main"||!token)throw Error("Trusted default-branch workflow only");
const env={...process.env,GIT_AUTHOR_NAME:"Skillor review automation",GIT_AUTHOR_EMAIL:"41898282+github-actions[bot]@users.noreply.github.com",GIT_COMMITTER_NAME:"Skillor review automation",GIT_COMMITTER_EMAIL:"41898282+github-actions[bot]@users.noreply.github.com",GIT_TERMINAL_PROMPT:"0",GIT_CONFIG_NOSYSTEM:"1"};delete env.CODESPACES_TOKEN;
function git(args,input,extra={}){return execFileSync("git",["-c","core.hooksPath=/dev/null",...args],{encoding:"utf8",input,env:{...env,...extra},maxBuffer:32*1024**2,timeout:180000,stdio:["pipe","pipe","pipe"]}).trim()}
function sha(s){if(!validSha(s))throw Error("Invalid revision");return s}
function fetchRef(ref){git(["fetch","--no-tags","origin","refs/heads/"+ref]);return sha(git(["rev-parse","FETCH_HEAD"]))}
const show=(rev,path)=>git(["show",sha(rev)+":"+path]),tree=rev=>sha(git(["rev-parse",sha(rev)+"^{tree}"]));
function ancestor(a,b){try{git(["merge-base","--is-ancestor",sha(a),sha(b)]);return true}catch{return false}}
function merge(a,b){try{return sha(git(["merge-tree","--write-tree",sha(a),sha(b)]).split("\n")[0])}catch{throw Error("Source integration conflicts; previous review retained")}}
function commit(t,parents,msg){return sha(git(["commit-tree",sha(t),...([...new Set(parents)].flatMap(p=>["-p",sha(p)])),"-m",msg]))}
function entries(rev,paths=[]){return git(["ls-tree","-r","-z",sha(rev),...(paths.length?["--",...paths]:[])]).split("\0").filter(Boolean).map(line=>{const m=/^(\d+) (blob|commit|tree) ([a-f0-9]{40})\t([\s\S]+)$/.exec(line);if(!m)throw Error("Invalid tree entry");return {mode:m[1],type:m[2],sha:m[3],path:m[4]}})}
function modify(base,change){
 const tmp=mkdtempSync(join(tmpdir(),"skillor-index-")),extra={GIT_INDEX_FILE:join(tmp,"index")};
 try{git(["read-tree",sha(base)],undefined,extra);
 const remove=path=>git(["update-index","--force-remove","--",path],undefined,extra);
 const put=(path,value,mode="100644",existing=false)=>{const blob=existing?sha(value):sha(git(["hash-object","-w","--stdin"],value));git(["update-index","--add","--cacheinfo",mode+","+blob+","+path],undefined,extra)};
 change({remove,put});return sha(git(["write-tree"],undefined,extra))}finally{rmSync(tmp,{recursive:true,force:true})}
}
function safeTree(rev){for(const e of entries(rev)){if(e.type!=="blob"||e.mode==="120000"||e.path.split("/").some(x=>x===".env"||x===".gitmodules"||x.startsWith(".env.")&&x!==".env.example"))throw Error("Unsafe preview file: "+e.path)}}
function diffOnly(a,b,allowed){if(git(["diff","--name-only",sha(a),sha(b)]).split("\n").filter(Boolean).some(p=>!allowed(p)))throw Error("Unexpected preview-only changes")}
function push(refs){if(refs.some(x=>!/^review(?:-auto)?\/[a-zA-Z0-9_./-]+$/.test(x.ref)))throw Error("Unauthorized ref target");git(["push","--atomic","origin",...refs.map(x=>sha(x.sha)+":refs/heads/"+x.ref)])}
function out(key,value){appendFileSync(process.env.GITHUB_OUTPUT,key+"="+String(value)+"\n")}
function summary(message){console.log(message);if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,message+"\n\n")}
const rp="/repos/"+repo;
async function api(path,{method="GET",body,owner=false}={}){
 const credential=owner?ownerToken:token;if(!credential||!path.startsWith("/")||path.startsWith("//"))throw Error("Missing authorization or invalid endpoint");
 const r=await fetch("https://api.github.com"+path,{method,headers:{Authorization:"Bearer "+credential,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2026-03-10",...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(60000)});
 if(!r.ok)throw Error(method+" "+path.split("?")[0]+" HTTP "+r.status);if(r.status===204)return null;const txt=await r.text();return txt?JSON.parse(txt):null
}
async function pages(path,key,owner=false){const result=[];for(let p=1;p<=20;p++){const v=await api(path+(path.includes("?")?"&":"?")+"per_page=100&page="+p,{owner});const rows=key?v[key]:v;if(!Array.isArray(rows))throw Error("Invalid paginated response");result.push(...rows);if(rows.length<100)return result}throw Error("Pagination limit; fail closed")}
async function post(n,marker,body){
 if(!Number.isSafeInteger(n)||n<1)throw Error("Invalid issue");
 const tag="<!-- skillor-review-auto:"+marker+" -->",all=await pages(rp+"/issues/"+n+"/comments"),existing=all.find(c=>c.user?.login==="github-actions[bot]"&&c.body?.startsWith(tag)),next=tag+"\n"+body;
 if(existing?.body===next)return;
 await api(existing?rp+"/issues/comments/"+existing.id:rp+"/issues/"+n+"/comments",{method:existing?"PATCH":"POST",body:{body:next}})
}
function manifest(combined){const m=JSON.parse(show(combined,".devcontainer/owner-review/manifest.json"));if(m.schema!==1||!validSha(m.applicationBase)||!Array.isArray(m.profiles)||m.profiles.length!==7||m.profiles[0]?.id!=="combined"||!ancestor(m.applicationBase,combined))throw Error("Invalid combined manifest");return m}
async function plan(){
 const combined=fetchRef(cfg.combinedRef),dev=fetchRef(cfg.developmentRef),m=manifest(combined);
 if(ancestor(dev,m.applicationBase)){out("changed","false");summary("Combined already includes development "+dev);return}
 const merged=merge(m.applicationBase,dev),app=commit(merged,[m.applicationBase,dev],"review: integrate approved development "+dev);
 safeTree(app);if(entries(app,[".devcontainer"]).length)throw Error("Review infrastructure changed in source; manual reconciliation required");
 const ref="review-auto/integration/"+process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT;
 push([{ref,sha:app}]);out("changed","true");out("app",app);out("combined",combined);out("development",dev);out("staging",ref);
 summary("Staged "+app+" for isolated validation")
}
async function promote(){
 const app=sha(process.env.APP_SHA),old=sha(process.env.OLD_COMBINED),dev=sha(process.env.DEV_SHA),staging=process.env.STAGING_REF;
 if(!/^review-auto\/integration\/[0-9]+-[0-9]+$/.test(staging)||fetchRef(staging)!==app||fetchRef(cfg.combinedRef)!==old||fetchRef(cfg.developmentRef)!==dev)throw Error("Ref changed during validation");
 const m=manifest(old);if(!ancestor(m.applicationBase,app)||!ancestor(dev,app)||tree(app)!==merge(m.applicationBase,dev))throw Error("Candidate does not match exact approved merge");
 m.applicationBase=app;const refs=[];
 for(const p of m.profiles.slice(1)){
  if(!/^pr-\d+$/.test(p.id)||p.ref!=="review/feature-"+p.id.slice(3)||!validSha(p.revision)||!validSha(p.implementation))throw Error("Invalid feature pin");
  const pr=await api(rp+"/pulls/"+p.id.slice(3));
  if(pr.merged===true&&pr.base?.ref==="development"&&validSha(pr.merge_commit_sha)&&ancestor(pr.merge_commit_sha,dev)){p.active=false;continue}
  if(!p.active)continue;
  if(fetchRef(p.ref)!==p.revision)throw Error("Specific review changed");
  const profile={schema:1,id:p.id,port:p.port,title:p.title,implementation:p.implementation,applicationBase:app,mode:"combined application plus focused review scope"};
  const t=modify(tree(app),({put})=>put(".review/profile.json",JSON.stringify(profile,null,2)+"\n"));
  const next=commit(t,[p.revision,app],"review: refresh "+p.id+" after approved merge");diffOnly(app,next,path=>path===".review/profile.json");refs.push({ref:p.ref,sha:next});p.revision=next;
 }
 const t=modify(tree(app),({put})=>{for(const e of entries(old,[".devcontainer",".github/workflows/owner-review-ci.yml"]))put(e.path,e.sha,e.mode,true);put(".devcontainer/owner-review/manifest.json",JSON.stringify(m,null,2)+"\n")});
 const next=commit(t,[old,app],"review: promote validated development "+dev);diffOnly(app,next,p=>p.startsWith(".devcontainer/")||p===".github/workflows/owner-review-ci.yml");
 if(fetchRef(cfg.combinedRef)!==old||fetchRef(cfg.developmentRef)!==dev)throw Error("Ref changed before promotion");
 push([...refs,{ref:cfg.combinedRef,sha:next}]);summary("Combined updated "+next);
 await post(cfg.issue,"combined","Validated merge-driven update: https://github.com/"+repo+"/commit/"+next+". Existing Codespace watcher will reconcile. Live activation is not asserted.")
}
async function provision(){
 if(process.env.SKILLOR_CODESPACES_ISOLATED!=="true"||!ownerToken)throw Error("Codespaces lifecycle disabled: owner authorization and isolation confirmation required");
 const cap=integer(process.env.SKILLOR_MAX_MANAGED_CODESPACES||cfg.defaultMaxManaged,1,10,"managed Codespaces cap");
 const combined=fetchRef(cfg.combinedRef),app=manifest(combined).applicationBase;
 const [branches,prs,spaces]=await Promise.all([pages(rp+"/branches"),pages(rp+"/pulls?state=all"),pages(rp+"/codespaces","codespaces",true)]);
 const desired=desiredBranches(branches,prs,cfg.activationBaseline,cfg.baselineRecordedAt),wanted=new Set(desired.map(x=>x.ref)),managed=spaces.filter(s=>managedRef(s.git_status?.ref)&&candidateSpace(s,s.git_status.ref));
 const ledgerTag="<!-- skillor-review-auto:ownership -->";
 const ledgerComment=(await pages(rp+"/issues/"+cfg.issue+"/comments")).find(c=>c.user?.login==="github-actions[bot]"&&c.body?.startsWith(ledgerTag));
 const ledger=ledgerComment?JSON.parse(ledgerComment.body.slice(ledgerTag.length).trim()):{};
 if(!ledger||typeof ledger!=="object"||Array.isArray(ledger))throw Error("Invalid managed ownership ledger");
 const owned=s=>ledger[s.name]?.id===s.id&&ledger[s.name]?.ref===s.git_status?.ref;
 for(const s of managed)if(!owned(s))summary("Unregistered Codespace preserved: "+s.name);
 for(const s of managed){if(wanted.has(s.git_status.ref))continue;if(owned(s)&&isClean(s)&&["Available","Starting"].includes(s.state)){await api("/user/codespaces/"+s.name+"/stop",{method:"POST",owner:true});summary("Stopped retired preview "+s.name)}else if(!isClean(s))summary("Preserved dirty or unknown-state preview "+s.name)}
 let occupied=managed.filter(s=>wanted.has(s.git_status.ref)||!["Shutdown","Archived","Deleted"].includes(s.state)).length,blocked=0;const registry=[];
 for(const d of desired){
  try{
   if(fetchRef(d.branch)!==d.head)throw Error("Source moved");
   const prior=branches.find(b=>b.name===d.ref)?.commit?.sha;let revision=prior;
   const same=prior&&(()=>{try{const m=JSON.parse(show(fetchRef(d.ref),".review/managed.json"));return m.ref===d.ref&&m.branch===d.branch&&m.head===d.head&&m.applicationBase===app}catch{return false}})();
   if(!same){
    const merged=merge(app,d.head);safeTree(merged);
    const t=modify(merged,({remove,put})=>{
     for(const e of entries(merged))if([".github/",".devcontainer/",".review/",".vscode/"].some(prefix=>e.path.startsWith(prefix)))remove(e.path);
     const src=name=>readFileSync(new URL("./"+name,import.meta.url),"utf8");
     put(".devcontainer/devcontainer.json",src("managed-devcontainer.json"));put(".devcontainer/managed-review/start.sh",src("managed-start.sh"));put(".devcontainer/managed-review/runtime.mjs",src("managed-runtime.mjs"));put(".devcontainer/managed-review/lazy-preview.mjs",src("lazy-preview.mjs"));put(".review/managed.json",JSON.stringify({schema:1,ref:d.ref,branch:d.branch,head:d.head,applicationBase:app},null,2)+"\n")
    });
    revision=commit(t,[prior?fetchRef(d.ref):app,app,d.head],"review: managed source "+d.head);push([{ref:d.ref,sha:revision}])
   }
   let space=managed.find(s=>candidateSpace(s,d.ref)&&owned(s));
   if(!space&&managed.some(s=>candidateSpace(s,d.ref)))throw Error("Existing unmanaged Codespace on generated ref; no duplicate or automatic stop");
   if(!space){
    if(occupied>=cap){summary("Queued "+d.branch+" (capacity)");continue}
    if(spaces.some(s=>!s.git_status?.ref&&!["Shutdown","Archived","Deleted"].includes(s.state))){summary("Queued "+d.branch+" (unresolved provider allocation)");continue}
    const machines=await api(rp+"/codespaces/machines?ref="+encodeURIComponent(d.ref),{owner:true});
    const machine=machines.machines?.filter(m=>m.cpus===2).sort((a,b)=>a.memory_in_bytes-b.memory_in_bytes)[0];if(!machine?.name)throw Error("No two-core machine available");
    space=await api(rp+"/codespaces",{method:"POST",owner:true,body:{ref:d.ref,machine:machine.name,devcontainer_path:".devcontainer/devcontainer.json",idle_timeout_minutes:cfg.vmIdleMinutes}});
    occupied++;managed.push(space);
    if(!Number.isSafeInteger(space.id)||typeof space.name!=="string"||!/^[a-z0-9-]+$/.test(space.name))throw Error("Provider returned incomplete ownership metadata; manual verification required");
    ledger[space.name]={id:space.id,ref:d.ref};await post(cfg.issue,"ownership",JSON.stringify(ledger));
   }
   const url=links(space),body="Private review for "+d.branch+" — source "+d.head+", composed revision "+revision+".\n\n[Open website]("+url.website+") · [Open or resume Codespace]("+url.editor+")\n\nLink is not a readiness assertion. A stopped VM must be resumed in GitHub; the specific application worker sleeps after five minutes idle.";
   for(const n of d.prs)await post(n,"specific",body);registry.push(body)
  }catch(e){blocked++;summary("Blocked "+d.branch+": "+e.message);for(const n of d.prs)await post(n,"specific","Private preview blocked by source composition or provider validation. Existing preview retained if available. See workflow summary.")}
 }
 await post(cfg.issue,"registry",registry.length?registry.join("\n\n---\n\n"):"No managed private previews allocated. See workflow summary for queued or blocked branches.");
 if(blocked)throw Error(blocked+" managed preview(s) blocked")
}
try{if(mode==="plan")await plan();else if(mode==="promote")await promote();else if(mode==="provision")await provision();else throw Error("Unknown mode")}catch(e){summary("Stopped safely: "+e.message);if(mode==="plan"||mode==="promote")await post(cfg.issue,"combined-blocked","Combined automation blocked; previous working revision retained. https://github.com/"+repo+"/actions/runs/"+process.env.GITHUB_RUN_ID);throw e}
