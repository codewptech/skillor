import {spawn} from "node:child_process";import {once} from "node:events";import assert from "node:assert/strict";import {chromium} from "playwright";
const origin="http://127.0.0.1:3000",id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0"),course="/learn/"+id(1)+"/business-foundations",lesson=course+"/lessons/"+id(101)+"/creating-value",article="/articles/"+id(3)+"/working-capital";
const paths=["/","/learn",course,lesson,"/articles",article,"/careers","/careers/"+id(5)+"/business-analyst","/projects","/projects/"+id(7)+"/retail-margin","/webinars","/webinars/"+id(9)+"/business-decisions","/resources","/resources/"+id(10)+"/analysis-checklist","/guidance","/about","/contact","/privacy","/terms","/search"];
const proc=spawn(process.execPath,[".output/server/index.mjs"],{env:process.env,stdio:"inherit"}),ended=once(proc,"exit"),sleep=ms=>new Promise(r=>setTimeout(r,ms));let browser;
try{
 for(let i=0;i<120;i++){if(proc.exitCode!==null)throw Error("Server exited");if(await fetch(origin+"/api/v1/health").then(r=>r.ok,()=>false))break;if(i===119)throw Error("Server not ready");await sleep(500)}
 browser=await chromium.launch();
 for(const width of [320,375,480,767,768,1023,1024,1279,1280,1536,1920]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),page=await context.newPage(),external=[],fontResponses=[];
  await context.route("**/*",route=>{const url=new URL(route.request().url());if(url.origin!==origin&&["http:","https:"].includes(url.protocol)){external.push({url:url.href,type:route.request().resourceType()});return route.abort()}return route.continue()});
  page.on("response",res=>{if(res.request().resourceType()==="font")fontResponses.push({url:res.url(),status:res.status()})});
  for(const path of paths){
   assert.equal((await page.goto(origin+path)).status(),200,path);await page.evaluate(()=>document.fonts.ready);
   const ui=await page.evaluate(()=>({font:getComputedStyle(document.body).fontFamily,light:getComputedStyle(document.documentElement).colorScheme,overflow:document.documentElement.scrollWidth>innerWidth,svg:document.querySelectorAll("svg").length}));
   assert.match(ui.font,/Inter/);assert.equal(ui.light,"light");assert.equal(ui.overflow,false,width+" "+path);
   if(path===article){assert.match(await page.locator(".editorial-prose").evaluate(el=>getComputedStyle(el).fontFamily),/Source Serif 4/)}
   if(path==="/"){assert.equal(await page.locator(".explore-grid svg").count(),12);assert.equal(await page.locator(".explore-link").first().evaluate(el=>getComputedStyle(el).transitionDuration),"0s")}
  }
  assert.ok(fontResponses.some(f=>f.url===origin+"/fonts/inter/inter-variable.woff2"&&f.status===200));assert.ok(fontResponses.some(f=>f.url===origin+"/fonts/source-serif-4/source-serif-4-variable.woff2"&&f.status===200));assert.deepEqual(external,[],width+" unauthorized external requests");
  await context.close();console.log("Asset origin, font loading, reduced motion and breakpoint reflow verified",width)
 }
 // Text enlargement and spacing override, not a substitute for manual AT/zoom review.
 const context=await browser.newContext({viewport:{width:320,height:900}}),page=await context.newPage();
 for(const path of ["/","/learn",course,lesson,article,"/search"]){await page.goto(origin+path);await page.addStyleTag({content:"html{font-size:200%!important} *{letter-spacing:.12em!important;word-spacing:.16em!important;line-height:1.5!important} p{margin-bottom:2em!important}"});await page.evaluate(()=>document.fonts.ready);const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll("*")].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right>innerWidth+1}).slice(0,25).map(e=>({tag:e.tagName,cls:typeof e.className==="string"?e.className:"svg",right:Math.round(e.getBoundingClientRect().right),text:e.textContent?.trim().slice(0,70)}))}));if(overflow.scroll>overflow.width){console.error(JSON.stringify(overflow));await page.screenshot({path:"/tmp/skillor-d006/text-enlargement-failure.png",fullPage:true})}assert.ok(overflow.scroll<=overflow.width,"Text enlargement/spacing overflow: "+path)}
 await context.close();
 const fallback=await browser.newContext({viewport:{width:320,height:900}});await fallback.route("**/fonts/**",route=>route.abort());const fp=await fallback.newPage();
 for(const path of ["/",article,lesson]){await fp.goto(origin+path);await fp.evaluate(()=>document.fonts.ready);assert.ok(await fp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Font fallback overflow: "+path)}await fallback.close();
 console.log("Text enlargement/spacing and font fallback checks passed");
}finally{if(browser)await browser.close();proc.kill("SIGTERM");await Promise.race([ended,sleep(5000)]);if(proc.exitCode===null&&proc.signalCode===null)proc.kill("SIGKILL")}
