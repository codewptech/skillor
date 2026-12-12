import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';import {spawn} from 'node:child_process';import {once} from 'node:events';import {mkdtempSync,writeFileSync,rmSync,mkdirSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {scryptSync} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function listen(server,port=0){return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>resolve(server.address().port));});}
const stop=server=>new Promise(r=>server.close(r));
test('local HTTP gateway: private, same stable host, credential isolation, no wake on asset/HEAD, retired URL gone', {timeout:15000}, async()=>{
 const dir=mkdtempSync(join(tmpdir(),'skrv2-gateway-'));let child,backend;try{
  let received=[];backend=http.createServer((req,res)=>{received.push(req.headers);res.writeHead(200,{'Set-Cookie':'test=value; Domain=.skillor.in','Content-Type':'text/plain'});res.end('combined fixture');});
  // Same private socket transport as the real combined runtime.
  mkdirSync(join(dir,'slot-3190'));await new Promise((resolve,reject)=>{backend.once('error',reject);backend.listen(join(dir,'slot-3190','app.sock'),resolve);});const reservation=http.createServer();const port=await listen(reservation);await stop(reservation);
  const state=join(dir,'state.json'),combined=join(dir,'combined.json'),mock=join(dir,'mock.mjs');
  writeFileSync(state,JSON.stringify({99:{number:99,retired:true,lastActivity:0}}));writeFileSync(combined,JSON.stringify({sha:'a'.repeat(40),slot:3190}));
  writeFileSync(mock,`const real=globalThis.fetch;globalThis.fetch=async(url,opts)=>{if(String(url).startsWith('https://api.github.com/')){if(opts?.method&&opts.method!=='GET')throw Error('Unexpected provider mutation in HTTP test');return new Response('[]',{status:200,headers:{'Content-Type':'application/json'}});}return real(url,opts);};`);
  const password='example-review-password',salt='01'.repeat(16),auth='Basic '+Buffer.from('owner:'+password).toString('base64');
  child=spawn(process.execPath,['--import',pathToFileURL(mock).href,fileURLToPath(new URL('../server.mjs',import.meta.url))],{env:{PATH:process.env.PATH,HOME:dir,GH_TOKEN:'fixture-only',REVIEW_OWNER_LOGIN:'owner',REVIEW_PASSWORD_HASH:salt+':'+scryptSync(password,Buffer.from(salt,'hex'),32).toString('hex'),REVIEW_STATE:state,REVIEW_COMBINED_STATE:combined,REVIEW_PORT:String(port)},stdio:'ignore'});
  function req(host='review.skillor.in',path='/',headers={},method='GET'){return new Promise((resolve,reject)=>{const r=http.request({host:'127.0.0.1',port,path,method,headers:{Host:host,...headers}},res=>{let body='';res.on('data',x=>body+=x);res.on('end',()=>resolve({code:res.statusCode,body,headers:res.headers}));});r.on('error',reject);r.end();});}
  let ready=false;for(let i=0;i<50;i++){try{if((await req()).code===401){ready=true;break;}}catch{}await sleep(100);}assert.ok(ready,'gateway starts');
  assert.equal((await req()).code,401);assert.equal(received.length,0);
  const r=await req('review.skillor.in','/',{Authorization:auth,Cookie:'production_session=secret'});assert.equal(r.code,200);assert.equal(r.body,'combined fixture');assert.equal(received[0].authorization,undefined);assert.equal(received[0].cookie,undefined);assert.equal(r.headers['set-cookie'],undefined);
  assert.equal((await req('evil.test','/',{Authorization:auth})).code,404);
  assert.equal((await req('pr-99.review.skillor.in','/',{Authorization:auth})).code,410);
  assert.equal((await req('pr-40.review.skillor.in','/',{Authorization:auth},'HEAD')).code,503);
  assert.equal((await req('pr-40.review.skillor.in','/asset.png',{Authorization:auth,'Sec-Fetch-Dest':'image','Sec-Fetch-Mode':'no-cors'})).code,503);
  assert.equal((await req('pr-40.review.skillor.in','/',{Authorization:auth,'Sec-Fetch-Site':'cross-site','Sec-Fetch-Mode':'cors'})).code,403);
  assert.equal((await req('review.skillor.in','/_review/',{Authorization:auth})).code,200);
 }finally{if(child&&child.exitCode===null){child.kill('SIGTERM');await Promise.race([once(child,'exit'),sleep(500)]);if(child.exitCode===null)child.kill('SIGKILL');}if(backend?.listening)await stop(backend);rmSync(dir,{recursive:true,force:true});}
});
