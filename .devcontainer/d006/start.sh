#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ "${CODESPACES:-}" == true && "$(git branch --show-current)" == review/d006-ui-homepage && ! -e .env ]] || { echo "D006 isolated Codespace only; no .env" >&2; exit 1; }
export NUXT_TELEMETRY_DISABLED=1
export NUXT_AUTH0_DOMAIN=issuer.example.invalid NUXT_AUTH0_CLIENT_ID=review-ci NUXT_AUTH0_CLIENT_SECRET=synthetic-not-live
export NUXT_AUTH0_SESSION_SECRET=synthetic-only-session-secret-with-over-32-bytes NUXT_AUTH0_APP_BASE_URL=http://127.0.0.1:3000
export DATABASE_URL=postgresql://review:review@127.0.0.1:1/review DIRECT_URL=postgresql://review:review@127.0.0.1:1/review
export NUXT_PUBLIC_REVIEW_PROFILE=combined NUXT_PUBLIC_REVIEW_REVISION="$(git rev-parse HEAD)" NUXT_PUBLIC_REVIEW_SOURCE=d006-isolated
umask 077
cache="$HOME/.cache/skillor-d006-preview"
mkdir -p "$cache"
nohup flock -n "$cache/preview.lock" npm run dev -- --host 127.0.0.1 --port 3000 >>"$cache/preview.log" 2>&1 </dev/null &
