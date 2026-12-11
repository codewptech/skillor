// Local-only rendered draft preview. No database write and no web endpoint.
import {parseArgs} from "node:util";import {readFile,writeFile,realpath,stat} from "node:fs/promises";import {dirname,isAbsolute,relative,resolve,join} from "node:path";import {createSSRApp,h} from "vue";import {renderToString} from "vue/server-renderer";import {EducationalMarkdownRenderer} from "../../shared/educational-markdown.mjs";import {validatePackage} from "../../server/content/publication.mjs";
const s={type:"string"};const {values:v}=parseArgs({strict:true,options:{section:s,title:s,slug:s,summary:s,file:s,out:s}});
if(!v.file||!v.out||!isAbsolute(v.out)||!v.out.endsWith(".html"))throw Error("Absolute private .html output and Markdown input required");
const folder=await realpath(dirname(v.out)),repo=await realpath(process.cwd()),rel=relative(repo,folder);
if(!rel||!rel.startsWith(".."+"/")&&rel!=="..")throw Error("Preview must be outside repository");
if((await stat(folder)).mode&0o077)throw Error("Preview directory must be private (0700)");
if((await stat(v.file)).size>800000)throw Error("Markdown exceeds limit");
const markdown=await readFile(v.file,"utf8"),data=validatePackage(v.section,{title:v.title,slug:v.slug,summary:v.summary,markdown});
const body=await renderToString(createSSRApp({render:()=>h("main",[h("p",{class:"preview-label"},"Private draft preview — not published"),h("h1",data.title),h("p",data.summary),h(EducationalMarkdownRenderer,{value:data.markdown})])}));
const katexPath=resolve("node_modules/katex/dist/katex.min.css"),css=await readFile(katexPath,"utf8");
// Embed only the installed KaTeX WOFF2 assets for a portable local preview.
// Every URL is relative to the installed package and restricted to its fonts folder.
const files=[...new Set([...css.matchAll(/url\(([^)]+)\)/g)].map(m=>m[1].replace(/^['"]|['"]$/g,"")))];
let local=css;
for(const name of files){if(!/^fonts\/[A-Za-z0-9_.-]+\.(woff2|woff|ttf)$/.test(name))throw Error("Unexpected math stylesheet asset");const file=await readFile(join(dirname(katexPath),name));const mime=name.endsWith(".woff2")?"font/woff2":name.endsWith(".woff")?"font/woff":"font/ttf";local=local.replaceAll(name,"data:"+mime+";base64,"+file.toString("base64"))}
const inter=await readFile(resolve("public/fonts/inter/inter-variable.woff2")),serif=await readFile(resolve("public/fonts/source-serif-4/source-serif-4-variable.woff2"));
const styles="@font-face{font-family:Inter;src:url(data:font/woff2;base64,"+inter.toString("base64")+")} @font-face{font-family:SourceSerif;src:url(data:font/woff2;base64,"+serif.toString("base64")+")} body{font:16px/1.65 Inter,sans-serif;color:#142C42;background:#fff;margin:0;padding:24px}main{max-width:760px;margin:auto;overflow-wrap:anywhere} .educational-markdown{font-family:"+(v.section==="articles"?"SourceSerif,serif":"Inter,sans-serif")+"}.preview-label{color:#526477;font-size:.875rem} a{color:#0054DF} pre,table,.math-display{max-width:100%;overflow:auto} td,th{border:1px solid #DCE3EB;padding:8px}table{border-collapse:collapse}";
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; font-src data:; base-uri \'none\'; form-action \'none\'"><title>Private Skillor draft preview</title><style>'+local+styles+'</style></head><body>'+body+'</body></html>';
await writeFile(v.out,html,{flag:"wx",mode:0o600});console.log("Private rendered preview written. No database or publication changes.");
