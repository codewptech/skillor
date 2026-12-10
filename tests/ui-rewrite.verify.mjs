import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {chromium} from "playwright";
import AxeBuilder from "@axe-core/playwright";
const origin="http://127.0.0.1:3000";
const proc=spawn(process.execPath,[".output/server/index.mjs"],{env:process.env,stdio:"inherit"});
const ended=once(proc,"exit");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let browser;
try{
  for(let i=0;i<120;i++){if(proc.exitCode!==null)throw Error("Server exited");if(await fetch(origin+"/api/v1/health").then(r=>r.ok,()=>false))break;if(i===119)throw Error("Server not ready");await sleep(500)}
  browser=await chromium.launch({headless:true});
  await mkdir("/tmp/skillor-ui-candidate",{recursive:true});
  const article="/articles/00000000-0000-4000-8000-000000000003/working-capital";
  const paths=["/","/learn","/articles","/careers","/projects","/webinars","/resources","/search",article];
  for(const width of [320,375,768,1024,1280,1440]){
    const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    for(const path of paths){
      const response=await page.goto(origin+path);assert.equal(response.status(),200,path);
      await page.evaluate(()=>document.fonts.ready);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+" overflow at "+path);
      assert.equal(await page.locator("h1").count(),1);
      if(path==="/"||path==="/search"||path===article){
        const violations=(await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze()).violations;
        assert.deepEqual(violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),[],width+" "+path);
      }
      if((width===375||width===1440)&&(path==="/"||path==="/search"||path===article))await page.screenshot({path:"/tmp/skillor-ui-candidate/"+width+"-"+(path==="/"?"home":path==="/search"?"search":"reading")+".png",fullPage:true});
    }
    await page.goto(origin+"/");
    await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement?.textContent?.trim()),"Skip to main content");
    if(width<960){await page.getByRole("button",{name:"Menu",exact:true}).click();await page.getByRole("button",{name:"More learning links"}).click();await page.keyboard.press("Escape");assert.equal(await page.getByRole("button",{name:"More learning links"}).getAttribute("aria-expanded"),"false");await page.keyboard.press("Escape");assert.equal(await page.getByRole("button",{name:"Menu",exact:true}).getAttribute("aria-expanded"),"false");}
    await page.getByRole("link",{name:"Explore learning",exact:true}).click();await page.waitForURL(origin+"/learn");await page.locator(".directory-panel .content-card").first().waitFor();
    await page.locator(".directory-panel").getByRole("link",{name:"Business foundations",exact:true}).click();await page.getByRole("heading",{name:"Business foundations",exact:true}).waitFor();
    await page.getByRole("link",{name:"Practical application",exact:true}).click();assert.equal(new URL(page.url()).hash,"#apply");
    await page.goto(origin+"/search?type=projects");assert.equal(await page.locator(".content-card").count(),2);await page.getByRole("link",{name:"Reset search",exact:true}).click();await page.waitForURL(origin+"/search");await page.waitForFunction(()=>document.querySelectorAll(".content-list .content-card").length===6);await page.getByRole("link",{name:"Next page",exact:true}).click();await page.waitForURL(origin+"/search?page=2");await page.waitForFunction(()=>document.querySelectorAll(".content-list .content-card").length===4);
    await page.goto(origin+"/articles?q=nonexistent-test");await page.getByText("No matching content.",{exact:true}).waitFor();
    assert.deepEqual(errors,[]);await context.close();console.log("Responsive, accessibility and interaction checks passed at",width);
  }
  const hidden=await fetch(origin+"/articles/00000000-0000-4000-8000-000000000090/unpublished-reference");assert.equal(hidden.status,404);
  const home=await fetch(origin+"/");assert.match(home.headers.get("x-robots-tag")||"",/noindex/);
}finally{if(browser)await browser.close();proc.kill("SIGTERM");await Promise.race([ended,sleep(5000)]);if(proc.exitCode===null&&proc.signalCode===null)proc.kill("SIGKILL")}
