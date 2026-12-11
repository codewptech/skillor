import {deflateSync} from "node:zlib";
// Original raster diagram comparing illustrative revenue and variable cost.
function chunk(type,data){
 const body=Buffer.concat([Buffer.from(type),data]);let crc=0xffffffff;
 for(const b of body){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 const header=Buffer.alloc(4),tail=Buffer.alloc(4);header.writeUInt32BE(data.length);tail.writeUInt32BE((crc^0xffffffff)>>>0);
 return Buffer.concat([header,body,tail])
}
export function contributionDiagram(){
 const w=240,h=140,raw=Buffer.alloc(h*(1+w*3)),ihdr=Buffer.alloc(13);
 ihdr.writeUInt32BE(w);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=2;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const color=(x>=35&&x<=37&&y>=12&&y<=115)||(x>=35&&x<=220&&y>=114&&y<=116)?[20,44,66]:x>=58&&x<=111&&y>=25&&y<114?[0,84,223]:x>=145&&x<=198&&y>=60&&y<114?[105,138,154]:[245,247,250];
  raw.set(color,y*(1+w*3)+1+x*3)
 }
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",deflateSync(raw)),chunk("IEND",Buffer.alloc(0))])
}
