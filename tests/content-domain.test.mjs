import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canonicalContentPath,
  isContentSlug,
  isInternalContentId,
  isPublicContentId,
} from "../shared/domain/content-identity.ts";
import {
  canParticipateInWebinar,
  canReadContent,
  canUseProtectedContent,
  isPublicationEligible,
  publicDiscoveryMetadata,
  safeAuthenticationReturnPath,
} from "../shared/domain/content-access.ts";
import {
  adjacentPublishedLessons,
  lessonBelongsToCourse,
  moduleBelongsToCourse,
  publishedCurriculum,
} from "../shared/domain/course-curriculum.ts";

function identity(number, slug = "reading-comprehension") {
  const suffix = String(number).padStart(12, "0");
  return {
    internalId: "01900000-0000-7000-8000-" + suffix,
    publicId: "00000000-0000-4000-8000-" + suffix,
    slug,
  };
}

test("validate UUID versions, variants and English lowercase slug syntax", () => {
  const { internalId, publicId } = identity(1);
  assert.ok(isInternalContentId(internalId));
  assert.ok(isPublicContentId(publicId));
  assert.ok(isPublicContentId("A0000000-0000-4000-B000-000000000000"));
  assert.equal(isPublicContentId(internalId), false);
  assert.equal(isInternalContentId(publicId), false);
  assert.equal(isPublicContentId(publicId.replace("-8000-", "-c000-")), false);
  assert.equal(isPublicContentId(" " + publicId), false);
  assert.equal(isContentSlug("cat-2026-number-systems"), true);
  for (const invalid of [
    "",
    "CAT",
    "-cat",
    "cat-",
    "cat--math",
    "café",
    "cat/math",
    "cat math",
  ]) {
    assert.equal(isContentSlug(invalid), false);
  }
});

test("duplicate titles and slugs still resolve to different public identities", () => {
  const route = ({ publicId, slug }) => `/articles/${slug}/${publicId}`;
  const a = { ...identity(1), title: "Reading comprehension" };
  const b = { ...identity(2), title: a.title };
  assert.notEqual(
    canonicalContentPath(a, route),
    canonicalContentPath(b, route),
  );
  const upper = { ...a, publicId: "A0000000-0000-4000-B000-000000000000" };
  assert.equal(
    canonicalContentPath(upper, route),
    `/articles/${a.slug}/${upper.publicId.toLowerCase()}`,
  );
  assert.throws(() =>
    canonicalContentPath(a, () => "/articles/reading-comprehension"),
  );
  assert.throws(() =>
    canonicalContentPath(a, ({ publicId }) => "//external.invalid/" + publicId),
  );
  assert.throws(() => canonicalContentPath({ ...a, slug: "../draft" }, route));
});

test("canonical paths require complete public identity values", () => {
  const item = identity(1, "reading");
  const { publicId, slug } = item;
  for (const path of [
    `/articles/reading-guide/${publicId}0`,
    `/articles/reading-guide/${publicId}`,
    `/articles/${slug}/${publicId}0`,
    `/articles/${slug}/draft-${publicId}`,
    `/articles/${slug}-guide-${publicId}`,
  ]) {
    assert.throws(() => canonicalContentPath(item, () => path), TypeError);
  }
  for (const path of [
    `/articles/${slug}/${publicId}`,
    `/articles/${publicId}/${slug}`,
    `/articles/${slug}-${publicId}`,
    `/articles/${publicId}-${slug}`,
  ]) {
    assert.equal(
      canonicalContentPath(item, () => path),
      path,
    );
  }
});

const published = { published: true };
const draft = { published: false };

test("guest discovery projects only public metadata across all six content systems", () => {
  for (const system of [
    "articles",
    "courses",
    "careers",
    "projects",
    "webinars",
    "resources",
  ]) {
    const content = {
      ...identity(1),
      ...published,
      system,
      title: "Example",
      body: "protected body",
      media: { storageKey: "private/media" },
    };
    assert.deepEqual(publicDiscoveryMetadata(content), {
      system,
      title: content.title,
      publicId: content.publicId,
      slug: content.slug,
    });
    assert.equal(publicDiscoveryMetadata({ ...content, ...draft }), undefined);
    assert.equal(publicDiscoveryMetadata(content, [draft]), undefined);
  }
});

test("publication, body access, practice, downloads and webinar eligibility are separate", () => {
  assert.equal(canReadContent(published, "open", false), true);
  assert.equal(canReadContent(published, "authenticated", false), false);
  assert.equal(canReadContent(published, "authenticated", true), true);
  assert.equal(canReadContent(draft, "authenticated", true), false);
  assert.equal(
    canReadContent(published, "authenticated", true, [published, draft]),
    false,
  );
  assert.equal(isPublicationEligible(published, [published, published]), true);
  assert.equal(canUseProtectedContent(published, false), false);
  assert.equal(canUseProtectedContent(published, true), true);
  assert.equal(canUseProtectedContent(published, true, [draft]), false);
  assert.equal(canParticipateInWebinar(published, true, true), true);
  assert.equal(canParticipateInWebinar(published, true, false), false);
  assert.equal(canParticipateInWebinar(published, false, true), false);
  assert.equal(canParticipateInWebinar(draft, true, true), false);
});

