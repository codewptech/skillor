# D005 persistence and runtime candidate

This is an isolated candidate for #38, not the approved final D012/D013/D014 physical contract. No deployment or application to an existing database is authorized. CI uses a disposable PostgreSQL 17 service with synthetic credentials and records.

- Six separate domain tables, native immutable UUIDv7/UUIDv4 identity, publication/access/audience constraints, independent classification arrays, Markdown TEXT, relational CourseModule/Lesson and participant uniqueness.
- Local service draft/publish/update/archive with explicit revision guards, incremental module/lesson create/publication and parent membership. Existing User CUID preserved pending D012.
- Bounded homepage queries and actual server route adapter for directories, global seven-result-type search, categories, same-system suggestions, canonical detail/course/lesson routes and protected Markdown. Database mode is opt-in (NUXT_CONTENT_SOURCE=database and explicit NUXT_CONTENT_AUDIENCE=REFERENCE or REVIEWED); no fallback from missing DB records to fixtures. Existing private review defaults to reference mode until explicit authorized integration.
- Server checks Auth0 session, never a query flag. Guest access test denies protected bodies, notes, meeting URLs and external resource URLs. Authenticated HTTP session/return and participant eligibility still need real test tenant or synthetic OIDC integration.
- Comark renderer reuses pinned installed package, allowlisted tags, final prop restrictions and no external image or dynamic component support. Math, approved media/attachments and complete authoring format remain later gates.
- Tests use synthetic records only. No reviewed educational material, actual social links, approved logo symbol, real support/legal content, media provider or actual protected file delivery supplied. No real registration/practice/meeting/download flow yet.
- No final publishing CLI/operator training, recovery workflow, physical ERD review or independent approval. Existing reference mode and the new DB candidate are not production-ready. Do not merge until completion and protected review.
