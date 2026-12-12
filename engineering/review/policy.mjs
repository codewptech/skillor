export const REPO = 'codewptech/skillor';
const sha = /^[a-f0-9]{40}$/;
export function candidate(pr, expectedHead, expectedBase) {
  if (!pr || pr.state !== 'open' || pr.draft || pr.base?.ref !== 'development') throw Error('Not an open ready development PR');
  if (pr.base?.repo?.full_name !== REPO || pr.head?.repo?.full_name !== REPO) throw Error('Foreign repository rejected');
  if (!sha.test(expectedHead) || !sha.test(expectedBase) || pr.head.sha !== expectedHead || pr.base.sha !== expectedBase) throw Error('Stale or invalid candidate');
  if (!Number.isSafeInteger(pr.number) || pr.number < 1) throw Error('Invalid PR number');
  return {number: pr.number, head: expectedHead, base: expectedBase, name: 'skillor-review-pr' + pr.number + '-' + expectedHead.slice(0,12)};
}
export function currentSpace(space, c) {
  return space?.repository?.full_name === REPO && space.display_name === c.name && space.idle_timeout_minutes === 5;
}
export function exactEvidence({candidate: c, head, base, commit, check, reviewer, author, approved}) {
  return !!(c && head === c.head && base === c.base && commit === c.head && check === 'success' && reviewer && author && reviewer !== author && approved === true);
}
