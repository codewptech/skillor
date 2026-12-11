import {readReviewedSupport} from "../../content/reviewed-support.mjs";
import type {ReferenceSupport} from "../../../shared/reference-view";
import {databaseView} from "../../content/database-view.mjs";
import {contentSubject} from "../../utils/content-session";
import {prisma} from "../../utils/db";
import {referenceView} from "../../services/reference-experience";
export default defineEventHandler(async event=>{
  setResponseHeaders(event,{"cache-control":"private, no-store","x-robots-tag":"noindex, nofollow","x-content-type-options":"nosniff"});
  const q=getQuery(event);
  const path=typeof q.path==="string"?q.path:"/";
  const query=typeof q.q==="string"?q.q.slice(0,200):"";
  const type=typeof q.type==="string"?q.type.slice(0,32):"";
  const page=typeof q.page==="string"?Number(q.page):1;
  const state=typeof q.event==="string"?q.event:"";
  if(path.length>512||!path.startsWith("/")||path.startsWith("//")||/[\\?#]/.test(path))throw createError({statusCode:404,statusMessage:"Page not found"});
  const config=useRuntimeConfig(event);
  let view;
  if(config.contentSource==="database"){
    if(!["REFERENCE","REVIEWED"].includes(config.contentAudience))throw createError({statusCode:503,statusMessage:"Content source is not configured"});
    const category=typeof q.category==="string"?q.category.slice(0,100):"";
    const subject=await contentSubject(event);
    if(["/about","/guidance","/contact","/privacy","/terms"].includes(path)){
      if(config.contentAudience==="REFERENCE")view=referenceView(path);
      else try{view=await readReviewedSupport(config.reviewedSupportFile,path.slice(1) as ReferenceSupport["page"])}catch{throw createError({statusCode:503,statusMessage:"Reviewed supporting content unavailable"})}
    }
    else try{view=await databaseView(prisma,path,query,type,page,state,category,config.contentAudience,subject)}catch{throw createError({statusCode:503,statusMessage:"Content temporarily unavailable"})}
  }else if(config.contentSource==="reference")view=referenceView(path,query,type,page,state);
  else throw createError({statusCode:503,statusMessage:"Content source is unavailable"});
  if(!view)throw createError({statusCode:404,statusMessage:"Page not found"});
  return view;
});
