import {resolveDownload} from "../../../content/learning-actions.mjs";
import {prisma} from "../../../utils/db";
import {contentContext,contentSubject,protectedHeaders,actionError} from "../../../utils/content-session";
import {readPrivateReference} from "../../../utils/private-reference-media";
export default defineEventHandler(async event=>{
 protectedHeaders(event);
 const config=contentContext(event),subject=await contentSubject(event);
 // Only the isolated private reference adapter is implemented. No public or reviewed storage fallback.
 if(config.contentAudience!=="REFERENCE"||!config.referenceMediaRoot)throw createError({statusCode:503,statusMessage:"Private media storage unavailable"});
 try{
  const row=await resolveDownload(prisma,config.contentAudience,subject,getRouterParam(event,"id")||"");
  const bytes=await readPrivateReference(config.referenceMediaRoot,row);
  const name=row.fileName.replace(/[^a-zA-Z0-9._-]/g,"_").slice(0,120)||"download";
  setResponseHeaders(event,{"content-type":"application/octet-stream","content-disposition":'attachment; filename="'+name+'"',"content-length":bytes.length,"content-security-policy":"default-src 'none'; sandbox"});
  return bytes
 }catch(error){return actionError(error)}
});
