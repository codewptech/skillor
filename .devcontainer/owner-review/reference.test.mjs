import {test} from "node:test";
import assert from "node:assert/strict";
import {cards,findEntry,publicEntries,sectionNames} from "../../app/utils/reference-preview.ts";
test("six independent systems and canonical public identity",()=>{
  assert.equal(Object.keys(sectionNames).length,6);
  const list=cards();assert.equal(list.length,10);
  for(const item of list){assert.match(item.to,/^\/[a-z]+\/00000000-0000-4000-8000-\d{12}\/[a-z0-9-]+$/);assert.ok(findEntry(item.to))}
  assert.equal(new Set(list.map(x=>x.system)).size,6);
});
test("global, scoped and filtered results do not include unpublished fixtures",()=>{
  assert.ok(publicEntries(undefined,"business").length>0);
  assert.equal(publicEntries("articles","no-such-result").length,0);
  assert.ok(publicEntries(undefined,"","projects").every(x=>x.system==="projects"));
  assert.equal(publicEntries(undefined,"unpublished").length,0);
  assert.equal(findEntry("/articles/00000000-0000-4000-8000-000000000090/unpublished-reference"),undefined);
});
