import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,access,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {retireLegacy} from './legacy.mjs';
const waitReady=p=>Promise.race([once(p.stdout,'data'),new Promise((_,reject)=>setTimeout(()=>reject(Error('fixture failed to start')),3000))]);
const gone=async path=>access(path).then(()=>false,()=>true);
async function setup(t){
  const base=await mkdtemp(join(tmpdir(),'skillor-legacy-test-')),root=join(base,'repo'),home=join(base,'home'),cache=join(home,'.cache/skillor-review-v2'),dir=join(cache,'artifacts','a'.repeat(64));
  await mkdir(join(dir,'.output/server'),{recursive:true});await mkdir(root);await mkdir(join(root,'.devcontainer'));
  t.after(()=>rm(base,{recursive:true,force:true}));
  return {root,home,cache,dir};
}
const server="import {createServer} from 'node:net';const s=createServer();s.listen(3000,'127.0.0.1',()=>console.log('ready'));\n";
const launch=(t,cwd,args)=>{const p=spawn(process.execPath,args,{cwd,stdio:['ignore','pipe','pipe']});t.after(()=>{if(p.exitCode===null&&p.signalCode===null)p.kill('SIGKILL')});return p};
test('real legacy child is stopped and disposable cache removed',async t=>{
  const x=await setup(t);await writeFile(join(x.dir,'.output/server/index.mjs'),server);
  const p=launch(t,x.dir,['.output/server/index.mjs']);await waitReady(p);
  await retireLegacy(x.root,x.home);
  assert.ok(await gone(x.cache));assert.ok(p.exitCode!==null||p.signalCode!==null);
});
test('unrelated listener is preserved and cache is not deleted',async t=>{
  const x=await setup(t);await writeFile(join(x.root,'unrelated.mjs'),server);
  const p=launch(t,x.root,['unrelated.mjs']);await waitReady(p);
  await assert.rejects(retireLegacy(x.root,x.home),/Unidentified listener/);
  assert.ok(!await gone(x.cache));assert.equal(p.exitCode,null);assert.equal(p.signalCode,null);
});
