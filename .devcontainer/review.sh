#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# This pilot serves the real application without live DB or Auth0 credentials.
# Use a clean environment for the build and server, not inherited production settings.
if [[ -f .env ]]; then
  echo "Review refuses to run with a local .env file." >&2
  exit 1
fi
if [[ "${CODESPACES:-}" != true ]]; then
  echo "This launcher is intended only for GitHub Codespaces." >&2
  exit 1
fi
review_env=(env -i "HOME=$HOME" "PATH=$PATH" NUXT_TELEMETRY_DISABLED=1
  NUXT_AUTH0_DOMAIN=issuer.example.invalid
  NUXT_AUTH0_CLIENT_ID=review-smoke-client
  NUXT_AUTH0_CLIENT_SECRET=review-smoke-not-a-live-secret
  "NUXT_AUTH0_SESSION_SECRET=$(openssl rand -hex 32)"
  NUXT_AUTH0_APP_BASE_URL=http://127.0.0.1:3000
  DATABASE_URL=postgresql://review:review@127.0.0.1:1/review
  DIRECT_URL=postgresql://review:review@127.0.0.1:1/review)
case "${1:-}" in
  build)
    "${review_env[@]}" npm ci
    "${review_env[@]}" npx --no-install prisma generate
    "${review_env[@]}" npm run build
    ;;
  start)
    test -f .output/server/index.mjs
    if curl --fail --silent --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null; then
      exit 0
    fi
    log="$(mktemp /tmp/skillor-review.XXXXXXXX)"
    nohup "${review_env[@]}" NODE_ENV=production NITRO_HOST=127.0.0.1 NITRO_PORT=3000 node .output/server/index.mjs >"$log" 2>&1 </dev/null &
    pid=$!
    for ((i=0;i<30;i++)); do
      if curl --fail --silent --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null; then
        echo "Skillor review is listening on private port 3000. Verify visibility in Ports."
        exit 0
      fi
      kill -0 "$pid" 2>/dev/null || break
      sleep 1
    done
    kill "$pid" 2>/dev/null || true
    echo "Review startup failed; inspect $log inside Codespaces." >&2
    exit 1
    ;;
  *) echo "Usage: review.sh build|start" >&2; exit 2 ;;
esac
