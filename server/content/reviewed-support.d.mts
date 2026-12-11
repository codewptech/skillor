import type {ReferenceSupport} from "../../shared/reference-view";
export function readReviewedSupport(file:string,page:ReferenceSupport["page"]):Promise<ReferenceSupport>;
export function validateReviewedSupport(value:unknown):Record<ReferenceSupport["page"],ReferenceSupport>;
