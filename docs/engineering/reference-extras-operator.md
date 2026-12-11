# Reference practice and media operator

Candidate only. Prepare ordinary text/Markdown and local reference files outside the public repository. Use scripts/content/operator-extras.mjs with plan, then repeat with apply and --confirm HASH. Only loopback skillor_reference / skillor_test databases are accepted.

Practice example:
    node scripts/content/operator-extras.mjs plan --action practice --record LESSON_UUID --revision 2 --position 0 --kind SINGLE --prompt "Which option is correct?" --choice "A" --choice "B" --answer 2 --explanation "Explanation"

Repeat --choice and --answer for MULTIPLE; answers use one-based choice positions in the command. For NUMERIC supply --answer 25 --tolerance 0.01. Optional --stimulus supports shared case text. Same position updates the question with stable identity; the lesson revision increments. Remove a question using --action remove-practice --record LESSON_UUID --revision N --question QUESTION_UUID. No learner attempts are stored.

Media example:
    node scripts/content/operator-extras.mjs plan --action attach --section resources --record RESOURCE_UUID --revision 2 --label "Example worksheet" --file /private/example.csv

Set NUXT_REFERENCE_MEDIA_ROOT to a dedicated private absolute directory (0700) outside public web roots. The tool validates file names, signatures/UTF-8, size and checksum, stores immutable content-addressed bytes and associates the asset with one parent. Reuse the same file across content without duplicate bytes. Detach by --action detach --section resources --record RESOURCE_UUID --revision N --attachment ATTACHMENT_UUID. Detachment preserves any remaining shared references and bytes. No automatic deletion of shared files.

Supported reference file types are PDF, PNG, JPEG, WebP, CSV and text. Office archives, video, actual provider integration and reviewed/production media remain gated on D015/D017. The reference adapter does not perform full malware/content scanning. The verified hash is integrity evidence, not proof that a file is safe. Never expose the private storage root via static hosting. Any orphan from an interrupted import remains private and requires deliberate cleanup. This is a tested implementation candidate, not final operator training or production authorization.
