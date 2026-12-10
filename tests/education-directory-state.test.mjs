import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveDirectoryState } from "../app/components/education/content.ts";

test("zero results show empty feedback, not a blank success grid", () => {
  assert.equal(resolveDirectoryState("success", 0), "empty");
  assert.equal(resolveDirectoryState("success", 1), "success");
  assert.equal(resolveDirectoryState("success", 12), "success");
});

test("loading, error and explicit empty states retain priority over stale items", () => {
  for (const state of ["loading", "error", "empty"]) {
    assert.equal(resolveDirectoryState(state, 0), state);
    assert.equal(resolveDirectoryState(state, 8), state);
  }
});
