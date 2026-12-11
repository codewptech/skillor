import {contentIds} from "./content-ids.mjs";
import {createHash} from "node:crypto";
import {open,realpath,stat} from "node:fs/promises";
import {constants} from "node:fs";
import {isAbsolute,join,basename} from "node:path";
const transaction=(db,fn,options)=>typeof db.$transaction==="function"?db.$transaction(fn,options):fn(db);
const parentModels={articles:["article","articleId"],careers:["careerGuide","careerId"],projects:["project","projectId"],webinars:["webinar","webinarId"],resources:["resource","resourceId"],learn:["course","courseId"],lesson:["lesson","lessonId"]};
const uuid=x=>typeof x==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x);
const text=(x,max)=>{if(typeof x!=="string"||!x.trim()||x.length>max)throw TypeError("Invalid text");return x.trim()};
const int=(x,max=10000)=>{if(!Number.isSafeInteger(x)||x<0||x>max)throw TypeError("Invalid integer");return x};
export function validatePractice(input){
 if(!input||!["SINGLE","MULTIPLE","NUMERIC"].includes(input.kind))throw TypeError("Invalid question type");
 const common={kind:input.kind,prompt:text(input.prompt,2000),stimulus:input.stimulus?text(input.stimulus,10000):null,position:int(input.position,99),explanation:text(input.explanation,10000)};
 if(input.kind==="NUMERIC"){
  if(typeof input.answer!=="number"||!Number.isFinite(input.answer)||!Number.isFinite(input.tolerance??0)||(input.tolerance??0)<0)throw TypeError("Invalid numerical answer");
  return {...common,choices:[],answer:input.answer,tolerance:input.tolerance??0}
 }
 if(!Array.isArray(input.choices)||input.choices.length<2||input.choices.length>12)throw TypeError("Provide two to twelve choices");
 const choices=input.choices.map(x=>text(x,1000));
 if(new Set(choices).size!==choices.length||!Array.isArray(input.answer)||!input.answer.length||new Set(input.answer).size!==input.answer.length||!input.answer.every(i=>Number.isInteger(i)&&i>=0&&i<choices.length)||input.kind==="SINGLE"&&input.answer.length!==1)throw TypeError("Invalid correct choice");
 return {...common,choices,answer:[...input.answer].sort((a,b)=>a-b),tolerance:0}
}
export async function saveReferencePractice(db,lessonPublicId,expectedRevision,input){
 if(!uuid(lessonPublicId)||int(expectedRevision)<1)throw TypeError("Invalid lesson identity/revision");
 const data=validatePractice(input);
 return transaction(db,async tx=>{
  const lesson=await tx.lesson.findFirst({where:{publicId:lessonPublicId,audience:"REFERENCE",revision:expectedRevision,status:{not:"ARCHIVED"},module:{status:{not:"ARCHIVED"},course:{audience:"REFERENCE",status:{not:"ARCHIVED"}}}},select:{id:true}});
  if(!lesson)throw Error("Lesson revision conflict or unavailable");
  const q=await tx.practiceQuestion.upsert({where:{lessonId_position:{lessonId:lesson.id,position:data.position}},create:{...contentIds(),lessonId:lesson.id,...data},update:data,select:{publicId:true}});
  const result=await tx.lesson.updateMany({where:{id:lesson.id,revision:expectedRevision},data:{revision:{increment:1}}});
  if(result.count!==1)throw Error("Lesson revision conflict");
  return {...q,revision:expectedRevision+1}
 },{isolationLevel:"Serializable"})
}
export async function removeReferencePractice(db,lessonPublicId,expectedRevision,questionPublicId){
 if(!uuid(lessonPublicId)||!uuid(questionPublicId)||int(expectedRevision)<1)throw TypeError("Invalid identity/revision");
 return transaction(db,async tx=>{
  const row=await tx.lesson.findFirst({where:{publicId:lessonPublicId,audience:"REFERENCE",revision:expectedRevision},select:{id:true}});
  if(!row)throw Error("Lesson revision conflict");
  const removed=await tx.practiceQuestion.deleteMany({where:{publicId:questionPublicId,lessonId:row.id}});
  if(removed.count!==1)throw Error("Question not found");
  const updated=await tx.lesson.updateMany({where:{id:row.id,revision:expectedRevision},data:{revision:{increment:1}}});
  if(updated.count!==1)throw Error("Lesson revision conflict");
  return {revision:expectedRevision+1}
 },{isolationLevel:"Serializable"})
}
const signatures={
 ".pdf":{mime:"application/pdf",valid:b=>b.subarray(0,5).toString()==="%PDF-"},
 ".png":{mime:"image/png",valid:b=>b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))},
 ".jpg":{mime:"image/jpeg",valid:b=>b.length>3&&b[0]===255&&b[1]===216&&b[2]===255},
 ".jpeg":{mime:"image/jpeg",valid:b=>b.length>3&&b[0]===255&&b[1]===216&&b[2]===255},
 ".webp":{mime:"image/webp",valid:b=>b.length>12&&b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP"},
 ".mp4":{mime:"video/mp4",valid:b=>b.length>=24&&b.subarray(4,8).toString()==="ftyp"},
 ".webm":{mime:"video/webm",valid:b=>b.length>=16&&b.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]))},
 ".csv":{mime:"text/csv",valid:b=>{try{return !new TextDecoder("utf-8",{fatal:true}).decode(b).includes("\0")}catch{return false}}},
 ".txt":{mime:"text/plain",valid:b=>{try{return !new TextDecoder("utf-8",{fatal:true}).decode(b).includes("\0")}catch{return false}}},
 // Office packages remain pending archive/content validation under D015. Do not serve arbitrary ZIP or executable files.
};
export function validateReferenceFile(name,bytes){
 if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>20971520||typeof name!=="string"||basename(name)!==name||!/^[A-Za-z0-9][A-Za-z0-9._ -]{0,119}$/.test(name))throw TypeError("Invalid reference file");
 const ext=name.slice(name.lastIndexOf(".")).toLowerCase(),type=signatures[ext];
 if(!type||!type.valid(bytes))throw TypeError("Unsupported or invalid file type");
 return {fileName:name,mimeType:type.mime,size:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")}
}
export async function importReferenceAttachment(db,root,section,parentPublicId,expectedRevision,label,name,bytes,presentation="DOWNLOAD",description=null){
 if(!Object.hasOwn(parentModels,section)||!uuid(parentPublicId)||int(expectedRevision)<1||!isAbsolute(root))throw TypeError("Invalid attachment target");
 const metadata=validateReferenceFile(name,bytes),storageKey=metadata.sha256,caption=text(label,200),directory=await realpath(root),mode=await stat(directory);
 if(!["DOWNLOAD","IMAGE","VIDEO"].includes(presentation))throw TypeError("Invalid presentation");
 if(presentation!=="DOWNLOAD"){description=text(description,10000);if(presentation==="IMAGE"&&!["image/png","image/jpeg","image/webp"].includes(metadata.mimeType)||presentation==="VIDEO"&&!["video/mp4","video/webm"].includes(metadata.mimeType))throw TypeError("Presentation does not match file format")}
 if(!mode.isDirectory()||(mode.mode&0o077)!==0)throw Error("Reference media directory must be private (0700)");
 // Immutable content-addressed bytes. No overwriting, symlink following or public-folder fallback.
 const path=join(directory,storageKey);
 let handle;try{handle=await open(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);await handle.writeFile(bytes);await handle.sync()}catch(e){if(e.code!=="EEXIST")throw e}finally{await handle?.close()}
 handle=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW);try{const s=await handle.stat();if(!s.isFile()||s.size!==metadata.size||createHash("sha256").update(await handle.readFile()).digest("hex")!==storageKey)throw Error("Existing reference bytes differ")}finally{await handle.close()}
 const [model,field]=parentModels[section];
 return transaction(db,async tx=>{
  const parent=await tx[model].findFirst({where:{publicId:parentPublicId,audience:"REFERENCE",revision:expectedRevision,status:{not:"ARCHIVED"}},select:{id:true}});
  if(!parent)throw Error("Parent revision conflict or unavailable");
  let asset=await tx.mediaAsset.findUnique({where:{audience_sha256:{audience:"REFERENCE",sha256:storageKey}}});
  if(!asset)asset=await tx.mediaAsset.create({data:{id:contentIds().id,audience:"REFERENCE",storageKey,...metadata}});
  const attached=await tx.mediaAttachment.findFirst({where:{[field]:parent.id,assetId:asset.id,label:caption,presentation,description},select:{publicId:true}});
  if(attached)return {...attached,revision:expectedRevision,reused:true};
  const row=await tx.mediaAttachment.create({data:{...contentIds(),assetId:asset.id,[field]:parent.id,label:caption,presentation,description},select:{publicId:true}});
  const update=await tx[model].updateMany({where:{id:parent.id,revision:expectedRevision},data:{revision:{increment:1}}});if(update.count!==1)throw Error("Parent revision conflict");
  return {...row,revision:expectedRevision+1,reused:false}
 },{isolationLevel:"Serializable"})
}
export async function detachReferenceAttachment(db,section,parentPublicId,expectedRevision,attachmentPublicId){
 if(!Object.hasOwn(parentModels,section)||!uuid(parentPublicId)||!uuid(attachmentPublicId)||int(expectedRevision)<1)throw TypeError("Invalid attachment identity");
 const [model,field]=parentModels[section];
 return transaction(db,async tx=>{
  const parent=await tx[model].findFirst({where:{publicId:parentPublicId,audience:"REFERENCE",revision:expectedRevision},select:{id:true}});if(!parent)throw Error("Parent revision conflict");
  const removed=await tx.mediaAttachment.deleteMany({where:{[field]:parent.id,publicId:attachmentPublicId,asset:{audience:"REFERENCE"}}});if(removed.count!==1)throw Error("Attachment unavailable");
  const updated=await tx[model].updateMany({where:{id:parent.id,revision:expectedRevision},data:{revision:{increment:1}}});if(updated.count!==1)throw Error("Parent revision conflict");
  // Keep the shared asset and bytes; cleanup is deliberate and separate.
  return {revision:expectedRevision+1}
 },{isolationLevel:"Serializable"})
}
