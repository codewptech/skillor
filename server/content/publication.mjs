// D005 candidate service. No HTTP write endpoint, no production database migration.
// The caller is an authorized local operator. REFERENCE is deliberately immutable.
import {publicCardFields,formatCardMeta} from "./card-metadata.mjs";
import {contentIds} from "./content-ids.mjs";
const domains=Object.freeze({articles:"article",careers:"careerGuide",projects:"project",webinars:"webinar",resources:"resource",learn:"course"});
const sections=Object.keys(domains);
const safeFields={publicId:true,title:true,slug:true,summary:true,categories:true,tags:true,publishedAt:true};
const required=(v,name,max)=>{if(typeof v!=="string"||!v.trim()||v.length>max)throw new TypeError("Invalid "+name);return v.trim()};
const optional=(v,name,max)=>v===undefined||v===null?null:required(v,name,max);
const labels=(v,name)=>{if(v===undefined)return [];if(!Array.isArray(v)||v.length>30)throw new TypeError("Invalid "+name);return [...new Set(v.map(x=>required(x,name,100)))]};
const publicUuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
function delegate(db,section){if(!Object.hasOwn(domains,section))throw new TypeError("Unknown content system");return db[domains[section]]}
function https(v,name){if(v===undefined||v===null)return null;const url=new URL(required(v,name,2048));if(url.protocol!=="https:"||url.username||url.password)throw new TypeError("Invalid "+name);return url.href}
function date(v,name){if(v==null)return null;if(typeof v!=="string"||!/(Z|[+-]\d\d:\d\d)$/.test(v))throw new TypeError("Explicit timezone offset required for "+name);const d=new Date(v);if(!Number.isFinite(d.getTime()))throw new TypeError("Invalid "+name);return d}
function zone(v){if(v==null)return null;const z=required(v,"time zone",100);try{new Intl.DateTimeFormat("en",{timeZone:z})}catch{throw new TypeError("Invalid time zone")};return z}
export function validatePackage(section,input){
 if(!Object.hasOwn(domains,section)||!input||typeof input!=="object"||Array.isArray(input))throw new TypeError("Invalid package");
 const common=["title","slug","summary","markdown","categories","tags","access"],extras={articles:["editorialType","author"],careers:[],projects:["suggestedApproach"],webinars:["startsAt","endsAt","timeZone","eventState","speaker","meetingUrl","recordingUrl"],resources:["externalUrl","fileLabel"],learn:[]};
 if(Object.keys(input).some(k=>!common.includes(k)&&!extras[section].includes(k)))throw new TypeError("Unsupported package field");
 const slug=required(input.slug,"slug",160);if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw new TypeError("Invalid slug");
 const access=input.access??"OPEN";if(!["OPEN","AUTHENTICATED"].includes(access))throw new TypeError("Invalid access");
 const data={title:required(input.title,"title",200),slug,summary:required(input.summary,"summary",1000),markdown:required(input.markdown,"Markdown",200000),categories:labels(input.categories,"categories"),tags:labels(input.tags,"tags"),access};
 // Raw HTML is not part of the authoring contract. A secure Markdown renderer is a separate gate.
 if(/<\s*\/?\s*(script|iframe|object|embed|style|svg|math|link|meta|form)\b/i.test(data.markdown)||/\]\(\s*(javascript|data|vbscript):/i.test(data.markdown))throw new TypeError("Unsafe Markdown input");
 if(section==="articles"){data.editorialType=optional(input.editorialType,"editorial type",100);data.author=optional(input.author,"author",200)}
 if(section==="projects")data.suggestedApproach=optional(input.suggestedApproach,"suggested approach",200000);
 if(section==="resources"){data.externalUrl=https(input.externalUrl,"external URL");data.fileLabel=optional(input.fileLabel,"file label",200)}
 if(section==="webinars"){
  Object.assign(data,{startsAt:date(input.startsAt,"start"),endsAt:date(input.endsAt,"end"),timeZone:zone(input.timeZone),eventState:input.eventState??"UNSCHEDULED",speaker:optional(input.speaker,"speaker",200),meetingUrl:https(input.meetingUrl,"meeting URL"),recordingUrl:https(input.recordingUrl,"recording URL")});
  if(!["UNSCHEDULED","SCHEDULED","LIVE","COMPLETED","CANCELLED"].includes(data.eventState))throw new TypeError("Invalid event state");
  if((data.startsAt||data.endsAt)&&(!data.startsAt||!data.endsAt||data.endsAt<=data.startsAt||!data.timeZone))throw new TypeError("Invalid event schedule");
  if(["SCHEDULED","LIVE"].includes(data.eventState)&&!data.startsAt)throw new TypeError("Scheduled webinar needs dates");
 }
 return data
}
function scope(audience){if(!["REFERENCE","REVIEWED"].includes(audience))throw new TypeError("Explicit content audience required");return audience}
export async function createDraft(db,section,input,audience){const data=validatePackage(section,input);return delegate(db,section).create({data:{...contentIds(),...data,audience:scope(audience)},select:{publicId:true,revision:true,status:true}})}
export async function applyPublication(db,section,publicId,expectedRevision,input,audience,action){
 if(!publicUuid(publicId)||!Number.isSafeInteger(expectedRevision)||expectedRevision<1||!["publish","archive"].includes(action))throw new TypeError("Invalid publication request");
 const model=delegate(db,section),where={publicId,audience:scope(audience),revision:expectedRevision,...(section==="learn"&&action==="publish"?{modules:{some:{status:"PUBLISHED",lessons:{some:{status:"PUBLISHED",audience}}}}}:{})};
 const data=action==="publish"?{...validatePackage(section,input),status:"PUBLISHED",publishedAt:new Date(),revision:{increment:1}}:{status:"ARCHIVED",revision:{increment:1}};
 const res=await model.updateMany({where,data});if(res.count!==1)throw new Error("Publication conflict or missing record; no update applied");
 return {publicId,revision:expectedRevision+1,status:data.status}
}
const systems={learn:"courses",articles:"articles",careers:"careers",projects:"projects",webinars:"webinars",resources:"resources"};
function card(section,row){return {system:systems[section],title:row.title,summary:row.summary,to:"/"+section+"/"+row.publicId+"/"+row.slug,...formatCardMeta(section,row)}}
function published(audience){return {audience:scope(audience),status:"PUBLISHED"}}
export async function publishedHome(db,audience,now=new Date(),limit=3){
 if(!Number.isInteger(limit)||limit<1||limit>6||!Number.isFinite(now.getTime()))throw new TypeError("Invalid homepage selection");
 const order=["learn","webinars","articles","careers","projects","resources"];
 const selected=await Promise.all(order.map(async section=>{
  const where={...published(audience),...(section==="webinars"?{eventState:"SCHEDULED",startsAt:{gte:now},endsAt:{gt:now}}:{})};
  const orderBy=section==="webinars"?[{startsAt:"asc"},{publicId:"asc"}]:[{publishedAt:"desc"},{publicId:"asc"}];
  const rows=await delegate(db,section).findMany({where,orderBy,take:limit,select:{...safeFields,...publicCardFields(section,audience)}});return {section,system:systems[section],items:rows.map(row=>card(section,row))}
 }));
 return {kind:"home",sections:selected}
}
export async function discoverSection(db,section,audience,query="",category="",page=1,limit=6){
 if(typeof query!=="string"||query.length>200||typeof category!=="string"||category.length>100||!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger(limit)||limit<1||limit>30||page>10000)throw new TypeError("Invalid discovery request");
 const words=query.trim().split(/\s+/).filter(Boolean).slice(0,10);
 const where={...published(audience),...(category?{categories:{has:category}}:{}),AND:words.map(word=>({OR:[{title:{contains:word,mode:"insensitive"}},{summary:{contains:word,mode:"insensitive"}},{categories:{has:word}},{tags:{has:word}}]}))};
 const model=delegate(db,section);const [total,rows]=await Promise.all([model.count({where}),model.findMany({where,take:limit,skip:(page-1)*limit,orderBy:[{publishedAt:"desc"},{publicId:"asc"}],select:{...safeFields,...publicCardFields(section,audience)}})]);
 return {total,items:rows.map(row=>card(section,row))}
}
export async function readPublished(db,section,publicId,audience,authenticated=false){
 if(!publicUuid(publicId))return undefined;
 const model=delegate(db,section),where={publicId,...published(audience)};
 const meta=await model.findFirst({where,select:{...safeFields,access:true}});
 if(!meta)return undefined;
 const safe=card(section,meta);
 if(meta.access==="AUTHENTICATED"&&authenticated!==true)return {...safe,requiresSignIn:true};
 // Recheck publication AND access in the second query, never select meeting or protected-file URLs.
 const row=await model.findFirst({where:{...where,access:authenticated===true?{in:["OPEN","AUTHENTICATED"]}:"OPEN"},select:{markdown:true}});
 if(!row)return undefined;
 return {...safe,requiresSignIn:false,markdown:row.markdown}
}
