import type {PrismaClient} from "@prisma/client";
import type {ReferenceView} from "../../shared/reference-view";
export function databaseView(db:PrismaClient,path:string,q:string,type:string,page:number,event:string,category:string,audience:string,subject:string|undefined,now?:Date):Promise<ReferenceView|undefined>;
