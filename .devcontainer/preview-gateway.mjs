import http from "node:http";
import net from "node:net";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFile, mkdir, mkdtemp, rm, rename, readdir, readlink, stat } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";

const profiles = JSON.parse(await readFile(new URL("./preview-profiles.json", import.meta.url), "utf8"));
const cache = process.env.SKILLOR_FEATURE_CACHE || join(homedir(), ".cache/skillor-review/features");
const version = process.env.SKILLOR_GATEWAY_VERSION || "unversioned";
const backendPort = profile => profile.port + 100;
const bind = "127.0.0.1";
const idleMs = 5 * 60_000;
const env = { HOME: homedir(), PATH: process.env.PATH, NUXT_TELEMETRY_DISABLED: "1",
  npm_config_userconfig: "/dev/null", npm_config_cache: join(cache,"npm"),
  GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0",
  NUXT_AUTH0_DOMAIN: "issuer.example.invalid", NUXT_AUTH0_CLIENT_ID: "preview-synthetic",
  NUXT_AUTH0_CLIENT_SECRET: "preview-not-a-live-secret",
  NUXT_AUTH0_SESSION_SECRET: randomBytes(32).toString("hex"),
  NUXT_AUTH0_APP_BASE_URL: "http://127.0.0.1:3190",
  DATABASE_URL: "postgresql://review:review@127.0.0.1:1/review",
  DIRECT_URL: "postgresql://review:review@127.0.0.1:1/review" };
