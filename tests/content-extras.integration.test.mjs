import test from "node:test";import assert from "node:assert/strict";import {mkdtemp,rm,readFile} from "node:fs/promises";import {tmpdir} from "node:os";import {join} from "node:path";import {PrismaClient} from "@prisma/client";import {createDraft} from "../server/content/publication.mjs";import {addModule,addLesson} from "../server/content/curriculum.mjs";import {validatePractice,saveReferencePractice,removeReferencePractice,validateReferenceFile,importReferenceAttachment,detachReferenceAttachment} from "../server/content/authoring-extras.mjs";
const pkg=slug=>({title:slug,slug,summary:"Synthetic authoring test",markdown:"# Test"});
test("practice authoring validates types, revisions and stable question identity",async()=>{
 const db=new PrismaClient();try{
 const course=await createDraft(db,"learn",pkg("authoring-course"),"REFERENCE"),mod=await addModule(db,course.publicId,"REFERENCE",{title:"Module",position:0}),lesson=await addLesson(db,course.publicId,mod.id,"REFERENCE",{...pkg("authoring-lesson"),position:0});
 const q={kind:"SINGLE",position:0,prompt:"Pick a choice",choices:["A","B"],answer:[0],explanation:"Reason"};
 assert.throws(()=>validatePractice({...q,answer:[0,1]}));assert.throws(()=>validatePractice({...q,choices:["A","A"]}));assert.throws(()=>validatePractice({...q,kind:"NUMERIC",answer:NaN}));
 const first=await saveReferencePractice(db,lesson.publicId,1,q);assert.equal(first.revision,2);
 await assert.rejects(saveReferencePractice(db,lesson.publicId,1,q),/conflict/);
 const second=await saveReferencePractice(db,lesson.publicId,2,{...q,answer:[1]});assert.equal(second.publicId,first.publicId);assert.equal(second.revision,3);
 assert.equal((await removeReferencePractice(db,lesson.publicId,3,first.publicId)).revision,4);assert.equal(await db.practiceQuestion.count({where:{publicId:first.publicId}}),0);
 }finally{await db.$disconnect()}
});
test("private content-addressed file authoring reuses immutable bytes and prevents unsafe files or stale edits",async()=>{
 const db=new PrismaClient(),root=await mkdtemp(join(tmpdir(),"skillor-operator-media-"));try{
 const a=await createDraft(db,"articles",pkg("file-article"),"REFERENCE"),b=await createDraft(db,"resources",pkg("file-resource"),"REFERENCE");
 const bytes=Buffer.from("label,value\nsample,10\n"),meta=validateReferenceFile("sample.csv",bytes);
 assert.throws(()=>validateReferenceFile("../evil.csv",bytes));assert.throws(()=>validateReferenceFile("fake.pdf",bytes));assert.throws(()=>validateReferenceFile("file.svg",bytes));
 const first=await importReferenceAttachment(db,root,"articles",a.publicId,1,"Sample","sample.csv",bytes);
 const second=await importReferenceAttachment(db,root,"resources",b.publicId,1,"Sample","sample.csv",bytes);
 assert.notEqual(first.publicId,second.publicId);assert.equal(await db.mediaAsset.count({where:{sha256:meta.sha256,audience:"REFERENCE"}}),1);assert.deepEqual(await readFile(join(root,meta.sha256)),bytes);
 await assert.rejects(importReferenceAttachment(db,root,"articles",a.publicId,1,"Changed","sample.csv",bytes),/conflict/);
 assert.equal((await detachReferenceAttachment(db,"articles",a.publicId,2,first.publicId)).revision,3);assert.equal(await db.mediaAttachment.count({where:{publicId:second.publicId}}),1);
 }finally{await db.$disconnect();await rm(root,{recursive:true,force:true})}
});
