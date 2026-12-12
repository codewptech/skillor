import test from 'node:test';
import assert from 'node:assert/strict';
import {candidate,currentSpace,exactEvidence,REPO} from '../policy.mjs';
const h='a'.repeat(40),b='b'.repeat(40);
const pr=()=>({number:42,state:'open',draft:false,head:{sha:h,repo:{full_name:REPO}},base:{sha:b,ref:'development',repo:{full_name:REPO}}});
test('pins exact candidate',()=>assert.deepEqual(candidate(pr(),h,b),{number:42,head:h,base:b,name:'skillor-review-pr42-aaaaaaaaaaaa'}));
for(const [label,mutate] of [['closed',p=>p.state='closed'],['draft',p=>p.draft=true],['wrong target',p=>p.base.ref='main'],['fork',p=>p.head.repo.full_name='other/fork'],['stale head',p=>p.head.sha=b],['stale base',p=>p.base.sha=h],['bad number',p=>p.number=0]]) test('rejects '+label,()=>{const p=pr();mutate(p);assert.throws(()=>candidate(p,h,b));});
test('requires five minute idle',()=>{const c=candidate(pr(),h,b);assert.equal(currentSpace({repository:{full_name:REPO},display_name:c.name,idle_timeout_minutes:5},c),true);assert.equal(currentSpace({repository:{full_name:REPO},display_name:c.name,idle_timeout_minutes:30},c),false);});
test('evidence tied to author, reviewer and exact head/base',()=>{const c=candidate(pr(),h,b), e={candidate:c,head:h,base:b,commit:h,check:'success',reviewer:'reviewer',author:'author',approved:true};assert.equal(exactEvidence(e),true);for(const x of [{head:b},{base:h},{commit:b},{check:'failure'},{reviewer:'author'},{approved:false}])assert.equal(exactEvidence({...e,...x}),false);});
