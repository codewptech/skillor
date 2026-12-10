import {createServer,request} from "node:http";
import {pipeline} from "node:stream/promises";

// Only a lightweight loopback listener stays resident. Actual Nuxt processes
// exist while requests are being served, and for the configured grace period.
export class LazyPreview {
  constructor({port,workerPort,idleMs,launch,stop,healthy}){
    Object.assign(this,{port,workerPort,idleMs,launch,stop,healthy});
    this.target=null;this.runtime=null;this.inFlight=0;this.boots=0;this.timer=null;
    this.serial=Promise.resolve();this.retired=false;this.error=null;this.starts=0;
    this.server=createServer((req,res)=>void this.handle(req,res));
    this.server.requestTimeout=60000;this.server.headersTimeout=15000;
    this.server.keepAliveTimeout=5000;
    this.server.on("upgrade",(_req,socket)=>socket.destroy());
  }
  exclusive(fn){const next=this.serial.then(fn,fn);this.serial=next.catch(()=>{});return next}
  async listen(){await new Promise((ok,bad)=>{this.server.once("error",bad);this.server.listen(this.port,"127.0.0.1",()=>{this.server.off("error",bad);this.server.on("error",e=>{this.error=e.message});ok()})})}
  clearIdle(){clearTimeout(this.timer);this.timer=null}
  async stopWorker(){if(this.runtime){const r=this.runtime;await this.stop(r.proc);if(this.runtime===r)this.runtime=null}}
  async configure(target){
    this.target=target;this.error=null;
    await this.exclusive(async()=>{
      if(!this.inFlight&&this.runtime&&(this.runtime.profile.revision!==target.profile.revision||this.runtime.path!==target.path)){
        this.clearIdle();await this.stopWorker();
      }
    });
  }
  armIdle(){
    this.clearIdle();
    if(this.inFlight||!this.runtime)return;
    this.timer=setTimeout(()=>{void this.exclusive(async()=>{if(!this.inFlight)await this.stopWorker()}).catch(e=>{this.error=e.message})},this.retired?0:this.idleMs);
    this.timer.unref();
  }
  async ensure(){
    return this.exclusive(async()=>{
      if(this.retired||!this.target)throw Error("Preview is retired or not prepared");
      if(this.runtime&&await this.healthy(this.runtime)){
        // An already-running response retains its immutable revision. A later
        // idle transition stops it; the next cold request uses the new target.
        return this.runtime;
      }
      await this.stopWorker();
      const {profile,path}=this.target;
      this.boots++;
      try{this.runtime=await this.launch(profile,path,this.workerPort);this.starts++;this.error=null;return this.runtime}
      catch(e){this.error=e.message;throw e}
      finally{this.boots--}
    });
  }
  async handle(req,res){
    const fail=(code,message)=>{if(!res.headersSent&&!res.destroyed){res.writeHead(code,{"content-type":"text/plain; charset=utf-8","cache-control":"no-store","x-robots-tag":"noindex, nofollow","retry-after":"2"});res.end(message)}else if(!res.destroyed)res.destroy()};
    // This is a read-only reference site. Reject absolute targets, credentials,
    // upgrade and mutations; do not forward Codespaces authentication cookies.
    if(!["GET","HEAD"].includes(req.method)||!req.url?.startsWith("/")||req.url.startsWith("//")||/[\r\n\\]/.test(req.url)){req.resume();fail(405,"Read-only review request required");return}
    if(this.retired){fail(410,"Preview retired");return}
    if(!this.target){fail(503,"Preview preparing");return}
    if(this.inFlight>=64){fail(503,"Preview busy");return}
    this.inFlight++;this.clearIdle();
    try{
      const r=await this.ensure();
      if(res.destroyed)return;
      await new Promise((ok,bad)=>{
        const headers={};for(const k of ["accept","accept-language","accept-encoding","if-none-match","if-modified-since","range","user-agent"])if(req.headers[k]!==undefined)headers[k]=req.headers[k];
        const upstream=request({hostname:"127.0.0.1",port:r.port,method:req.method,path:req.url,headers,agent:false,timeout:60000},response=>{
          const excluded=new Set(["connection","keep-alive","proxy-authenticate","proxy-authorization","te","trailer","transfer-encoding","upgrade","set-cookie",...(String(response.headers.connection||"").toLowerCase().split(",").map(s=>s.trim()))]);
          const safe=Object.fromEntries(Object.entries(response.headers).filter(([k,v])=>!excluded.has(k)&&v!==undefined));
          safe["cache-control"]="no-store";safe["x-robots-tag"]="noindex, nofollow";
          res.writeHead(response.statusCode||502,safe);
          pipeline(response,res).then(ok,bad);
        });
        const cancel=()=>{if(!res.writableFinished)upstream.destroy(Error("Client disconnected"))};
        res.once("close",cancel);
        upstream.once("error",bad);upstream.once("timeout",()=>upstream.destroy(Error("Upstream timed out")));upstream.end();
      });
    }catch(e){this.error=e.message;fail(503,"Preview could not serve the request. Retry shortly.")}
    finally{this.inFlight--;this.armIdle()}
  }
  status(){
    const r=this.runtime,alive=r?.proc?.pid&&r.proc.exitCode===null&&r.proc.signalCode===null;
    return {state:this.retired?"retired":this.boots?"starting":alive?(r.profile.revision===this.target?.profile.revision?"ready-local":"previous-working"):this.error?"failed":"sleeping",
      servingRevision:alive?r.profile.revision:null,servingImplementation:alive?r.profile.implementation:null,runtimePid:alive?r.proc.pid:null,starts:this.starts,inFlight:this.inFlight,error:this.error};
  }
  async close(){
    this.retired=true;this.clearIdle();
    // Closing listener rejects new connections; active requests drain or time out.
    const closed=new Promise(resolve=>this.server.close(()=>resolve()));
    this.server.closeIdleConnections();
    let timer;
    await Promise.race([closed,new Promise(resolve=>{timer=setTimeout(resolve,65000)})]);clearTimeout(timer);
    this.server.closeAllConnections();
    await this.exclusive(()=>this.stopWorker());
    this.clearIdle();
  }
}
