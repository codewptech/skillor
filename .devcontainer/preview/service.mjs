import {spawn} from "node:child_process";
import {mkdir,mkdtemp,readFile,writeFile,rename,rm,readdir,readlink,stat,statfs} from "node:fs/promises";
import {join} from "node:path";
import {homedir} from "node:os";
import {randomBytes} from "node:crypto";
import {validate,isSha} from "./policy.mjs";
import {retireLegacy} from "./legacy.mjs";

const branch=process.argv[2];
if(process.env.CODESPACES!=="true" || !["review/rebuild-clean","review/combined"].includes(branch)) throw Error("Review Codespace only");
const root=process.cwd(), cache=join(homedir(),".cache/skillor-review-clean"), artifacts=join(cache,"artifacts");
if(await stat(join(root,".env")).then(()=>true,()=>false)) throw Error("Refusing .env");
await mkdir(artifacts,{recursive:true,mode:0o700});
const startupStatus=async (state,error=null)=>{
  await writeFile(join(cache,"status.next"),JSON.stringify({checkedAt:new Date().toISOString(),state,error,profiles:[]},null,2)+"\n",{mode:0o600});
  await rename(join(cache,"status.next"),join(cache,"status.json"));
};
await startupStatus("cleaning-legacy");
try { await retireLegacy(root,homedir()); }
catch(e) { await startupStatus("blocked",e.message); throw e; }
await startupStatus("preparing");

