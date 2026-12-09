import assert from "node:assert/strict";
import { test } from "node:test";
import {
  allItems,
  filterItems,
  reviewContentSummary,
  sections,
} from "../app/utils/review-content.ts";

test("review discovery projects only explicitly public card fields", () => {
  const source = {
    system: "articles",
    title: "Visible title",
    publicSummary: "Visible description",
    slug: "sample-1",
    publicId: "00000000-0000-4000-8000-000000000001",
    published: true,
    body: "Protected fixture body",
    download: "/protected/fixture.pdf",
    media: { url: "/protected/fixture.mp4" },
  };
  assert.deepEqual(reviewContentSummary(source, "articles", 1), {
    system: "articles",
    title: "Visible title",
    summary: "Visible description",
    to: "/articles/sample-1",
  });
  assert.equal(
    reviewContentSummary({ ...source, published: false }, "articles", 1),
    undefined,
  );
  assert.equal(reviewContentSummary(source, "learn", 1), undefined);
  assert.equal(reviewContentSummary(source, "articles", -1), undefined);
});

test("all six review sections retain existing sample URLs and scoped search", () => {
  assert.equal(allItems.length, 12);
  for (const [section, system] of Object.entries(sections)) {
    const items = filterItems("", section);
    assert.deepEqual(
      items.map(({ to }) => to),
      [`/${section}/sample-1`, `/${section}/sample-2`],
    );
    assert.ok(items.every((item) => item.system === system));
  }
  assert.equal(
    filterItems("BUSINESS FOUNDATIONS", "learn")[0]?.to,
    "/learn/sample-1",
  );
  assert.deepEqual(filterItems("BUSINESS FOUNDATIONS", "articles"), []);
});
