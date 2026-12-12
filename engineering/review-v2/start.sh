#!/usr/bin/env bash
set -euo pipefail
if [[ -n "${DATABASE_URL:-}${DIRECT_URL:-}${NUXT_AUTH0_CLIENT_SECRET:-}${NUXT_AUTH0_SESSION_SECRET:-}${AWS_SECRET_ACCESS_KEY:-}" ]]; then
  echo 'Inherited application credentials forbidden in review environments.' >&2; exit 1
fi
test -f .output/server/index.mjs
if curl -fsS --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1; then exit 0; fi
mkdir -p /tmp/skillor-review-v2
nohup env HOST=0.0.0.0 PORT=3000 NITRO_HOST=0.0.0.0 NITRO_PORT=3000 NODE_ENV=production node .output/server/index.mjs >/tmp/skillor-review-v2/server.log 2>&1 </dev/null &
for i in $(seq 1 40); do curl -fsS --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1 && exit 0; sleep 1; done
echo 'Preview startup failed' >&2; exit 1
