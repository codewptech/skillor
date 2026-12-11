import test,{after} from "node:test";import assert from "node:assert/strict";import {PrismaClient} from "@prisma/client";import {contentIds} from "../server/content/content-ids.mjs";import {createDraft,applyPublication,publishedHome,discoverSection,readPublished,validatePackage} from "../server/content/publication.mjs";
import {addModule,addLesson,publishLesson,publishModule} from "../server/content/curriculum.mjs";
const db=new PrismaClient(),sections=["learn","articles","careers","projects","webinars","resources"];after(()=>db.$disconnect());
const pkg=(title,extra={})=>({title,slug:title.toLowerCase().replaceAll(" ","-"),summary:"Synthetic metadata for database integration",markdown:"# Learning\n\nReference Markdown only.",categories:["Example"],...extra});
const sample={};
test("real PostgreSQL: independently persisted six systems, isolated publication, safe metadata and homepage lifecycle",async()=>{
 for(const section of sections){
  const input=pkg("Sample "+section,section==="webinars"?{eventState:"SCHEDULED",startsAt:"2030-01-01T10:00:00Z",endsAt:"2030-01-01T11:00:00Z",timeZone:"Asia/Kolkata",meetingUrl:"https://example.invalid/private-meeting"}:{});
  const draft=await createDraft(db,section,input,"REFERENCE");sample[section]={draft,input};
  assert.equal((await discoverSection(db,section,"REFERENCE")).total,0);
  if(section==="learn"){const module=await addModule(db,draft.publicId,"REFERENCE",{title:"Foundation",position:0});const lesson=await addLesson(db,draft.publicId,module.id,"REFERENCE",{...pkg("Intro lesson"),position:0});await publishLesson(db,draft.publicId,lesson.publicId,"REFERENCE",1);await publishModule(db,draft.publicId,module.id,"REFERENCE")}
  await applyPublication(db,section,draft.publicId,1,input,"REFERENCE","publish");
  assert.equal((await discoverSection(db,section,"REFERENCE","sample","Example")).total,1);
  assert.equal((await discoverSection(db,section,"REVIEWED")).total,0);
 }
 const home=await publishedHome(db,"REFERENCE",new Date("2029-01-01"));
 assert.deepEqual(home.sections.map(s=>s.section),["learn","webinars","articles","careers","projects","resources"]);
 assert.ok(home.sections.every(s=>s.items.length===1));assert.ok(!JSON.stringify(home).includes("private-meeting"));assert.ok(!JSON.stringify(home).includes("Reference Markdown"));
 assert.ok((await publishedHome(db,"REVIEWED")).sections.every(s=>s.items.length===0));
 assert.equal((await publishedHome(db,"REFERENCE",new Date("2031-01-01"))).sections.find(s=>s.section==="webinars").items.length,0);
 const {draft,input}=sample.articles;
 const updated={...input,slug:"updated-slug",markdown:"# Updated\n\nProtected test material.",access:"AUTHENTICATED"};
 await applyPublication(db,"articles",draft.publicId,2,updated,"REFERENCE","publish");
 await assert.rejects(applyPublication(db,"articles",draft.publicId,2,updated,"REFERENCE","publish"),/conflict/);
 const guest=await readPublished(db,"articles",draft.publicId,"REFERENCE",false);
 assert.equal(guest.requiresSignIn,true);assert.equal(guest.markdown,undefined);assert.match(guest.to,/updated-slug$/);
 const signed=await readPublished(db,"articles",draft.publicId,"REFERENCE",true);assert.match(signed.markdown,/Protected test material/);
 assert.equal(await readPublished(db,"articles",draft.publicId,"REVIEWED",true),undefined);
 await applyPublication(db,"articles",draft.publicId,3,null,"REFERENCE","archive");
 assert.equal(await readPublished(db,"articles",draft.publicId,"REFERENCE",true),undefined);assert.equal((await discoverSection(db,"articles","REFERENCE")).total,0);
});
test("native UUID constraints, immutable identity and reference audience",async()=>{
 const row=await db.careerGuide.findFirst({where:{audience:"REFERENCE"}});assert.match(row.id,/^[a-f0-9]{8}-[a-f0-9]{4}-7/);
 await assert.rejects(db.careerGuide.update({where:{id:row.id},data:{publicId:contentIds().publicId}}));
 await assert.rejects(db.careerGuide.update({where:{id:row.id},data:{audience:"REVIEWED"}}));
 await assert.rejects(db.careerGuide.create({data:{...row,id:contentIds().publicId,publicId:contentIds().publicId}}));
});
test("relational curriculum prevents cross-audience and cross-course leakage; participant uniqueness",async()=>{
 const course=await db.course.findFirst({where:{audience:"REFERENCE"}}),other=await db.course.create({data:{...contentIds(),...pkg("Other course"),audience:"REVIEWED"}});
 const module=await db.courseModule.create({data:{id:contentIds().id,courseId:course.id,title:"Module",position:1,status:"PUBLISHED"}});
 const otherModule=await db.courseModule.create({data:{id:contentIds().id,courseId:other.id,title:"Other module",position:0}});
 const lesson=await db.lesson.create({data:{...contentIds(),...pkg("Example lesson"),audience:"REFERENCE",moduleId:module.id,position:0,access:"AUTHENTICATED"}});
 await assert.rejects(db.lesson.update({where:{id:lesson.id},data:{moduleId:otherModule.id}}));
 await assert.rejects(db.lesson.create({data:{...contentIds(),...pkg("Wrong audience"),audience:"REVIEWED",moduleId:module.id,position:1}}));
 const webinar=await db.webinar.findFirst({where:{audience:"REFERENCE"}}),user=await db.user.create({data:{auth0Id:"synthetic|participant"}});
 await db.webinarParticipant.create({data:{id:contentIds().id,webinarId:webinar.id,userId:user.id}});
 await assert.rejects(db.webinarParticipant.create({data:{id:contentIds().id,webinarId:webinar.id,userId:user.id}}));
});
test("package validation rejects unknown identity fields and unsafe input",()=>{assert.throws(()=>validatePackage("articles",{...pkg("Unsafe"),publicId:contentIds().publicId}));assert.throws(()=>validatePackage("articles",{...pkg("Unsafe"),markdown:"<script>alert(1)</script>"}));assert.throws(()=>validatePackage("webinars",{...pkg("Event"),eventState:"SCHEDULED"}));assert.throws(()=>validatePackage("resources",{...pkg("Bad link"),externalUrl:"javascript:alert(1)"}))});
