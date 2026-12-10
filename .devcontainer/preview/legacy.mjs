import {readFile,readdir,readlink,lstat,realpath,rm} from 'node:fs/promises';
import {join,basename,resolve} from 'node:path';
import {createServer} from 'node:net';

const inside=(p,d)=>p===d||p.startsWith(d+'/');
const hash40=/^[a-f0-9]{40}$/;
const hash64=/^[a-f0-9]{64}$/;
export function classify(p,root,home,uid){
  if(p.uid!==uid||!p.cwd||!p.args?.length)return null;
  const old=join(home,'.cache/skillor-review'), v2=join(home,'.cache/skillor-review-v2');
  const exe=basename(p.args[0]), arg=p.args[1];
  if(p.cwd===root&&exe==='node'&&['.devcontainer/review.mjs','.devcontainer/preview-gateway.mjs'].includes(arg))return 'supervisor';
  if(p.cwd===root&&['bash','sh'].includes(exe)&&['.devcontainer/review.sh','.devcontainer/preview-launch.sh'].includes(arg))return 'launcher';
  if(exe!=='node'||arg!=='.output/server/index.mjs'||p.args.length!==2)return null;
  const parts=p.cwd.split('/');
  const parent=parts.slice(0,-1).join('/'),leaf=parts.at(-1);
  if((parent===old||parent===join(old,'features'))&&hash40.test(leaf))return 'runtime';
  if(parent===join(v2,'artifacts')&&hash64.test(leaf))return 'runtime';
  return null;
}
async function inspect(pid){
  try{
    const dir='/proc/'+pid;
    const [raw,cwd,cmd,info]=await Promise.all([readFile(join(dir,'stat'),'utf8'),readlink(join(dir,'cwd')),readFile(join(dir,'cmdline'),'utf8'),lstat(dir)]);
    const fields=raw.slice(raw.lastIndexOf(')')+2).split(' ');
    return {pid,uid:info.uid,cwd,args:cmd.split('\0').filter(Boolean),start:fields[19]};
  }catch{return null}
}
async function processes(){return (await Promise.all((await readdir('/proc')).filter(x=>/^\d+$/.test(x)).map(x=>inspect(Number(x))))).filter(Boolean)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function retire(p,kind,root,home,uid){
  const same=async()=>{const q=await inspect(p.pid);return q?.start===p.start&&classify(q,root,home,uid)===kind};
  if(!await same())return;
  try{process.kill(p.pid,'SIGTERM')}catch(e){if(e.code!=='ESRCH')throw e}
  for(let i=0;i<80;i++){if(!await same())return;await sleep(100)}
  if(await same())try{process.kill(p.pid,'SIGKILL')}catch(e){if(e.code!=='ESRCH')throw e}
  for(let i=0;i<30;i++){if(!await same())return;await sleep(100)}
  throw Error('Legacy process did not stop: '+p.pid);
}
function free(port){return new Promise((ok,bad)=>{const s=createServer();s.once('error',bad);s.listen(port,'127.0.0.1',()=>s.close(ok))})}
export async function retireLegacy(root,home){
  root=await realpath(root);home=await realpath(home);
  const uid=process.getuid(),dirs=['skillor-review','skillor-review-v2'].map(n=>join(home,'.cache',n));
  if(resolve(home)!==home)throw Error('Unexpected home');
  // Never traverse a symlink or remove data that belongs to another account.
  for(const d of dirs){const s=await lstat(d).catch(e=>{if(e.code==='ENOENT')return null;throw e});if(s&&(!s.isDirectory()||s.isSymbolicLink()||s.uid!==uid||await realpath(d)!==d))throw Error('Unsafe legacy cache: '+d)}
  for(const kind of ['launcher','supervisor','runtime']){
    for(const p of await processes())if(classify(p,root,home,uid)===kind)await retire(p,kind,root,home,uid);
  }
  // A non-review listener, an in-flight unknown process, or another user's process blocks deletion.
  for(const p of await processes())if(dirs.some(d=>inside(p.cwd,d)))throw Error('Process still using legacy cache: '+p.pid);
  for(const port of [...Array.from({length:7},(_,i)=>3000+i),...Array.from({length:6},(_,i)=>3101+i)])await free(port).catch(()=>{throw Error('Unidentified listener at '+port+'; no cache removal')});
  for(const d of dirs)await rm(d,{recursive:true,force:true});
}
