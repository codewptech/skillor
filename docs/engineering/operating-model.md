# Skillor engineering operating model
Owner-approved 2026-11-29. Repository coordination is public: do not publish private source notes, personal data, secrets, or unreviewed educational material. Obtain complete approved architecture notes from the owner-provided project bundle; D001–D004 govern current work. Later decisions require intake by HQ.

## Roles
HQ allocates scoped issues and routes architectural questions. SDE01 implements approved frontend; SDE02 verifies and implements authorized systems; SDE03 independently reviews exact candidates and performs QA; SDE04 owns CI, shared dependency coordination, previews and integration. An authorized actor other than the author integrates SDE04-authored changes.

Each role has a dedicated GitHub App installed only on Skillor. The owner’s local verification covered App authentication, installation scope and permissions, temporary token issuance and revocation, and pull request access. Secure authentication from the dedicated Codex environments, credential isolation, automatic token renewal, role-attributed writes, SDE03 approval eligibility, and protected integration under these identities still require verification. Issue assignments and file ownership are governed by HQ.

## Branches and tasks
main is production; development is integration. Use sde01/issue-N-task, sde02/issue-N-task, sde04/issue-N-task from refreshed development. No direct pushes to main/development, force pushes, or production deployment. Use issue records with responsible role, starting SHA, allowed files, exclusions, dependencies, acceptance tests. Claim shared package/lock/config/deployment files exclusively before editing. Record READY, CLAIMED, IN_PROGRESS, BLOCKED, REVIEW, CHANGES_REQUIRED, ACCEPTED, INTEGRATED, DONE in issue comments. If blocked, record evidence and move to other approved work. No secrets in public records.

## Acceptance
GitHub enforces an active ruleset on each protected branch. Both rulesets require a pull request, one approving review, approval of the latest push, resolution of review threads, and current required checks. They dismiss stale approvals after new changes and restrict branch deletion and non-fast-forward updates. The required GitHub Actions check is `Development baseline` on `development` and `CI` on `main`. [Skillor rulesets](https://github.com/codewptech/skillor/rules)

HQ also requires independent SDE03 acceptance of the exact candidate for routine changes and HQ acceptance for dependency and CI maintenance. The owner accepts significant visual changes and milestones. Architecture HQ and the owner approve new architecture. Production releases require explicit owner authorization. Before integration, SDE04 verifies the candidate head and target base, checks, resolved findings, and applicable approvals. A changed candidate requires fresh review. Verify the integrated revision and record exact SHAs and command results before closing the task.

## Initial scope
M00 readiness; M01 visual foundation; M02 shared components; M03 public shell; M04 search UI foundation only. Preserve Auth0, Prisma, User migration/sync and health. CUID discrepancy deferred to D012. No schema redesign, production writes, permanent API/search contracts, taxonomy, CMS or unfinished product routes exposed publicly. Use light-only balanced design, local fonts, accessible components and isolated preview fixtures. Actual database-driven reference content requires future approved contracts.

## CI and previews
Development CI runs the locked npm install, Prisma schema validation and client generation, and the Nuxt production build. It then starts the built Nitro server on loopback with synthetic settings and verifies that the health endpoint returns a successful response with `status: "ok"` and a valid timestamp. The workflow has no deployment step.

Database connectivity and migrations require separate database-backed checks. Real Auth0 sign-in, callbacks, sessions, and authenticated user synchronization require separate tests against an authorized test tenant. Type checking, browser and accessibility checks, and additional test tooling require coordinated dependency work. Run candidate previews locally or in an isolated workspace. Additional paid hosting requires approval.

## D001–D006 completion candidate
The preceding initial scope is the historical owner-approved M00–M04 baseline. Issue #38 and PR #39 track the subsequent D005/D006 mandate. Apply the same exact-head independent review and protected integration rules; no automatic approval from passing CI. See d001-d006-completion.md. Development now requires the visual and disposable PostgreSQL suites, including all earlier startup and browser smoke tests. Production remains separately authorized.
