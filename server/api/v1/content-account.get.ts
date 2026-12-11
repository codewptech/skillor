import {contentSubject,protectedHeaders} from "../../utils/content-session";
export default defineEventHandler(async event=>{
 protectedHeaders(event);
 const config=useRuntimeConfig(event);
 const reference=config.contentSource==="reference"||config.contentSource==="database"&&config.contentAudience==="REFERENCE";
 const available=config.contentSource==="database"&&["REFERENCE","REVIEWED"].includes(config.contentAudience);
 return {available,reference,authenticated:available&&!!await contentSubject(event)}
});
