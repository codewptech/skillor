import {spawn,execFile} from "node:child_process";
import {promisify} from "node:util";
import {mkdir,readFile,writeFile,rename,rm,mkdtemp,stat,statfs} from "node:fs/promises";
import {join} from "node:path";import {homedir} from "node:os";import {randomBytes} from "node:crypto";
import {LazyPreview} from "./lazy-preview.mjs";
const run=promisify(execFile),sleep=ms=>new Promise(r=>setTimeout(r,ms)),home=homedir(),root=process.cwd(),cache=join(home,".cache/skillor-managed-review"),remote="https://github.com/codewptech/skillor.git",ref=(await run("git",["branch","--show-current"],{cwd:root})).stdout.trim();
if(process.env.CODESPACES!=="true"||!/^review-auto\/preview-[0-9a-f]{24}$/.test(ref))throw Error("Managed review only");
const env={HOME:home,PATH:process.env.PATH,GIT_CONFIG_GLOBAL:"/dev/null",GIT_CONFIG_NOSYSTEM:"1",GIT_TERMINAL_PROMPT:"0",npm_config_userconfig:"/dev/null",npm_config_cache:join(cache,"npm"),NUXT_TELEMETRY_DISABLED:"1",NUXT_AUTH0_DOMAIN:"issuer.example.invalid",NUXT_AUTH0_CLIENT_ID:"reference-review",NUXT_AUTH0_CLIENT_SECRET:"not-live",NUXT_AUTH0_SESSION_SECRET:randomBytes(32).toString("hex"),DATABASE_URL:"postgresql://review:review@127.0.0.1:1/review",DIRECT_URL:"postgresql://review:review@127.0.0.1:1/review"};
const git=async(...args)=>(await run("git",["-C",root,...args],{env,timeout:120000,maxBuffer:16*1024**2})).stdout.trim();
const children=new Set();let stopping=false,current,failed,timer;
function launchChild(cmd,args,cwd,extra={}){
  const p=spawn(cmd,args,{cwd,env:{...env,...extra},detached:true,stdio:["ignore","inherit","inherit"]});children.add(p);p.once("close",()=>children.delete(p));return p;
}
function execute(cmd,args,cwd){return new Promise((resolve,reject)=>{const p=launchChild(cmd,args,cwd);const t=setTimeout(()=>{try{process.kill(-p.pid,"SIGKILL")}catch{}},600000);p.once("error",e=>{clearTimeout(t);reject(e)});p.once("close",code=>{clearTimeout(t);code===0?resolve():reject(Error(cmd+" failed"))})})}
const alive=p=>p?.pid&&p.exitCode===null&&p.signalCode===null;
async function stop(p){if(!alive(p))return;try{process.kill(-p.pid,"SIGTERM")}catch{}for(let i=0;i<30&&alive(p);i++)await sleep(100);if(alive(p))try{process.kill(-p.pid,"SIGKILL")}catch{}}
async function healthy(r){if(!alive(r?.proc))return false;try{const res=await fetch("http://127.0.0.1:"+r.port+"/",{redirect:"manual",signal:AbortSignal.timeout(2000)});const html=await res.text();return res.ok&&html.includes('data-review-revision="'+r.profile.revision+'"')&&(await fetch("http://127.0.0.1:"+r.port+"/api/v1/health",{signal:AbortSignal.timeout(2000)})).ok}catch{return false}}
async function launch(profile,path,port){const p=launchChild(process.execPath,[".output/server/index.mjs"],path,{NODE_ENV:"production",NITRO_HOST:"127.0.0.1",NITRO_PORT:String(port),NUXT_AUTH0_APP_BASE_URL:"http://127.0.0.1:"+port,NUXT_PUBLIC_REVIEW_PROFILE:"combined",NUXT_PUBLIC_REVIEW_REVISION:profile.revision,NUXT_PUBLIC_REVIEW_SOURCE:profile.implementation});const r={profile,path,port,proc:p};for(let i=0;i<80&&!stopping&&alive(p);i++){if(await healthy(r))return r;await sleep(500)}await stop(p);throw Error("Preview startup failed")}
const gate=new LazyPreview({port:3000,workerPort:3200,idleMs:300000,launch,stop,healthy});await mkdir(cache,{recursive:true,mode:0o700});await gate.listen();
async function build(sha){
  const dest=join(cache,sha);
  if((await readFile(join(dest,"READY"),"utf8").catch(()=>"")).trim()===sha&&await stat(join(dest,".output/server/index.mjs")).then(x=>x.isFile(),()=>false))return dest;
  const fs=await statfs(cache);if(fs.bavail*fs.bsize<2*1024**3)throw Error("Insufficient storage");
  const tmp=await mkdtemp(join(cache,"build-"));
  try{await git("archive","--format=tar","-o",join(tmp,"source.tar"),sha);await execute("tar",["-xf","source.tar"],tmp);await rm(join(tmp,"source.tar"));await execute("npm",["ci","--no-audit","--no-fund"],tmp);await execute("npm",["exec","--no","--","prisma","generate"],tmp);await execute("npm",["run","typecheck"],tmp);await execute("npm",["run","build"],tmp);await stat(join(tmp,".output/server/index.mjs"));await mkdir(dest,{recursive:true,mode:0o700});await rm(join(dest,".output"),{recursive:true,force:true});await rename(join(tmp,".output"),join(dest,".output"));await writeFile(join(dest,"READY"),sha+"\n");return dest}finally{await rm(tmp,{recursive:true,force:true})}
}
async function tick(){
  if(stopping)return;
  try{await git("fetch","--no-tags","--no-write-fetch-head",remote,"refs/heads/"+ref+":refs/skillor-managed/source");const sha=await git("rev-parse","refs/skillor-managed/source");
    if(!/^[a-f0-9]{40}$/.test(sha))throw Error("Invalid managed revision");
    if(current&&sha!==current)await git("merge-base","--is-ancestor",current,sha);
    const meta=JSON.parse(await git("show",sha+":.review/managed.json"));
    if(meta.schema!==1||meta.ref!==ref||!/^[a-f0-9]{40}$/.test(meta.head))throw Error("Invalid managed manifest");
    if(sha!==current&&sha!==failed){let path;try{path=await build(sha)}catch(e){failed=sha;throw e}const profile={id:"combined",revision:sha,implementation:meta.head};await gate.configure({profile,path});current=sha;failed=undefined}
  }catch(e){console.error(e.message)}
  if(!stopping)timer=setTimeout(tick,120000)
}
async function shutdown(){if(stopping)return;stopping=true;clearTimeout(timer);await gate.close();await Promise.allSettled([...children].map(stop));process.exit(0)}
process.on("SIGTERM",shutdown);process.on("SIGINT",shutdown);await tick();
