import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
export class State {
  constructor(file){this.file=file;mkdirSync(dirname(file),{recursive:true,mode:0o700});try{this.rows=JSON.parse(readFileSync(file,'utf8'));if(!this.rows||Array.isArray(this.rows)||typeof this.rows!=='object')throw Error('Invalid state');}catch(e){if(e.code!=='ENOENT')throw e;this.rows={};}}
  save(){const tmp=this.file+'.tmp';writeFileSync(tmp,JSON.stringify(this.rows,null,2)+'\n',{mode:0o600});renameSync(tmp,this.file);}
  put(row){this.rows[row.number]=row;this.save();return row;}
  remove(n){delete this.rows[n];this.save();}
}
