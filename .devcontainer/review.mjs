import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile, rename, rm, readdir, readlink, statfs, stat } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";

const root=process.cwd();
const cache=join(homedir(),".cache/skillor-review-v2");
const remote="https://github.com/codewptech/skillor.git";
const localRef="refs/skillor-review/combined";
const sha=/^[a-f0-9]{40}$/;
const slots=new Map([["combined",3000],["pr-18",3001],["pr-6",3002],["pr-12",3003],["pr-23",3004],["pr-24",3005],["pr-25",3006]]);
const active=new Map(), children=new Set(), failedBuilds=new Map();
let stopping=false, timer, desired=[], baseRevision="", errors={}, syncError="";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const env={HOME:homedir(),PATH:process.env.PATH,NUXT_TELEMETRY_DISABLED:"1",npm_config_userconfig:"/dev/null",npm_config_cache:join(cache,"npm"),GIT_CONFIG_GLOBAL:"/dev/null",GIT_CONFIG_NOSYSTEM:"1",GIT_TERMINAL_PROMPT:"0",NUXT_AUTH0_DOMAIN:"issuer.example.invalid",NUXT_AUTH0_CLIENT_ID:"review-synthetic",NUXT_AUTH0_CLIENT_SECRET:"review-not-live",NUXT_AUTH0_SESSION_SECRET:randomBytes(32).toString("hex"),NUXT_AUTH0_APP_BASE_URL:"http://127.0.0.1:3000",DATABASE_URL:"postgresql://review:review@127.0.0.1:1/review",DIRECT_URL:"postgresql://review:review@127.0.0.1:1/review"};
const buildEnv={...env};
for(const k of ["HTTP_PROXY","HTTPS_PROXY","NO_PROXY","http_proxy","https_proxy","no_proxy","NODE_EXTRA_CA_CERTS","SSL_CERT_FILE"])if(process.env[k])buildEnv[k]=process.env[k];
await mkdir(cache,{recursive:true,mode:0o700});
await mkdir(join(cache,"artifacts"),{recursive:true,mode:0o700});

