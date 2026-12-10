import {referenceView} from "../../services/reference-experience";
export default defineEventHandler(event=>{
  const q=getQuery(event);
  const path=typeof q.path==="string"?q.path:"/";
  const query=typeof q.q==="string"?q.q.slice(0,200):"";
  const type=typeof q.type==="string"?q.type.slice(0,32):"";
  const page=typeof q.page==="string"?Number(q.page):1;
  const state=typeof q.event==="string"?q.event:"";
  if(path.length>512||!path.startsWith("/")||path.startsWith("//")||/[\\?#]/.test(path))throw createError({statusCode:404,statusMessage:"Reference page not found"});
  const view=referenceView(path,query,type,page,state);
  if(!view)throw createError({statusCode:404,statusMessage:"Reference page not found"});
  setResponseHeaders(event,{"cache-control":"no-store","x-robots-tag":"noindex, nofollow"});
  return view;
});
