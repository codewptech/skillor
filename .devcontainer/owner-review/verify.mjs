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
    if(state?.revision===process.env.GITHUB_SHA&&state.slots.length===7&&state.slots.every(s=>s.state==="ready-local"))break;
    await sleep(2500);
  }
  assert.equal(state?.revision,process.env.GITHUB_SHA);
  assert.equal(state?.slots?.length,7);
  const get=async(port,path)=>fetch("http://127.0.0.1:"+port+path,{signal:AbortSignal.timeout(5000),redirect:"manual"});
  for(const [id,port] of Object.entries(ports)){
    const s=state.slots.find(x=>x.id===id),profile=manifest.profiles.find(x=>x.id===id);
    const revision=id==="combined"?process.env.GITHUB_SHA:profile.revision,source=id==="combined"?manifest.applicationBase:profile.implementation;
    assert.equal(s?.state,"ready-local");assert.equal(s.servingRevision,revision);assert.equal(s.servingImplementation,source);
    const home=await get(port,"/");assert.equal(home.status,200);assert.match(home.headers.get("x-robots-tag")||"",/noindex/);
    const html=await home.text();assert.ok(html.includes('data-review-profile="'+id+'"'));assert.ok(html.includes('data-review-revision="'+revision+'"'));assert.ok(html.includes('data-review-source="'+source+'"'));
    assert.ok((await get(port,"/api/v1/health")).ok);
    console.log(id+": exact revision, implementation, homepage and health verified");
  }
  for(const path of ["/learn","/articles","/careers","/projects","/webinars","/resources","/search?q=business","/search?type=projects","/articles/00000000-0000-4000-8000-000000000003/working-capital"]){
    const r=await get(3000,path);assert.equal(r.status,200,path);await r.text();
  }
  const empty=await get(3000,"/articles?q=no-such-result");assert.match(await empty.text(),/No matching content/);
  const hidden=await get(3000,"/articles/00000000-0000-4000-8000-000000000090/unpublished-reference");assert.equal(hidden.status,404);
  browser=await chromium.launch({headless:true});
  for(const width of [320,1280]){
    const page=await browser.newPage({viewport:{width,height:800}}),errors=[];
    page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    await page.goto("http://127.0.0.1:3000/");
    await page.getByRole("heading",{name:"Understand business. Build practical skills."}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),"Skip to main content");
    if(width===320){await page.getByRole("button",{name:"Menu",exact:true}).click();await page.getByRole("button",{name:"More learning links"}).click();await page.keyboard.press("Escape");await page.keyboard.press("Escape")}
    const axe=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
    assert.deepEqual(axe.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[]);
    await page.getByRole("link",{name:"Explore learning"}).click();
    await page.getByRole("heading",{name:"Learn",exact:true}).waitFor();
    await page.getByRole("link",{name:"Business foundations",exact:true}).click();
    await page.getByRole("heading",{name:"Business foundations",exact:true}).waitFor();
    await page.getByRole("link",{name:"Practical application"}).click();
    assert.equal(new URL(page.url()).hash,"#apply");
    assert.deepEqual(errors,[]);
    await page.close();
  }
  await browser.close();browser=undefined;
}finally{
  if(browser)await browser.close();
  p.kill("SIGTERM");
  const closed=await Promise.race([exited.then(()=>true),sleep(12000).then(()=>false)]);
  if(!closed){p.kill("SIGKILL");throw Error("Shutdown timed out")}
}
for(const port of Object.values(ports))await assert.rejects(fetch("http://127.0.0.1:"+port+"/api/v1/health",{signal:AbortSignal.timeout(2000)}));
console.log("All seven runtimes shut down; private Codespaces forwarding requires live verification.");
