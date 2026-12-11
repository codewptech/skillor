// Allowlisted public metadata only; never serialize private storage keys, URLs or bodies.
export function publicCardFields(section,audience){
 return section==="webinars"?{startsAt:true,endsAt:true,timeZone:true,eventState:true}:section==="resources"?{attachments:{where:{asset:{audience}},select:{asset:{select:{fileName:true,mimeType:true,size:true}}},take:20,orderBy:{publicId:"asc"}}}:{}
}
export function formatCardMeta(section,row){
 if(section==="webinars"&&row.eventState)return {webinar:{startsAt:row.startsAt?.toISOString(),endsAt:row.endsAt?.toISOString(),timeZone:row.timeZone||undefined,eventState:row.eventState}};
 if(section==="resources"&&Array.isArray(row.attachments))return {files:row.attachments.map(a=>({fileName:a.asset.fileName,mimeType:a.asset.mimeType,size:a.asset.size}))};
 return {}
}
