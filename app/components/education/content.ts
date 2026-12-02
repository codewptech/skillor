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
