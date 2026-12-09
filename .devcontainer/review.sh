#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(pwd -P)"
[[ "${CODESPACES:-}" == true ]] || { echo "Codespaces only" >&2; exit 1; }
[[ ! -f .env ]] || { echo "Refusing local .env" >&2; exit 1; }
[[ "$(git branch --show-current)" == review/combined ]] || { echo "Review branch required" >&2; exit 1; }
cache="$HOME/.cache/skillor-review"
mkdir -p "$cache"
exec 9>"$cache/lock"
flock 9
review_env=(env -i "HOME=$HOME" "PATH=$PATH" NUXT_TELEMETRY_DISABLED=1
  NUXT_AUTH0_DOMAIN=issuer.example.invalid
  NUXT_AUTH0_CLIENT_ID=review-smoke-client
  NUXT_AUTH0_CLIENT_SECRET=review-smoke-not-a-live-secret
  "NUXT_AUTH0_SESSION_SECRET=$(openssl rand -hex 32)"
  NUXT_AUTH0_APP_BASE_URL=http://127.0.0.1:3000
  DATABASE_URL=postgresql://review:review@127.0.0.1:1/review
  DIRECT_URL=postgresql://review:review@127.0.0.1:1/review)
health() { curl --fail --silent --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null; }
# Only stop our own Node server with the exact entrypoint and an allowed cwd.
stop_review() {
  local p cwd cmd
  for p in /proc/[0-9]*; do
    cwd="$(readlink "$p/cwd" 2>/dev/null || true)"
    [[ "$cwd" == "$root" || "$cwd" == "$cache"/[0-9a-f]* ]] || continue
    cmd="$(tr '\0' ' ' < "$p/cmdline" 2>/dev/null || true)"
    [[ "$cmd" == "node .output/server/index.mjs " ]] || continue
    kill "${p##*/}" 2>/dev/null || true
  done
  for ((i=0;i<10;i++)); do
    if ! health; then return 0; fi
    sleep 1
  done
  echo "Port 3000 is still serving; refusing to replace an unidentified process" >&2
  return 1
}
launch() {
  local dir="$1" pid i
  (
    cd "$dir"
    nohup "${review_env[@]}" NODE_ENV=production NITRO_HOST=127.0.0.1 NITRO_PORT=3000 node .output/server/index.mjs >"$cache/server.log" 2>&1 </dev/null 9>&- &
    echo "$!" > "$cache/pid"
  )
  pid="$(cat "$cache/pid")"
  for ((i=0;i<30;i++)); do
    if health && kill -0 "$pid" 2>/dev/null; then return 0; fi
    kill -0 "$pid" 2>/dev/null || break
    sleep 1
  done
  kill "$pid" 2>/dev/null || true
  return 1
}
case "${1:-refresh}" in
 refresh|start|build)
   if [[ -n "$(git status --porcelain --untracked-files=normal)" ]]; then
     echo "Uncommitted changes; refusing automatic update" >&2
     exit 1
   fi
   git fetch --no-tags origin refs/heads/review/combined
   git merge --ff-only FETCH_HEAD
   sha="$(git rev-parse HEAD)"
   dir="$cache/$sha"
   previous="$(cat "$cache/current" 2>/dev/null || true)"
   if [[ "$previous" == "$sha" && -f "$dir/.ready" ]] && health; then
     echo "Review already serving $sha"; exit 0
   fi
   if [[ ! -f "$dir/.ready" ]]; then
     mkdir -p "$dir"
     git archive "$sha" | tar -xf - -C "$dir"
     (
       cd "$dir"
       "${review_env[@]}" npm ci
       "${review_env[@]}" npx --no-install prisma generate
       "${review_env[@]}" npm run build
       test -f .output/server/index.mjs
       touch .ready
     )
   fi
   # Build the candidate before stopping the previous healthy server.
   stop_review
   if launch "$dir"; then
     printf '%s\n' "$sha" > "$cache/current"
     echo "Review serving $sha on port 3000. Verify port visibility is Private."
     # Keep only the active and immediately preceding successful build.
     for d in "$cache"/[0-9a-f]*; do
       [[ -d "$d" && "$(basename "$d")" =~ ^[0-9a-f]{40}$ ]] || continue
       [[ "$d" == "$dir" || "$d" == "$cache/$previous" ]] || rm -rf -- "$d"
     done
   else
     echo "Candidate startup failed; inspect $cache/server.log" >&2
     if [[ "$previous" =~ ^[0-9a-f]{40}$ && -f "$cache/$previous/.ready" ]]; then
       cp "$cache/server.log" "$cache/failed.log"
       launch "$cache/$previous" && echo "Restored $previous"
     fi
     exit 1
   fi
   ;;
 *) echo "Usage: review.sh refresh" >&2; exit 2 ;;
esac