test("authentication return paths retain local queries and fragments and reject external targets", () => {
  assert.equal(
    safeAuthenticationReturnPath("/courses?q=reading%20skills#module"),
    "/courses?q=reading%20skills#module",
  );
  assert.equal(safeAuthenticationReturnPath("/"), "/");
  for (const invalid of [
    null,
    "courses",
    "https://external.invalid",
    "//external.invalid",
    "/\\external.invalid",
    "/%2fexternal.invalid",
    "/%252fexternal.invalid",
    "/a/..//external.invalid",
    "/%0acourses",
    "/courses\n",
  ]) {
    assert.equal(safeAuthenticationReturnPath(invalid), undefined);
  }
});

const courseId = identity(10);
const firstModuleId = identity(11);
const secondModuleId = identity(12);
const lessonA = {
  ...identity(13),
  ...published,
  moduleId: firstModuleId.internalId,
};
const lessonB = {
  ...identity(14),
  ...published,
  moduleId: secondModuleId.internalId,
  media: { reference: "synthetic-video" },
  panels: [{ type: "example", text: "Synthetic worked example" }],
};
const draftLesson = {
  ...identity(15),
  ...draft,
  moduleId: firstModuleId.internalId,
};
const firstModule = {
  ...firstModuleId,
  ...published,
  courseId: courseId.internalId,
  lessons: [lessonA, draftLesson, lessonB],
};
const secondModule = {
  ...secondModuleId,
  ...published,
  courseId: courseId.internalId,
  lessons: [lessonB],
};
const draftModule = {
  ...identity(16),
  ...draft,
  courseId: courseId.internalId,
  lessons: [
    { ...identity(17), ...published, moduleId: identity(16).internalId },
  ],
};
const foreignModule = {
  ...identity(18),
  ...published,
  courseId: identity(99).internalId,
  lessons: [
    { ...identity(19), ...published, moduleId: identity(18).internalId },
  ],
};
const course = {
  ...courseId,
  ...published,
  modules: [firstModule, draftModule, foreignModule, secondModule],
};

test("course ancestry rejects mismatched modules and lessons and unpublished parents", () => {
  assert.equal(moduleBelongsToCourse(firstModule, course), true);
  assert.equal(moduleBelongsToCourse(foreignModule, course), false);
  assert.equal(lessonBelongsToCourse(lessonA, firstModule, course), true);
  assert.equal(lessonBelongsToCourse(lessonB, firstModule, course), false);
  assert.equal(
    lessonBelongsToCourse(foreignModule.lessons[0], foreignModule, course),
    false,
  );
  assert.deepEqual(publishedCurriculum({ ...course, ...draft }), {
    modules: [],
    lessons: [],
    moduleCount: 0,
    lessonCount: 0,
  });
});

test("published curriculum counts and cross-module navigation omit draft and foreign records", () => {
  const result = publishedCurriculum(course);
  assert.equal(result.moduleCount, 2);
  assert.equal(result.lessonCount, 2);
  assert.deepEqual(result.lessons, [lessonA, lessonB]);
  assert.equal(result.lessons[0].media, undefined);
  assert.deepEqual(result.lessons[1].panels, lessonB.panels);
  assert.deepEqual(result.lessons[1].media, lessonB.media);
  assert.deepEqual(adjacentPublishedLessons(course, lessonA.internalId), {
    previous: undefined,
    next: lessonB,
  });
  assert.deepEqual(adjacentPublishedLessons(course, lessonB.internalId), {
    previous: lessonA,
    next: undefined,
  });
  assert.equal(
    adjacentPublishedLessons(course, draftLesson.internalId),
    undefined,
  );
});

test("incremental publication and reordering change navigation without changing identity", () => {
  const newlyPublished = { ...draftLesson, ...published };
  const updated = {
    ...course,
    modules: [
      secondModule,
      { ...firstModule, lessons: [newlyPublished, lessonA] },
    ],
  };
  assert.deepEqual(publishedCurriculum(updated).lessons, [
    lessonB,
    newlyPublished,
    lessonA,
  ]);
  assert.deepEqual(
    adjacentPublishedLessons(updated, newlyPublished.internalId),
    {
      previous: lessonB,
      next: lessonA,
    },
  );
  assert.equal(newlyPublished.publicId, draftLesson.publicId);
  assert.deepEqual(publishedCurriculum(course).lessons, [lessonA, lessonB]);
});


test("publication and protected actions fail closed for non-boolean runtime values", () => {
  for (const invalid of ["false", "true", 1, {}, [], null, undefined]) {
    const malformed = { published: invalid };
    assert.equal(isPublicationEligible(malformed), false);
    assert.equal(isPublicationEligible(published, [malformed]), false);
    assert.equal(canReadContent(malformed, "open", true), false);
    assert.equal(canReadContent(published, "authenticated", invalid), false);
    assert.equal(canUseProtectedContent(published, invalid), false);
    assert.equal(canParticipateInWebinar(published, true, invalid), false);
    assert.equal(canParticipateInWebinar(published, invalid, true), false);
  }
  assert.equal(isPublicationEligible(null), false);
  assert.equal(isPublicationEligible(published, [null]), false);
});

test("guest discovery excludes malformed identities, systems and titles", () => {
  const valid = { ...identity(1), ...published, system: "articles", title: "Example" };
  for (const invalid of [
    { publicId: valid.internalId },
    { publicId: "" },
    { slug: "../private" },
    { system: "unknown" },
    { title: " " },
    { title: null },
    { published: "false" },
  ]) {
    assert.equal(publicDiscoveryMetadata({ ...valid, ...invalid }), undefined);
  }
  assert.ok(publicDiscoveryMetadata(valid));
});
