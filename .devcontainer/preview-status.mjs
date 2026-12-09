import {readFile} from "node:fs/promises";
const profiles=JSON.parse(await readFile(new URL("./preview-profiles.json",import.meta.url),"utf8"));
const wait=process.argv.includes("--wait");
const name=process.env.CODESPACE_NAME||"";
const domain=process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN||"app.github.dev";
const validHost=/^[a-z0-9-]+$/.test(name)&&/^[a-z0-9.-]+$/.test(domain);
const url=port=>validHost?"https://"+name+"-"+port+"."+domain:"http://127.0.0.1:"+port;
let previous="";
do{
  const results=await Promise.all(profiles.map(async p=>{
    try{
      const r=await fetch("http://127.0.0.1:"+p.port+"/__review_gateway_status",{signal:AbortSignal.timeout(2000)});
      const s=await r.json();
      return {...p,ready:s.ready===true&&s.revision===p.sha,state:s.ready===true&&s.revision===p.sha?"ready":s.state||"unavailable"};
    }catch{return {...p,ready:false,state:"unavailable"};}
  }));
  const signature=results.map(p=>p.state).join(",");
  if(signature!==previous||!wait){
    for(const p of results)console.log("PR #"+p.pr+" "+p.title+" — "+p.state+(p.ready?" — "+url(p.port):""));
    previous=signature;
  }
  if(results.every(p=>p.ready)) { console.log("All six application listeners verified. Keep forwarded ports Private.");break; }
  if(!wait||results.every(p=>p.ready||["failed","unavailable"].includes(p.state))){process.exitCode=1;break;}
  await new Promise(resolve=>setTimeout(resolve,5000));
}while(true);
