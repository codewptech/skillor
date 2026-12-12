#!/usr/bin/env bash
set -euo pipefail
if [[ -n "${DATABASE_URL:-}${DIRECT_URL:-}${NUXT_AUTH0_CLIENT_SECRET:-}${NUXT_AUTH0_SESSION_SECRET:-}${AWS_SECRET_ACCESS_KEY:-}" ]]; then echo 'Inherited application credentials forbidden'; exit 1; fi
test -f .output/server/index.mjs
dir=/tmp/skillor-review
mkdir -p "$dir"
exec 9>"$dir/lock";flock 9
sha=$(git rev-parse HEAD)
if [[ $(cat "$dir/commit" 2>/dev/null || true) == "$sha" ]] && curl -fsS --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1; then exit 0; fi
if [[ -s "$dir/pid" ]]; then
 pid=$(cat "$dir/pid")
 if [[ $pid =~ ^[1-9][0-9]*$ && -r /proc/$pid/cmdline ]] && tr '\0' ' ' < "/proc/$pid/cmdline" | grep -Fxq 'node .output/server/index.mjs '; then
  kill "$pid";for i in $(seq 1 20);do kill -0 "$pid" 2>/dev/null || break;sleep .25;done
 fi
fi
if curl -fsS --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1;then echo 'Unmanaged or stale process occupies review port';exit 1;fi
rm -f "$dir/commit"
nohup env HOST=0.0.0.0 PORT=3000 NITRO_HOST=0.0.0.0 NITRO_PORT=3000 NODE_ENV=production node .output/server/index.mjs >"$dir/server.log" 2>&1 </dev/null 9>&- &
echo "$!" > "$dir/pid"
for i in $(seq 1 40); do if curl -fsS --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null 2>&1; then printf '%s\n' "$sha" > "$dir/commit";exit 0;fi;sleep 1;done
echo 'Preview failed'; exit 1
