import {publicPracticeSelect,attachmentSelect} from "./learning-actions.mjs";
import {publicCardFields,formatCardMeta} from "./card-metadata.mjs";
import {publishedHome} from "./publication.mjs";
const systems={learn:"courses",articles:"articles",careers:"careers",projects:"projects",webinars:"webinars",resources:"resources"};
const delegates={learn:"course",articles:"article",careers:"careerGuide",projects:"project",webinars:"webinar",resources:"resource"};
const sections=Object.keys(delegates);
const known=s=>Object.hasOwn(delegates,s);
const meta={publicId:true,title:true,summary:true,slug:true,categories:true,publishedAt:true};
const publicId=x=>typeof x==="string"&&/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(x);
const slug=x=>typeof x==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x);
const pathFor=(s,r)=>"/"+s+"/"+r.publicId+"/"+r.slug;
const item=(s,r)=>({system:systems[s],title:r.title,summary:r.summary,to:pathFor(s,r),...formatCardMeta(s,r)});
const lessonItem=(r,c)=>({system:"courses",kind:"lesson",title:r.title,summary:r.summary,courseTitle:c.title,to:pathFor("learn",c)+"/lessons/"+r.publicId+"/"+r.slug});
const filterAliases={article:"articles",course:"courses",career:"careers",project:"projects",webinar:"webinars",resource:"resources",courses:"courses",articles:"articles",careers:"careers",projects:"projects",webinars:"webinars",resources:"resources",lesson:"lesson"};
const selectModule={title:true,lessons:{select:meta,orderBy:{position:"asc"}}};
function state(audience){return {audience,status:"PUBLISHED"}}
function lessonWhere(audience){return {...state(audience),module:{status:"PUBLISHED",course:state(audience)}}}
function wordsWhere(query){return {AND:query.trim().split(/\s+/).filter(Boolean).slice(0,10).map(w=>({OR:[{title:{contains:w,mode:"insensitive"}},{summary:{contains:w,mode:"insensitive"}},{categories:{has:w}},{tags:{has:w}}]}))}}
function lessonSelect(){return {...meta,module:{select:{course:{select:{publicId:true,slug:true,title:true}}}}}}
const orderBy=[{publishedAt:"desc"},{publicId:"asc"}];
function eligibleEvent(event,now){if(event==="upcoming")return {eventState:"SCHEDULED",startsAt:{gte:now},endsAt:{gt:now}};if(event==="past")return {eventState:"COMPLETED"};return {}}
async function directory(db,section,audience,q,type,page,event,category,now){
 const global=section==="search",filter=global?(filterAliases[type]||""):"",eventFilter=section==="webinars"&&["upcoming","past"].includes(event)?event:"";
 const requested=global?(filter==="lesson"?[]:sections.filter(s=>!filter||systems[s]===filter)):[section];
 const rows=requested.map(s=>({s,model:db[delegates[s]],where:{...state(audience),...wordsWhere(q),...(!global&&category?{categories:{has:category}}:{}),...(s==="webinars"?eligibleEvent(eventFilter,now):{})},select:{...meta,...publicCardFields(s,audience)}}));
 if(global&&(!filter||filter==="lesson")||section==="learn"&&q.trim())rows.push({s:"lesson",model:db.lesson,where:{...lessonWhere(audience),...wordsWhere(q),...(!global&&category?{categories:{has:category}}:{})},select:lessonSelect()});
 const counts=await Promise.all(rows.map(r=>r.model.count({where:r.where}))),total=counts.reduce((a,b)=>a+b,0),pages=Math.max(1,Math.ceil(total/6)),current=Math.min(Number.isSafeInteger(page)&&page>0?page:1,pages);
 let offset=(current-1)*6;const items=[];
 for(let i=0;i<rows.length&&items.length<6;i++){const row=rows[i];if(offset>=counts[i]){offset-=counts[i];continue}const result=await row.model.findMany({where:row.where,select:row.select,skip:offset,take:6-items.length,orderBy});offset=0;for(const x of result)items.push(row.s==="lesson"?lessonItem(x,x.module.course):item(row.s,x))}
 // Independent category values; bounded options from this section, no universal vocabulary.
 const options=global?[]:[...new Set((await db[delegates[section]].findMany({where:state(audience),select:{categories:true},orderBy,take:200})).flatMap(r=>r.categories))].sort().slice(0,50);
 return {kind:"directory",section,items,total,current,pages,query:q,filter,event:eventFilter,category:global?"":category,categoryOptions:options}
}
async function related(db,section,record,audience){
 const where={...state(audience),publicId:{not:record.publicId}};
 const model=db[delegates[section]],first=record.categories?.length?await model.findMany({where:{...where,categories:{hasSome:record.categories}},select:{...meta,...publicCardFields(section,audience)},orderBy,take:3}):[];
 const fill=first.length<3?await model.findMany({where:{...where,publicId:{notIn:[record.publicId,...first.map(x=>x.publicId)]}},select:{...meta,...publicCardFields(section,audience)},orderBy,take:3-first.length}):[];
 return [...first,...fill].map(x=>item(section,x))
}
async function courseModules(db,c,audience){
 const records=await db.courseModule.findMany({where:{courseId:c.id,status:"PUBLISHED"},orderBy:{position:"asc"},select:{...selectModule,lessons:{...selectModule.lessons,where:state(audience)}}});
 return records.filter(m=>m.lessons.length).map(m=>({title:m.title,lessons:m.lessons.map(l=>({publicId:l.publicId,slug:l.slug,title:l.title,summary:l.summary,to:lessonItem(l,c).to}))}))
}
export async function databaseView(db,path,q="",type="",page=1,event="",category="",audience,subject,now=new Date()){
 const authenticated=typeof subject==="string"&&subject.length>0;
 if(!["REFERENCE","REVIEWED"].includes(audience))throw Error("Explicit content audience required");
 // One repeatable-read snapshot protects publication, membership and access decisions
 // against changes between metadata/body and count/list queries.
 return db.$transaction(async tx=>{
 if(path==="/")return publishedHome(tx,audience,now);
 const parts=path.split("/").slice(1),s=parts[0];
 if(path==="/search"||known(s)&&parts.length===1)return directory(tx,s,audience,q,type,page,event,category,now);
 if(!known(s)||!publicId(parts[1])||!slug(parts[2]))return;
 const model=tx[delegates[s]],where={...state(audience),publicId:parts[1]};
 const record=await model.findFirst({where,select:{...meta,id:true,access:true,...(s==="webinars"?{startsAt:true,endsAt:true,timeZone:true,eventState:true,speaker:true}:{})}});
 if(!record)return;
 const canonical=pathFor(s,record),allowed=["learn","resources","webinars"].includes(s)||record.access==="OPEN"||authenticated===true;
 if(parts.length===3){
  const suggestions=await related(tx,s,record,audience);
  if(s==="learn"){
   const modules=await courseModules(tx,record,audience);
   const body=allowed?await model.findFirst({where,select:{markdown:true,attachments:{where:{asset:{audience},...(!authenticated&&record.access!=="OPEN"?{presentation:"DOWNLOAD"}:{})},select:attachmentSelect()}}}):null;
   return {kind:"course",title:record.title,summary:record.summary,intro:"",introMarkdown:body?.markdown,attachments:body?.attachments||[],authenticated,modules,related:suggestions,canonical}
  }
  const body=allowed?await model.findFirst({where,select:{markdown:true,attachments:{where:{asset:{audience},...(!authenticated&&record.access!=="OPEN"?{presentation:"DOWNLOAD"}:{})},select:attachmentSelect()},...(s==="projects"?{suggestedApproach:true}:{})}}):null;
  const publicAttachments=s==="resources"&&!allowed?await model.findFirst({where,select:{attachments:{where:{asset:{audience}},select:attachmentSelect()}}}):null;
  const resource=s==="resources"?await model.findFirst({where,select:{externalUrl:true}}):null;
  const webinar=s==="webinars"?await model.findFirst({where,select:{meetingUrl:true,recordingUrl:true}}):null;
  const registered=s==="webinars"&&authenticated?!!await tx.webinarParticipant.findFirst({where:{webinarId:record.id,user:{auth0Id:subject}},select:{id:true}}):false;
  const active=s==="webinars"&&record.endsAt&&record.endsAt>now&&["SCHEDULED","LIVE"].includes(record.eventState);
  const joinable=active&&registered&&record.eventState==="LIVE"&&record.startsAt&&record.startsAt<=now&&!!webinar?.meetingUrl;
  const actions=s==="webinars"?[...(active&&!registered?[{action:"register",label:"Register for webinar"}]:[]),...(joinable?[{action:"join",label:"Join session"}]:[]),...(record.eventState==="COMPLETED"&&webinar?.recordingUrl?[{action:"recording",label:"Watch recording"}]:[])]:s==="resources"&&resource?.externalUrl?[{action:"resource-open",label:"Open resource"}]:[];
  return {kind:"detail",section:s,system:systems[s],title:record.title,summary:record.summary,blocks:[],markdown:body?.markdown,requiresSignIn:!allowed,signInAvailable:true,related:suggestions,canonical,databaseContent:true,publicId:record.publicId,authenticated,actions,attachments:body?.attachments||publicAttachments?.attachments||[],suggestedApproach:body?.suggestedApproach||undefined,
   ...(s==="webinars"?{webinar:{startsAt:record.startsAt?.toISOString(),endsAt:record.endsAt?.toISOString(),timeZone:record.timeZone,eventState:record.eventState,speaker:record.speaker,registered}}:{})}
 }
 if(s!=="learn"||parts.length!==6||parts[3]!=="lessons"||!publicId(parts[4])||!slug(parts[5]))return;
 const modules=await courseModules(tx,record,audience),lessons=modules.flatMap(m=>m.lessons),idx=lessons.findIndex(l=>l.publicId===parts[4]);if(idx<0)return;
 const lesson=lessons[idx],module=modules.find(m=>m.lessons.includes(lesson)),lessonMeta=await tx.lesson.findFirst({where:{...lessonWhere(audience),publicId:lesson.publicId,module:{status:"PUBLISHED",courseId:record.id,course:state(audience)}},select:{id:true,access:true}});
 if(!lessonMeta)return;
 const canRead=lessonMeta.access==="OPEN"||authenticated===true;
 const body=canRead?await tx.lesson.findUnique({where:{id:lessonMeta.id},select:{markdown:true,notes:true,attachments:{where:{asset:{audience}},select:attachmentSelect()}}}):null;
 const practice=authenticated===true?await tx.practiceQuestion.findMany({where:{lessonId:lessonMeta.id},orderBy:{position:"asc"},select:publicPracticeSelect(),take:100}):[];
 const practiceAvailable=await tx.practiceQuestion.count({where:{lessonId:lessonMeta.id}})>0;
 return {kind:"lesson",title:lesson.title,summary:lesson.summary,courseTitle:record.title,coursePath:canonical,modules,moduleTitle:module.title,markdown:body?.markdown,notesMarkdown:body?.notes||undefined,attachments:body?.attachments||[],practice,practiceAvailable,authenticated,previous:lessons[idx-1],next:lessons[idx+1],canonical:lesson.to,requiresSignIn:!canRead,signInAvailable:true}
 },{isolationLevel:"RepeatableRead",timeout:10000})
}
