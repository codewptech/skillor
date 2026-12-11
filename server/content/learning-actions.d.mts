import type {PrismaClient} from "@prisma/client";
export function learningAction(db:PrismaClient,audience:string,subject:string|undefined,input:unknown,now?:Date):Promise<{correct?:boolean;explanation?:string;registered?:boolean;url?:string}>;
export function resolveDownload(db:PrismaClient,audience:string,subject:string|undefined,publicId:string):Promise<{storageKey:string;fileName:string;mimeType:string;size:number;sha256:string}>;
export function resolveInlineMedia(db:PrismaClient,audience:string,subject:string|undefined,publicId:string):ReturnType<typeof resolveDownload>;
