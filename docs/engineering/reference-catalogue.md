# Development reference catalogue

This is replaceable, useful reference content for full-platform review, not approved launch content. It is explicitly REFERENCE audience, and does not create real webinar schedules or external destinations. Contains two courses, four modules, eight lessons, three articles, three career guides, three projects, three unscheduled webinar outlines and three resources with actual private files. The dataset uses the ordinary draft/publication/curriculum/practice/media services, not a separate read-time fixture adapter.

On an isolated local PostgreSQL database named skillor_reference or skillor_test, after applying the candidate migrations and generating Prisma, run:

    node scripts/content/seed-reference.mjs --plan
    node scripts/content/seed-reference.mjs --apply

Apply requires DATABASE_URL and DIRECT_URL for the explicitly local reference database and NUXT_REFERENCE_MEDIA_ROOT for an existing private 0700 media directory. It refuses duplicate catalogue installation rather than overwriting material. DB records are published in one serializable transaction. Interrupted media imports may leave private orphan bytes; never automatically delete shared media. The CI test installs this catalogue only after the other database runtime tests, verifies identity, published visibility, real downloads metadata and protected practice, and then disposes of the database and storage. No real reviewed material, legal copy, live meeting or launch activation is authorized.
