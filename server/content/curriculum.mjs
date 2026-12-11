import {contentIds} from "./content-ids.mjs";
import {validatePackage} from "./publication.mjs";
const transaction=(db,fn)=>typeof db.$transaction==="function"?db.$transaction(fn):fn(db);
const uuid=x=>typeof x==="string"&&/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(x);
function position(n){if(!Number.isSafeInteger(n)||n<0||n>10000)throw new TypeError("Invalid position");return n}
function scope(a){if(!["REFERENCE","REVIEWED"].includes(a))throw new TypeError("Explicit audience required");return a}
function text(v,max){if(typeof v!=="string"||!v.trim()||v.length>max)throw new TypeError("Invalid content");return v.trim()}
export async function addModule(db,coursePublicId,audience,input){
 if(!uuid(coursePublicId))throw new TypeError("Invalid course identity");
 return transaction(db,async tx=>{
 const course=await tx.course.findFirst({where:{publicId:coursePublicId,audience:scope(audience),status:{not:"ARCHIVED"}},select:{id:true}});
 if(!course)throw Error("Course unavailable");
 return tx.courseModule.create({data:{id:contentIds().id,courseId:course.id,title:text(input.title,200),description:input.description?text(input.description,200000):null,position:position(input.position)},select:{id:true,status:true}})
 })
}
export async function addLesson(db,coursePublicId,moduleId,audience,input){
 if(!uuid(coursePublicId))throw new TypeError("Invalid course identity");
 const {position:lessonPosition,notes,...body}=input;
 const data=validatePackage("learn",body);
 return transaction(db,async tx=>{
 const module=await tx.courseModule.findFirst({where:{id:moduleId,status:{not:"ARCHIVED"},course:{publicId:coursePublicId,audience:scope(audience),status:{not:"ARCHIVED"}}},select:{id:true}});
 if(!module)throw Error("Module does not belong to course");
 return tx.lesson.create({data:{...contentIds(),...data,moduleId:module.id,audience,position:position(lessonPosition),notes:notes?text(notes,200000):null},select:{publicId:true,revision:true,status:true}})
 })
}
export async function publishLesson(db,coursePublicId,lessonPublicId,audience,revision){
 if(!uuid(coursePublicId)||!uuid(lessonPublicId)||!Number.isSafeInteger(revision)||revision<1)throw new TypeError("Invalid lesson publication");
 const result=await db.lesson.updateMany({where:{publicId:lessonPublicId,audience:scope(audience),revision,module:{status:{not:"ARCHIVED"},course:{publicId:coursePublicId,audience,status:{not:"ARCHIVED"}}}},data:{status:"PUBLISHED",publishedAt:new Date(),revision:{increment:1}}});
 if(result.count!==1)throw Error("Lesson publication conflict");return {publicId:lessonPublicId,revision:revision+1}
}
export async function publishModule(db,coursePublicId,moduleId,audience){
 if(!uuid(coursePublicId))throw new TypeError("Invalid course identity");
 const result=await db.courseModule.updateMany({where:{id:moduleId,status:{not:"ARCHIVED"},course:{publicId:coursePublicId,audience:scope(audience),status:{not:"ARCHIVED"}},lessons:{some:{status:"PUBLISHED",audience}}},data:{status:"PUBLISHED"}});
 if(result.count!==1)throw Error("Module needs a published lesson and matching course")
}
