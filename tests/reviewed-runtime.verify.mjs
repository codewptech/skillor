import assert from "node:assert/strict";import {spawn} from "node:child_process";import {once} from "node:events";import {mkdtemp,writeFile,rm} from "node:fs/promises";import {tmpdir} from "node:os";import {join} from "node:path";import {PrismaClient} from "@prisma/client";import {createDraft,applyPublication} from "../server/content/publication.mjs";
const db=new PrismaClient(),origin="http://127.0.0.1:3000",dir=await mkdtemp(join(tmpdir(),"skillor-reviewed-mode-")),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let child,ended;
async function stop(){if(child){child.kill("SIGTERM");await Promise.race([ended,sleep(5000)]);if(child.exitCode===null&&child.signalCode===null){child.kill("SIGKILL");await ended}child=undefined}}
async function start(env){await stop();child=spawn(process.execPath,[".output/server/index.mjs"],{env:{...process.env,NUXT_CONTENT_SOURCE:"",NUXT_CONTENT_AUDIENCE:"",NUXT_REVIEWED_SUPPORT_FILE:"",...env},stdio:"inherit"});ended=once(child,"exit");for(let i=0;i<80;i++){if(child.exitCode!==null)throw Error("Server exited");if(await fetch(origin+"/api/v1/health").then(r=>r.ok,()=>false))return;await sleep(250)}throw Error("Server not ready")}
async function get(path,status){const r=await fetch(origin+path,{redirect:"manual",signal:AbortSignal.timeout(15000)});assert.equal(r.status,status,path);assert.match(r.headers.get("cache-control")||"",/no-store/,path);return r}
const api=path=>"/api/v1/reference-preview?"+new URLSearchParams({path});
try{
 const record={title:"Reviewed boundary synthetic proof",slug:"reviewed-boundary-proof",summary:"Synthetic isolation test only",markdown:"## REVIEWED_TEST_ONLY\n\nNot actual launch content."};
 const draft=await createDraft(db,"articles",record,"REVIEWED");await applyPublication(db,"articles",draft.publicId,1,record,"REVIEWED","publish");
 const target="/articles/"+draft.publicId+"/"+record.slug;
 const ref=await db.article.findFirst({where:{audience:"REFERENCE",status:"PUBLISHED"},select:{publicId:true,slug:true}});assert.ok(ref);
 const hidden="/articles/"+ref.publicId+"/"+ref.slug;
 const file=join(dir,"support.json"),pages=Object.fromEntries(["about","guidance","contact","privacy","terms"].map(p=>[p,{title:"Synthetic "+p,summary:"Isolation test only",blocks:[{id:"proof",title:"Proof",paragraphs:["SUPPORT_TEST_ONLY"]}]}]));
 await writeFile(file,JSON.stringify({schema:1,approvedRevision:"synthetic-ci-only",pages}),{mode:0o600});
 await start({});await get(api("/"),503);await get("/",503);await get("/privacy",503);
 await start({NUXT_CONTENT_SOURCE:"database",NUXT_CONTENT_AUDIENCE:"REVIEWED"});
 await get(api("/privacy"),503);const fallback=await (await get("/privacy",503)).text();assert.ok(!fallback.includes("Development Reference Content"));
 await start({NUXT_CONTENT_SOURCE:"database",NUXT_CONTENT_AUDIENCE:"REVIEWED",NUXT_REVIEWED_SUPPORT_FILE:file});
 const page=await (await get(target,200)).text();assert.match(page,/REVIEWED_TEST_ONLY/);assert.ok(!page.includes("Development Reference Content"));
 await get(api(hidden),404);await get(hidden,404);
 const support=await (await get("/privacy",200)).text();assert.match(support,/SUPPORT_TEST_ONLY/);assert.ok(!support.includes("Development Reference Content"));
 const account=await (await get("/api/v1/content-account",200)).json();assert.deepEqual(account,{available:true,reference:false,authenticated:false});
 const home=await (await get(api("/"),200)).json();assert.ok(home.sections.find(s=>s.section==="articles").items.some(x=>x.to===target));assert.ok(!JSON.stringify(home).includes(hidden));
 const invalid="/api/v1/reference-preview?path="+encodeURIComponent("//external.invalid");await get(invalid,404);
 console.log("Unconfigured and missing-reviewed-copy modes return 503; reviewed content and support stay isolated from reference content and banners; no-store enforced.");
}finally{await stop();await db.$disconnect();await rm(dir,{recursive:true,force:true})}
