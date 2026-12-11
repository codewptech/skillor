import {resolveInlineMedia} from "../../../content/learning-actions.mjs";
import {prisma} from "../../../utils/db";
import {contentContext,contentSubject,protectedHeaders,actionError} from "../../../utils/content-session";
import {readPrivateReference} from "../../../utils/private-reference-media";
export default defineEventHandler(async event=>{
 protectedHeaders(event);
 const config=contentContext(event),subject=await contentSubject(event);
 if(config.contentAudience!=="REFERENCE"||!config.referenceMediaRoot)throw createError({statusCode:503,statusMessage:"Private media storage unavailable"});
 try{
  const row=await resolveInlineMedia(prisma,config.contentAudience,subject,getRouterParam(event,"id")||"");
  const bytes=await readPrivateReference(config.referenceMediaRoot,row);
  setResponseHeaders(event,{"content-type":row.mimeType,"content-security-policy":"default-src 'none'; sandbox","accept-ranges":"bytes"});
  const range=getRequestHeader(event,"range");
  if(range){
   const m=/^bytes=(\d*)-(\d*)$/.exec(range),size=bytes.length;
   let start=0,end=size-1;
   if(m&&(m[1]||m[2])){
    if(m[1]){start=Number(m[1]);if(m[2])end=Math.min(Number(m[2]),size-1)}
    else{const suffix=Number(m[2]);start=Math.max(0,size-suffix)}
   }
   if(!m||!(m[1]||m[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end){setResponseHeader(event,"content-range","bytes */"+size);setResponseStatus(event,416);return Buffer.alloc(0)}
   setResponseStatus(event,206);setResponseHeader(event,"content-range",`bytes ${start}-${end}/${size}`);setResponseHeader(event,"content-length",end-start+1);return bytes.subarray(start,end+1)
  }
  setResponseHeader(event,"content-length",bytes.length);return bytes
 }catch(error){return actionError(error)}
});
