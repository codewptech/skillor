import { prisma } from '../../../../utils/db'
import { detail } from '../../../../utils/discovery.mjs'
export default defineEventHandler(async event=>{
 let result
 try{result=await detail(prisma,getRouterParam(event,'section')||'',getRouterParam(event,'publicId')||'')}catch{throw createError({statusCode:503,statusMessage:'Content temporarily unavailable'})}
 if(!result)throw createError({statusCode:404,statusMessage:'Content not found'})
 return result
})
