// Isolated Development Reference Content only. No real user, protected body,
// media URL or published educational database is connected to this review adapter.
import {cards,publicEntries,canonicalPath,sectionNames,systems,sectionFromPath} from "../../app/utils/reference-preview.ts";
import {isContentSlug,isPublicContentId} from "../../shared/domain/content-identity.ts";
import type {ReferenceView,ReferenceCard,ReferenceModule,ReferenceBlock,ReferenceSupport,ReferenceLessonLink} from "../../shared/reference-view.ts";
type Entry=ReturnType<typeof publicEntries>[number];
type LessonSeed={id:number;slug:string;title:string;summary:string;paragraphs?:string[];notes?:string[]};
const seeds:Record<string,{title:string;lessons:LessonSeed[]}[]>={
  "business-foundations":[
    {title:"How businesses work",lessons:[
      {id:101,slug:"creating-value",title:"Creating value",summary:"Understand the problem a business solves for its customers.",paragraphs:["A business creates value when its customers believe that the benefits of an offer justify its cost. The same product may create different value for different customers.","For a local grocery store, proximity and reliability can matter more than the lowest price. Compare that with an online retailer that competes through convenience and variety."],notes:["Identify the customer and the problem first.","Value is not identical to revenue.","Consider the customer's alternatives."]},
      {id:102,slug:"revenue-and-cost",title:"Revenue and cost",summary:"Distinguish revenue, operating costs and contribution.",paragraphs:["Revenue is the amount earned from selling goods or services; it does not necessarily equal cash collected during the period.","For example, a shop selling 100 units at ₹200 earns ₹20,000 in revenue. If variable cost is ₹120 per unit, contribution before fixed costs is ₹8,000."]}
    ]},
    {title:"Thinking like a manager",lessons:[
      {id:103,slug:"evaluating-trade-offs",title:"Evaluating trade-offs",summary:"Compare alternative operating decisions and explain their assumptions."},
      {id:104,slug:"decision-evidence",title:"Evidence for decisions",summary:"Evaluate information before making a recommendation."}
    ]}
  ],
  "analytical-thinking":[
    {title:"From questions to conclusions",lessons:[
      {id:105,slug:"evidence-and-assumptions",title:"Evidence and assumptions",summary:"Separate observations from assumptions.",paragraphs:["Start with a question that can be investigated. Separate directly observed information from explanations that still need testing.","If customer enquiries fall, compare seasonal demand, pricing and distribution evidence before attributing the change to one cause."]},
      {id:106,slug:"comparing-explanations",title:"Comparing explanations",summary:"Evaluate competing explanations using relevant evidence."}
    ]}
  ]
};
function lessonId(n:number){return "00000000-0000-4000-8000-"+String(n).padStart(12,"0")}
function curriculum(entry:Entry){const prefix=canonicalPath(entry);return (seeds[entry.slug]||[]).map(module=>({title:module.title,lessons:module.lessons.map(l=>({title:l.title,summary:l.summary,publicId:lessonId(l.id),slug:l.slug,to:prefix+"/lessons/"+lessonId(l.id)+"/"+l.slug}))}));}
const support:Record<ReferenceSupport["page"],Omit<ReferenceSupport,"kind"|"page">>={
  about:{title:"About Skillor",summary:"An independent platform for educational discovery and practical learning.",blocks:[{id:"purpose",title:"Our purpose",paragraphs:["Skillor connects educational concepts with practical applications, professional opportunities and thoughtful business decisions.","Explore courses, articles, career guides, projects, webinars and resources as six independent learning systems."]}]},
  guidance:{title:"Learning and career guidance",summary:"Optional educational support, independent of learning access.",blocks:[{id:"support",title:"Explore your options",paragraphs:["Explore career guides, course descriptions and practical projects to understand different professional directions. Guidance is optional and separate from student registration.","A live guidance channel has not been configured for this private preview."]}]},
  contact:{title:"Contact Skillor",summary:"Contact and educational support.",blocks:[{id:"availability",title:"Contact availability",paragraphs:["Verified contact details and a live contact workflow have not been configured for this private preview. No information is collected on this page."]}]},
  privacy:{title:"Privacy policy",summary:"Privacy information — development reference page.",blocks:[{id:"status",title:"Publication status",paragraphs:["The actual privacy policy, retention requirements and account data-processing disclosures require review before publication. This is not the final privacy policy."]}]},
  terms:{title:"Terms of use",summary:"Terms information — development reference page.",blocks:[{id:"status",title:"Publication status",paragraphs:["The final terms of use and account conditions have not been approved for publication. This is not a legal agreement or final policy."]}]}
};
const blockTitles={articles:["Understand the concept","Practical application"],careers:["Understanding the role","Workplace situation"],projects:["Business situation","Your assignment"],webinars:["About this webinar","Discussion topics"],resources:["About this material","How to use it"]} as const;
function detailBlocks(entry:Entry):ReferenceBlock[]{if(entry.section==="learn")return [];const titles=blockTitles[entry.section];return entry.paragraphs.map((p,i)=>({id:i===0?"understand":"apply",title:titles[i]||"Additional information",paragraphs:[p]}))}
function lessonCards():ReferenceCard[]{return publicEntries("learn").flatMap(e=>curriculum(e).flatMap(m=>m.lessons.map(l=>({system:"courses" as const,kind:"lesson" as const,title:l.title,summary:l.summary,to:l.to,courseTitle:e.title}))))}
const filterAliases:Record<string,string>={article:"articles",course:"courses",lesson:"lesson",career:"careers",project:"projects",webinar:"webinars",resource:"resources"};
function normalizedType(s:string){return filterAliases[s]||s}
function matches(item:ReferenceCard,q:string){const words=q.toLowerCase().trim().split(/\s+/).filter(Boolean);return words.every(w=>(item.title+" "+item.summary+" "+(item.courseTitle||"")).toLowerCase().includes(w))}
function related(e:Entry){return cards(e.section).filter(x=>x.to!==canonicalPath(e)).slice(0,3)}
export function referenceView(path:string,query="",type="",page=1,event=""):ReferenceView|undefined{
  if(path==="/")return {kind:"home",sections:(Object.keys(sectionNames) as (keyof typeof sectionNames)[]).map(section=>({section,system:systems[section],items:cards(section)}))};
  const parts=path.split("/").slice(1);
  const section=sectionFromPath(parts[0]||"");
  if(parts.length===1&&Object.hasOwn(support,parts[0]!)){const key=parts[0] as keyof typeof support;return {kind:"support",page:key,...support[key]}}
  if(path==="/search"||(section&&parts.length===1)){
    const global=path==="/search",filter=global?normalizedType(type):"";
    let items:ReferenceCard[]=cards(global?undefined:section);
    if(global||section==="learn"&&query.trim())items=items.concat(lessonCards());
    if(filter==="lesson")items=items.filter(x=>x.kind==="lesson");
    else if(filter)items=items.filter(x=>x.system===filter&&x.kind!=="lesson");
    const eventFilter=section==="webinars"&&["upcoming","past"].includes(event)?event:"";
    if(eventFilter)items=[]; // No real event dates, recordings or registrations supplied.
    items=items.filter(x=>matches(x,query));
    const pages=Math.max(1,Math.ceil(items.length/6)),current=Number.isSafeInteger(page)&&page>0?Math.min(page,pages):1;
    return {kind:"directory",section:global?"search":section!,items:items.slice((current-1)*6,current*6),total:items.length,current,pages,query,filter,event:eventFilter};
  }
  if(!section||!isPublicContentId(parts[1])||!isContentSlug(parts[2]))return;
  const entry=publicEntries(section).find(e=>e.publicId===parts[1]?.toLowerCase());
  if(!entry)return;
  const canonical=canonicalPath(entry);
  if(parts.length===3){
    if(entry.section==="learn")return {kind:"course",title:entry.title,summary:entry.summary,intro:entry.paragraphs[0]||"",modules:curriculum(entry),related:related(entry),canonical};
    return {kind:"detail",section:entry.section,system:entry.system,title:entry.title,summary:entry.summary,blocks:detailBlocks(entry),related:related(entry),canonical};
  }
  if(section!=="learn"||parts.length!==6||parts[3]!=="lessons"||!isPublicContentId(parts[4])||!isContentSlug(parts[5]))return;
  const modules=curriculum(entry),lessons=modules.flatMap(m=>m.lessons),idx=lessons.findIndex(l=>l.publicId===parts[4]?.toLowerCase());
  if(idx<0)return;
  const lesson=lessons[idx]!,module=modules.find(m=>m.lessons.includes(lesson))!,seed=seeds[entry.slug]!.flatMap(m=>m.lessons).find(l=>lessonId(l.id)===lesson.publicId)!;
  const requiresSignIn=!seed.paragraphs;
  const body=requiresSignIn?undefined:[{id:"lesson-content",title:"Understanding the concept",paragraphs:seed.paragraphs!}];
  return {kind:"lesson",title:lesson.title,summary:lesson.summary,courseTitle:entry.title,coursePath:canonical,modules,moduleTitle:module.title,body,notes:requiresSignIn?undefined:seed.notes,previous:lessons[idx-1],next:lessons[idx+1],canonical:lesson.to,requiresSignIn};
}
