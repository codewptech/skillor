# D001–D006 completion register — Issue #38

Status: IN PROGRESS, not an integration or release approval. Baseline development 9069bfda17030d99102c51ae351eee29a4a3142b; reviewed preview e859147145df30c1dfdd68c65ddb64859908a805. The exact private approved architecture documents remain in the owner project, not in this public repository. This is an engineering acceptance summary, not a replacement specification.

Legend: E = existing source evidence, T = automated candidate test required, B = incomplete / blocker, D = deliberately deferred by approved architecture. E is not final acceptance. Every B/T must be resolved or explicitly reconciled by the owner/architecture authority before declaring completion. Manual AT, visual comparison, real-service verification and independent approval are separate from automated CI.

| ID | Requirement group | State | Evidence / required closure |
|---|---|---|---|
| D001.1–2 | Balanced educational identity; neutral foundation, navy/royal blue, no sales-first UI | E/T | Actual palette and reference screens; review all surfaces |
| D001.3–5 | Exact brand, neutral, category and semantic state colours; centralized tokens | E/T | foundation/_colours.scss; themes/_light.scss; inspect semantic use |
| D001.6–7 | Contrast, interactive state, prose links, no arbitrary hues | E/T | axe and interaction tests; manual WCAG 2.2 AA assessment remains |
| D001.3/F01 | Approved symbol and verified rights | B | Brand supports symbol but no approved asset supplied to runtime |
| D002.1–4 | Inter / Source Serif 4 roles; four variable local WOFF2; licences and fallbacks | E/T | typography SCSS; local files; new official archive/axis evidence and actual browser network tests |
| D002.3 | Record official version, checksum, original licence; verify font metadata | T | audit-fonts.py; archive hash and per-face output, no assumed pass |
| D002.5–6 | Phosphor SVG; strong contextual controls; duotone category art; custom illustrations | E/T | ExperienceIcon and LearningIllustration; audit all icon sizes/labels, SSR and bundle |
| D002.7 | Reading measure, optical sizing, fallback and 200% text, user spacing | T | additional browser checks; manual reading and AT required |
| D003.2–6 | Shared 4px scale, fluid containers, mobile-first, compact control targets, cards, radii | E/T | foundation/_layout.scss and shared components; all breakpoints and controls audited |
| D003.7–8 | Light only and restrained reduced motion | E/T | light theme; runtime reduced-motion check |
| D003.9 | Loading, empty, error, recovery, success | E/T | reference states, homepage corrected pending/error distinction; real service failures still untested |
| D003.10–11 | WCAG 2.2 AA, AT, keyboard, zoom/reflow, single SCSS foundation | T | previous automated checks insufficient for full compliance; manual screen reader and zoom remain |
| D004.1–6 | Five navigation entries, six systems, 20 public route types, error routes, no hubs | E/T | reference routes verified; production-safe product routing still required |
| D004.F01–F02 | Brand symbol/wordmark, favicon, footer, social accounts | E/B | wordmark and footer groups exist; symbol/rights, official social destinations and legal copy unresolved |
| D004.F03 | Basic search and scoped discovery, stable canonical IDs, safe metadata, pagination | E/B | fixture search works; PostgreSQL queries and publication state not wired |
| D004.F04 | Real validated publishing, substantial representative content, data-driven integration | B | current reference service is not an actual publishing pipeline |
| D004.access | Account/authentication, safe return, no protected leakage | B | protected fixture is blocked but real login/session/return and media not tested |
| D005.01–02 | Six independent systems, no common hub, independent classification | E/B | reference routing; independent persistent models/classification still required |
| D005.03 | Metadata and native UUIDv7 internal/UUIDv4 public identity | B | public domain helper exists; physical DB models/constraints absent |
| D005.04 | Simple same-system suggestions | E/B | fixtures; real eligible records/classification required |
| D005.05 | Shared media/attachments, validation and secure access | B | storage/provider/access pending D015 |
| D005.06 | Six fixed educational accents | E/T | current CSS matches |
| D005.07–08 | One app/database, local management, publication lifecycle | B | only User model in Prisma; no end-to-end content publishing |
| D005.09 | Global and section search with bounded safe records | E/B | fixture search, not PostgreSQL |
| D005.10–13 | Course/module/lesson, classification, overview, focused classroom | E/B | reference UI; real hierarchy, authenticated content and media panels absent |
| D005.14–15 | Shared safe Markdown incl math/tables/code, actual DB text | B | reference paragraphs instead of persistent Markdown; renderer security/authoring verification |
| D005.16 | Authenticated optional practice, single/multiple/numeric, explanation, no tracking | B | absent |
| D005.17–18 | Incremental publication, relational curriculum, safe lightweight retrieval | B | no educational database models |
| D005.19–20 | Registered learning, contextual return, local authoring/validation/publish/update/unpublish, training | B | real auth/publishing/operator docs absent |
| D005.21–26 | Editorial articles, careers, projects, independent classification and purpose-specific pages | E/B | reference layouts; real data, optional assets and access still pending |
| D005.27–28 | Webinar lifecycle, schedule/timezone, registration/eligibility, recordings/materials | B | reference outline only |
| D005.29–30 | Resource library, real metadata/file type/size, authenticated downloads | B | no protected download delivery |
| D005.31 | Shared frontend/backend utilities | E/B | components exist; safe renderer, media/access and persistence not complete |
| D005.32 | General learner activity tracking | D | deliberately not implemented |
| D005.33 | Launch boundaries, no web CMS/payment/advanced infrastructure, reviewed content | E/B | deferred features preserved; reviewed content and launch gates absent |
| D006.1–4 | Full homepage order, responsive hero and approved selective visual baseline | E/T | reference screens, browser tests; compare all four originals manually |
| D006.5–6 | Six discovery destinations, dedicated sections, spacing and responsive card geometry | E/T | source and browser checks; actual publication metadata needed |
| D006.7–9 | All shared controls modernized, skip link, single search focus, no hover-added underlines, accessible states | E/T | previous tests; full control/AT/long-text verification required |
| D006.10–12 | Published data-driven homepage, honest sparse/error states, no fake events, authorized actions | B | reference model, no real publishing-backed homepage |
| D006.13 | Reconcile later detailed specifications, no silent scope invention | B | D007–D019 explicitly reserve physical schema, API, media, legal, auth details and launch scope |

