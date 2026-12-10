import {test} from "node:test";
import assert from "node:assert/strict";
import {referenceView} from "../../server/services/reference-experience.ts";
const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const course="/learn/"+id(1)+"/business-foundations";
const lesson=n=>course+"/lessons/"+id(n)+"/"+({101:"creating-value",102:"revenue-and-cost",103:"evaluating-trade-offs",104:"decision-evidence"}[n]);
test("D004 complete navigation and six independent systems",()=>{
  assert.equal(referenceView("/").sections.length,6);
  for(const section of ["learn","articles","careers","projects","webinars","resources"])assert.equal(referenceView("/"+section).kind,"directory");
  for(const page of ["guidance","about","contact","privacy","terms"])assert.equal(referenceView("/"+page).kind,"support");
  assert.equal(referenceView("/topics"),undefined);
});
test("D004 identity is stable; unpublished and mismatched nested identities fail closed",()=>{
  assert.equal(referenceView("/articles/"+id(3)+"/older-slug").canonical,"/articles/"+id(3)+"/working-capital");
  assert.equal(referenceView("/articles/"+id(90)+"/unpublished-reference"),undefined);
  assert.equal(referenceView("/careers/"+id(3)+"/working-capital"),undefined);
  assert.equal(referenceView(course+"/lessons/"+id(105)+"/evidence-and-assumptions"),undefined);
});
test("D005 published curriculum, guest-safe protected lesson metadata and adjacency",()=>{
  const c=referenceView(course);assert.equal(c.kind,"course");assert.equal(c.modules.length,2);
  assert.equal(c.modules.flatMap(m=>m.lessons).length,4);
  const open=referenceView(lesson(101));assert.equal(open.requiresSignIn,false);assert.ok(open.body?.length);assert.equal(open.next.to,lesson(102));
  const blocked=referenceView(lesson(103));assert.equal(blocked.requiresSignIn,true);assert.equal(blocked.body,undefined);assert.equal(blocked.notes,undefined);assert.equal(blocked.previous.to,lesson(102));
});
test("D004 and D005 basic search includes seven result types, scoped search, publication and bounded pages",()=>{
  const search=referenceView("/search");assert.equal(search.total,16);assert.equal(search.items.length,6);assert.equal(search.pages,3);
  assert.equal(referenceView("/search","","lesson").total,6);
  assert.equal(referenceView("/search","","article").total,2);
  assert.equal(referenceView("/articles","unpublished").total,0);
  assert.equal(referenceView("/articles","creating value").total,0);
  assert.equal(referenceView("/learn","creating value").total,1);
  assert.equal(referenceView("/webinars","","",1,"upcoming").total,0);
});
