import { prisma } from '../../../utils/db'
import { directory, models } from '../../../utils/discovery.mjs'
export default defineEventHandler(async event=>{
 const section=getRouterParam(event,'section')||''
 if(!Object.hasOwn(models,section))throw createError({statusCode:404,statusMessage:'Content section not found'})
 try{return await directory(prisma,section,getQuery(event))}catch{throw createError({statusCode:503,statusMessage:'Published content is temporarily unavailable'})}
})
