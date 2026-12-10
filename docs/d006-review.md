# D006 isolated review candidate

Owner-approved SK-ADR-006, 10 December 2026. Baseline: review/combined at 6018488ce7cc4e7865db3bc6f71b147df0e92f1b. The four exact original screenshot hashes are a006-independent evidence; see the supplied SK-ADR-006 Appendix A for the authoritative originals. No generated reference images are substituted.

## Scope
Complete homepage section inventory with six independent destinations and bounded preview selections; shared modernized controls and an in-flow semantic skip link for both shells. Preserve the four approved screenshot proportions, colour, typography and discovery icon sizes. This candidate uses isolated reference data, not production publishing. No real webinar dates, downloads, or sign-in are fabricated. D007–D010 detailed interior experiences remain separate.

## Preview
Create a fresh private Codespace on review/d006-ui-homepage using its default devcontainer; open port 3000 only after startup. Keep port visibility private. No production credentials or database. Inspect ~/.cache/skillor-d006-preview/preview.log if startup fails. Existing combined/feature refs and Codespaces are intentionally unchanged until the candidate is reviewed and verified. Do not merge this PR directly into development/main: the reference-only infrastructure and data path must stay isolated.

## Checks
npm ci; npm run typecheck; npm run build. Manually verify homepage section order, 320/375/768/1024/1440 viewport widths, mobile hero spacing, discovery card proportions, keyboard Tab/Shift+Tab/Enter skip links on public and classroom shells, focus targets, search and controls across all routes. Verify real published data and authentication separately before production. No independent review or runtime success claimed.

## Follow-up
After passing checks and owner visual approval, recompose combined/feature application bases and manifests using the existing review supervisor; do not replace active previews or remove unfinished PR work without verification. 
