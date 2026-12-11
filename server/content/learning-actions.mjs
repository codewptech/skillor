import {contentIds} from "./content-ids.mjs";
const id4=x=>typeof x==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x);
const err=(statusCode,message)=>Object.assign(new Error(message),{statusCode});
const eligible=(a)=>({audience:a,status:"PUBLISHED"});
const lesson=(a)=>({...eligible(a),module:{status:"PUBLISHED",course:eligible(a)}});
const safeUrl=x=>{try{const u=new URL(x);return u.protocol==="https:"&&!u.username&&!u.password?u.href:undefined}catch{}};
function validateAnswer(q,value){
 if(q.kind==="NUMERIC"){if(typeof value!=="number"||!Number.isFinite(value)||typeof q.answer!=="number"||!Number.isFinite(q.answer))throw err(400,"Enter a valid number");return Math.abs(value-q.answer)<=q.tolerance}
 const choices=q.choices,correct=q.answer;
 if(!Array.isArray(choices)||!Array.isArray(correct)||!correct.length||!correct.every(i=>Number.isInteger(i)&&i>=0&&i<choices.length))throw err(503,"Question unavailable");
 if(!Array.isArray(value)||!value.length||value.length>choices.length||!value.every(i=>Number.isInteger(i)&&i>=0&&i<choices.length)||new Set(value).size!==value.length||q.kind==="SINGLE"&&value.length!==1)throw err(400,"Choose a valid answer");
 return value.length===correct.length&&value.every(i=>correct.includes(i))
}
export async function learningAction(db,audience,subject,input,now=new Date()){
 if(!["REFERENCE","REVIEWED"].includes(audience))throw err(503,"Content unavailable");
 if(!input||typeof input!=="object"||!id4(input.publicId))throw err(400,"Invalid action");
 const authenticated=typeof subject==="string"&&subject.length>0;
 if(input.action==="resource-open"){
  const row=await db.resource.findFirst({where:{...eligible(audience),publicId:input.publicId},select:{access:true,externalUrl:true}});
  if(!row)throw err(404,"Resource unavailable");
  if(row.access!=="OPEN"&&!authenticated)throw err(401,"Sign in to continue");
  const url=safeUrl(row.externalUrl);if(!url)throw err(404,"Link unavailable");return {url}
 }
 if(input.action==="recording"){
  const row=await db.webinar.findFirst({where:{...eligible(audience),publicId:input.publicId},select:{access:true,eventState:true,recordingUrl:true}});
  if(!row)throw err(404,"Webinar unavailable");
  if(row.access!=="OPEN"&&!authenticated)throw err(401,"Sign in to continue");
  const url=row.eventState==="COMPLETED"&&safeUrl(row.recordingUrl);if(!url)throw err(409,"Recording unavailable");return {url}
 }
 if(!authenticated)throw err(401,"Sign in to continue");
 if(input.action==="practice"){
  const q=await db.practiceQuestion.findFirst({where:{publicId:input.publicId,lesson:lesson(audience)},select:{kind:true,choices:true,answer:true,tolerance:true,explanation:true}});
  if(!q)throw err(404,"Question unavailable");return {correct:validateAnswer(q,input.answer),explanation:q.explanation}
 }
 if(!["register","join"].includes(input.action))throw err(400,"Invalid action");
 return db.$transaction(async tx=>{
  const row=await tx.webinar.findFirst({where:{...eligible(audience),publicId:input.publicId},select:{id:true,startsAt:true,endsAt:true,eventState:true,meetingUrl:true}});
  if(!row)throw err(404,"Webinar unavailable");
  const active=row.endsAt&&row.endsAt>now&&row.startsAt&&["SCHEDULED","LIVE"].includes(row.eventState);
  if(!active)throw err(409,"Registration or joining is unavailable");
  if(input.action==="register"){
   const user=await tx.user.upsert({where:{auth0Id:subject},create:{auth0Id:subject},update:{},select:{id:true}});
   await tx.webinarParticipant.upsert({where:{webinarId_userId:{webinarId:row.id,userId:user.id}},create:{id:contentIds().id,webinarId:row.id,userId:user.id},update:{}});
   return {registered:true}
  }
  const participant=await tx.webinarParticipant.findFirst({where:{webinarId:row.id,user:{auth0Id:subject}},select:{id:true}});
  if(!participant)throw err(403,"Register for this webinar first");
  const url=safeUrl(row.meetingUrl);if(!url||row.startsAt>now||row.eventState!=="LIVE")throw err(409,"The session is not open for joining");
  return {url}
 },{isolationLevel:"Serializable"})
}
export function publicPracticeSelect(){return {publicId:true,kind:true,prompt:true,stimulus:true,choices:true}}
export function attachmentSelect(){return {publicId:true,label:true,presentation:true,description:true,asset:{select:{fileName:true,mimeType:true,size:true}}}}
export const attachmentParents=["article","career","project","webinar","resource","course","lesson"];
export async function resolveDownload(db,audience,subject,publicId){
 if(!subject)throw err(401,"Sign in to download");
 if(!id4(publicId))throw err(404,"File unavailable");
 const row=await db.mediaAttachment.findFirst({where:{publicId,asset:{audience},OR:attachmentParents.map(p=>({[p]:p==="lesson"?lesson(audience):eligible(audience)}))},select:{asset:{select:{storageKey:true,fileName:true,mimeType:true,size:true,sha256:true}}}});
 if(!row)throw err(404,"File unavailable");return row.asset
}

export async function resolveInlineMedia(db,audience,subject,publicId){
 if(!id4(publicId))throw err(404,"Media unavailable");
 const authenticated=typeof subject==="string"&&subject.length>0;
 const row=await db.mediaAttachment.findFirst({where:{publicId,presentation:{in:["IMAGE","VIDEO"]},asset:{audience},OR:attachmentParents.map(p=>({[p]:{...(p==="lesson"?lesson(audience):eligible(audience)),...(!authenticated?{access:"OPEN"}:{})}}))},select:{presentation:true,description:true,asset:{select:{storageKey:true,fileName:true,mimeType:true,size:true,sha256:true}}}});
 if(!row)throw err(404,"Media unavailable");
 const allowed=row.presentation==="IMAGE"?["image/png","image/jpeg","image/webp"]:["video/mp4","video/webm"];
 if(!allowed.includes(row.asset.mimeType)||!row.description?.trim())throw err(404,"Media unavailable");
 return row.asset
}
