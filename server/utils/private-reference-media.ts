import {open,realpath,stat} from "node:fs/promises";
import {constants} from "node:fs";
import {join,isAbsolute,relative,sep} from "node:path";
import {createHash} from "node:crypto";
export async function readPrivateReference(rootPath:string,row:{storageKey:string;sha256:string;size:number}){
 if(!isAbsolute(rootPath))throw createError({statusCode:503,statusMessage:"Private media storage unavailable"});
 const root=await realpath(rootPath),cwd=await realpath(process.cwd()),rel=relative(cwd,root),mode=await stat(root);
 if(!rel||!(rel===".."||rel.startsWith(".."+sep))||!mode.isDirectory()||(mode.mode&0o077)!==0)throw createError({statusCode:503,statusMessage:"Private media storage unavailable"});
 if(!/^[0-9a-f]{64}$/.test(row.storageKey)||row.storageKey!==row.sha256||row.size<=0||row.size>20971520)throw createError({statusCode:404,statusMessage:"File unavailable"});
 const file=await open(join(root,row.storageKey),constants.O_RDONLY|constants.O_NOFOLLOW);
 let bytes:Buffer;
 try{const info=await file.stat();if(!info.isFile()||info.size!==row.size)throw createError({statusCode:404,statusMessage:"File unavailable"});bytes=await file.readFile()}finally{await file.close()}
 if(bytes.length!==row.size||createHash("sha256").update(bytes).digest("hex")!==row.sha256)throw createError({statusCode:404,statusMessage:"File unavailable"});
 return bytes
}
