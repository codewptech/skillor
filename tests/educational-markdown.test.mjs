import test from "node:test";import assert from "node:assert/strict";import {createSSRApp,h} from "vue";import {renderToString} from "vue/server-renderer";import {EducationalMarkdownRenderer} from "../shared/educational-markdown.mjs";import {mkdtemp,writeFile,readFile,rm,stat} from "node:fs/promises";import {tmpdir} from "node:os";import {join} from "node:path";import {execFileSync} from "node:child_process";
const render=value=>renderToString(createSSRApp({render:()=>h(EducationalMarkdownRenderer,{value})}));
test("shared renderer supports inline/display accessible mathematics, disables arbitrary HTML and preserves code",async()=>{
 const html=await render("## Topic\n\n$x^2$\n\n$$\\frac{a}{b}$$\n\n**Bold** and \`=SUM(A1:A5)\`\n\n<script>alert(1)</script>\n\n[Bad](javascript:alert(1))\n\n![Remote](https://example.invalid/test.png)\n\n<iframe src=\"https://example.invalid\"></iframe>");
 assert.match(html,/class="katex"/);assert.match(html,/<math/);assert.match(html,/<strong>Bold<\/strong>/);assert.match(html,/SUM\(A1:A5\)/);assert.doesNotMatch(html,/<script|<iframe|<img|href="javascript:/i);
 const bad=await render("$\\href{javascript:alert(1)}{x}$");assert.doesNotMatch(bad,/href="javascript:/i);
});
test("private rendered preview is non-overwriting, locally self-contained and performs no publication",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"skillor-draft-preview-")),md=join(dir,"draft.md"),out=join(dir,"preview.html");
 try{await writeFile(md,"## Draft\n\n$x^2$ and **learning**.");
 const args=["scripts/content/preview.mjs","--section","articles","--title","Draft","--slug","draft","--summary","Synthetic draft","--file",md,"--out",out];
 execFileSync(process.execPath,args,{encoding:"utf8"});const html=await readFile(out,"utf8");assert.match(html,/Private draft preview/);assert.match(html,/<math/);assert.match(html,/Content-Security-Policy/);assert.equal((await stat(out)).mode&0o777,0o600);assert.throws(()=>execFileSync(process.execPath,args,{stdio:"pipe"}));
 }finally{await rm(dir,{recursive:true,force:true})}
});
