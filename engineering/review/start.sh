#!/usr/bin/env bash
set -euo pipefail
# Preview is intentionally restricted to non-production settings. No production secrets may be scoped to this repo's Codespaces.
if [[ -n "${DATABASE_URL:-}${DIRECT_URL:-}${NUXT_AUTH0_CLIENT_SECRET:-}${NUXT_AUTH0_SESSION_SECRET:-}${AWS_SECRET_ACCESS_KEY:-}" ]]; then
  echo "Review refuses inherited application credentials; use an isolated review setup." >&2
  exit 1
fi
test -f .output/server/index.mjs
if curl -fsS --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1; then exit 0; fi
mkdir -p /tmp/skillor-review
git rev-parse HEAD > /tmp/skillor-review/head
# No continuous log output to the terminal, which would reset provider inactivity tracking.
nohup env HOST=0.0.0.0 PORT=3000 NODE_ENV=production node .output/server/index.mjs > /tmp/skillor-review/server.log 2>&1 < /dev/null &
for i in $(seq 1 40); do
  if curl -fsS --max-time 2 http://127.0.0.1:3000/ >/dev/null 2>&1; then exit 0; fi
  sleep 1
done
echo "Preview not healthy. Inspect /tmp/skillor-review/server.log privately." >&2
exit 1
