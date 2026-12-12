// D004–D007 shared discovery metadata, not a physical shared content table.
export const domains = [
 { key:'learn', label:'Learn', title:'Learning & courses', singular:'Course', description:'Build knowledge through structured courses and practical learning.', icon:'book-open-duotone' },
 { key:'articles', label:'Articles', title:'Articles & insights', singular:'Article', description:'Explore business concepts, practical knowledge, emerging ideas and professional perspectives.', icon:'article-duotone' },
 { key:'careers', label:'Careers', title:'Career exploration', singular:'Career guide', description:'Understand professional roles, industries and the skills that matter.', icon:'briefcase-duotone' },
 { key:'projects', label:'Projects', title:'Projects & practice', singular:'Project', description:'Apply knowledge to realistic business problems and practical tasks.', icon:'clipboard-text-duotone' },
 { key:'webinars', label:'Webinars', title:'Webinars & workshops', singular:'Webinar', description:'Explore educational sessions, live discussions and recordings.', icon:'video-conference-duotone' },
 { key:'resources', label:'Resources', title:'Learning resources', singular:'Resource', description:'Discover useful guides, templates and learning materials.', icon:'folder-open-duotone' },
] as const
export type Domain = typeof domains[number]['key']
export const homeOrder: readonly Domain[] = ['learn','webinars','articles','careers','projects','resources']
export const primaryNavigation = domains.filter(d => d.key !== 'resources')
export const publicIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export function contentPath(domain: Domain, id: string, slug: string) {
 if (!domains.some(d=>d.key===domain) || !publicIdPattern.test(id) || !slugPattern.test(slug)) throw new Error('Invalid canonical content identity')
 return '/'+domain+'/'+id.toLowerCase()+'/'+slug
}
export interface DiscoveryRecord {
  publicId: string
  slug: string
  title: string
  summary: string
  publishedAt: string
  categories: readonly { id: string; label: string }[]
  access: 'public' | 'account'
}
export interface DirectoryResult { records: DiscoveryRecord[]; categories: { id: string; label: string }[]; total: number }
