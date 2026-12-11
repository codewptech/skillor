import {learningAction} from "../../content/learning-actions.mjs";
import {prisma} from "../../utils/db";
import {contentContext,contentSubject,protectedHeaders,actionError} from "../../utils/content-session";
export default defineEventHandler(async event=>{
 protectedHeaders(event);
 const config=contentContext(event);
 // Browser writes require exact configured origin and JSON; no credentialed cross-origin requests.
 const origin=getHeader(event,"origin"),expected=new URL(event.context.auth0ClientOptions.appBaseUrl).origin;
 if(origin!==expected||!/^application\/json(?:;|$)/i.test(getHeader(event,"content-type")||""))throw createError({statusCode:403,statusMessage:"Invalid request origin"});
 const length=Number(getHeader(event,"content-length")||0);
 if(!Number.isSafeInteger(length)||length>16384)throw createError({statusCode:413,statusMessage:"Request too large"});
 const raw=await readRawBody(event);if(!raw||Buffer.byteLength(raw)>16384)throw createError({statusCode:400,statusMessage:"Invalid action"});
 let input;try{input=JSON.parse(raw)}catch{throw createError({statusCode:400,statusMessage:"Invalid action"})}
 try{return await learningAction(prisma,config.contentAudience,await contentSubject(event),input)}catch(error){return actionError(error)}
});