const remote="https://github.com/codewptech/skillor.git";
const ref="refs/skillor-clean/"+branch.replace("/","-");
const children=new Set(), live=new Map(), failed=new Map();
let stopped=false, timer, desiredRevision=null, registry=[], errors={}, syncError=null;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const running=p=>p?.pid && p.exitCode===null && p.signalCode===null;
const env={HOME:homedir(),PATH:process.env.PATH,NUXT_TELEMETRY_DISABLED:"1",GIT_CONFIG_GLOBAL:"/dev/null",GIT_CONFIG_NOSYSTEM:"1",GIT_TERMINAL_PROMPT:"0",npm_config_userconfig:"/dev/null",npm_config_cache:join(cache,"npm"),NUXT_AUTH0_DOMAIN:"issuer.example.invalid",NUXT_AUTH0_CLIENT_ID:"review-synthetic",NUXT_AUTH0_CLIENT_SECRET:"review-not-live",NUXT_AUTH0_SESSION_SECRET:randomBytes(32).toString("hex"),NUXT_AUTH0_APP_BASE_URL:"http://127.0.0.1:3000",DATABASE_URL:"postgresql://review:review@127.0.0.1:1/review",DIRECT_URL:"postgresql://review:review@127.0.0.1:1/review"};
const buildEnv={...env};
for(const k of ["HTTP_PROXY","HTTPS_PROXY","NO_PROXY","http_proxy","https_proxy","no_proxy","NODE_EXTRA_CA_CERTS","SSL_CERT_FILE"]) if(process.env[k])buildEnv[k]=process.env[k];
function child(cmd,args,cwd,e=buildEnv){
  const p=spawn(cmd,args,{cwd,env:e,detached:true,stdio:["ignore","pipe","pipe"]});
  children.add(p);p.once("close",()=>children.delete(p));return p;
}
function signal(p,s){if(running(p))try{process.kill(-p.pid,s)}catch{}}
async function stop(p){
  signal(p,"SIGTERM");
  for(let i=0;i<30&&running(p);i++)await sleep(100);
  signal(p,"SIGKILL");
  for(let i=0;i<20&&running(p);i++)await sleep(100);
  if(running(p))throw Error("Owned child did not stop");
}
function command(cmd,args,cwd=root,timeout=600000){
  if(stopped)throw Error("Stopping");
  return new Promise((resolve,reject)=>{
    const p=child(cmd,args,cwd);let out="",err="",expired=false;
    const t=setTimeout(()=>{expired=true;signal(p,"SIGKILL")},timeout);
    p.stdout.on("data",b=>{out+=b;if(out.length>16*1024*1024){expired=true;signal(p,"SIGKILL")}});
    p.stderr.on("data",b=>{err=(err+b).slice(-8000)});
    p.once("error",e=>{clearTimeout(t);reject(e)});
    p.once("close",code=>{clearTimeout(t);code===0&&!expired?resolve(out):reject(Error(cmd+" failed: "+err.slice(-1000)))});
  });
}
const git=(...args)=>command("git",["-C",root,...args],root,120000);
async function sourceFor(p,rev){
  if(p.source==="combined")return rev;
  const n=p.id.slice(3), featureRef="refs/skillor-clean/feature-"+n;
  await git("fetch","--no-tags","--no-write-fetch-head",remote,"refs/heads/review/feature-"+n+":"+featureRef);
  const actual=(await git("rev-parse",featureRef)).trim();
  if(actual!==p.source)throw Error("Distinct source pin mismatch");
  // The registry commit cannot name its own SHA. Verify application equivalence against a separate immutable base.
  await git("diff","--quiet",p.combinedBase,rev,"--",".",":(exclude).devcontainer/**");
  await git("merge-base","--is-ancestor",p.combinedBase,actual);
  await git("merge-base","--is-ancestor",p.implementation,actual);
  return actual;
}
async function build(revision){
  const dir=join(artifacts,revision);
  if((await readFile(join(dir,"READY"),"utf8").catch(()=>"")).trim()===revision && await stat(join(dir,".output/server/index.mjs")).then(x=>x.isFile(),()=>false))return dir;
  if(failed.has(revision))throw Error(failed.get(revision));
  const fs=await statfs(cache);
  if(fs.bavail*fs.bsize<2*1024**3)throw Error("Insufficient storage; no capacity upgrade authorized");
  const tmp=await mkdtemp(join(cache,"prepare-"));
  try{
    await git("archive","--format=tar","-o",join(tmp,"source.tar"),revision);
    await command("tar",["-xf","source.tar"],tmp);await rm(join(tmp,"source.tar"));
    await command("npm",["ci","--no-audit","--no-fund"],tmp);
    await command("npm",["exec","--no","--","prisma","generate"],tmp);
    const pkg=JSON.parse(await readFile(join(tmp,"package.json"),"utf8"));
    if(pkg.scripts?.typecheck)await command("npm",["run","typecheck"],tmp);
    await command("npm",["run","build"],tmp);
    await stat(join(tmp,".output/server/index.mjs"));
    await rm(dir,{recursive:true,force:true});
    await mkdir(dir,{mode:0o700});
    await rename(join(tmp,".output"),join(dir,".output"));
    await writeFile(join(dir,"READY"),revision+"\n",{mode:0o600});
    return dir;
  }catch(e){failed.set(revision,e.message);await rm(dir,{recursive:true,force:true});throw e}
  finally{await rm(tmp,{recursive:true,force:true})}
}
async function listener(pid,port){
  try{
    const address="0100007F:"+port.toString(16).toUpperCase().padStart(4,"0");
    const rows=(await readFile("/proc/net/tcp","utf8")).split("\n").map(l=>l.trim().split(/\s+/)).filter(r=>r[1]===address&&r[3]==="0A");
    if(rows.length!==1)return false;
    for(const fd of await readdir("/proc/"+pid+"/fd"))if(await readlink("/proc/"+pid+"/fd/"+fd).catch(()=>"")==="socket:["+rows[0][9]+"]")return true;
  }catch{}
  return false;
}
async function healthy(r){
  if(!running(r?.proc)||!await listener(r.proc.pid,r.port))return false;
  try{
    const url="http://127.0.0.1:"+r.port;
    const home=await fetch(url+"/",{signal:AbortSignal.timeout(3000),redirect:"manual"});
    const html=await home.text();
    const health=await fetch(url+"/api/v1/health",{signal:AbortSignal.timeout(3000),redirect:"manual"});
    await health.arrayBuffer();
    return home.ok&&health.ok&&html.includes('data-review-profile="'+r.profile.id+'"')&&html.includes('data-review-revision="'+r.revision+'"')&&await listener(r.proc.pid,r.port);
  }catch{return false}
}
async function launch(profile,revision,dir,port=profile.port){
  if(stopped)throw Error("Stopping");
  const proc=child(process.execPath,[".output/server/index.mjs"],dir,{...env,NODE_ENV:"production",NITRO_HOST:"127.0.0.1",NITRO_PORT:String(port),NUXT_AUTH0_APP_BASE_URL:"http://127.0.0.1:"+port,NUXT_PUBLIC_REVIEW_PROFILE:profile.id,NUXT_PUBLIC_REVIEW_LABEL:profile.title,NUXT_PUBLIC_REVIEW_REVISION:revision});
  proc.stdout.on("data",b=>console.log(profile.id,b.toString().trim()));
  proc.stderr.on("data",b=>console.error(profile.id,b.toString().trim()));
  proc.on("error",e=>console.error(profile.id,e.message));
  const r={profile,revision,dir,port,proc};
  for(let i=0;i<60&&!stopped;i++){if(await healthy(r))return r;if(!running(proc))break;await sleep(500)}
  await stop(proc);throw Error("Readiness failed or port occupied; no unrelated process stopped");
}
function url(port){
  const n=process.env.CODESPACE_NAME,d=process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
  return n&&d&&/^[a-z0-9-]+$/i.test(n)&&/^[a-z0-9.-]+$/i.test(d)?"https://"+n+"-"+port+"."+d:null;
}
async function report(){
  const rows=[];
  for(const p of registry){
    const r=live.get(p.id),ok=await healthy(r);
    rows.push({id:p.id,port:p.port,requestedImplementation:p.implementation,servingImplementation:ok?r.profile.implementation:null,servingRevision:ok?r.revision:null,expectedCombinedRevision:desiredRevision,sourceMode:p.source==="combined"?"combined application; focused review scope":"distinct pinned candidate",state:!p.active?"retired":ok?(errors[p.id]?"previous-working":"ready-local"):errors[p.id]?"failed":"preparing",error:errors[p.id]??null,url:ok?url(p.port):null,forwardingPrivacy:"not verified by local health"});
  }
  await writeFile(join(cache,"status.next"),JSON.stringify({checkedAt:new Date().toISOString(),desiredRevision,syncError,profiles:rows},null,2)+"\n",{mode:0o600});
  await rename(join(cache,"status.next"),join(cache,"status.json"));
}
async function reconcile(){
  try{
    await git("fetch","--no-tags","--no-write-fetch-head",remote,"refs/heads/"+branch+":"+ref);
    const revision=(await git("rev-parse",ref)).trim();if(!isSha(revision))throw Error("Invalid combined revision");
    if(desiredRevision&&desiredRevision!==revision)await git("merge-base","--is-ancestor",desiredRevision,revision);
    const plan=JSON.parse(await git("show",revision+":.devcontainer/preview/registry.json"));
    registry=validate(plan);desiredRevision=revision;errors={};syncError=null;
    for(const [id,r] of live)if(!registry.some(p=>p.id===id&&p.active)){await stop(r.proc);live.delete(id)}
    await report();
    for(const p of registry.filter(p=>p.active)){
      if(stopped)return;
      const old=live.get(p.id);
      try{
        const rev=await sourceFor(p,revision);
        if(old?.revision===rev&&old.profile.title===p.title&&old.profile.implementation===p.implementation&&await healthy(old))continue;
        const dir=await build(rev);
        // Check the candidate before stopping any serving instance. Staging ports never forwarded.
        const staged=await launch(p,rev,dir,p.port+200);
        await stop(staged.proc);
        if(old){await stop(old.proc);live.delete(p.id)}
        try{live.set(p.id,await launch(p,rev,dir))}
        catch(e){if(old&&!stopped)try{live.set(p.id,await launch(old.profile,old.revision,old.dir))}catch(rollback){console.error("rollback",rollback.message)}throw e}
      }catch(e){errors[p.id]=e.message;console.error(p.id,e.message)}
      await report();
    }
    const keep=new Set([...live.values()].map(r=>r.revision));
    // Keep desired source and currently serving last-good revisions. Retired sources may be removed.
    for(const p of registry.filter(p=>p.active))keep.add(p.source==="combined"?revision:p.source);
    for(const name of await readdir(artifacts))if(isSha(name)&&!keep.has(name))await rm(join(artifacts,name),{recursive:true,force:true});
  }catch(e){syncError=e.message;console.error(e.message);await report()}
}
async function tick(){if(stopped)return;await reconcile();if(!stopped)timer=setTimeout(tick,120000)}
let shutting=false;
async function shutdown(){if(shutting)return;shutting=true;stopped=true;clearTimeout(timer);await Promise.allSettled([...children].map(stop));process.exit(0)}
process.on("SIGTERM",shutdown);process.on("SIGINT",shutdown);
await tick();
