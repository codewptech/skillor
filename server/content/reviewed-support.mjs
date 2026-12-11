import {open,realpath} from "node:fs/promises";
import {constants} from "node:fs";
import {isAbsolute,relative,sep} from "node:path";
const pages=["about","guidance","contact","privacy","terms"];
const valid=(v,max)=>typeof v==="string"&&!!v.trim()&&v.length<=max;
export function validateReviewedSupport(value){
 if(!value||value.schema!==1||!valid(value.approvedRevision,200)||!value.pages||Object.keys(value.pages).length!==pages.length)throw Error("Reviewed supporting pages are not configured");
 const result={};
 for(const page of pages){
  const v=value.pages[page];if(!v||!valid(v.title,200)||!valid(v.summary,1000)||!Array.isArray(v.blocks)||!v.blocks.length||v.blocks.length>30)throw Error("Incomplete reviewed supporting page");
  const ids=new Set();
  const blocks=v.blocks.map(b=>{
   if(!b||typeof b.id!=="string"||!/^[a-z][a-z0-9-]{0,79}$/.test(b.id)||ids.has(b.id)||!valid(b.title,200)||!Array.isArray(b.paragraphs)||!b.paragraphs.length||b.paragraphs.length>40||!b.paragraphs.every(p=>valid(p,10000)))throw Error("Invalid supporting content");
   ids.add(b.id);
   if(b.items!==undefined&&(!Array.isArray(b.items)||b.items.length>40||!b.items.every(p=>valid(p,2000))))throw Error("Invalid supporting items");
   return {id:b.id,title:b.title,paragraphs:b.paragraphs,...(b.items?{items:b.items}:{})}
  });
  result[page]={kind:"support",page,title:v.title,summary:v.summary,blocks};
 }
 return result
}
export async function readReviewedSupport(file,page){
 if(!pages.includes(page)||typeof file!=="string"||!isAbsolute(file))throw Error("Reviewed supporting pages are not configured");
 const real=await realpath(file),repo=await realpath(process.cwd()),rel=relative(repo,real);
 if(!rel||rel!==".."&&!rel.startsWith(".."+sep))throw Error("Reviewed content must be outside the application checkout");
 const handle=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW);
 try{const stat=await handle.stat();if(!stat.isFile()||stat.size>1000000||(stat.mode&0o077)!==0)throw Error("Invalid private reviewed content file");
 return validateReviewedSupport(JSON.parse(await handle.readFile("utf8")))[page]
 }finally{await handle.close()}
}
