import test from "node:test";import assert from "node:assert/strict";import {PrismaClient} from "@prisma/client";import {createDraft,applyPublication} from "../server/content/publication.mjs";import {addModule,addLesson,publishLesson,publishModule} from "../server/content/curriculum.mjs";import {editReferenceLesson,editReferenceModule,reorderReferenceCurriculum} from "../server/content/curriculum-maintenance.mjs";import {databaseView} from "../server/content/database-view.mjs";
const pkg=slug=>({title:slug,slug,summary:"Synthetic maintenance",markdown:"# Test"});
test("reference curriculum updates and full reorder preserve identities, archive removes public visibility, last published lesson is protected",async()=>{
 const db=new PrismaClient();try{
 const course=await createDraft(db,"learn",pkg("maint-course"),"REFERENCE"),a=await addModule(db,course.publicId,"REFERENCE",{title:"A",position:0}),b=await addModule(db,course.publicId,"REFERENCE",{title:"B",position:1});
 const x=await addLesson(db,course.publicId,a.id,"REFERENCE",{...pkg("maint-one"),position:0}),y=await addLesson(db,course.publicId,a.id,"REFERENCE",{...pkg("maint-two"),position:1}),z=await addLesson(db,course.publicId,b.id,"REFERENCE",{...pkg("maint-three"),position:0});
 for(const q of [x,y,z])await publishLesson(db,course.publicId,q.publicId,"REFERENCE",1);
 for(const m of [a,b])await publishModule(db,course.publicId,m.id,"REFERENCE");
 await applyPublication(db,"learn",course.publicId,1,pkg("maint-course"),"REFERENCE","publish");
 await assert.rejects(reorderReferenceCurriculum(db,course.publicId,2,[a.id]),/every child/);
 assert.equal((await reorderReferenceCurriculum(db,course.publicId,2,[b.id,a.id])).courseRevision,3);
 assert.equal((await reorderReferenceCurriculum(db,course.publicId,3,[y.publicId,x.publicId],a.id)).courseRevision,4);
 const path="/learn/"+course.publicId+"/maint-course",view=()=>databaseView(db,path,"","",1,"","","REFERENCE",undefined);
 assert.deepEqual((await view()).modules.map(m=>m.title),["B","A"]);assert.deepEqual((await view()).modules[1].lessons.map(l=>l.publicId),[y.publicId,x.publicId]);
 const changed=await editReferenceLesson(db,course.publicId,4,x.publicId,3,{...pkg("maint-renamed"),notes:"New notes"});assert.equal(changed.revision,4);assert.equal(changed.courseRevision,5);
 assert.equal((await view()).modules[1].lessons[1].slug,"maint-renamed");
 await assert.rejects(editReferenceLesson(db,course.publicId,4,x.publicId,4,pkg("stale")),/Course revision conflict/);
 assert.equal((await editReferenceModule(db,course.publicId,5,b.id,null,"archive")).courseRevision,6);assert.equal((await view()).modules.length,1);
 assert.equal((await editReferenceLesson(db,course.publicId,6,y.publicId,3,null,"archive")).courseRevision,7);assert.equal((await view()).modules[0].lessons.length,1);
 await assert.rejects(editReferenceLesson(db,course.publicId,7,x.publicId,4,null,"archive"),/published course must retain/);
 assert.equal((await view()).modules[0].lessons[0].publicId,x.publicId)
 }finally{await db.$disconnect()}
});
