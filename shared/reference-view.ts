import type {ContentSystem} from "./domain/content-identity.ts";
export type ReferenceSection="learn"|"articles"|"careers"|"projects"|"webinars"|"resources";
export interface PublicFileMeta {fileName:string;mimeType:string;size:number}
export interface PublicWebinarMeta {startsAt?:string;endsAt?:string;timeZone?:string;eventState:string}
export interface ReferenceCard {system:ContentSystem;title:string;summary:string;to:string;kind?:"lesson";courseTitle?:string;webinar?:PublicWebinarMeta;files?:PublicFileMeta[]}
export interface ReferenceLessonLink {title:string;summary:string;to:string;publicId:string;slug:string}
export interface ReferenceModule {title:string;lessons:ReferenceLessonLink[]}
export interface ReferenceBlock {id:string;title:string;paragraphs:string[];items?:string[]}
export interface ReferenceHome {kind:"home";sections:{section:ReferenceSection;system:ContentSystem;items:ReferenceCard[]}[]}
export interface ReferenceDirectory {kind:"directory";section:ReferenceSection|"search";items:ReferenceCard[];total:number;current:number;pages:number;query:string;filter:string;event:string;category?:string;categoryOptions?:string[]}
export interface MediaReference {publicId:string;label:string;presentation?:"DOWNLOAD"|"IMAGE"|"VIDEO";description?:string|null;asset:{fileName:string;mimeType:string;size:number}}
export interface PracticeReference {publicId:string;kind:"SINGLE"|"MULTIPLE"|"NUMERIC";prompt:string;stimulus?:string|null;choices:string[]}
export interface LearningAction {action:string;label:string}
export interface ReferenceDetail {kind:"detail";section:Exclude<ReferenceSection,"learn">;system:ContentSystem;title:string;summary:string;blocks:ReferenceBlock[];related:ReferenceCard[];canonical:string;markdown?:string;requiresSignIn?:boolean;signInAvailable?:boolean;databaseContent?:boolean;publicId?:string;authenticated?:boolean;actions?:LearningAction[];attachments?:MediaReference[];suggestedApproach?:string;webinar?:{startsAt?:string;endsAt?:string;timeZone?:string;eventState:string;speaker?:string;registered?:boolean}}
export interface ReferenceCourse {kind:"course";title:string;summary:string;intro:string;introMarkdown?:string;attachments?:MediaReference[];authenticated?:boolean;modules:ReferenceModule[];related:ReferenceCard[];canonical:string}
export interface ReferenceLesson {kind:"lesson";title:string;summary:string;courseTitle:string;coursePath:string;modules:ReferenceModule[];moduleTitle:string;body?:ReferenceBlock[];notes?:string[];markdown?:string;notesMarkdown?:string;attachments?:MediaReference[];practice?:PracticeReference[];practiceAvailable?:boolean;authenticated?:boolean;signInAvailable?:boolean;previous?:ReferenceLessonLink;next?:ReferenceLessonLink;canonical:string;requiresSignIn:boolean}
export interface ReferenceSupport {kind:"support";page:"about"|"guidance"|"contact"|"privacy"|"terms";title:string;summary:string;blocks:ReferenceBlock[]}
export type ReferenceView=ReferenceHome|ReferenceDirectory|ReferenceDetail|ReferenceCourse|ReferenceLesson|ReferenceSupport;
