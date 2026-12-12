import { prisma } from '../../utils/db'
import {search,models} from '../../utils/discovery.mjs'
export default defineEventHandler(async event=>{
 const query=getQuery(event)
 if(query.type&&(typeof query.type!=='string'||(!Object.hasOwn(models,query.type)&&query.type!=='lesson')))throw createError({statusCode:400,statusMessage:'Invalid content type'})
 try{return await search(prisma,query)}catch{throw createError({statusCode:503,statusMessage:'Search is temporarily unavailable'})}
})
