import {randomBytes,randomUUID} from "node:crypto";
export function contentIds(now=Date.now()){
 if(!Number.isSafeInteger(now)||now<0||now>=2**48)throw new TypeError("Invalid UUID timestamp");
 const bytes=randomBytes(16);bytes.writeUIntBE(now,0,6);bytes[6]=(bytes[6]&15)|0x70;bytes[8]=(bytes[8]&63)|0x80;
 const hex=bytes.toString("hex");return {id:[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-"),publicId:randomUUID()}
}
