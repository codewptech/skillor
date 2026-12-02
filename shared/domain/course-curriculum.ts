import { isPublicationEligible, type Publication } from "./content-access.ts";
import type { ContentIdentity, InternalContentId } from "./content-identity.ts";

export interface Lesson<Media = unknown, Panel = unknown>
  extends ContentIdentity, Publication {
  readonly moduleId: InternalContentId;
  readonly media?: Media;
  readonly panels?: readonly Panel[];
}

export interface CourseModule<Media = unknown, Panel = unknown>
  extends ContentIdentity, Publication {
  readonly courseId: InternalContentId;
  readonly lessons: readonly Lesson<Media, Panel>[];
}

export interface Course<Media = unknown, Panel = unknown>
  extends ContentIdentity, Publication {
  readonly modules: readonly CourseModule<Media, Panel>[];
}

export function moduleBelongsToCourse(
  module: CourseModule,
  course: Course,
): boolean {
  return module.courseId.toLowerCase() === course.internalId.toLowerCase();
}

export function lessonBelongsToCourse(
  lesson: Lesson,
  module: CourseModule,
  course: Course,
): boolean {
  return (
    moduleBelongsToCourse(module, course) &&
    lesson.moduleId.toLowerCase() === module.internalId.toLowerCase()
  );
}

/** Input arrays carry the curriculum order. Selection does not mutate them. */
export function publishedCurriculum<Media, Panel>(
  course: Course<Media, Panel>,
) {
  const modules = course.modules
    .filter(
      (module) =>
        moduleBelongsToCourse(module, course) &&
        isPublicationEligible(module, [course]),
    )
    .map((module) => ({
      ...module,
      lessons: module.lessons.filter(
        (lesson) =>
          lessonBelongsToCourse(lesson, module, course) &&
          isPublicationEligible(lesson, [course, module]),
      ),
    }));
  const lessons = modules.flatMap((module) => module.lessons);
  return {
    modules,
    lessons,
    moduleCount: modules.length,
    lessonCount: lessons.length,
  };
}

export function adjacentPublishedLessons<Media, Panel>(
  course: Course<Media, Panel>,
  lessonId: InternalContentId,
) {
  const { lessons } = publishedCurriculum(course);
  const index = lessons.findIndex(
    (lesson) => lesson.internalId.toLowerCase() === lessonId.toLowerCase(),
  );
  if (index === -1) return;
  return { previous: lessons[index - 1], next: lessons[index + 1] };
}
