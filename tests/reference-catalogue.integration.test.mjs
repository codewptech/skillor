import test from "node:test";import assert from "node:assert/strict";import {mkdtemp,rm,readFile} from "node:fs/promises";import {tmpdir} from "node:os";import {join} from "node:path";import {PrismaClient} from "@prisma/client";import {seedReference,referencePlan} from "../scripts/content/seed-reference.mjs";import {referenceTag} from "../scripts/content/reference-catalogue.mjs";import {databaseView} from "../server/content/database-view.mjs";
test("substantial reference catalogue publishes through actual services, never reviewed audience",async()=>{
 const db=new PrismaClient(),root=await mkdtemp(join(tmpdir(),"skillor-reference-catalogue-"));try{
 const plan=referencePlan();assert.equal(plan.lessons,8);assert.equal(plan.modules,4);
 const seeded=await seedReference(db,root);assert.equal(Object.keys(seeded.records).length,17);await assert.rejects(seedReference(db,root),/already installed/);
 const home=await databaseView(db,"/","","",1,"","","REFERENCE",undefined);assert.ok(home.sections.every(s=>s.items.length<=3));assert.ok(home.sections.find(s=>s.section==="webinars").items.every(x=>x.webinar?.eventState==="SCHEDULED"));
 for(const [section,model] of Object.entries({learn:"course",articles:"article",careers:"careerGuide",projects:"project",webinars:"webinar",resources:"resource"})){
  assert.equal(await db[model].count({where:{audience:"REFERENCE",status:"PUBLISHED",tags:{has:referenceTag}}}),plan.sections[section]);assert.equal(await db[model].count({where:{audience:"REVIEWED",tags:{has:referenceTag}}}),0)
 }
 const course="/learn/"+seeded.records["reference-business-foundations"]+"/reference-business-foundations",view=await databaseView(db,course,"","",1,"","","REFERENCE",undefined);assert.equal(view.modules.length,2);assert.equal(view.modules.flatMap(m=>m.lessons).length,4);
 const locked=view.modules[0].lessons[1].to;const guest=await databaseView(db,locked,"","",1,"","","REFERENCE",undefined);assert.equal(guest.requiresSignIn,true);assert.equal(guest.markdown,undefined);assert.equal(guest.practiceAvailable,true);
 const signed=await databaseView(db,locked,"","",1,"","","REFERENCE","synthetic|catalogue");assert.match(signed.markdown,/Contribution/);assert.equal(signed.practice.length,1);assert.equal(signed.practice[0].answer,undefined);assert.equal(signed.attachments[0].presentation,"IMAGE");assert.ok(signed.attachments[0].description);assert.deepEqual(guest.attachments,[]);
 const resource=await db.resource.findUnique({where:{publicId:seeded.records["reference-retail-worksheet"]},include:{attachments:{include:{asset:true}}}});assert.equal(resource.attachments.length,1);const asset=resource.attachments[0].asset;assert.match((await readFile(join(root,asset.storageKey),"utf8")),/Notebook/);
 const listing=await databaseView(db,"/resources","retail worksheet","",1,"","","REFERENCE",undefined);assert.ok(listing.items.some(x=>x.to.includes(resource.publicId)&&x.files?.[0].mimeType==="text/csv"));assert.ok(!JSON.stringify(listing).includes(asset.storageKey));
 console.log("Reference catalogue: 17 domain records, 4 modules, 8 lessons, protected practice and 3 real private files verified");
 }finally{await db.$disconnect();await rm(root,{recursive:true,force:true})}
});
