// Local operator only: no live or reviewed database access.
import {parseArgs} from "node:util";import {readFile,stat} from "node:fs/promises";import {createHash} from "node:crypto";import {basename} from "node:path";import {PrismaClient} from "@prisma/client";
import {validatePractice,saveReferencePractice,removeReferencePractice,validateReferenceFile,importReferenceAttachment,detachReferenceAttachment} from "../../server/content/authoring-extras.mjs";
const s={type:"string"},m={type:"string",multiple:true};
const {values:v,positionals:p}=parseArgs({allowPositionals:true,strict:true,options:{action:s,section:s,record:s,revision:s,position:s,kind:s,prompt:s,stimulus:s,choice:m,answer:m,tolerance:s,explanation:s,file:s,label:s,presentation:s,description:s,attachment:s,question:s,confirm:s}});
const mode=p[0];if(p.length!==1||!["plan","apply"].includes(mode))throw Error("Use plan or apply");
const number=(x)=>{if(typeof x!=="string"||!x.trim()||!Number.isFinite(Number(x)))throw Error("Invalid number");return Number(x)};
const revision=number(v.revision);if(!Number.isSafeInteger(revision)||revision<1)throw Error("Invalid revision");
const uuid=x=>typeof x==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x);
if(!uuid(v.record))throw Error("Invalid record");
let plan={action:v.action,section:v.section,record:v.record,revision},bytes;
if(v.action==="practice"){
 const answer=v.kind==="NUMERIC"?number(v.answer?.[0]):(v.answer||[]).map(a=>number(a)-1);
 plan.input=validatePractice({position:number(v.position),kind:v.kind,prompt:v.prompt,stimulus:v.stimulus,choices:v.choice,answer,tolerance:v.tolerance===undefined?0:number(v.tolerance),explanation:v.explanation})
}else if(v.action==="remove-practice"){if(!uuid(v.question))throw Error("Invalid question");plan.question=v.question}
else if(v.action==="attach"){if(!v.file||!v.label?.trim())throw Error("File and label required");const size=(await stat(v.file)).size;if(size<=0||size>20971520)throw Error("Invalid file size");bytes=await readFile(v.file);plan.file=validateReferenceFile(basename(v.file),bytes);plan.label=v.label;plan.presentation=v.presentation||"DOWNLOAD";if(!["DOWNLOAD","IMAGE","VIDEO"].includes(plan.presentation))throw Error("Invalid media presentation");plan.description=v.description||null;if(plan.presentation!=="DOWNLOAD"&&!plan.description?.trim())throw Error("Accessible description or text alternative required");if(plan.presentation==="IMAGE"&&!plan.file.mimeType.startsWith("image/")||plan.presentation==="VIDEO"&&!plan.file.mimeType.startsWith("video/"))throw Error("Media presentation does not match format")}
else if(v.action==="detach"){if(!uuid(v.attachment))throw Error("Invalid attachment");plan.attachment=v.attachment}
else throw Error("Unknown action");
if(["attach","detach"].includes(v.action)&&!["articles","careers","projects","webinars","resources","learn","lesson"].includes(v.section))throw Error("Invalid section");
const hash=createHash("sha256").update(JSON.stringify(plan)).digest("hex");
if(mode==="plan"){console.log(JSON.stringify({action:plan.action,record:plan.record,revision,confirmation:hash,file:plan.file},null,2));process.exit(0)}
if(v.confirm!==hash)throw Error("Plan changed; no write attempted");
for(const key of ["DATABASE_URL","DIRECT_URL"]){const url=new URL(process.env[key]||"");if(!["postgresql:","postgres:"].includes(url.protocol)||!["127.0.0.1","localhost","[::1]"].includes(url.hostname)||!["/skillor_test","/skillor_reference"].includes(url.pathname)||url.search||url.hash)throw Error("Non-reference database rejected")}
const db=new PrismaClient();try{
 let result;
 if(v.action==="practice")result=await saveReferencePractice(db,v.record,revision,plan.input);
 if(v.action==="remove-practice")result=await removeReferencePractice(db,v.record,revision,v.question);
 if(v.action==="attach")result=await importReferenceAttachment(db,process.env.NUXT_REFERENCE_MEDIA_ROOT||"",v.section,v.record,revision,plan.label,plan.file.fileName,bytes,plan.presentation,plan.description);
 if(v.action==="detach")result=await detachReferenceAttachment(db,v.section,v.record,revision,v.attachment);
 console.log(JSON.stringify(result,null,2))
}finally{await db.$disconnect()}
