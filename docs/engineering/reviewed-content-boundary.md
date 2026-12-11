# Reviewed content boundary (D004–D006)

Explicit runtime configuration is required. NUXT_CONTENT_SOURCE=reference is for isolated review only. Database mode requires NUXT_CONTENT_AUDIENCE=REFERENCE or REVIEWED. Unconfigured content fails closed. Reviewed mode cannot fall back to draft support pages or illustrative records. Preview banners display only in reference mode.

NUXT_REVIEWED_SUPPORT_FILE must be an absolute path outside the application checkout, private file mode 0600, not a symlink. Its JSON contains schema: 1, approvedRevision (the owner approval reference), pages with exactly about/guidance/contact/privacy/terms; each has title, summary, blocks with id/title/paragraphs and optional items. The approval reference is not cryptographic proof: the authorized operator must verify the actual copy and approval. No approved legal/contact package was available; do not invent it. No production deployment or indexing is enabled.

Before promoting this application to the preview supervisor, explicitly set NUXT_CONTENT_SOURCE=reference in its isolated environment. Existing review infrastructure is unchanged. Brand asset rights, social destinations, actual approved copy and independent review remain gates.
