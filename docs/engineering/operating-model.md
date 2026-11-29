# Skillor engineering operating model
Owner-approved 2026-11-29. Repository coordination is public: do not publish private source notes, personal data, secrets, or unreviewed educational material. Obtain complete approved architecture notes from the owner-provided project bundle; D001–D004 govern current work. Later decisions require intake by HQ.

## Roles
HQ allocates scoped issues and routes architectural questions. SDE01 implements approved frontend; SDE02 verifies and implements authorized systems; SDE03 independently reviews exact candidates and performs QA; SDE04 owns CI, shared dependency coordination, previews and integration. No agent reviews and merges its own implementation. Role labels are procedural, not independent GitHub identities or enforced path permissions.

## Branches and tasks
main is production; development is integration. Use sde01/issue-N-task, sde02/issue-N-task, sde04/issue-N-task from refreshed development. No direct pushes to main/development, force pushes, or production deployment. Use issue records with responsible role, starting SHA, allowed files, exclusions, dependencies, acceptance tests. Claim shared package/lock/config/deployment files exclusively before editing. Record READY, CLAIMED, IN_PROGRESS, BLOCKED, REVIEW, CHANGES_REQUIRED, ACCEPTED, INTEGRATED, DONE in issue comments. If blocked, record evidence and move to other approved work. No secrets in public records.

## Acceptance
Routine authorized changes: independent SDE03 acceptance; dependency/CI maintenance additionally HQ. Significant visual changes and milestones: owner. New architecture: Architecture HQ and owner. Production release: explicit owner. SDE04 verifies head/base, tests, reviews and applicable owner acceptance before integration, then verifies merged revision. Changed candidates invalidate prior review. PR opened is not completion. Record exact SHAs and actual command results, not assertions.

## Initial scope
M00 readiness; M01 visual foundation; M02 shared components; M03 public shell; M04 search UI foundation only. Preserve Auth0, Prisma, User migration/sync and health. CUID discrepancy deferred to D012. No schema redesign, production writes, permanent API/search contracts, taxonomy, CMS or unfinished product routes exposed publicly. Use light-only balanced design, local fonts, accessible components and isolated preview fixtures. Actual database-driven reference content requires future approved contracts.

## CI and previews
Development CI is non-production, no deployment, uses synthetic settings for build-time verification only. Typecheck, browser/axe and test harness additions require a coordinated dependency task. Do not claim database/session runtime success from build checks. Run actual candidate previews locally or in an isolated workspace; no additional paid hosting without approval. Production workflow unchanged. Native branch protection requires owner configuration and verified checks. Until then procedural controls apply.
