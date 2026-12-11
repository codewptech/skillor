import {contentSubject,protectedHeaders} from "../../utils/content-session";
export default defineEventHandler(async event=>{
 protectedHeaders(event);
 const config=useRuntimeConfig(event);
 if(config.contentSource!=="database")return {available:false,authenticated:false};
 return {available:true,authenticated:!!await contentSubject(event)}
});
