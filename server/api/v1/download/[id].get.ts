import {resolveDownload} from "../../../content/learning-actions.mjs";
import {prisma} from "../../../utils/db";
import {contentContext,contentSubject,protectedHeaders,actionError} from "../../../utils/content-session";
import {open,realpath} from "node:fs/promises";
import {constants} from "node:fs";
import {join,isAbsolute} from "node:path";
import {createHash} from "node:crypto";
export default defineEventHandler(async event=>{
 protectedHeaders(event);
 const config=contentContext(event),subject=await contentSubject(event);
 // Only the isolated private reference adapter is implemented. No public or reviewed storage fallback.
 if(config.contentAudience!=="REFERENCE"||!config.referenceMediaRoot||!isAbsolute(config.referenceMediaRoot))throw createError({statusCode:503,statusMessage:"Private media storage unavailable"});
 try{
  const row=await resolveDownload(prisma,config.contentAudience,subject,getRouterParam(event,"id")||"");
  if(!/^[0-9a-f]{64}$/.test(row.storageKey)||row.storageKey!==row.sha256||row.size<=0||row.size>20971520)throw createError({statusCode:404,statusMessage:"File unavailable"});
  const root=await realpath(config.referenceMediaRoot),file=await open(join(root,row.storageKey),constants.O_RDONLY|constants.O_NOFOLLOW);
  let bytes:Buffer;
  try{const stat=await file.stat();if(!stat.isFile()||stat.size!==row.size)throw createError({statusCode:404,statusMessage:"File unavailable"});bytes=await file.readFile()}finally{await file.close()}
  if(bytes.length!==row.size||createHash("sha256").update(bytes).digest("hex")!==row.sha256)throw createError({statusCode:404,statusMessage:"File unavailable"});
  const name=row.fileName.replace(/[^a-zA-Z0-9._-]/g,"_").slice(0,120)||"download";
  setResponseHeaders(event,{"content-type":"application/octet-stream","content-disposition":'attachment; filename="'+name+'"',"content-length":String(bytes.length),"content-security-policy":"default-src 'none'; sandbox"});
  return bytes
 }catch(error){return actionError(error)}
});