const buildEnv = {...env};
for (const key of ["HTTP_PROXY","HTTPS_PROXY","NO_PROXY","http_proxy","https_proxy","no_proxy","NODE_EXTRA_CA_CERTS","SSL_CERT_FILE"]) if (process.env[key]) buildEnv[key]=process.env[key];
await mkdir(cache,{recursive:true,mode:0o700});
let active, pending, failure, commandChild, stopping=false;
const servers=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function terminate(child) {
  if (!child?.pid || child.exitCode!==null || child.signalCode!==null) return;
  try { process.kill(-child.pid,"SIGTERM"); } catch {}
  const timer=setTimeout(()=>{ if (child.exitCode===null && child.signalCode===null) try { process.kill(-child.pid,"SIGKILL"); } catch {} },3000);
  timer.unref();
}
function run(cmd,args,cwd,timeout=600000) {
  if (stopping) return Promise.reject(new Error("Gateway stopping"));
  return new Promise((resolve,reject)=>{
    const child=spawn(cmd,args,{cwd,env:buildEnv,detached:true,stdio:["ignore","pipe","pipe"]});
    commandChild=child; let output="", timedOut=false;
    const collect=b=>{output=(output+b.toString()).slice(-32768);};
    child.stdout.on("data",collect); child.stderr.on("data",collect);
    const timer=setTimeout(()=>{timedOut=true;terminate(child);},timeout);
    child.once("error",e=>{clearTimeout(timer);commandChild=undefined;reject(e);});
    child.once("close",code=>{clearTimeout(timer);commandChild=undefined;
      if(code===0&&!timedOut)resolve(output.trim());else { console.error(cmd,code,output);reject(new Error(cmd+" failed")); }
    });
  });
}
async function exists(path){try{await stat(path);return true;}catch{return false;}}
async function portFree(port){
  return new Promise(resolve=>{
    const s=net.createServer();s.once("error",()=>resolve(false));
    s.listen(port,bind,()=>s.close(()=>resolve(true)));
  });
}
async function ownsListener(pid,port){
  try {
    const address="0100007F:"+port.toString(16).toUpperCase().padStart(4,"0");
    const rows=(await readFile("/proc/net/tcp","utf8")).split("\n").map(l=>l.trim().split(/\s+/)).filter(a=>a[1]===address&&a[3]==="0A");
    if(rows.length!==1||!/^[1-9]\d*$/.test(rows[0][9]))return false;
    const fds=await readdir("/proc/"+pid+"/fd");
    for(const fd of fds) if(await readlink("/proc/"+pid+"/fd/"+fd).catch(()=>"")==="socket:["+rows[0][9]+"]")return true;
  }catch{}
  return false;
}
async function stopActive(){
  const prior=active;active=undefined;
  if(prior){const port=backendPort(prior.profile);terminate(prior.child);for(let i=0;i<60&&!await portFree(port);i++)await sleep(100);if(!await portFree(port))throw new Error("Previous runtime did not stop");}
}
async function build(profile){
  const dir=join(cache,profile.sha);
  if(await exists(join(dir,".ready")))return dir;
  const tmp=await mkdtemp(join(cache,".candidate-"));
  try{
    await run("git",["clone","--quiet","--depth","1","--single-branch","--branch","review/feature-"+profile.pr,"https://github.com/codewptech/skillor.git",join(tmp,"source")],tmp,120000);
    const source=join(tmp,"source");
    if(await run("git",["rev-parse","HEAD"],source,10000)!==profile.sha)throw new Error("Profile ref changed; refusing unpinned source");
    await rm(join(source,".git"),{recursive:true,force:true});
    await run("npm",["ci","--prefer-offline","--no-audit","--no-fund"],source);
    await run("npm",["exec","--no","--","prisma","generate"],source);
    const pkg=JSON.parse(await readFile(join(source,"package.json"),"utf8"));
    if(pkg.scripts?.typecheck)await run("npm",["run","typecheck"],source);
    await run("npm",["run","build"],source);
    if(!await exists(join(source,".output/server/index.mjs")))throw new Error("Missing built application");
    const {writeFile}=await import("node:fs/promises");
    await writeFile(join(source,".ready"),profile.sha+"\n",{mode:0o600});
    if(await exists(dir))await rm(dir,{recursive:true,force:true});
    await rename(source,dir);
    return dir;
  }finally{await rm(tmp,{recursive:true,force:true});}
}
async function launch(profile,dir){
  const port=backendPort(profile);
  if(!await portFree(port))throw new Error("Backend port occupied");
  const child=spawn(process.execPath,[".output/server/index.mjs"],{cwd:dir,env:{...env,NODE_ENV:"production",NITRO_HOST:bind,NITRO_PORT:String(port),NUXT_AUTH0_APP_BASE_URL:"http://127.0.0.1:"+port},detached:true,stdio:"ignore"});
  child.on("error",e=>console.error(e.message));
  let ready=false;
  try {
    for(let i=0;i<60;i++){
      if(child.exitCode!==null||child.signalCode!==null)break;
      if(child.pid&&await ownsListener(child.pid,port)){
        try{const r=await fetch("http://127.0.0.1:"+port+"/api/v1/health",{signal:AbortSignal.timeout(1500)});
          if(r.ok&&await ownsListener(child.pid,port)){ready=true;break;}
        }catch{}
      }
      await sleep(500);
    }
    if(!ready)throw new Error("Feature startup failed");
    active={profile,child,last:Date.now()};
    child.once("exit",()=>{if(active?.child===child)active=undefined;});
  }finally{if(!ready)terminate(child);}
}
async function activate(profile){
  if(pending||stopping)return;
  pending=profile;failure=undefined;
  const previous=active?.profile;
  try{
    // Keep the previous feature running until the replacement has built.
    const dir=await build(profile);
    await stopActive();await launch(profile,dir);
    for(const item of await readdir(cache))if(/^[a-f0-9]{40}$/.test(item)&&item!==profile.sha)await rm(join(cache,item),{recursive:true,force:true});
  }catch(e){
    console.error("Feature "+profile.pr+":",e.message);
    failure={pr:profile.pr,message:"Preview build or startup failed. Reload to retry, or check the Codespace preview log.",at:Date.now()};
    if(!active&&previous&&await exists(join(cache,previous.sha,".ready")))try{await launch(previous,join(cache,previous.sha));}catch{}
  }finally{pending=undefined;}
}
function page(res,profile,message,refresh=false,status=503){
  res.writeHead(status,{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-robots-tag":"noindex, nofollow","retry-after":"5","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'"});
  res.end('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+(refresh?'<meta http-equiv="refresh" content="5">':'')+'<title>Skillor feature preview</title><style>body{font:16px system-ui;margin:3rem auto;max-width:44rem;padding:0 1rem;color:#142c42}code{overflow-wrap:anywhere}</style><h1>'+profile.title+'</h1><p>'+message+'</p><p>PR #'+profile.pr+' · <code>'+profile.sha+'</code></p><p>The combined preview is unaffected.</p></html>');
}
async function handle(profile,req,res){
  if(req.url==="/__review_gateway_status"){res.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});res.end(JSON.stringify({version,pr:profile.pr,active:active?.profile.pr||null,building:pending?.pr||null,revision:active?.profile.sha||null}));return;}
  if(!["GET","HEAD"].includes(req.method)||!req.url?.startsWith("/")||req.url.startsWith("//")||req.url.includes("\\")||/^\/(?:api\/auth|auth)(?:\/|$)/.test(req.url)){res.writeHead(403);res.end("Read-only preview");return;}
  if(active?.profile.pr===profile.pr&&active.child.exitCode===null&&active.child.signalCode===null){
    const serving=active,port=backendPort(profile);
    if(!await ownsListener(serving.child.pid,port)||active!==serving){res.writeHead(502,{"cache-control":"no-store"});res.end("Verified feature process unavailable");return;}
    serving.last=Date.now();
    const headers={...req.headers,host:"127.0.0.1:"+port};
    for(const k of ["cookie","authorization","proxy-authorization","connection","upgrade","x-forwarded-host","x-forwarded-proto"])delete headers[k];
    const upstream=http.request({host:bind,port,path:req.url,method:req.method,headers,timeout:15000},r=>{
      const h={...r.headers,"cache-control":"no-store","x-robots-tag":"noindex, nofollow","x-skillor-preview-pr":String(profile.pr),"x-skillor-preview-revision":profile.sha};delete h["set-cookie"];
      res.writeHead(r.statusCode||502,h);r.pipe(res);
    });
    upstream.on("timeout",()=>upstream.destroy());
    upstream.on("error",()=>{if(!res.headersSent)res.writeHead(502);res.end();});
    req.on("aborted",()=>upstream.destroy());upstream.end();return;
  }
  const document=req.method==="GET"&&(req.url==="/"||String(req.headers.accept||"").includes("text/html"));
  if(!document){res.writeHead(503,{"cache-control":"no-store"});res.end("Feature is not active; open its page.");return;}
  if(pending){page(res,profile,pending.pr===profile.pr?"Preparing the actual application. This page will refresh automatically.":"Another feature is building. Reload this page after it finishes.",pending.pr===profile.pr);return;}
  if(failure?.pr===profile.pr&&Date.now()-failure.at<15000){page(res,profile,failure.message);return;}
  void activate(profile);page(res,profile,"Preparing the actual application. This page will refresh automatically.",true);
}
try{
  for(const p of profiles){
    const s=http.createServer((req,res)=>{void handle(p,req,res).catch(e=>{console.error(e.message);if(!res.headersSent)res.writeHead(502);res.end();});});
    await new Promise((resolve,reject)=>{s.once("error",reject);s.listen(p.port,bind,resolve);});
    servers.push(s);
  }
}catch(e){console.error(e.message);for(const s of servers)s.close();process.exit(1);}
const idle=setInterval(()=>{if(!pending&&active&&Date.now()-active.last>idleMs)void stopActive().catch(e=>console.error(e.message));},30000);
idle.unref();
function shutdown(){stopping=true;clearInterval(idle);terminate(commandChild);terminate(active?.child);for(const s of servers)s.close();setTimeout(()=>process.exit(0),4000).unref();}
process.on("SIGTERM",shutdown);process.on("SIGINT",shutdown);
