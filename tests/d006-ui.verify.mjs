import {spawn} from "node:child_process";import {once} from "node:events";import {mkdir} from "node:fs/promises";import assert from "node:assert/strict";import {chromium} from "playwright";import AxeBuilder from "@axe-core/playwright";
const origin="http://127.0.0.1:3000",id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0"),course="/learn/"+id(1)+"/business-foundations",lesson=course+"/lessons/"+id(101)+"/creating-value",protectedLesson=course+"/lessons/"+id(103)+"/evaluating-trade-offs";
const article="/articles/"+id(3)+"/working-capital",career="/careers/"+id(5)+"/business-analyst",project="/projects/"+id(7)+"/retail-margin",webinar="/webinars/"+id(9)+"/business-decisions",resource="/resources/"+id(10)+"/analysis-checklist";
const proc=spawn(process.execPath,[".output/server/index.mjs"],{env:process.env,stdio:"inherit"}),ended=once(proc,"exit"),sleep=ms=>new Promise(r=>setTimeout(r,ms));let browser;
try{
 for(let i=0;i<120;i++){if(proc.exitCode!==null)throw Error("Server exited");if(await fetch(origin+"/api/v1/health").then(r=>r.ok,()=>false))break;if(i===119)throw Error("Server not ready");await sleep(500)}
 browser=await chromium.launch({headless:true});await mkdir("/tmp/skillor-d006",{recursive:true});
 const pages=["/","/learn",course,lesson,"/articles",article,"/careers",career,"/projects",project,"/webinars",webinar,"/resources",resource,"/guidance","/about","/contact","/privacy","/terms","/search"];
 for(const width of [320,375,480,768,1024,1280,1536]){
  const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
  for(const path of pages){const r=await page.goto(origin+path);assert.equal(r.status(),200,path);await page.locator("h1").waitFor();assert.equal(await page.locator("h1").count(),1);await page.evaluate(()=>document.fonts.ready);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+" overflow "+path);
   if(["/","/search",article,course,lesson].includes(path)){
    const v=(await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]).analyze()).violations;assert.deepEqual(v.map(x=>({id:x.id,targets:x.nodes.map(n=>n.target)})),[],width+" "+path);
    if(width===375||width===1536)await page.screenshot({path:"/tmp/skillor-d006/"+width+"-"+(path==="/"?"home":path===article?"article":path===course?"course":path===lesson?"classroom":"search")+".png",fullPage:true});
   }
  }
  await page.goto(origin+"/");
  assert.deepEqual(await page.locator("[data-home-section]").evaluateAll(els=>els.map(el=>el.getAttribute("data-home-section"))),["learn","webinars","articles","careers","projects","resources"]);
  assert.equal(await page.locator(".explore-grid > li").count(),6);
  assert.equal(await page.locator(".guidance-band a").getAttribute("href"),"/guidance");
  assert.equal(await page.locator('[data-home-section="webinars"] .content-card').count(),0);
  assert.equal(await page.locator(".explore-grid").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),width>=1024?3:width>=768?2:1);
  assert.equal(await page.locator(".hero-layout").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),width>=768?2:1);
  await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),"Skip to main content");
  assert.ok(await page.evaluate(()=>document.querySelector(".skip-link").getBoundingClientRect().bottom<=document.querySelector(".site-header").getBoundingClientRect().top));
  await page.keyboard.press("Shift+Tab");await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),"Skip to main content");
  await page.keyboard.press("Enter");assert.equal(await page.evaluate(()=>document.activeElement?.tagName),"MAIN");
  assert.equal(await page.locator(".skip-link").evaluate(el=>getComputedStyle(el).clipPath),"inset(50%)");
  await page.goto(origin+"/");
  if(width<1024){await page.getByRole("button",{name:"Search Skillor",exact:true}).click();await page.locator(".mobile-search-panel input").focus();await page.keyboard.press("Escape");assert.equal(await page.getByRole("button",{name:"Search Skillor",exact:true}).getAttribute("aria-expanded"),"false");await page.getByRole("button",{name:"Menu",exact:true}).click();await page.getByRole("button",{name:"Learn",exact:true}).click();await page.keyboard.press("Escape");assert.equal(await page.getByRole("button",{name:"Learn",exact:true}).getAttribute("aria-expanded"),"false");await page.keyboard.press("Escape");assert.equal(await page.getByRole("button",{name:"Menu",exact:true}).getAttribute("aria-expanded"),"false")}
  // Verify both search variants and the single Learn disclosure.
  if(width<1024)await page.getByRole("button",{name:"Search Skillor",exact:true}).click();
  const search=page.locator(width<1024?".mobile-search-panel .header-search":".desktop-search");
  const searchInput=search.locator("input"),submit=search.getByRole("button",{name:"Search",exact:true});
  await searchInput.click();assert.equal(await searchInput.evaluate(el=>getComputedStyle(el).outlineStyle),"none");assert.equal(await search.evaluate(el=>getComputedStyle(el).outlineStyle),"solid");
  await submit.hover();assert.equal(await submit.evaluate(el=>getComputedStyle(el).backgroundColor),"rgba(0, 0, 0, 0)");
  if(width<1024){await page.keyboard.press("Escape");await page.getByRole("button",{name:"Menu",exact:true}).click()}
  const learn=page.getByRole("navigation",{name:"Primary"}).getByRole("button",{name:"Learn",exact:true});await learn.click();assert.equal(await learn.getAttribute("aria-expanded"),"true");await page.getByRole("link",{name:"Course catalogue",exact:true}).waitFor();
  await page.keyboard.press("Escape");assert.equal(await learn.getAttribute("aria-expanded"),"false");assert.ok(await learn.evaluate(el=>document.activeElement===el));
  if(width<1024)await page.keyboard.press("Escape");
  for(const selector of [".explore-link",".home-item-grid .content-card h3 a",".home-section .text-action",".hero-copy .button",".footer-lower a"]){const link=page.locator(selector).first();await link.hover();assert.equal(await link.evaluate(el=>getComputedStyle(el).textDecorationLine),"none",selector)}
  await page.goto(origin+"/articles");const scoped=page.locator(".search-field input");await scoped.click();assert.equal(await scoped.evaluate(el=>getComputedStyle(el).outlineStyle),"none");assert.equal(await page.locator(".search-field").evaluate(el=>getComputedStyle(el).outlineStyle),"solid");
  await page.goto(origin+"/");
  await page.getByRole("link",{name:"Explore learning",exact:true}).click();await page.waitForURL(origin+"/learn");await page.locator(".directory-panel .content-card").first().waitFor();
  await page.locator(".directory-panel").getByRole("link",{name:"Business foundations",exact:true}).click();await page.waitForURL(origin+course);await page.getByRole("link",{name:"Start learning",exact:true}).click();await page.waitForURL(origin+lesson);await page.getByRole("heading",{name:"Creating value",exact:true}).waitFor();await page.getByRole("button",{name:"Notes",exact:true}).click();await page.getByRole("heading",{name:"Notes",exact:true}).waitFor();
  await page.goto(origin+lesson);await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),"Skip to main content");assert.ok(await page.evaluate(()=>document.querySelector(".skip-link").getBoundingClientRect().bottom<=document.querySelector(".classroom-top").getBoundingClientRect().top));await page.keyboard.press("Enter");assert.equal(await page.evaluate(()=>document.activeElement?.tagName),"MAIN");
  await page.goto(origin+protectedLesson);await page.getByRole("heading",{name:"Please sign in to continue",exact:true}).waitFor();assert.equal(await page.locator(".lesson-prose").count(),0);
  await page.goto(origin+"/search?type=projects");await page.waitForFunction(()=>document.querySelectorAll(".content-list .content-card").length===2);await page.getByRole("link",{name:"Reset search",exact:true}).click();await page.waitForURL(origin+"/search");await page.waitForFunction(()=>document.querySelectorAll(".content-list .content-card").length===6);await page.getByRole("link",{name:"Next page",exact:true}).click();await page.waitForURL(origin+"/search?page=2");await page.waitForFunction(()=>document.querySelectorAll(".content-list .content-card").length===6);
  await page.goto(origin+"/search?type=lesson");assert.equal(await page.locator(".content-list .content-card").count(),6);
  await page.goto(origin+"/articles?q=no-such-result");await page.getByText("No matching content.",{exact:true}).waitFor();
  assert.deepEqual(errors,[]);await context.close();console.log("All 20 page types, accessibility and interactions verified at",width);
 }
 const hidden=await fetch(origin+"/articles/"+id(90)+"/unpublished-reference");assert.equal(hidden.status,404);
 const stale=await fetch(origin+"/articles/"+id(3)+"/old-slug",{redirect:"manual"});assert.equal(stale.status,301);
 const unauthorized=await fetch(origin+"/api/v1/reference-preview?path="+encodeURIComponent(protectedLesson)).then(r=>r.json());assert.equal(unauthorized.requiresSignIn,true);assert.equal(unauthorized.body,undefined);
}finally{if(browser)await browser.close();proc.kill("SIGTERM");await Promise.race([ended,sleep(5000)]);if(proc.exitCode===null&&proc.signalCode===null)proc.kill("SIGKILL")}
