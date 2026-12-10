export interface ShellLink {label:string;to:string}
export const primaryLabels=["Learn","Articles","Careers","Projects","Webinars"] as const;
export type PrimaryLabel=(typeof primaryLabels)[number];
export type PrimaryDestinations=Partial<Record<PrimaryLabel,string>>;
export const socialOrder=["YouTube","Instagram","Facebook","LinkedIn"] as const;
export type SocialPlatform=(typeof socialOrder)[number];
export interface FooterGroup {label:string;links:readonly ShellLink[]}
export const primaryDestinations:PrimaryDestinations={Learn:"/learn",Articles:"/articles",Careers:"/careers",Projects:"/projects",Webinars:"/webinars"};
export const learningLinks:readonly ShellLink[]=[{label:"Course catalogue",to:"/learn"},{label:"Resources",to:"/resources"}];
export const footerGroups:readonly FooterGroup[]=[
  {label:"Explore",links:primaryLabels.map(label=>({label,to:primaryDestinations[label]!}))},
  {label:"Learning Support",links:[{label:"Resources",to:"/resources"},{label:"Guidance",to:"/guidance"},{label:"Contact",to:"/contact"}]},
  {label:"About Skillor",links:[{label:"About",to:"/about"},{label:"Privacy policy",to:"/privacy"},{label:"Terms of use",to:"/terms"}]}
];
