export const sectionNames = { learn: "Learn", articles: "Articles", careers: "Careers", projects: "Projects", webinars: "Webinars", resources: "Resources" } as const;
export type Section = keyof typeof sectionNames;
export const systems = { learn: "courses", articles: "articles", careers: "careers", projects: "projects", webinars: "webinars", resources: "resources" } as const;
export const scopes = {
  "d006": { title: "D006 · Homepage and shared controls", description: "Approved hero and discovery design, complete homepage sections and accessible modern controls", target: "/" },
  combined: { title: "Combined review", description: "Full integrated reference experience", target: "/learn" },
  "pr-18": { title: "Accessible starter", description: "Keyboard, skip link, landmarks and responsive navigation", target: "/" },
  "pr-6": { title: "Colour and layout", description: "Light theme, spacing, responsive grids and six content accents", target: "/search" },
  "pr-12": { title: "Typography", description: "Self-hosted Inter and Source Serif 4 with editorial reading", target: "/articles" },
  "pr-23": { title: "Public website shell", description: "Five primary destinations, header search and footer", target: "/" },
  "pr-24": { title: "Educational discovery and reading", description: "Directories, cards, pagination, breadcrumbs and reading", target: "/articles" },
  "pr-25": { title: "Content identity and access", description: "Guest-safe metadata, canonical public identity and publication filtering", target: "/search" },
} as const;
export function reviewScope(value: string) { return scopes[Object.hasOwn(scopes, value) ? value as keyof typeof scopes : "combined"]; }
