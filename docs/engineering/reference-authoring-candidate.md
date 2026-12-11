# Local authoring — reference candidate

Use plain Markdown files and simple command flags, not source-code editing or direct SQL. This tool is deliberately restricted to a local/disposable PostgreSQL database named skillor_reference or skillor_test. No reviewed or production write is enabled. Never commit actual protected material, credentials, meeting links or private packages to this public repository.

Example with a locally prepared article.md:

    node scripts/content/operator.mjs plan --action draft --section articles --title "Working capital" --slug working-capital --summary "A practical introduction" --file article.md --category Finance

The command validates metadata and the file without connecting to the database, then prints an exact confirmation hash. Repeat the same command with apply instead of plan and append --confirm HASH. A change to the file or metadata invalidates the hash. The output supplies the stable publicId and revision.

To publish or update, use the same metadata flags with --action publish --publicId UUID --revision N. Plan first, then apply with its confirmation. An out-of-date revision fails without overwriting the current record. Archive uses --action archive --section articles --publicId UUID --revision N, likewise plan then apply. Do not change UUIDs manually.

The six sections use independent metadata; optional flags include categories/tags, access, article author/editorial type, project approach file, webinar dates with explicit offset/time zone/event state, and resource external reference. A course is drafted first, then module-draft and lesson-draft (each with its parent identifiers and position), lesson-publish, module-publish, then course publish. Course publication requires an eligible curriculum. Use the same plan/apply pattern. This implementation does not edit course module/lesson metadata or provide course reorder/archive operations yet.

Still required for D014 acceptance: true rendered private draft preview before publication; full content package/media import and update/recovery/backup procedures; approved role/credential model and safe reviewed/remote publishing; operator training; complete curriculum update/reorder/archive and validation; actual deployment isolation. This local CLI is a working candidate, not a declaration of D005 completion.

## Private draft rendering and curriculum maintenance

Render a local Markdown draft (no write to database) using:

    node scripts/content/preview.mjs --section articles --title "Working capital" --slug working-capital --summary "A practical introduction" --file article.md --out /private-preview/article.html

The output directory must exist outside the repository with mode 0700; output is mode 0600, cannot overwrite an existing file, and includes local typefaces and math rendering. This previews the actual educational renderer, not a published route. Use $...$ for inline math, $$...$$ for display, or bracket delimiters. Raw HTML and arbitrary components are disabled.

For course maintenance use scripts/content/operator-curriculum.mjs with plan/apply and exact confirmation, as above. Supply --course UUID --courseRevision N. Actions lesson-update (also --lesson UUID --revision N and the full updated text metadata), lesson-archive, module-update (module ID, title, optional description file), module-archive, module-reorder (repeat --order MODULE_ID), lesson-reorder (module ID and repeated --order LESSON_UUID) preserve identities. The full order includes draft and archived children. A published course must retain at least one published lesson; archive it first if removing the last. Maintenance increments the course revision, and lesson updates/reorder increment relevant lesson revisions. This is still restricted to local reference data; final remote operation and recovery policy remain gated.
