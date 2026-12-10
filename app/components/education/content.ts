export const systemLabels = {
  articles: "Articles", courses: "Courses", careers: "Careers",
  projects: "Projects", webinars: "Webinars", resources: "Resources",
} as const;

export type ContentSystem = keyof typeof systemLabels;
export interface ContentSummary {
  system: ContentSystem;
  title: string;
  to: string;
  summary?: string;
}
export interface ContentLink {
  label: string;
  to: string;
}

export type DirectoryState = "loading" | "empty" | "error" | "success";

/** A successful request with no records is an empty state, not an empty grid. */
export function resolveDirectoryState(state: DirectoryState, itemCount: number): DirectoryState {
  return state === "success" && itemCount === 0 ? "empty" : state;
}
