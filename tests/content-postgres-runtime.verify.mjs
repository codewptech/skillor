import assert from "node:assert/strict";import {spawn} from "node:child_process";import {once} from "node:events";import {PrismaClient} from "@prisma/client";import {chromium} from "playwright";import {createDraft,applyPublication} from "../server/content/publication.mjs";import {addModule,addLesson,publishLesson,publishModule} from "../server/content/curriculum.mjs";
const db=new PrismaClient(),origin="http://127.0.0.1:3000",sleep=ms=>new Promise(r=>setTimeout(r,ms)),prefix="Database runtime proof";
const pkg=(title,extra={})=>({title,slug:title.toLowerCase().replaceAll(" ","-"),summary:"Synthetic content for integration testing.",markdown:"## Markdown heading\n\nA **bold** explanation.\n\nInline $x^2$ and display:\n\n$\\frac{a}{b}$\n\n- First\n- Second\n\n| A | B |\n|---|---|\n| 1 | 2 |",categories:["Runtime verification"],...extra});
async function publish(section,input,audience="REFERENCE"){const record=await createDraft(db,section,input,audience);await applyPublication(db,section,record.publicId,record.revision,input,audience,"publish");return {publicId:record.publicId,to:"/"+section+"/"+record.publicId+"/"+input.slug,revision:2}}
let proc,ended,browser;
const get=async(path,status=200)=>{const r=await fetch(origin+path,{redirect:"manual",signal:AbortSignal.timeout(20000)});assert.equal(r.status,status,path);return r};
const api=async(path,other={})=>(await get("/api/v1/reference-preview?"+new URLSearchParams({path,...other}))).json();
try{
 const article=await publish("articles",pkg(prefix+" article"));
 const privateArticle=await publish("articles",pkg(prefix+" protected",{markdown:"PROTECTED_RUNTIME_SENTINEL",access:"AUTHENTICATED"}));
 const reviewed=await publish("articles",pkg(prefix+" reviewed"),"REVIEWED");
 const draft=await createDraft(db,"articles",pkg(prefix+" draft"),"REFERENCE");
 const careers=await publish("careers",pkg(prefix+" career")),projects=await publish("projects",pkg(prefix+" project")),resources=await publish("resources",pkg(prefix+" resource",{externalUrl:"https://example.invalid/private-resource"}));
 const webinar=await publish("webinars",pkg(prefix+" webinar",{eventState:"SCHEDULED",startsAt:"2035-01-01T10:00:00Z",endsAt:"2035-01-01T11:00:00Z",timeZone:"Asia/Kolkata",meetingUrl:"https://example.invalid/private-meeting"}));
 const courseInput=pkg(prefix+" course"),course=await createDraft(db,"learn",courseInput,"REFERENCE");
 const module=await addModule(db,course.publicId,"REFERENCE",{title:"Module",position:0});
 const openInput=pkg(prefix+" open lesson"),lesson=await addLesson(db,course.publicId,module.id,"REFERENCE",{...openInput,position:0});
 const lockedInput=pkg(prefix+" protected lesson",{access:"AUTHENTICATED",markdown:"PRIVATE_LESSON_BODY"});
 const locked=await addLesson(db,course.publicId,module.id,"REFERENCE",{...lockedInput,position:1,notes:"PRIVATE_LESSON_NOTES"});
 const hidden=await addLesson(db,course.publicId,module.id,"REFERENCE",{...pkg(prefix+" draft lesson"),position:2});
 await publishLesson(db,course.publicId,lesson.publicId,"REFERENCE",1);await publishLesson(db,course.publicId,locked.publicId,"REFERENCE",1);await publishModule(db,course.publicId,module.id,"REFERENCE");await applyPublication(db,"learn",course.publicId,1,courseInput,"REFERENCE","publish");
 const coursePath="/learn/"+course.publicId+"/"+courseInput.slug,lessonPath=coursePath+"/lessons/"+lesson.publicId+"/"+openInput.slug,lockedPath=coursePath+"/lessons/"+locked.publicId+"/"+lockedInput.slug;
 proc=spawn(process.execPath,[".output/server/index.mjs"],{env:{...process.env,NUXT_CONTENT_SOURCE:"database",NUXT_CONTENT_AUDIENCE:"REFERENCE"},stdio:"inherit"});ended=once(proc,"exit");
 for(let i=0;i<120;i++){if(proc.exitCode!==null)throw Error("Server exited");if(await fetch(origin+"/api/v1/health").then(r=>r.ok,()=>false))break;if(i===119)throw Error("Server not ready");await sleep(500)}
 const home=await api("/");assert.equal(home.kind,"home");assert.ok(home.sections.every(s=>s.items.length>0));assert.ok(!JSON.stringify(home).includes("private-meeting"));assert.ok(!JSON.stringify(home).includes("reviewed"));const event=home.sections.find(s=>s.section==="webinars").items.find(x=>x.to===webinar.to);assert.equal(event.webinar.timeZone,"Asia/Kolkata");assert.equal(event.webinar.startsAt,"2035-01-01T10:00:00.000Z");assert.equal(event.webinar.eventState,"SCHEDULED");assert.equal((await api("/webinars",{q:prefix})).items[0].webinar.timeZone,"Asia/Kolkata");
 const search=await api("/search",{q:prefix,type:"lesson"});assert.equal(search.total,2);assert.ok(search.items.every(x=>x.kind==="lesson"));assert.ok(!JSON.stringify(search).includes("draft lesson"));
 const scoped=await api("/articles",{q:prefix,category:"Runtime verification"});assert.equal(scoped.total,2);assert.ok(!JSON.stringify(scoped).includes("reviewed"));
 const privateView=await api(privateArticle.to,{authenticated:"true"});assert.equal(privateView.requiresSignIn,true);assert.equal(privateView.markdown,undefined);
 const lessonView=await api(lockedPath,{authenticated:"true"});assert.equal(lessonView.requiresSignIn,true);assert.equal(lessonView.markdown,undefined);assert.equal(lessonView.notesMarkdown,undefined);
 assert.equal((await api(coursePath)).modules[0].lessons.length,2);
 for(const path of [reviewed.to,"/articles/"+draft.publicId+"/draft",coursePath+"/lessons/"+hidden.publicId+"/draft-lesson"]){await get("/api/v1/reference-preview?"+new URLSearchParams({path}),404)}
 const articleView=await api(article.to);assert.match(articleView.markdown,/bold/);assert.ok(!(await get(article.to)).headers.get("cache-control")?.includes("public"));
 for(const path of [careers.to,projects.to,resources.to,webinar.to,coursePath,lessonPath])assert.equal((await get(path)).status,200);
 assert.ok(!JSON.stringify(await api(webinar.to)).includes("private-meeting"));assert.ok(!JSON.stringify(await api(resources.to)).includes("private-resource"));
 browser=await chromium.launch();const ctx=await browser.newContext(),page=await ctx.newPage();
 await page.goto(origin+article.to);await page.locator(".educational-markdown strong").waitFor();assert.equal(await page.locator(".educational-markdown strong").first().innerText(),"bold");assert.equal(await page.locator("h1").count(),1);assert.equal(await page.locator(".educational-markdown table").count(),1);await page.locator(".educational-markdown .katex").first().waitFor();assert.equal(await page.locator(".educational-markdown .katex").count(),2);assert.ok(await page.locator(".educational-markdown math").count()>=2);
 await page.goto(origin+lockedPath);await page.getByRole("link",{name:"Sign in or create an account"}).waitFor();assert.ok(!(await page.content()).includes("PRIVATE_LESSON_BODY"));await ctx.close();
 const updated=pkg(prefix+" article updated");await applyPublication(db,"articles",article.publicId,2,updated,"REFERENCE","publish");
 const stale=await get(article.to,301);assert.ok(stale.headers.get("location").endsWith(updated.slug));assert.equal((await api("/search",{q:"article updated"})).total,1);
 await applyPublication(db,"articles",article.publicId,3,null,"REFERENCE","archive");assert.equal((await api("/search",{q:"article updated"})).total,0);
 console.log("Actual database-backed SSR/HTTP, six domains, Markdown, curriculum, safe guest access, publication update/archive and no-redeploy discovery verified");
}finally{if(browser)await browser.close();if(proc){proc.kill("SIGTERM");await Promise.race([ended,sleep(5000)]);if(proc.exitCode===null&&proc.signalCode===null)proc.kill("SIGKILL")}await db.$disconnect()}
