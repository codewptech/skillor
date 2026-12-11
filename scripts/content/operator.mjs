// Restricted local REFERENCE authoring candidate. Never run against reviewed/production data.
import {parseArgs} from "node:util";import {readFile} from "node:fs/promises";import {createHash} from "node:crypto";import {PrismaClient} from "@prisma/client";
import {validatePackage,createDraft,applyPublication} from "../../server/content/publication.mjs";
import {addModule,addLesson,publishLesson,publishModule} from "../../server/content/curriculum.mjs";
const string={type:"string"},multiple={type:"string",multiple:true};
const {values,positionals}=parseArgs({allowPositionals:true,strict:true,options:{section:string,action:string,title:string,slug:string,summary:string,file:string,category:multiple,tag:multiple,access:string,publicId:string,revision:string,course:string,module:string,position:string,notes:string,startsAt:string,endsAt:string,timeZone:string,eventState:string,speaker:string,meetingUrl:string,recordingUrl:string,externalUrl:string,fileLabel:string,author:string,editorialType:string,approach:string,confirm:string}});
const mode=positionals[0];if(positionals.length!==1||!["plan","apply"].includes(mode))throw Error("Use plan or apply with --action");
const action=values.action,section=values.section,audience="REFERENCE",int=(v,label)=>{if(typeof v!=="string"||! /^\d+$/.test(v)||!Number.isSafeInteger(Number(v)))throw Error("Invalid "+label);return Number(v)};
const read=async(path,max=200000)=>{if(!path)throw Error("A local Markdown file is required");const buffer=await readFile(path);if(buffer.length>max*4)throw Error("File too large");const text=buffer.toString("utf8");if(text.length>max||text.includes("\0"))throw Error("Invalid Markdown file");return text};
const keep=v=>Object.fromEntries(Object.entries(v).filter(([,value])=>value!==undefined));
let plan={action,section,audience};
if(["draft","publish","lesson-draft"].includes(action)){
 const input=keep({title:values.title,slug:values.slug,summary:values.summary,markdown:await read(values.file),categories:values.category,tags:values.tag,access:values.access,author:values.author,editorialType:values.editorialType,suggestedApproach:values.approach?await read(values.approach):undefined,startsAt:values.startsAt,endsAt:values.endsAt,timeZone:values.timeZone,eventState:values.eventState,speaker:values.speaker,meetingUrl:values.meetingUrl,recordingUrl:values.recordingUrl,externalUrl:values.externalUrl,fileLabel:values.fileLabel});
 const domain=action==="lesson-draft"?"learn":section;validatePackage(domain,input);plan.input=input;
 if(action==="publish"){plan.publicId=values.publicId;plan.revision=int(values.revision,"revision")}
 if(action==="lesson-draft"){plan.course=values.course;plan.module=values.module;plan.input={...input,position:int(values.position,"lesson position"),...(values.notes?{notes:await read(values.notes)}:{})}}
}else if(action==="archive"){plan.publicId=values.publicId;plan.revision=int(values.revision,"revision")}
else if(action==="module-draft"){plan.course=values.course;plan.input={title:values.title,position:int(values.position,"module position")}}
else if(action==="lesson-publish"){plan.course=values.course;plan.publicId=values.publicId;plan.revision=int(values.revision,"revision")}
else if(action==="module-publish"){plan.course=values.course;plan.module=values.module}
else throw Error("Unknown action");
const validUuid=(x,v)=>typeof x==="string"&&new RegExp("^[a-f0-9]{8}-[a-f0-9]{4}-"+v+"[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$","i").test(x);
if(["draft","publish","archive"].includes(action)&&!["learn","articles","careers","projects","webinars","resources"].includes(section))throw Error("Unknown content section");
if(["publish","archive","lesson-publish"].includes(action)&&(!validUuid(plan.publicId,"4")||plan.revision<1))throw Error("Invalid record identity/revision");
if(action.startsWith("module-")||action.startsWith("lesson-")){if(!validUuid(plan.course,"4"))throw Error("Invalid course identity");if(["module-publish","lesson-draft"].includes(action)&&!validUuid(plan.module,"7"))throw Error("Invalid module identity")}
if(action==="module-draft"&&(!plan.input.title?.trim()||plan.input.title.length>200||plan.input.position>10000))throw Error("Invalid module");
if(action==="lesson-draft"&&plan.input.position>10000)throw Error("Invalid lesson position");
const serialized=JSON.stringify(plan),hash=createHash("sha256").update(serialized).digest("hex");
if(mode==="plan"){console.log(JSON.stringify({action,section,audience,title:plan.input?.title,record:plan.publicId,revision:plan.revision,contentBytes:plan.input?.markdown?Buffer.byteLength(plan.input.markdown):0,confirmation:hash},null,2));process.exit(0)}
if(values.confirm!==hash)throw Error("Confirmation does not match the validated plan. Run plan again; no write attempted.");
// Only disposable/local reference DBs. An explicit D014/D017 approval is required to enable reviewed or remote publishing.
for(const key of ["DATABASE_URL","DIRECT_URL"]){const value=process.env[key];if(!value)throw Error(key+" is required");const url=new URL(value);if(!["postgresql:","postgres:"].includes(url.protocol)||!["127.0.0.1","localhost","[::1]"].includes(url.hostname)||!["/skillor_test","/skillor_reference"].includes(url.pathname)||url.search||url.hash)throw Error("Non-reference database rejected")}
const db=new PrismaClient();
try{let result;
 if(action==="draft")result=await createDraft(db,section,plan.input,audience);
 else if(action==="publish")result=await applyPublication(db,section,plan.publicId,plan.revision,plan.input,audience,"publish");
 else if(action==="archive")result=await applyPublication(db,section,plan.publicId,plan.revision,null,audience,"archive");
 else if(action==="module-draft")result=await addModule(db,plan.course,audience,plan.input);
 else if(action==="lesson-draft")result=await addLesson(db,plan.course,plan.module,audience,plan.input);
 else if(action==="lesson-publish")result=await publishLesson(db,plan.course,plan.publicId,audience,plan.revision);
 else if(action==="module-publish"){await publishModule(db,plan.course,plan.module,audience);result={status:"PUBLISHED",id:plan.module}}
 console.log(JSON.stringify(result,null,2))
}finally{await db.$disconnect()}