## Integration and PR retirement

- #6/#12/#18/#23/#24/#25: source contributions represented in combined, not integrated into development. Reconcile exact diff and replace old candidate only after verified protected integration.
- #13/#14/#15: auth/sync candidates included in reference composition; actual test tenant/database and independent review still needed.
- #5: required development governance/CI candidate; do not discard or claim merged.
- #16/#28: toolchain plus scoped dependency remediation; reconcile lockfile with #27 before protected merge.
- #27: competing dependency changes AND distinct Docker/build/cache changes; not safe to close as duplicate without explicit reconciliation.
- #37: D006 candidate targeting combined; preview promotion is not development integration.
- #35: separate Codespace lifecycle candidate targeting main, not authorized for production activation by this issue.
- All current PRs remain open until proven integrated, superseded with no unaccounted changes, or explicitly withdrawn. No deletion of live or unresolved branches. No direct main/development writes or protection bypass. The owner requests development integration after every applicable requirement is complete; use the protected PR process and record resulting SHA. Refresh combined and verify private runtime separately.

## Acceptance evidence

Candidate checks are supplemental, not evidence until completed. Archive/font comparison uses only official release archives on CI, not runtime CDNs. Browser tests deny external HTTP(S) requests while checking same-origin font responses, editorial typography, light theme, reduced motion and breakpoint reflow. Separate text enlargement/spacing and fallback checks intentionally fail on defects. Manual screen-reader, real database, auth, media, publication and independent review are still outstanding.

## 11 December execution addendum — verified source and open gates

