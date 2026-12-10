import {spawn} from "node:child_process";
import {once} from "node:events";
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {homedir} from "node:os";
import assert from "node:assert/strict";
import {ports} from "./policy.mjs";
import {chromium} from "playwright";
import AxeBuilder from "@axe-core/playwright";
assert.equal(process.env.GITHUB_ACTIONS,"true");
assert.match(process.env.GITHUB_SHA||"",/^[a-f0-9]{40}$/);
const file=join(homedir(),".cache/skillor-owner-preview/status.json");
const p=spawn(process.execPath,[".devcontainer/owner-review/supervisor.mjs","--ci"],{env:process.env,stdio:"inherit"});
const exited=once(p,"exit");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const read=async()=>readFile(file,"utf8").then(JSON.parse,()=>null);
const manifest=JSON.parse(await readFile(new URL("./manifest.json",import.meta.url),"utf8"));
let browser;
try{
  let state;const end=Date.now()+19*60*1000;
  while(Date.now()<end){
    if(p.exitCode!==null||p.signalCode!==null)throw Error("Supervisor terminated");
    state=await read();
    if(state?.syncError||state?.slots?.some(s=>s.state==="failed"))throw Error(JSON.stringify(state));
    if(state?.revision===process.env.GITHUB_SHA&&state.slots.length===7&&state.slots.every(s=>s.id==="combined"?s.state==="ready-local":s.state==="sleeping"&&s.runtimePid===null))break;
    await sleep(2500);
  }
  assert.equal(state?.revision,process.env.GITHUB_SHA);
  assert.equal(state?.slots?.length,7);
  const get=async(port,path)=>fetch("http://127.0.0.1:"+port+path,{signal:AbortSignal.timeout(5000),redirect:"manual"});
  assert.ok(state.slots.filter(s=>s.id!=="combined").every(s=>s.state==="sleeping"&&s.runtimePid===null&&s.starts===0));
  for(const [id,port] of Object.entries(ports)){
    const s=state.slots.find(x=>x.id===id),profile=manifest.profiles.find(x=>x.id===id);
    const revision=id==="combined"?process.env.GITHUB_SHA:profile.revision,source=id==="combined"?manifest.applicationBase:profile.implementation;
    assert.equal(s?.state,id==="combined"?"ready-local":"sleeping");
    const [home,concurrent]=await Promise.all([get(port,"/"),get(port,"/articles")]);assert.equal(concurrent.status,200);await concurrent.text();assert.equal(home.status,200);assert.match(home.headers.get("x-robots-tag")||"",/noindex/);
    const html=await home.text();assert.ok(html.includes('data-review-profile="'+id+'"'));assert.ok(html.includes('data-review-revision="'+revision+'"'));assert.ok(html.includes('data-review-source="'+source+'"'));
    assert.ok((await get(port,"/api/v1/health")).ok);
    console.log(id+": exact revision, implementation, homepage and health verified");
  }
  const waitFor=async predicate=>{const deadline=Date.now()+20000;while(Date.now()<deadline){const x=await read();if(predicate(x))return x;await sleep(250)}throw Error("Lifecycle state timeout")};
  const slept=await waitFor(x=>x?.slots?.filter(s=>s.id!=="combined").every(s=>s.state==="sleeping"&&s.runtimePid===null&&s.starts===1));
  assert.equal(slept.slots.find(s=>s.id==="combined").state,"ready-local");
  for(const port of Object.values(ports).filter(n=>n!==3000))await assert.rejects(get(port+200,"/"));
  assert.equal((await get(3005,"/")).status,200);
  await waitFor(x=>x?.slots?.some(s=>s.id==="pr-24"&&s.starts===2&&s.runtimePid));
  await waitFor(x=>x?.slots?.some(s=>s.id==="pr-24"&&s.starts===2&&s.state==="sleeping"&&s.runtimePid===null));
  console.log("Cold requests, coalesced startup, idle shutdown and re-wake verified");
  for(const path of ["/learn","/articles","/careers","/projects","/webinars","/resources","/search?q=business","/search?type=projects","/search?type=lesson","/guidance","/about","/contact","/privacy","/terms","/learn/00000000-0000-4000-8000-000000000001/business-foundations/lessons/00000000-0000-4000-8000-000000000101/creating-value","/articles/00000000-0000-4000-8000-000000000003/working-capital"]){
    const r=await get(3000,path);assert.equal(r.status,200,path);await r.text();
  }
  const empty=await get(3000,"/articles?q=no-such-result");assert.match(await empty.text(),/No matching content/);
  const hidden=await get(3000,"/articles/00000000-0000-4000-8000-000000000090/unpublished-reference");assert.equal(hidden.status,404);
  browser=await chromium.launch({headless:true});
  for(const width of [320,1280]){
    const context=await browser.newContext({viewport:{width,height:800}}),page=await context.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    await page.goto("http://127.0.0.1:3000/");
    await page.getByRole("heading",{name:"Understand business. Build practical skills."}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),"Skip to main content");
    if(width===320){await page.getByRole("button",{name:"Menu",exact:true}).click();await page.getByRole("button",{name:"More learning links"}).click();await page.keyboard.press("Escape");await page.keyboard.press("Escape")}
    const axe=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
    assert.deepEqual(axe.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[]);
    await page.getByRole("link",{name:"Explore learning",exact:true}).click();
    await page.waitForURL("http://127.0.0.1:3000/learn");
    await page.locator(".directory-panel .content-card").first().waitFor();
    await page.locator(".directory-panel").getByRole("link",{name:"Business foundations",exact:true}).click();
    await page.getByRole("heading",{name:"Business foundations",exact:true}).waitFor();
    await page.getByRole("link",{name:"Start learning",exact:true}).click();
    await page.getByRole("heading",{name:"Creating value",exact:true}).waitFor();
    await page.getByRole("button",{name:"Notes",exact:true}).click();
    await page.getByRole("heading",{name:"Notes",exact:true}).waitFor();
    await page.goto("http://127.0.0.1:3000/articles/00000000-0000-4000-8000-000000000003/working-capital");
    await page.getByRole("link",{name:"Practical application",exact:true}).click();
    assert.equal(new URL(page.url()).hash,"#apply");
    assert.deepEqual(errors,[]);
    await context.close();
  }
  await browser.close();browser=undefined;
}finally{
  if(browser)await browser.close();
  p.kill("SIGTERM");
  const closed=await Promise.race([exited.then(()=>true),sleep(12000).then(()=>false)]);
  if(!closed){p.kill("SIGKILL");throw Error("Shutdown timed out")}
}
for(const port of Object.values(ports))await assert.rejects(fetch("http://127.0.0.1:"+port+"/api/v1/health",{signal:AbortSignal.timeout(2000)}));
for(const port of Object.values(ports).filter(n=>n!==3000))await assert.rejects(fetch("http://127.0.0.1:"+(port+200)+"/api/v1/health",{signal:AbortSignal.timeout(2000)}));
console.log("All seven runtimes shut down; private Codespaces forwarding requires live verification.");
