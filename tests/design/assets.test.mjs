import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const root=new URL('../../',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('engineering/design-assets.json',root),'utf8'));
for(const [path,expected] of Object.entries(manifest.gitBlobHashes)){test('exact upstream asset '+path,()=>{const bytes=readFileSync(new URL(path,root));const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');assert.equal(sha,expected);if(path.endsWith('.woff2'))assert.equal(bytes.subarray(0,4).toString(),'wOF2');if(path.endsWith('.svg')){assert.match(bytes.toString(),/^<svg /);assert.doesNotMatch(bytes.toString(),/<script|onload=|<foreignObject/i);}});}
