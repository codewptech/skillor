export function formatEventDate(value?:string,zone?:string){if(!value||!zone)return "";try{const date=new Date(value);if(!Number.isFinite(date.getTime()))return "";return new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:zone}).format(date)+" ("+zone+")"}catch{return ""}}
export function formatBytes(size:number){return size>=1048576?(size/1048576).toFixed(1)+" MB":Math.max(1,Math.ceil(size/1024))+" KB"}
export function fileFormat(name:string){return name.includes(".")?name.split(".").pop()!.toUpperCase():"FILE"}
export function eventLabel(state:string){return ({UNSCHEDULED:"Not scheduled",SCHEDULED:"Scheduled",LIVE:"Live",COMPLETED:"Completed",CANCELLED:"Cancelled"} as Record<string,string>)[state]||"Session details"}
