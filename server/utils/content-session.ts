import type {H3Event} from "h3";
export function contentContext(event:H3Event){
 const config=useRuntimeConfig(event);
 if(config.contentSource!=="database"||!["REFERENCE","REVIEWED"].includes(config.contentAudience))throw createError({statusCode:404,statusMessage:"Content unavailable"});
 return config;
}
export async function contentSubject(event:H3Event){
 try{const session=await useAuth0(event).getSession();const sub=session?.user?.sub;return typeof sub==="string"&&sub.length>0?sub:undefined}catch{return undefined}
}
export function protectedHeaders(event:H3Event){setResponseHeaders(event,{"cache-control":"private, no-store","referrer-policy":"no-referrer","x-robots-tag":"noindex, nofollow","x-content-type-options":"nosniff"})}
export function actionError(error:unknown):never{
 const code=typeof error==="object"&&error!==null&&"statusCode" in error?Number(error.statusCode):500;
 if([400,401,403,404,409,503].includes(code))throw createError({statusCode:code,statusMessage:error instanceof Error?error.message:"Action unavailable"});
 throw createError({statusCode:503,statusMessage:"Action temporarily unavailable"});
}
