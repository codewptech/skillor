import test from 'node:test';
import assert from 'node:assert/strict';
import {classify} from './legacy.mjs';
const root='/workspaces/skillor',home='/home/vscode',uid=1000;
const p=(cwd,args,owner=uid)=>({cwd,args,uid:owner});
const kind=x=>classify(x,root,home,uid);
test('old supervisors and launcher are recognized',()=>{
  for(const f of ['review.mjs','preview-gateway.mjs'])assert.equal(kind(p(root,['node','.devcontainer/'+f])),'supervisor');
  assert.equal(kind(p(root,['bash','.devcontainer/review.sh','start'])),'launcher');
});
test('only exact legacy artifact locations recognized',()=>{
  const a=['node','.output/server/index.mjs'];
  assert.equal(kind(p(home+'/.cache/skillor-review/'+'a'.repeat(40),a)),'runtime');
  assert.equal(kind(p(home+'/.cache/skillor-review/features/'+'b'.repeat(40),a)),'runtime');
  assert.equal(kind(p(home+'/.cache/skillor-review-v2/artifacts/'+'c'.repeat(64),a)),'runtime');
  assert.equal(kind(p(home+'/.cache/skillor-review-v2/artifacts/not-a-hash',a)),null);
});
test('controller, unrelated servers, new preview and other owners excluded',()=>{
  for(const x of [p(root,['node','.devcontainer/controller.mjs']),p(root,['node','.output/server/index.mjs']),p(home+'/.cache/skillor-review-clean/artifacts/'+'a'.repeat(40),['node','.output/server/index.mjs']),p(root,['node','.devcontainer/review.mjs'],2000),p('/other/repo',['node','.devcontainer/review.mjs']),p(root,['node','something','.devcontainer/review.mjs'])])assert.equal(kind(x),null);
});
