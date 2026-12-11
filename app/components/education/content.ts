import type {PublicFileMeta,PublicWebinarMeta} from "../../../shared/reference-view";
export const systemLabels={articles:"Articles",courses:"Courses",careers:"Careers",projects:"Projects",webinars:"Webinars",resources:"Resources"} as const;
export type ContentSystem=keyof typeof systemLabels;
export interface ContentSummary {system:ContentSystem;title:string;to:string;summary?:string;kind?:"lesson"|"content";webinar?:PublicWebinarMeta;files?:PublicFileMeta[]}
export interface ContentLink {label:string;to:string}
export type DirectoryState="loading"|"empty"|"error"|"success";
export function resolveDirectoryState(state:DirectoryState,itemCount:number):DirectoryState{return state==="success"&&itemCount===0?"empty":state}
