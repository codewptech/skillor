import { canonicalContentPath, isPublicContentId, type ContentSystem } from "../../shared/domain/content-identity.ts";
import { publicDiscoveryMetadata } from "../../shared/domain/content-access.ts";
export const sectionNames = { learn: "Learn", articles: "Articles", careers: "Careers", projects: "Projects", webinars: "Webinars", resources: "Resources" } as const;
export type Section = keyof typeof sectionNames;
export const systems = { learn: "courses", articles: "articles", careers: "careers", projects: "projects", webinars: "webinars", resources: "resources" } as const;
export const scopes = {
  combined: { title: "Combined review", description: "Full integrated reference experience", target: "/learn" },
  "pr-18": { title: "Accessible starter", description: "Keyboard, skip link, landmarks and responsive navigation", target: "/" },
  "pr-6": { title: "Colour and layout", description: "Light theme, spacing, responsive grids and six content accents", target: "/search" },
  "pr-12": { title: "Typography", description: "Self-hosted Inter and Source Serif 4 with editorial reading", target: "/articles" },
  "pr-23": { title: "Public website shell", description: "Five primary destinations, header search and footer", target: "/" },
  "pr-24": { title: "Educational discovery and reading", description: "Directories, cards, pagination, breadcrumbs and reading", target: "/articles" },
  "pr-25": { title: "Content identity and access", description: "Guest-safe metadata, canonical public identity and publication filtering", target: "/search" },
} as const;
export function reviewScope(value: string) { return scopes[Object.hasOwn(scopes, value) ? value as keyof typeof scopes : "combined"]; }
function publicId(n: number) {
  const value = "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
  if (!isPublicContentId(value)) throw new Error("Invalid reference identity");
  return value;
}
type Entry = { section: Section; system: ContentSystem; publicId: ReturnType<typeof publicId>; slug: string; title: string; summary: string; paragraphs: readonly string[]; published: boolean };
const raw: Array<[Section, string, string, string, string[]]> = [
  ["learn", "business-foundations", "Business foundations", "Explore how businesses create value, earn revenue and make operating decisions.", ["A business brings together people, resources and decisions to solve a problem for customers. Revenue measures the value exchanged, while costs represent resources consumed.", "Compare a neighbourhood retailer with an online service. Identify the customer, the value offered, the resources needed and the main uncertainty. Both models can succeed under different assumptions."]],
  ["learn", "analytical-thinking", "Analytical thinking", "Learn to separate evidence, assumptions and conclusions.", ["Begin with a clear question. Identify which facts are known and which must be investigated before choosing a course of action.", "Test competing explanations with evidence. A good recommendation makes its assumptions explicit."]],
  ["articles", "working-capital", "Understanding working capital", "A practical introduction to cash, receivables, inventory and short-term obligations.", ["A profitable business can run out of cash if customer receipts arrive after supplier payments. Working capital provides a way to examine short-term operating resources.", "Consider a retailer with seasonal inventory. More stock may improve availability but also ties up cash. Compare the trade-off against expected demand and replenishment time."]],
  ["articles", "customer-value", "Customer value and pricing", "Why customers buy and how price affects the business model.", ["Customers compare expected benefits with price, time, convenience and risk. Different segments may place different weights on those factors.", "A pricing decision should consider contribution, capacity and customer response, rather than simply copying a competitor."]],
  ["careers", "business-analyst", "Business analyst", "Explore the work, skills and professional responsibilities of a business analyst.", ["Business analysts investigate problems, clarify requirements and connect business needs to evidence.", "Explain a process, identify a bottleneck and propose a measurable improvement."]],
  ["careers", "marketing-analyst", "Marketing analyst", "Explore research, measurement and customer insight.", ["Marketing analysis connects customer behaviour with business decisions.", "Compare two campaigns using relevant metrics and explain what the data cannot establish."]],
  ["projects", "retail-margin", "Retail margin analysis", "Practise analysing sales mix and contribution using synthetic business data.", ["Start with a fictional retailer selling three products. Compare sales volume, price and variable cost.", "Explain which product mix improves contribution and what assumptions your recommendation relies on."]],
  ["projects", "service-process", "Service process review", "Map a customer journey and identify a practical process improvement.", ["Draw a simple process from enquiry to delivery. Identify waiting time and repeated steps.", "Recommend one change and define a measurable success criterion."]],
  ["webinars", "business-decisions", "How businesses make decisions", "Reference webinar overview: explore uncertainty and evidence.", ["This demonstrates an event information page, not a scheduled live event.", "The reference learning objective is to compare alternatives under practical constraints. Registration and joining are not connected."]],
  ["resources", "analysis-checklist", "Business analysis checklist", "Reference resource overview for structured problem solving.", ["Define the question, gather evidence, compare options and explain trade-offs.", "This reference page does not offer a real downloadable file. Protected download integration remains a separate contract."]],
];
const entries: Entry[] = raw.map(([section,slug,title,summary,paragraphs],i)=>({section,system:systems[section],publicId:publicId(i+1),slug,title,summary,paragraphs,published:true}));
entries.push({section:"articles",system:"articles",publicId:publicId(90),slug:"unpublished-reference",title:"Unpublished reference",summary:"Excluded from discovery",paragraphs:[],published:false});
export function canonicalPath(e: Entry) { return canonicalContentPath(e,({publicId,slug})=>"/"+e.section+"/"+publicId+"/"+slug); }
export function publicEntries(section?: Section, query="", filter="") {
  const words=query.trim().toLowerCase().slice(0,200).split(/\s+/).filter(Boolean);
  return entries.filter(e=>{const m=publicDiscoveryMetadata(e);return !!m&&(!section||e.section===section)&&(!filter||e.system===filter)&&words.every(w=>(m.title+" "+e.summary).toLowerCase().includes(w));});
}
export function cards(section?: Section,query="",filter="") {return publicEntries(section,query,filter).map(e=>({system:e.system,title:e.title,summary:e.summary,to:canonicalPath(e)}));}
export function findEntry(path:string) {return publicEntries().find(e=>canonicalPath(e)===path);}
export function sectionFromPath(value:string): Section|undefined {return Object.hasOwn(sectionNames,value)?value as Section:undefined;}
