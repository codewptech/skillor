import type { ContentSummary } from "~/components/education/content";
export const sections = { learn: "courses", articles: "articles", careers: "careers", projects: "projects", webinars: "webinars", resources: "resources" } as const;
export const labels = { learn: "Learn", articles: "Articles", careers: "Careers", projects: "Projects", webinars: "Webinars", resources: "Resources" } as const;
export type Section = keyof typeof sections;
export function isSection(value: string): value is Section { return Object.hasOwn(sections, value); }
const samples: Record<Section, [string,string][]> = {
 learn: [["Business foundations","Explore how businesses create and deliver value."],["Professional communication","Explore clear communication in a workplace."]],
 articles: [["Understanding business models","An example of editorial reading and article discovery."],["Revenue and costs","An example of a business concept explained in writing."]],
 careers: [["Marketing roles","Explore a sample career description."],["Business analysis","Explore another sample career path."]],
 projects: [["Customer research","An example of a practical business investigation."],["Market comparison","An example of a structured business task."]],
 webinars: [["Introduction to business","A sample session listing; no event is scheduled."],["Career exploration","A sample webinar listing; no registration is available."]],
 resources: [["Business glossary","A sample reference listing; no file is available."],["Study planning","A sample learning resource listing."]],
};
export const allItems: ContentSummary[] = (Object.keys(sections) as Section[]).flatMap(s => samples[s].map(([title,summary],i)=>({system:sections[s],title,summary,to:`/${s}/sample-${i+1}`})));
export function filterItems(q: string, section?: Section) { return allItems.filter(i => (!section || i.system === sections[section]) && (!q || (i.title+" "+i.summary).toLowerCase().includes(q.toLowerCase()))); }
