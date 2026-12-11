import {PrismaClient} from "@prisma/client";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";
import {contributionDiagram} from "./reference-illustrations.mjs";
import {referenceCatalogue as data,referenceTag} from "./reference-catalogue.mjs";
import {validatePackage,createDraft,applyPublication} from "../../server/content/publication.mjs";
import {addModule,addLesson,publishLesson,publishModule} from "../../server/content/curriculum.mjs";
import {saveReferencePractice,importReferenceAttachment} from "../../server/content/authoring-extras.mjs";
const audience="REFERENCE";
export function referencePlan(){
 const sections={learn:data.courses.length,articles:data.articles.length,careers:data.careers.length,projects:data.projects.length,webinars:data.webinars.length,resources:data.resources.length};
 for(const {record,modules} of data.courses){validatePackage("learn",record);for(const m of modules)for(const l of m.lessons){const {notes,...body}=l;validatePackage("learn",body)}}
 for(const section of ["articles","careers","projects","webinars"])for(const r of data[section])validatePackage(section,r);
 for(const {record} of data.resources)validatePackage("resources",record);
 return {audience,tag:referenceTag,sections,modules:data.courses.reduce((n,c)=>n+c.modules.length,0),lessons:data.courses.flatMap(c=>c.modules).reduce((n,m)=>n+m.lessons.length,0),attachments:data.resources.length+2}
}
export async function seedReference(db,mediaRoot){
 const plan=referencePlan(),records={};
 return db.$transaction(async tx=>{
 const existing=await tx.course.count({where:{audience,tags:{has:referenceTag}}});
 if(existing)throw Error("Reference catalogue already installed; no duplicate or overwrite");
 for(const [ci,c] of data.courses.entries()){
  const draft=await createDraft(tx,"learn",c.record,audience);records[c.record.slug]=draft.publicId;
  for(const [mi,m] of c.modules.entries()){
   const mod=await addModule(tx,draft.publicId,audience,{title:m.title,position:mi});
   for(const [li,l] of m.lessons.entries()){
    const child=await addLesson(tx,draft.publicId,mod.id,audience,{...l,position:li});let revision=child.revision;
    if(ci===0&&mi===0&&li===1){
      const q=await saveReferencePractice(tx,child.publicId,revision,{kind:"NUMERIC",position:0,prompt:"Selling price 225, variable cost 150. What is contribution?",answer:75,tolerance:0.01,explanation:"Contribution is selling price minus variable cost: 225 − 150 = 75."});revision=q.revision;
      const diagram=await importReferenceAttachment(tx,mediaRoot,"lesson",child.publicId,revision,"Revenue and variable cost","contribution-diagram.png",contributionDiagram(),"IMAGE","Two bars compare revenue with variable cost; revenue is greater. The difference represents contribution before fixed costs.");revision=diagram.revision;
    }
    await publishLesson(tx,draft.publicId,child.publicId,audience,revision);
   }
   await publishModule(tx,draft.publicId,mod.id,audience)
  }
  await applyPublication(tx,"learn",draft.publicId,draft.revision,c.record,audience,"publish");
 }
 for(const section of ["articles","careers","projects","webinars"]){
  for(const [index,input] of data[section].entries()){const draft=await createDraft(tx,section,input,audience);records[input.slug]=draft.publicId;let revision=draft.revision;if(section==="articles"&&index===0){const figure=await importReferenceAttachment(tx,mediaRoot,section,draft.publicId,revision,"Revenue compared with cost","contribution-diagram.png",contributionDiagram(),"IMAGE","Illustrative comparison: revenue exceeds variable cost; their difference is contribution. No numerical scale is implied.");revision=figure.revision}await applyPublication(tx,section,draft.publicId,revision,input,audience,"publish")}
 }
 for(const {record,name,label,bytes} of data.resources){
  const draft=await createDraft(tx,"resources",record,audience);records[record.slug]=draft.publicId;
  const attached=await importReferenceAttachment(tx,mediaRoot,"resources",draft.publicId,draft.revision,label,name,Buffer.from(bytes));
  await applyPublication(tx,"resources",draft.publicId,attached.revision,record,audience,"publish")
 }
 return {...plan,records}
 },{isolationLevel:"Serializable",timeout:60000})
}
function assertLocalReference(){for(const key of ["DATABASE_URL","DIRECT_URL"]){const url=new URL(process.env[key]||"");if(!["postgresql:","postgres:"].includes(url.protocol)||!["127.0.0.1","localhost","[::1]"].includes(url.hostname)||!["/skillor_reference","/skillor_test"].includes(url.pathname)||url.search||url.hash)throw Error("Non-reference database rejected")}}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3||!["--plan","--apply"].includes(process.argv[2]))throw Error("Specify --plan or --apply");
 if(process.argv[2]==="--plan")console.log(JSON.stringify(referencePlan(),null,2));
 else{assertLocalReference();const db=new PrismaClient();try{console.log(JSON.stringify(await seedReference(db,process.env.NUXT_REFERENCE_MEDIA_ROOT||""),null,2))}finally{await db.$disconnect()}}
}
