import test from 'node:test';import assert from 'node:assert/strict';import {GitHub} from '../github.mjs';
const h='a'.repeat(40),b='b'.repeat(40),c={number:40,head:h,base:b},authors=new Set(['owner']);
const pr={number:40,head:{sha:h},base:{ref:'development',sha:b}};
const check={id:1,name:'Development baseline',head_sha:h,status:'completed',conclusion:'success',app:{id:15368},pull_requests:[pr],check_suite:{id:123},details_url:'https://github.com/codewptech/skillor/actions/runs/456/job/789'};
const run={head_sha:h,event:'pull_request',status:'completed',conclusion:'success',path:'.github/workflows/engineering-review-v1.yml',check_suite_id:123,pull_requests:[pr],triggering_actor:{login:'owner'}};
function fixture(checks=[check],r=run){const g=new GitHub('test-only');g.pages=async()=>checks;g.api=async()=>r;return g;}
test('provider gate requires exact PR head/base and trusted workflow run',async()=>assert.equal(await fixture().baseline(c,authors),true));
test('old base and different PR fail even if head matches',async()=>{for(const p of [{...pr,base:{ref:'development',sha:'c'.repeat(40)}},{...pr,number:41}])assert.equal(await fixture([{...check,pull_requests:[p]}]).baseline(c,authors),false);});
test('wrong actor, workflow or suite fails',async()=>{for(const r of [{...run,triggering_actor:{login:'other'}},{...run,path:'.github/workflows/other.yml'},{...run,check_suite_id:999},{...run,pull_requests:[]}])assert.equal(await fixture([check],r).baseline(c,authors),false);});
test('latest matching failure supersedes older pass',async()=>assert.equal(await fixture([check,{...check,id:2,conclusion:'failure'}]).baseline(c,authors),false));
