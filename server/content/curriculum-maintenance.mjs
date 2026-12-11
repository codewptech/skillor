// Reference-only curriculum maintenance. Ordered identities are permanent.
import {validatePackage} from "./publication.mjs";
const uuid=(x,v)=>typeof x==="string"&&new RegExp("^[a-f0-9]{8}-[a-f0-9]{4}-"+v+"[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$","i").test(x);
const revision=x=>{if(!Number.isSafeInteger(x)||x<1||x>2147483645)throw TypeError("Invalid revision");return x};
const text=(x,max)=>{if(typeof x!=="string"||!x.trim()||x.length>max)throw TypeError("Invalid text");return x.trim()};
const scope={audience:"REFERENCE"};
async function course(tx,publicId,expected){if(!uuid(publicId,4))throw TypeError("Invalid course identity");revision(expected);const row=await tx.course.findFirst({where:{publicId,...scope,revision:expected},select:{id:true,status:true,revision:true}});if(!row)throw Error("Course revision conflict or unavailable");return row}
async function touch(tx,row){const updated=await tx.course.updateMany({where:{id:row.id,revision:row.revision},data:{revision:{increment:1}}});if(updated.count!==1)throw Error("Course revision conflict");return row.revision+1}
async function keepUseful(tx,row){
 if(row.status!=="PUBLISHED")return;
 const count=await tx.lesson.count({where:{...scope,status:"PUBLISHED",module:{courseId:row.id,status:"PUBLISHED"}}});
 if(count<1)throw Error("Archive the course first; a published course must retain at least one published lesson")
}
export async function editReferenceLesson(db,courseId,courseRevision,lessonId,lessonRevision,input,action="update"){
 if(!uuid(lessonId,4)||!["update","archive"].includes(action))throw TypeError("Invalid lesson action");revision(lessonRevision);
 let patch={status:"ARCHIVED"};
 if(action==="update"){const {notes,...body}=input;patch={...validatePackage("learn",body),notes:notes?text(notes,200000):null}}
 return db.$transaction(async tx=>{
 const parent=await course(tx,courseId,courseRevision);
 const updated=await tx.lesson.updateMany({where:{publicId:lessonId,...scope,revision:lessonRevision,module:{courseId:parent.id}},data:{...patch,revision:{increment:1}}});
 if(updated.count!==1)throw Error("Lesson revision conflict or unavailable");await keepUseful(tx,parent);
 return {publicId:lessonId,revision:lessonRevision+1,courseRevision:await touch(tx,parent)}
 },{isolationLevel:"Serializable"})
}
export async function editReferenceModule(db,courseId,courseRevision,moduleId,input,action="update"){
 if(!uuid(moduleId,7)||!["update","archive"].includes(action))throw TypeError("Invalid module action");
 const patch=action==="archive"?{status:"ARCHIVED"}:{title:text(input.title,200),description:input.description?text(input.description,200000):null};
 return db.$transaction(async tx=>{
 const parent=await course(tx,courseId,courseRevision);
 const updated=await tx.courseModule.updateMany({where:{id:moduleId,courseId:parent.id},data:patch});
 if(updated.count!==1)throw Error("Module does not belong to course");await keepUseful(tx,parent);
 return {id:moduleId,courseRevision:await touch(tx,parent)}
 },{isolationLevel:"Serializable"})
}
export async function reorderReferenceCurriculum(db,courseId,courseRevision,ordered,moduleId){
 if(!Array.isArray(ordered)||ordered.length<1||ordered.length>10000||new Set(ordered).size!==ordered.length||!ordered.every(id=>uuid(id,moduleId?4:7))||moduleId&&!uuid(moduleId,7))throw TypeError("Invalid complete order");
 return db.$transaction(async tx=>{
 const parent=await course(tx,courseId,courseRevision);
 if(moduleId&&!await tx.courseModule.findFirst({where:{id:moduleId,courseId:parent.id},select:{id:true}}))throw Error("Module does not belong to course");
 const model=moduleId?tx.lesson:tx.courseModule,where=moduleId?{moduleId,...scope}:{courseId:parent.id},key=moduleId?"publicId":"id";
 const rows=await model.findMany({where,select:{id:true,...(moduleId?{publicId:true}:{}),position:true}});
 if(rows.length!==ordered.length||rows.some(r=>!ordered.includes(r[key])))throw Error("Order must include every child, including draft and archived records");
 const offset=Math.max(...rows.map(r=>r.position),ordered.length)+ordered.length+1;
 if(offset>2147483647-ordered.length)throw Error("Position range exhausted");
 // First move into disjoint positive temporary positions, then apply final order.
 // Both passes are inside one serializable transaction; failures roll back.
 for(let i=0;i<rows.length;i++)await model.update({where:{id:rows[i].id},data:{position:offset+i}});
 for(let i=0;i<ordered.length;i++)await model.update({where:{id:rows.find(r=>r[key]===ordered[i]).id},data:{position:i,...(moduleId?{revision:{increment:1}}:{})}});
 return {courseRevision:await touch(tx,parent),order:ordered}
 },{isolationLevel:"Serializable"})
}
