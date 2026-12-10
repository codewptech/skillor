import {systems} from "./reference-presentation.ts";
import type {ReferenceSection,ReferenceCard} from "./reference-view.ts";
export const discovery=[
 {section:"learn",title:"Learn",description:"Structured courses, modules and lessons."},
 {section:"articles",title:"Articles",description:"Ideas, concepts and business insights."},
 {section:"careers",title:"Careers",description:"Explore roles and professional directions."},
 {section:"projects",title:"Projects",description:"Put your knowledge into practice."},
 {section:"webinars",title:"Webinars",description:"Educational sessions and discussions."},
 {section:"resources",title:"Resources",description:"Guides, templates and learning materials."},
] as const;
export const homepageSections=[
 {section:"learn",title:"Courses",description:"Build your understanding through structured learning.",action:"All courses"},
 {section:"webinars",title:"Webinars",description:"Discover educational sessions and discussions.",action:"All webinars"},
 {section:"articles",title:"Articles",description:"Explore business concepts, ideas and perspectives.",action:"All articles"},
 {section:"careers",title:"Careers",description:"Understand professions, responsibilities and career paths.",action:"All careers"},
 {section:"projects",title:"Projects",description:"Put knowledge to work through practical challenges.",action:"All projects"},
 {section:"resources",title:"Resources",description:"Find useful materials for learning and practical work.",action:"All resources"},
] as const;
export const homeLimit=3;
export function selectHomeSections(load:(section:ReferenceSection)=>readonly ReferenceCard[]){
 return homepageSections.map(({section})=>({section,system:systems[section],items:load(section).filter(item=>item.system===systems[section]&&item.kind!=="lesson").slice(0,homeLimit)}));
}
