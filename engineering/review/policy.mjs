export const REPO='codewptech/skillor';
export const SHA=/^[0-9a-f]{40}$/;
export const NAME=/^[a-z0-9][a-z0-9-]{0,125}$/;
export const combinedLabel='skillor-review-combined-v3';
export const specificLabel=n=>'skillor-review-pr-'+n+'-v3';
export function candidate(pr,n){if(!pr||pr.number!==n||pr.state!=='open'||pr.base?.ref!=='development'||pr.base?.repo?.full_name!==REPO||pr.head?.repo?.full_name!==REPO||!SHA.test(pr.head.sha||'')||!SHA.test(pr.base.sha||'')||['main','development'].includes(pr.head.ref))throw Error('Not an open same-repository development candidate');return {number:n,head:pr.head.sha,base:pr.base.sha,branch:pr.head.ref};}
export function owned(s,label){return !!(s?.repository?.full_name===REPO&&NAME.test(s.name||'')&&s.display_name===label);}
export function clean(s){return s?.git_status?.has_uncommitted_changes===false&&s?.git_status?.has_unpushed_changes===false;}
export function stopped(s){return ['Shutdown','Stopped','Archived'].includes(s?.state);}
export function exactReview(pr,head,base){return pr.head===head&&pr.base===base;}
export function previewUrl(s){if(!NAME.test(s?.name||''))throw Error('Invalid provider name');return 'https://'+s.name+'-3000.app.github.dev/';}
export function selectSpace(spaces,label){const found=spaces.filter(s=>owned(s,label));if(found.length>1)throw Error('Duplicate managed Codespaces: reconcile before proceeding');return found[0]??null;}
