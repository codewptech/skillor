import http from "node:http";
import net from "node:net";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFile, mkdir, mkdtemp, rm, rename, readdir, readlink, stat, statfs, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";

const profiles = JSON.parse(await readFile(new URL("./preview-profiles.json", import.meta.url), "utf8"));
if(!Array.isArray(profiles)||profiles.length!==6||new Set(profiles.map(p=>p.pr)).size!==6||new Set(profiles.map(p=>p.port)).size!==6||profiles.some(p=>!Number.isInteger(p.pr)||!Number.isInteger(p.port)||p.port<3001||p.port>3006||!/^[a-f0-9]{40}$/.test(p.sha)))throw new Error("Invalid preview profile manifest");
const cache = process.env.SKILLOR_FEATURE_CACHE || join(homedir(), ".cache/skillor-review/features");
const version = process.env.SKILLOR_GATEWAY_VERSION || "unversioned";
const backendPort = profile => profile.port + 100;
const bind = "127.0.0.1";
const minFreeBytes = 2 * 1024 ** 3;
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
const active=new Map(), failures=new Map();
let pending, commandChild, startingChild, stopping=false, warming=true;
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
async function build(profile){
  const dir=join(cache,profile.sha);
  if((await readFile(join(dir,".ready"),"utf8").catch(()=>"")).trim()===profile.sha && await exists(join(dir,".output/server/index.mjs")))return dir;
  const space=await statfs(cache);
  if(space.bavail*space.bsize<minFreeBytes)throw new Error("Not enough free disk space to build safely; no machine upgrade attempted");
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
    // Nitro production output is standalone, as in the application Dockerfile.
    // Retain only that runtime, not a separate full dependency install for each preview.
    const artifact=join(tmp,"artifact");
    await mkdir(artifact,{mode:0o700});
    await rename(join(source,".output"),join(artifact,".output"));
    await writeFile(join(artifact,".ready"),profile.sha+"\n",{mode:0o600});
    if(await exists(dir))await rm(dir,{recursive:true,force:true});
    await rename(artifact,dir);
    return dir;
  }finally{await rm(tmp,{recursive:true,force:true});}
}
async function launch(profile,dir){
  const port=backendPort(profile);
  if(stopping)throw new Error("Gateway stopping");
  if(!await portFree(port))throw new Error("Backend port occupied");
  if(stopping)throw new Error("Gateway stopping");
  const child=spawn(process.execPath,[".output/server/index.mjs"],{cwd:dir,env:{...env,NODE_ENV:"production",NITRO_HOST:bind,NITRO_PORT:String(port),NUXT_AUTH0_APP_BASE_URL:"http://127.0.0.1:"+port},detached:true,stdio:["ignore","pipe","pipe"]});
  startingChild=child;
  child.stdout.on("data",b=>console.log("PR #"+profile.pr,b.toString().trim()));
  child.stderr.on("data",b=>console.error("PR #"+profile.pr,b.toString().trim()));
  child.on("error",e=>console.error(e.message));
  let ready=false;
  try {
    for(let i=0;i<60;i++){
      if(stopping||child.exitCode!==null||child.signalCode!==null)break;
      if(child.pid&&await ownsListener(child.pid,port)){
        try{const r=await fetch("http://127.0.0.1:"+port+"/api/v1/health",{signal:AbortSignal.timeout(1500)});
          await r.arrayBuffer();
          const home=await fetch("http://127.0.0.1:"+port+"/",{signal:AbortSignal.timeout(3000),redirect:"manual"});
          const html=await home.text();
          if(!stopping&&r.ok&&home.ok&&html.length>0&&await ownsListener(child.pid,port)){ready=true;break;}
        }catch{}
      }
      await sleep(500);
    }
    if(!ready)throw new Error("Feature startup failed");
    active.set(profile.pr,{profile,child});
    child.once("exit",()=>{if(active.get(profile.pr)?.child===child){active.delete(profile.pr);if(!stopping)failures.set(profile.pr,"Application process exited");}});
  }finally{startingChild=undefined;if(!ready)terminate(child);}
}
async function warmAll(){
  // Serial builds avoid concurrent npm/Nuxt compilation on the two-core machine.
  for(const profile of profiles){
    if(stopping)break;
    pending=profile;
    try{
      const dir=await build(profile);
      if(stopping)break;
      await launch(profile,dir);
      console.log("READY PR #"+profile.pr+" "+profile.sha+" http://127.0.0.1:"+profile.port);
    }catch(e){
      failures.set(profile.pr,e.message);
      console.error("PR #"+profile.pr+":",e.message);
    }finally{pending=undefined;}
  }
  warming=false;
  console.log("Preview preparation complete: "+active.size+"/"+profiles.length+" ready");
}
async function servingProfile(profile){
  const current=active.get(profile.pr);
  if(!current||current.child.exitCode!==null||current.child.signalCode!==null)return undefined;
  if(!await ownsListener(current.child.pid,backendPort(profile))||active.get(profile.pr)!==current)return undefined;
  return current;
}
function page(res,profile,message,refresh=false,status=503){
  res.writeHead(status,{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-robots-tag":"noindex, nofollow","retry-after":"5","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'"});
  res.end('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+(refresh?'<meta http-equiv="refresh" content="5">':'')+'<title>Skillor feature preview</title><style>body{font:16px system-ui;margin:3rem auto;max-width:44rem;padding:0 1rem;color:#142c42}code{overflow-wrap:anywhere}</style><h1>'+profile.title+'</h1><p>'+message+'</p><p>PR #'+profile.pr+' · <code>'+profile.sha+'</code></p><p>The combined preview is unaffected.</p></html>');
}
async function handle(profile,req,res){
  if(req.url==="/__review_gateway_status"){
    const serving=await servingProfile(profile);
    let healthy=false;
    if(serving)try{const result=await fetch("http://127.0.0.1:"+backendPort(profile)+"/api/v1/health",{signal:AbortSignal.timeout(1500)});healthy=result.ok&&await servingProfile(profile)===serving;}catch{}
    res.writeHead(200,{"content-type":"application/json","cache-control":"no-store","x-robots-tag":"noindex, nofollow"});
    res.end(JSON.stringify({version,pr:profile.pr,ready:healthy,revision:healthy?profile.sha:null,expected:profile.sha,state:healthy?"ready":failures.has(profile.pr)?"failed":pending?.pr===profile.pr?"building":warming?"queued":"unavailable"}));return;
  }
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);}catch{res.writeHead(400);res.end();return;}
  if(!["GET","HEAD"].includes(req.method)||!req.url?.startsWith("/")||req.url.startsWith("//")||req.url.includes("\\")||pathname.includes("\\")||/^\/(?:api\/auth|auth)(?:\/|$)/i.test(pathname)){res.writeHead(403);res.end("Read-only preview");return;}
  const serving=await servingProfile(profile);
  if(serving){
    const port=backendPort(profile);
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
  if(failures.has(profile.pr)||!warming){page(res,profile,"Preview unavailable. Check the Codespace preview status and log.");return;}
  page(res,profile,pending?.pr===profile.pr?"The application is being prepared automatically.":"This application is queued for automatic preparation.",false);

}
try{
  for(const p of profiles){
    const s=http.createServer((req,res)=>{void handle(p,req,res).catch(e=>{console.error(e.message);if(!res.headersSent)res.writeHead(502);res.end();});});
    await new Promise((resolve,reject)=>{s.once("error",reject);s.listen(p.port,bind,resolve);});
    servers.push(s);
  }
}catch(e){console.error(e.message);for(const s of servers)s.close();process.exit(1);}
function shutdown(){
  stopping=true;terminate(commandChild);terminate(startingChild);
  for(const runtime of active.values())terminate(runtime.child);
  for(const server of servers){server.close();server.closeAllConnections();}
  setTimeout(()=>process.exit(0),4000).unref();
}
process.on("SIGTERM",shutdown);process.on("SIGINT",shutdown);
void warmAll().catch(e=>{warming=false;console.error("Preview preparation failed:",e.message);});
