import {spawn} from "node:child_process";
import {mkdir,readFile,writeFile,rename,rm,readdir,readlink,stat,lstat,realpath,statfs,mkdtemp} from "node:fs/promises";
import {join} from "node:path";
import {homedir} from "node:os";
import {randomBytes} from "node:crypto";
import {validateManifest,validateProfile,isSha,ports} from "./policy.mjs";
import {LazyPreview} from "./lazy-preview.mjs";
const ci=process.argv.includes("--ci");
if(ci?process.env.GITHUB_ACTIONS!=="true"||process.env.GITHUB_REF!=="refs/heads/review/combined":process.env.CODESPACES!=="true")throw Error("Review environment only");
const root=await realpath(process.cwd()),home=await realpath(homedir()),cache=join(home,".cache/skillor-owner-preview"),artifacts=join(cache,"artifacts");
if(await lstat(join(root,".env")).then(()=>true,()=>false))throw Error("Refusing .env");
await mkdir(cache,{recursive:true,mode:0o700});
if(await realpath(cache)!==cache||(await lstat(cache)).uid!==process.getuid())throw Error("Unsafe review cache");
await mkdir(artifacts,{recursive:true,mode:0o700});
if(await realpath(artifacts)!==artifacts||(await lstat(artifacts)).uid!==process.getuid())throw Error("Unsafe artifact cache");
const remote="https://github.com/codewptech/skillor.git",prefix="refs/skillor-owner-preview/";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const children=new Set(),running=new Map(),failures=new Map(),lazy=new Map();
let reporting=false;
let closing=false,timer,desired=null,revision=null,errors={},syncError=null;
const env={HOME:home,PATH:process.env.PATH,NUXT_TELEMETRY_DISABLED:"1",GIT_CONFIG_GLOBAL:"/dev/null",GIT_CONFIG_NOSYSTEM:"1",GIT_TERMINAL_PROMPT:"0",npm_config_userconfig:"/dev/null",npm_config_cache:join(cache,"npm"),NUXT_AUTH0_DOMAIN:"issuer.example.invalid",NUXT_AUTH0_CLIENT_ID:"reference-review",NUXT_AUTH0_CLIENT_SECRET:"not-live",NUXT_AUTH0_SESSION_SECRET:randomBytes(32).toString("hex"),NUXT_AUTH0_APP_BASE_URL:"http://127.0.0.1:3000",DATABASE_URL:"postgresql://review:review@127.0.0.1:1/review",DIRECT_URL:"postgresql://review:review@127.0.0.1:1/review"};
const buildEnv={...env};for(const k of ["HTTP_PROXY","HTTPS_PROXY","NO_PROXY","http_proxy","https_proxy","no_proxy","NODE_EXTRA_CA_CERTS","SSL_CERT_FILE"])if(process.env[k])buildEnv[k]=process.env[k];
const alive=p=>!!p?.pid&&p.exitCode===null&&p.signalCode===null;
function child(cmd,args,cwd,settings=buildEnv){
  const p=spawn(cmd,args,{cwd,env:settings,detached:true,stdio:["ignore","pipe","pipe"]});children.add(p);p.once("close",()=>children.delete(p));return p;
}
function signal(p,s){if(alive(p))try{process.kill(-p.pid,s)}catch{}}
async function stop(p){signal(p,"SIGTERM");for(let i=0;i<30&&alive(p);i++)await sleep(100);signal(p,"SIGKILL");for(let i=0;i<20&&alive(p);i++)await sleep(100);if(alive(p))throw Error("Owned child did not stop");}
function exec(cmd,args,cwd=root,timeout=600000){
  if(closing)throw Error("Stopping");
  return new Promise((resolve,reject)=>{
    const p=child(cmd,args,cwd);let out="",err="",expired=false;
    const t=setTimeout(()=>{expired=true;signal(p,"SIGKILL")},timeout);
    p.stdout.on("data",b=>{out+=b;if(out.length>16*1024*1024){expired=true;signal(p,"SIGKILL")}});
    p.stderr.on("data",b=>{err=(err+b).slice(-12000)});
    p.once("error",e=>{clearTimeout(t);reject(e)});
    p.once("close",code=>{clearTimeout(t);if(code===0&&!expired)resolve(out);else{console.error(cmd,err);reject(Error(cmd+" failed"))}});
  });
}
const git=(...args)=>exec("git",["-C",root,...args],root,120000);
async function readRef(ref,local){
  await git("fetch","--no-tags","--no-write-fetch-head",remote,"refs/heads/"+ref+":"+prefix+local);
  const sha=(await git("rev-parse",prefix+local)).trim();if(!isSha(sha))throw Error("Bad source revision");return sha;
}
async function snapshot(){
  const next=await readRef("review/combined","combined");
  if(ci&&next!==process.env.GITHUB_SHA)throw Error("Review ref moved during CI");
  const m=validateManifest(JSON.parse(await git("show",next+":.devcontainer/owner-review/manifest.json")));
  await git("merge-base","--is-ancestor",m.applicationBase,next);
  await git("diff","--quiet",m.applicationBase,next,"--",".",":(exclude).devcontainer/**",":(exclude).github/workflows/owner-review-ci.yml");
  const slots=[];
  for(const p of m.profiles){
    if(p.id==="combined"){slots.push({...p,revision:next,implementation:m.applicationBase});continue}
    if(p.active){
      const head=await readRef(p.ref,p.id);
      if(head!==p.revision)throw Error("Feature ref moved: "+p.id);
      await git("merge-base","--is-ancestor",m.applicationBase,head);
      // Shared build is allowed only when the feature's application files exactly match the base.
      await git("diff","--quiet",m.applicationBase,head,"--",".",":(exclude).review/profile.json");
      validateProfile(p,JSON.parse(await git("show",head+":.review/profile.json")),m.applicationBase);
    }
    slots.push(p);
  }
  if(!Number.isInteger(m.featureIdleMs)||m.featureIdleMs<60000||m.featureIdleMs>1800000)throw Error("Invalid feature idle time");
  return {revision:next,base:m.applicationBase,slots,idleMs:ci?3000:m.featureIdleMs};
}
async function build(base){
  const path=join(artifacts,base);
  if((await readFile(join(path,"READY"),"utf8").catch(()=>"")).trim()===base&&await stat(join(path,".output/server/index.mjs")).then(s=>s.isFile(),()=>false))return path;
  if(failures.has(base))throw Error(failures.get(base));
  const fs=await statfs(cache);if(fs.bavail*fs.bsize<2*1024**3)throw Error("Insufficient storage; no upgrade authorized");
  const tmp=await mkdtemp(join(cache,"build-"));
  try{
    await git("archive","--format=tar","-o",join(tmp,"source.tar"),base);
    await exec("tar",["-xf","source.tar"],tmp);await rm(join(tmp,"source.tar"));
    await exec("npm",["ci","--no-audit","--no-fund"],tmp);
    await exec("npm",["exec","--no","--","prisma","generate"],tmp);
    await exec("npm",["run","typecheck"],tmp);
    await exec("npm",["run","build"],tmp);
    await stat(join(tmp,".output/server/index.mjs"));
    await rm(path,{recursive:true,force:true});await mkdir(path,{mode:0o700});await rename(join(tmp,".output"),join(path,".output"));await writeFile(join(path,"READY"),base+"\n",{mode:0o600});
    return path;
  }catch(e){failures.set(base,e.message);await rm(path,{recursive:true,force:true});throw e}finally{await rm(tmp,{recursive:true,force:true})}
}
async function ownsListener(pid,port){
  try{
    const address="0100007F:"+port.toString(16).toUpperCase().padStart(4,"0");
    const rows=(await readFile("/proc/net/tcp","utf8")).split("\n").map(l=>l.trim().split(/\s+/)).filter(r=>r[1]===address&&r[3]==="0A");
    if(rows.length!==1)return false;
    for(const fd of await readdir("/proc/"+pid+"/fd"))if(await readlink("/proc/"+pid+"/fd/"+fd).catch(()=>"")==="socket:["+rows[0][9]+"]")return true;
  }catch{}return false;
}
async function healthy(r){
  if(!alive(r?.proc)||!await ownsListener(r.proc.pid,r.port))return false;
  try{
    const origin="http://127.0.0.1:"+r.port;
    const response=await fetch(origin+"/",{redirect:"manual",signal:AbortSignal.timeout(3000)}),html=await response.text();
    const health=await fetch(origin+"/api/v1/health",{redirect:"manual",signal:AbortSignal.timeout(3000)});await health.arrayBuffer();
    return response.ok&&health.ok&&html.includes('data-review-profile="'+r.profile.id+'"')&&html.includes('data-review-revision="'+r.profile.revision+'"')&&html.includes('data-review-source="'+r.profile.implementation+'"')&&await ownsListener(r.proc.pid,r.port);
  }catch{return false}
}
async function launch(profile,path,port=profile.port){
  if(closing)throw Error("Stopping");
  const p=child(process.execPath,[".output/server/index.mjs"],path,{...env,NODE_ENV:"production",NITRO_HOST:"127.0.0.1",NITRO_PORT:String(port),NUXT_AUTH0_APP_BASE_URL:"http://127.0.0.1:"+port,NUXT_PUBLIC_REVIEW_PROFILE:profile.id,NUXT_PUBLIC_REVIEW_REVISION:profile.revision,NUXT_PUBLIC_REVIEW_SOURCE:profile.implementation});
  p.stdout.on("data",b=>console.log(profile.id,b.toString().trim()));p.stderr.on("data",b=>console.error(profile.id,b.toString().trim()));p.on("error",e=>console.error(e.message));
  const r={profile,path,port,proc:p};
  for(let i=0;i<80&&!closing;i++){if(await healthy(r))return r;if(!alive(p))break;await sleep(500)}
  await stop(p);throw Error("Port occupied or readiness failed: "+port);
}
const url=port=>/^[a-z0-9-]+$/i.test(process.env.CODESPACE_NAME||"")&&/^[a-z0-9.-]+$/i.test(process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN||"")?"https://"+process.env.CODESPACE_NAME+"-"+port+"."+process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:null;
async function report(){
  if(reporting)return;
  reporting=true;
  try{
    const slots=[];
    for(const p of desired?.slots||[]){
      const r=running.get(p.id),gate=lazy.get(p.id);
      let status;
      if(p.id==="combined"){
        const ready=await healthy(r);
        status={state:!p.active?"retired":ready?(r.profile.revision===p.revision&&!errors[p.id]?"ready-local":"previous-working"):errors[p.id]?"failed":"preparing",servingRevision:ready?r.profile.revision:null,servingImplementation:ready?r.profile.implementation:null,runtimePid:ready?r.proc.pid:null,error:errors[p.id]||null};
      }else status=!p.active?{state:"retired",runtimePid:null}:gate?gate.status():{state:errors[p.id]?"failed":"preparing",runtimePid:null,error:errors[p.id]||null};
      slots.push({id:p.id,title:p.title,port:p.port,expectedRevision:p.revision,expectedImplementation:p.implementation,mode:p.id==="combined"?"always-running":"on-demand",idleMs:p.id==="combined"?null:desired.idleMs,...status,url:p.active&&(gate||status.state==="ready-local")?url(p.port):null,privacy:"Codespaces forwarding must be verified in Ports"});
    }
    await writeFile(join(cache,"status.next"),JSON.stringify({checkedAt:new Date().toISOString(),revision,applicationBase:desired?.base||null,syncError,slots},null,2)+"\n",{mode:0o600});await rename(join(cache,"status.next"),join(cache,"status.json"));
  }finally{reporting=false}
}
async function reconcile(){
  try{
    const next=await snapshot();if(revision&&revision!==next.revision)await git("merge-base","--is-ancestor",revision,next.revision);
    if(revision!==next.revision)failures.clear();desired=next;revision=next.revision;errors={};syncError=null;
    for(const [id,r] of running)if(!next.slots.some(p=>p.id===id&&p.active)){await stop(r.proc);running.delete(id)}
    for(const [id,g] of lazy)if(!next.slots.some(p=>p.id===id&&p.active)){await g.close();lazy.delete(id)}
    await report();
    const path=next.slots.some(p=>p.active)?await build(next.base):null;
    for(const profile of next.slots.filter(p=>p.active)){
      if(closing)return;
      if(profile.id!=="combined"){
        try{
          let gate=lazy.get(profile.id);
          if(!gate){gate=new LazyPreview({port:profile.port,workerPort:profile.port+200,idleMs:next.idleMs,launch,stop,healthy});await gate.listen();lazy.set(profile.id,gate)}
          gate.idleMs=next.idleMs;await gate.configure({profile,path});
        }catch(e){errors[profile.id]=e.message;console.error(profile.id,e.message)}
        await report();continue;
      }
      const prior=running.get(profile.id);
      if(prior?.profile.revision===profile.revision&&await healthy(prior))continue;
      try{
        const trial=await launch(profile,path,profile.port+200);await stop(trial.proc);
        if(prior){await stop(prior.proc);running.delete(profile.id)}
        try{running.set(profile.id,await launch(profile,path))}
        catch(e){if(prior&&!closing)try{running.set(profile.id,await launch(prior.profile,prior.path))}catch(rollback){console.error("rollback",rollback.message)}throw e}
      }catch(e){errors[profile.id]=e.message;console.error(profile.id,e.message)}
      await report();
    }
    const keep=new Set([...running.values()].map(r=>r.path));for(const g of lazy.values()){if(g.runtime)keep.add(g.runtime.path);if(g.target)keep.add(g.target.path)}if(path)keep.add(path);
    for(const name of await readdir(artifacts))if(isSha(name)&&!keep.has(join(artifacts,name)))await rm(join(artifacts,name),{recursive:true,force:true});
  }catch(e){syncError=e.message;console.error(e.message);await report()}
}
async function tick(){if(closing)return;await reconcile();if(!closing)timer=setTimeout(tick,120000)}
const statusTimer=setInterval(()=>{if(!closing)void report().catch(e=>console.error("status",e.message))},1000);statusTimer.unref();
let stopping=false;
async function shutdown(){if(stopping)return;stopping=true;closing=true;clearTimeout(timer);clearInterval(statusTimer);await Promise.allSettled([...lazy.values()].map(g=>g.close()));await Promise.allSettled([...children].map(stop));process.exit(0)}
process.on("SIGTERM",shutdown);process.on("SIGINT",shutdown);
await tick();