function child(cmd,args,cwd,extra={}){
  const p=spawn(cmd,args,{cwd,env:buildEnv,detached:true,stdio:["ignore","pipe","pipe"],...extra});
  children.add(p);p.once("close",()=>children.delete(p));return p;
}
function terminate(p){if(!p?.pid||p.exitCode!==null||p.signalCode!==null)return;try{process.kill(-p.pid,"SIGTERM");}catch{}}
async function stop(p){
  terminate(p);
  for(let i=0;i<30&&p&&p.exitCode===null&&p.signalCode===null;i++)await sleep(100);
  if(p?.pid&&p.exitCode===null&&p.signalCode===null){try{process.kill(-p.pid,"SIGKILL");}catch{}for(let i=0;i<20&&p.exitCode===null&&p.signalCode===null;i++)await sleep(100);}
  if(p&&p.exitCode===null&&p.signalCode===null)throw Error("Process did not terminate");
}
function run(cmd,args,cwd=root,timeout=600000){
  if(stopping)throw Error("Stopping");
  return new Promise((resolve,reject)=>{
    const p=child(cmd,args,cwd);let out="",err="",expired=false;
    const t=setTimeout(()=>{expired=true;void stop(p);},timeout);
    p.stdout.on("data",b=>{out+=b;if(out.length>16*1024*1024)void stop(p);});
    p.stderr.on("data",b=>{err=(err+b).slice(-16000);});
    p.on("error",e=>{clearTimeout(t);reject(e);});
    p.on("close",code=>{clearTimeout(t);if(code===0&&!expired)resolve(out);else{console.error(cmd,err);reject(Error(cmd+" failed"));}});
  });
}
const git=(...args)=>run("git",["-C",root,...args],root,120000);
function parsePlan(raw){
  const plan=JSON.parse(raw);
  if(plan.version!==2||!Array.isArray(plan.profiles)||new Set(plan.profiles.map(p=>p.id)).size!==plan.profiles.length)throw Error("Invalid review plan");
  for(const p of plan.profiles){
    if(slots.get(p.id)!==p.port||typeof p.title!=="string"||p.title.length>120||typeof p.active!=="boolean"||!(p.source==="combined"||sha.test(p.source))||(p.id!=="combined"&&!sha.test(p.featureHead)))throw Error("Invalid profile: "+p.id);
  }
  if(!plan.profiles.some(p=>p.id==="combined"&&p.source==="combined"))throw Error("Missing combined profile");
  return plan.profiles;
}
async function resolve(p,base){
  if(p.source==="combined")return base;
  // Only explicit pinned feature branches are supported; no URL/request selection.
  const n=p.id.slice(3);
  await git("fetch","--no-tags","--no-write-fetch-head",remote,"refs/heads/review/feature-"+n+":refs/skillor-review/feature-"+n);
  const actual=(await git("rev-parse","refs/skillor-review/feature-"+n)).trim();
  if(actual!==p.source)throw Error("Feature source pin mismatch");
  // A feature must descend from the nominated combined base, not replace it.
  if(!sha.test(p.combinedBase||""))throw Error("Missing feature base pin");
  await git("merge-base","--is-ancestor",p.combinedBase,actual);
  return actual;
}
async function artifactKey(revision){
  // Exclude review infrastructure only; application changes always invalidate the build.
  const tree=await git("ls-tree","-r",revision);
  const content=tree.split("\n").filter(line=>{const path=line.split("\t")[1]||"";return path&&!path.startsWith(".devcontainer/")&&path!==".review-profile.json";}).join("\n");
  return createHash("sha256").update(process.version+"\n"+content).digest("hex");
}
async function build(revision,key){
  const target=join(cache,"artifacts",key);
  if((await readFile(join(target,".ready"),"utf8").catch(()=>"")).trim()===key && await stat(join(target,".output/server/index.mjs")).then(x=>x.isFile()).catch(()=>false))return target;
  if(failedBuilds.has(key))throw Error(failedBuilds.get(key));
  await rm(target,{recursive:true,force:true});
  const disk=await statfs(cache);
  if(disk.bavail*disk.bsize<2*1024**3)throw Error("Insufficient free storage; no capacity upgrade");
  const tmp=await mkdtemp(join(cache,"build-"));
  try{
    // Use a fresh archive; do not build from the owner's editable checkout.
    await run("git",["-C",root,"archive","--format=tar","-o",join(tmp,"source.tar"),revision]);
    await run("tar",["-xf",join(tmp,"source.tar"),"-C",tmp],tmp);
    await rm(join(tmp,"source.tar"));
    await run("npm",["ci","--prefer-offline","--no-audit","--no-fund"],tmp);
    await run("npm",["exec","--no","--","prisma","generate"],tmp);
    const pkg=JSON.parse(await readFile(join(tmp,"package.json"),"utf8"));
    if(pkg.scripts?.typecheck)await run("npm",["run","typecheck"],tmp);
    await run("npm",["run","build"],tmp);
    const bundle=join(tmp,".output");
    await readFile(join(bundle,"server/index.mjs"));
    await mkdir(target,{recursive:true});
    await rename(bundle,join(target,".output"));
    await writeFile(join(target,".ready"),key+"\n",{mode:0o600});
    return target;
  }catch(e){await rm(target,{recursive:true,force:true});failedBuilds.set(key,e.message);throw e;}
  finally{await rm(tmp,{recursive:true,force:true});}
}
async function ownsListener(pid,port){
  try{
    const address="0100007F:"+port.toString(16).toUpperCase().padStart(4,"0");
    const entries=(await readFile("/proc/net/tcp","utf8")).split("\n").map(line=>line.trim().split(/\s+/)).filter(row=>row[1]===address&&row[3]==="0A");
    if(entries.length!==1||!/^\d+$/.test(entries[0][9]))return false;
    for(const fd of await readdir("/proc/"+pid+"/fd"))if(await readlink("/proc/"+pid+"/fd/"+fd).catch(()=>"")==="socket:["+entries[0][9]+"]")return true;
  }catch{}
  return false;
}
async function ready(runtime){
  if(!runtime?.proc.pid||runtime.proc.exitCode!==null||runtime.proc.signalCode!==null||!await ownsListener(runtime.proc.pid,runtime.profile.port))return false;
  try{
    const r=await fetch("http://127.0.0.1:"+runtime.profile.port+"/",{signal:AbortSignal.timeout(3000),redirect:"manual"});
    const html=await r.text();
    if(!r.ok||!html.includes('data-review-profile="'+runtime.profile.id+'"')||!html.includes('data-review-revision="'+runtime.revision+'"'))return false;
    const health=await fetch("http://127.0.0.1:"+runtime.profile.port+"/api/v1/health",{signal:AbortSignal.timeout(2000)});
    await health.arrayBuffer();
    return health.ok&&await ownsListener(runtime.proc.pid,runtime.profile.port);
  }catch{return false;}
}
async function launch(profile,revision,key,dir){
  if(stopping)throw Error("Stopping");
  const proc=child(process.execPath,[".output/server/index.mjs"],dir,{env:{...env,NODE_ENV:"production",NITRO_HOST:"127.0.0.1",NITRO_PORT:String(profile.port),NUXT_AUTH0_APP_BASE_URL:"http://127.0.0.1:"+profile.port,NUXT_PUBLIC_REVIEW_PROFILE:profile.id,NUXT_PUBLIC_REVIEW_LABEL:profile.title,NUXT_PUBLIC_REVIEW_REVISION:revision}});
  proc.stdout.on("data",b=>console.log(profile.id,b.toString().trim()));
  proc.stderr.on("data",b=>console.error(profile.id,b.toString().trim()));
  proc.on("error",e=>console.error(profile.id,e.message));
  const runtime={profile,revision,key,dir,proc};
  for(let i=0;i<60&&!stopping;i++){
    if(await ready(runtime))return runtime;
    if(proc.exitCode!==null||proc.signalCode!==null)break;
    await sleep(500);
  }
  await stop(proc);throw Error("Application failed readiness or port already occupied");
}
async function status(){
  const data={checkedAt:new Date().toISOString(),combinedRevision:baseRevision,syncError,profiles:await Promise.all(desired.map(async p=>{
    const r=active.get(p.id),live=await ready(r);
    return {id:p.id,port:p.port,title:p.title,featureHead:p.featureHead||null,requested:p.active,servingRevision:live?r.revision:null,artifact:live?r.key:null,servingFeatureHead:live?r.profile.featureHead||null:null,state:!p.active?"retired":live?(errors[p.id]?"previous-revision":"ready"):errors[p.id]?"failed":"preparing",error:errors[p.id]||null};
  }))};
  await writeFile(join(cache,"status.next"),JSON.stringify(data,null,2)+"\n",{mode:0o600});await rename(join(cache,"status.next"),join(cache,"status.json"));
}
async function reconcile(){
  try{
    await git("fetch","--no-tags","--no-write-fetch-head",remote,"refs/heads/review/combined:"+localRef);
    const revision=(await git("rev-parse",localRef)).trim();
    if(baseRevision&&baseRevision!==revision){await git("merge-base","--is-ancestor",baseRevision,revision);failedBuilds.clear();}
    if(!sha.test(revision))throw Error("Invalid combined revision");
    desired=parsePlan(await git("show",revision+":.devcontainer/review-plan.json"));baseRevision=revision;errors={};syncError="";
    for(const [id,r] of active)if(!desired.some(p=>p.id===id&&p.active)){await stop(r.proc);active.delete(id);}
    await status();
    const prepared=new Map();
    for(const p of desired.filter(p=>p.active)){
      if(stopping)return;
      const prior=active.get(p.id);
      try{
        const source=await resolve(p,revision),key=await artifactKey(source);
        // Manifest-only edits and approval cleanup do not require application rebuilding.
        if(prior?.key===key&&prior.profile.title===p.title&&prior.profile.featureHead===p.featureHead&&await ready(prior)){continue;}
        let dir=prepared.get(key);
        if(!dir){dir=await build(source,key);prepared.set(key,dir);}
        if(stopping)return;
        if(prior){await stop(prior.proc);active.delete(p.id);}
        try{active.set(p.id,await launch(p,source,key,dir));}
        catch(e){if(prior&&!stopping)try{active.set(p.id,await launch(prior.profile,prior.revision,prior.key,prior.dir));}catch{}throw e;}
      }catch(e){errors[p.id]=e.message;console.error(p.id,e.message);}
      await status();
    }
    // Only unreferenced artifacts are removable; shared artifacts remain until last user retires.
    const used=new Set([...active.values()].map(r=>r.key));
    for(const name of await readdir(join(cache,"artifacts")))if(/^[a-f0-9]{64}$/.test(name)&&!used.has(name))await rm(join(cache,"artifacts",name),{recursive:true,force:true});
  }catch(e){syncError=e.message;console.error(e.message);await status();}
}
async function tick(){if(stopping)return;await reconcile();if(!stopping)timer=setTimeout(tick,120000);}
function shutdown(){stopping=true;clearTimeout(timer);for(const p of children)terminate(p);setTimeout(()=>{for(const p of children)if(p.pid&&p.exitCode===null&&p.signalCode===null)try{process.kill(-p.pid,"SIGKILL");}catch{}process.exit(0);},4000).unref();}
process.on("SIGTERM",shutdown);process.on("SIGINT",shutdown);
await tick();