The original table above records the starting gaps; subsequent evidence supersedes stale descriptions, not the acceptance requirements themselves. At revision 8967a1ac5a9c8682a7db6c269d0db1f747e88c64, workflows 48757094384 and 48757094433 completed successfully. Exact verified scope: four upstream font files and licence hashes; 32 regressions, 20 page types, eleven viewport widths, no external runtime assets, 200% enlarged text/spacing and fallback checks; five PostgreSQL/CLI tests, real PostgreSQL-backed SSR and discovery, six synthetic issuer authentication tests, a full signed session round-trip to protected content, three practice types, correct-answer feedback, registered webinar joining, idempotent registration, cancellation, private reference downloads and shared attachment integrity/parent publication checks. See issue #38 and PR #39 for exact run evidence. This is actual integrated test evidence, not a real tenant or live storage verification.

Local practice and media authoring is now in the candidate with tests and operator instructions; its newest CI must be read back before acceptance. Added protected-development CI aggregation based on PR #5 with required job name Development baseline, reusing both comprehensive suites. The Docker build explicitly generates the Prisma client after schema copy, incorporating the distinct build requirement from #27; competing dependency versions and cache policies still require review. No production workflow changes.

Remaining gates: approved symbol and rights, verified social URLs, actual support/legal copy, live Auth0 tenant, account header and complete action-return UX, real media provider/approved formats including office/video, mathematical rendering, full private rendered draft preview, curriculum editing/reordering and recovery, reviewed content, manual accessibility and independent exact-head review. Later architecture contracts remain provisional. Do not claim all D001–D006 requirements fulfilled or merge #39 before these gates are resolved. No closure of unfinished PRs or protected-ref bypass.

## 11 December — exact source reconciliation and additional implementation

Verified existing revision 44b8f1b337aa18de0334c10e2c04acfc5e605f07 passed all three workflows 48771797117, 48771797202, 48771797074. It includes the account header, state-aware webinar actions, local KaTeX mathematical rendering, portable private rendered draft preview, curriculum update/reorder/archive with revision checks, and tests. These resolve the corresponding earlier candidate gaps, not live tenant/storage or independent approval.

Subsequent commits 5874d8e, 729c26c and 742f86a require explicit reference/reviewed runtime selection, forbid reviewed legal/support fallback to fixtures, add private approved support-package validation, conditional preview labels, real event schedule/file metadata and classification search, and test account mode/resource metadata. The initial account shape test failed and was updated to verify the new contract. Latest CI must pass before acceptance. No actual approved support package was supplied. Reference preview runtimes need the explicit NUXT_CONTENT_SOURCE=reference setting before future promotion.

Byte-level reconciliation at 742f86a (all changed files compared to original exact PR head): #12 (7/7), #13 (3/3), #15 (3/3), #25 (4/4) are exact source supersets within #39. #6 retains all three original token files exactly, with extended main SCSS; #14 retains startup plugin/test/script exactly, with revised runtime config; #5 retains PR template, new combined CI gate, and original operating-model doc restored in this revision. #16 retains original browser tests and config except explicit reference mode; current dependency lock includes later approved additions. #18/#23/#24/#37 have intentionally rewritten UI files; require functional equivalence/review, not byte-equivalence. #27 Docker Prisma generate is present and immutable hashed asset caching reconciled here; competing framework upgrades not blindly copied over the tested lockfile, pending dependency review. #28 scoped tar override retained, additional dependencies added. #35 is separate lifecycle proposal targeting main, untouched.

None of these product PRs is merged to development. Do not delete them or present this reconciliation as integration. No main/production change. Remaining blockers include approved brand symbol/rights/social destinations, actual legal/support copy, live tenant/storage verification, approved media format/video handling, complete recovery/operator training, substantial reviewed content and manual/independent acceptance. Mathematical rendering and private rendered text preview/curriculum maintenance now have candidate implementation and CI evidence; the latter are not pending initial implementation anymore.
