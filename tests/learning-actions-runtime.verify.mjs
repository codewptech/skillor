import assert from "node:assert/strict";import {spawn} from "node:child_process";import {once} from "node:events";import {mkdtemp,writeFile,rm} from "node:fs/promises";import {tmpdir} from "node:os";import {join} from "node:path";import {createHash} from "node:crypto";import {PrismaClient} from "@prisma/client";
import {sampleVideo,sampleImage} from "./fixtures/reference-media.mjs";
import {importReferenceAttachment} from "../server/content/authoring-extras.mjs";
import {contentIds} from "../server/content/content-ids.mjs";import {createDraft,applyPublication} from "../server/content/publication.mjs";import {addModule,addLesson,publishLesson,publishModule} from "../server/content/curriculum.mjs";
const db=new PrismaClient(),origin="http://127.0.0.1:3000",root=await mkdtemp(join(tmpdir(),"skillor-private-media-")),sleep=ms=>new Promise(r=>setTimeout(r,ms));let proc,ended;
const pkg=(slug,more={})=>({title:slug,slug,summary:"Isolated synthetic proof",markdown:"## Educational explanation\n\nReference data.",...more});
async function publish(s,p){const draft=await createDraft(db,s,p,"REFERENCE");await applyPublication(db,s,draft.publicId,1,p,"REFERENCE","publish");return draft.publicId}
function client(){const cookies=new Map();return async(path,method="GET",body,requestOrigin=origin)=>{
 const headers={cookie:[...cookies].map(([k,v])=>k+"="+v).join("; ")};
 if(method==="POST"){headers.origin=requestOrigin;headers["content-type"]="application/json"}
 const response=await fetch(origin+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:"manual",signal:AbortSignal.timeout(20000)});
 for(const value of response.headers.getSetCookie()){const first=value.split(";")[0],index=first.indexOf("="),key=first.slice(0,index);if(/max-age=0/i.test(value))cookies.delete(key);else cookies.set(key,first.slice(index+1))}
 return response
}}
const action=(client,body,from)=>client("/api/v1/learning-action","POST",body,from),api=(client,path)=>client("/api/v1/reference-preview?"+new URLSearchParams({path}));
try{
 const course=await createDraft(db,"learn",pkg("action-course"),"REFERENCE"),mod=await addModule(db,course.publicId,"REFERENCE",{title:"Foundation",position:0}),ls=await addLesson(db,course.publicId,mod.id,"REFERENCE",{...pkg("action-lesson",{access:"AUTHENTICATED",markdown:"PRIVATE_ACTION_LESSON"}),position:0});
 await publishLesson(db,course.publicId,ls.publicId,"REFERENCE",1);await publishModule(db,course.publicId,mod.id,"REFERENCE");await applyPublication(db,"learn",course.publicId,1,pkg("action-course"),"REFERENCE","publish");
 const lesson=await db.lesson.findUnique({where:{publicId:ls.publicId}}),path="/learn/"+course.publicId+"/action-course/lessons/"+ls.publicId+"/action-lesson";
 const image=await importReferenceAttachment(db,root,"lesson",ls.publicId,lesson.revision,"Reference image","sample.png",sampleImage(),"IMAGE","A neutral sample image for protected-delivery testing");
 const video=await importReferenceAttachment(db,root,"lesson",ls.publicId,image.revision,"Reference video","sample.webm",sampleVideo(),"VIDEO","Silent one-second navy colour sample; no spoken content.");
 const questions=[];
 for(const [position,kind,choices,answer,tolerance] of [[0,"SINGLE",["A","B"],[1],0],[1,"MULTIPLE",["A","B","C"],[0,2],0],[2,"NUMERIC",[],25,.01]])questions.push(await db.practiceQuestion.create({data:{...contentIds(),lessonId:lesson.id,position,kind,prompt:"Question "+position,stimulus:"Shared case",choices,answer,tolerance,explanation:"PRIVATE_EXPLANATION_"+position}}));
 const startsAt=new Date(Date.now()-600000).toISOString(),endsAt=new Date(Date.now()+3600000).toISOString();
 const webinar=await publish("webinars",pkg("action-webinar",{eventState:"LIVE",startsAt,endsAt,timeZone:"Asia/Kolkata",meetingUrl:"https://example.invalid/protected-meeting"}));
 const publicRecording=await publish("webinars",pkg("public-recording",{eventState:"COMPLETED",recordingUrl:"https://example.invalid/open-recording"}));
 const protectedRecording=await publish("webinars",pkg("protected-recording",{eventState:"COMPLETED",access:"AUTHENTICATED",recordingUrl:"https://example.invalid/private-recording"}));
 const resource=await publish("resources",pkg("action-resource",{access:"AUTHENTICATED",externalUrl:"https://example.invalid/protected-resource"}));
 const resourceRow=await db.resource.findUnique({where:{publicId:resource}});
 const data=Buffer.from("column,value\nreference,42\n"),sha=createHash("sha256").update(data).digest("hex");
 await writeFile(join(root,sha),data,{mode:0o600});
 const asset=await db.mediaAsset.create({data:{id:contentIds().id,audience:"REFERENCE",storageKey:sha,sha256:sha,fileName:"reference.csv",mimeType:"text/csv",size:data.length}});
 const attachment=await db.mediaAttachment.create({data:{...contentIds(),assetId:asset.id,label:"Reference CSV",resourceId:resourceRow.id}});
 const reused=await db.mediaAttachment.create({data:{...contentIds(),assetId:asset.id,label:"Lesson CSV",lessonId:lesson.id}});
 const reviewed=await db.resource.create({data:{...contentIds(),...pkg("isolated-reviewed"),audience:"REVIEWED"}});
 await assert.rejects(db.mediaAttachment.create({data:{...contentIds(),assetId:asset.id,label:"Cross audience",resourceId:reviewed.id}}));
 await assert.rejects(db.mediaAttachment.create({data:{...contentIds(),assetId:asset.id,label:"Two parents",resourceId:resourceRow.id,lessonId:lesson.id}}));
 await assert.rejects(db.mediaAsset.delete({where:{id:asset.id}}));
 proc=spawn(process.execPath,["--import","./tests/fixtures/synthetic-oidc.mjs",".output/server/index.mjs"],{env:{...process.env,NUXT_AUTH0_CLIENT_ID:"synthetic-sde02",NUXT_CONTENT_SOURCE:"database",NUXT_CONTENT_AUDIENCE:"REFERENCE",NUXT_REFERENCE_MEDIA_ROOT:root},stdio:"inherit"});ended=once(proc,"exit");
 for(let i=0;i<120;i++){if(proc.exitCode!==null)throw Error("Server exited");if(await fetch(origin+"/api/v1/health").then(r=>r.ok,()=>false))break;if(i===119)throw Error("Server not ready");await sleep(500)}
 const guest=client(),student=client();
 assert.deepEqual(await (await guest("/api/v1/content-account")).json(),{available:true,reference:true,authenticated:false});
 assert.equal((await action(guest,{action:"practice",publicId:questions[0].publicId,answer:[1],authenticated:true})).status,401);
 assert.equal((await action(guest,{action:"register",publicId:webinar})).status,401);
 assert.equal((await guest("/api/v1/download/"+attachment.publicId)).status,401);
 const resourceView=await (await api(guest,"/resources/"+resource+"/action-resource")).json();assert.equal(resourceView.requiresSignIn,false);assert.match(resourceView.markdown,/Educational explanation/);assert.equal(resourceView.attachments[0].publicId,attachment.publicId);assert.equal(resourceView.attachments[0].asset.size,data.length);assert.ok(!JSON.stringify(resourceView).includes(sha));assert.ok(!JSON.stringify(resourceView).includes("protected-resource"));
 const directory=await (await api(guest,"/resources")).json();const card=directory.items.find(x=>x.to.includes(resource));assert.equal(card.files[0].fileName,"reference.csv");assert.equal(card.files[0].size,data.length);assert.ok(!JSON.stringify(card).includes(sha));
 const publicWebinarView=await (await api(guest,"/webinars/"+protectedRecording+"/protected-recording")).json();assert.equal(publicWebinarView.requiresSignIn,false);assert.match(publicWebinarView.markdown,/Educational explanation/);assert.ok(!JSON.stringify(publicWebinarView).includes("https://example.invalid"));assert.equal((await action(guest,{action:"recording",publicId:protectedRecording})).status,401);assert.equal((await (await action(guest,{action:"recording",publicId:publicRecording})).json()).url,"https://example.invalid/open-recording");
 const guestView=await (await api(guest,path)).json();assert.equal(guestView.requiresSignIn,true);assert.equal(guestView.markdown,undefined);assert.deepEqual(guestView.practice,[]);assert.ok(!JSON.stringify(guestView).includes("PRIVATE_EXPLANATION"));
 assert.equal((await guest("/api/v1/media/"+image.publicId)).status,404);assert.equal((await guest("/api/v1/media/"+video.publicId)).status,404);assert.equal((await guest("/api/v1/media/"+attachment.publicId)).status,404);
 const login=await student("/auth/login?"+new URLSearchParams({returnTo:path}));assert.equal(login.status,302);
 const challenge=new URL(login.headers.get("location")).searchParams.get("code_challenge");assert.ok(challenge);
 const callback=await student("/auth/callback?code="+encodeURIComponent(challenge));assert.equal(callback.status,302);assert.equal(callback.headers.get("location"),origin+path);
 assert.deepEqual(await (await student("/api/v1/content-account")).json(),{available:true,reference:true,authenticated:true});
 assert.equal((await (await action(student,{action:"recording",publicId:protectedRecording})).json()).url,"https://example.invalid/private-recording");
 const deliveredImage=await student("/api/v1/media/"+image.publicId);assert.equal(deliveredImage.status,200);assert.equal(deliveredImage.headers.get("content-type"),"image/png");assert.deepEqual(Buffer.from(await deliveredImage.arrayBuffer()),sampleImage());
 const deliveredVideo=await student("/api/v1/media/"+video.publicId);assert.equal(deliveredVideo.status,200);assert.equal(deliveredVideo.headers.get("content-type"),"video/webm");assert.deepEqual(Buffer.from(await deliveredVideo.arrayBuffer()),sampleVideo());
 const signed=await (await api(student,path)).json();assert.equal(signed.requiresSignIn,false);assert.equal(signed.markdown,"PRIVATE_ACTION_LESSON");assert.equal(signed.practice.length,3);assert.ok(!JSON.stringify(signed.practice).includes("PRIVATE_EXPLANATION"));assert.ok(signed.practice.every(q=>!Object.hasOwn(q,"answer")));
 assert.ok(signed.attachments.some(a=>a.presentation==="VIDEO"&&a.description));assert.ok(!JSON.stringify(signed).includes("storageKey"));
 assert.equal((await action(student,{action:"practice",publicId:questions[0].publicId,answer:[1]},"https://evil.invalid")).status,403);
 for(const [i,value] of [[0,[1]],[1,[2,0]],[2,25.005]]){const response=await action(student,{action:"practice",publicId:questions[i].publicId,answer:value});assert.equal(response.status,200);assert.deepEqual(await response.json(),{correct:true,explanation:"PRIVATE_EXPLANATION_"+i})}
 assert.equal((await (await action(student,{action:"practice",publicId:questions[0].publicId,answer:[0]})).json()).correct,false);
 assert.equal((await action(student,{action:"join",publicId:webinar})).status,403);
 const before=await (await api(student,"/webinars/"+webinar+"/action-webinar")).json();assert.deepEqual(before.actions.map(a=>a.action),["register"]);assert.equal(before.webinar.registered,false);
 for(let i=0;i<2;i++)assert.equal((await (await action(student,{action:"register",publicId:webinar})).json()).registered,true);
 const after=await (await api(student,"/webinars/"+webinar+"/action-webinar")).json();assert.deepEqual(after.actions.map(a=>a.action),["join"]);assert.equal(after.webinar.registered,true);
 const event=await db.webinar.findUnique({where:{publicId:webinar}});assert.equal(await db.webinarParticipant.count({where:{webinarId:event.id}}),1);
 assert.equal((await (await action(student,{action:"join",publicId:webinar})).json()).url,"https://example.invalid/protected-meeting");
 assert.equal((await action(guest,{action:"resource-open",publicId:resource})).status,401);
 assert.equal((await (await action(student,{action:"resource-open",publicId:resource})).json()).url,"https://example.invalid/protected-resource");
 for(const ref of [attachment,reused]){const file=await student("/api/v1/download/"+ref.publicId);assert.equal(file.status,200);assert.match(file.headers.get("content-disposition"),/^attachment/);assert.match(file.headers.get("cache-control"),/no-store/);assert.deepEqual(Buffer.from(await file.arrayBuffer()),data)}
 await writeFile(join(root,sha),Buffer.alloc(data.length,65));assert.equal((await student("/api/v1/download/"+attachment.publicId)).status,404);await writeFile(join(root,sha),data);
 await db.courseModule.update({where:{id:mod.id},data:{status:"ARCHIVED"}});assert.equal((await action(student,{action:"practice",publicId:questions[0].publicId,answer:[1]})).status,404);assert.equal((await student("/api/v1/download/"+reused.publicId)).status,404);assert.equal((await student("/api/v1/media/"+video.publicId)).status,404);
 await db.webinar.update({where:{id:event.id},data:{eventState:"CANCELLED"}});assert.equal((await action(student,{action:"join",publicId:webinar})).status,409);
 await db.resource.update({where:{id:resourceRow.id},data:{status:"ARCHIVED"}});assert.equal((await student("/api/v1/download/"+attachment.publicId)).status,404);
 const logout=await student("/auth/logout");assert.equal(logout.status,302);assert.equal((await action(student,{action:"practice",publicId:questions[0].publicId,answer:[1]})).status,401);
 console.log("Verified real SDK session/callback/return/logout with synthetic issuer, guest isolation, all three practice types, origin guard, idempotent registration, eligible meeting access, file reuse, checksum integrity, parent unpublication and cancellation");
}finally{if(proc){proc.kill("SIGTERM");await Promise.race([ended,sleep(5000)]);if(proc.exitCode===null&&proc.signalCode===null)proc.kill("SIGKILL")}await db.$disconnect();await rm(root,{recursive:true,force:true})}
