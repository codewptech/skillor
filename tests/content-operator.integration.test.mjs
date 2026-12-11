import test from "node:test";import assert from "node:assert/strict";import {execFileSync} from "node:child_process";import {mkdtemp,writeFile,rm} from "node:fs/promises";import {join} from "node:path";import {tmpdir} from "node:os";import {PrismaClient} from "@prisma/client";
test("local reference operator validates exact plan, rejects changed input and applies explicit draft/publish/archive",async()=>{
 const folder=await mkdtemp(join(tmpdir(),"skillor-author-")),file=join(folder,"article.md"),db=new PrismaClient();
 const run=(mode,args,env=process.env)=>JSON.parse(execFileSync(process.execPath,["scripts/content/operator.mjs",mode,...args],{env,encoding:"utf8",stdio:["ignore","pipe","pipe"]}));
 const args=["--action","draft","--section","articles","--title","CLI candidate","--slug","cli-candidate","--summary","Synthetic operator test","--file",file,"--category","Operator test"];
 try{
  await writeFile(file,"## Reference\n\nThis is a **test**.");
  const dry=run("plan",args,{...process.env,DATABASE_URL:"",DIRECT_URL:""});
  assert.match(dry.confirmation,/^[0-9a-f]{64}$/);
  await writeFile(file,"Changed after plan");
  assert.throws(()=>run("apply",[...args,"--confirm",dry.confirmation]));
  await writeFile(file,"## Reference\n\nThis is a **test**.");
  assert.throws(()=>run("apply",[...args,"--confirm",dry.confirmation],{...process.env,DATABASE_URL:"postgresql://x:x@external.invalid/skillor_test"}));
  const draft=run("apply",[...args,"--confirm",dry.confirmation]);assert.equal(draft.status,"DRAFT");
  const publish=[...args];publish[publish.indexOf("draft")]="publish";publish.push("--publicId",draft.publicId,"--revision","1");
  const pub=run("apply",[...publish,"--confirm",run("plan",publish).confirmation]);assert.equal(pub.status,"PUBLISHED");
  const row=await db.article.findUnique({where:{publicId:draft.publicId}});assert.equal(row.audience,"REFERENCE");assert.equal(row.markdown,"## Reference\n\nThis is a **test**.");
  const archive=["--action","archive","--section","articles","--publicId",draft.publicId,"--revision","2"];
  assert.equal(run("apply",[...archive,"--confirm",run("plan",archive).confirmation]).status,"ARCHIVED");
 }finally{await db.$disconnect();await rm(folder,{recursive:true,force:true})}
});
