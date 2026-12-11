# Local authoring — reference candidate

Use plain Markdown files and simple command flags, not source-code editing or direct SQL. This tool is deliberately restricted to a local/disposable PostgreSQL database named skillor_reference or skillor_test. No reviewed or production write is enabled. Never commit actual protected material, credentials, meeting links or private packages to this public repository.

Example with a locally prepared article.md:

    node scripts/content/operator.mjs plan --action draft --section articles --title "Working capital" --slug working-capital --summary "A practical introduction" --file article.md --category Finance

The command validates metadata and the file without connecting to the database, then prints an exact confirmation hash. Repeat the same command with apply instead of plan and append --confirm HASH. A change to the file or metadata invalidates the hash. The output supplies the stable publicId and revision.

To publish or update, use the same metadata flags with --action publish --publicId UUID --revision N. Plan first, then apply with its confirmation. An out-of-date revision fails without overwriting the current record. Archive uses --action archive --section articles --publicId UUID --revision N, likewise plan then apply. Do not change UUIDs manually.

The six sections use independent metadata; optional flags include categories/tags, access, article author/editorial type, project approach file, webinar dates with explicit offset/time zone/event state, and resource external reference. A course is drafted first, then module-draft and lesson-draft (each with its parent identifiers and position), lesson-publish, module-publish, then course publish. Course publication requires an eligible curriculum. Use the same plan/apply pattern. This implementation does not edit course module/lesson metadata or provide course reorder/archive operations yet.

Still required for D014 acceptance: true rendered private draft preview before publication; full content package/media import and update/recovery/backup procedures; approved role/credential model and safe reviewed/remote publishing; operator training; complete curriculum update/reorder/archive and validation; actual deployment isolation. This local CLI is a working candidate, not a declaration of D005 completion.
