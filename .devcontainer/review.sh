#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(pwd -P)"
[[ "${CODESPACES:-}" == true ]] || { echo "Codespaces only" >&2; exit 1; }
[[ ! -f .env ]] || { echo "Refusing local .env" >&2; exit 1; }
[[ "$(git branch --show-current)" == review/combined ]] || { echo "Review branch required" >&2; exit 1; }
if [[ "${1:-}" == previews ]]; then exec bash .devcontainer/preview-launch.sh; fi
cache="${SKILLOR_REVIEW_CACHE:-$HOME/.cache/skillor-review}"
mkdir -p "$cache"
cache="$(cd "$cache" && pwd -P)"
# Candidate directories and state files are private to this user.
umask 077
exec 9>"$cache/lock"
flock 9
review_env=(env -i "HOME=$HOME" "PATH=$PATH" NUXT_TELEMETRY_DISABLED=1
  "npm_config_cache=${REVIEW_NPM_CACHE:-$cache/npm-cache}" npm_config_userconfig=/dev/null
  NUXT_AUTH0_DOMAIN=issuer.example.invalid
  NUXT_AUTH0_CLIENT_ID=review-smoke-client
  NUXT_AUTH0_CLIENT_SECRET=review-smoke-not-a-live-secret
  "NUXT_AUTH0_SESSION_SECRET=$(openssl rand -hex 32)"
  NUXT_AUTH0_APP_BASE_URL=http://127.0.0.1:3000
  DATABASE_URL=postgresql://review:review@127.0.0.1:1/review
  DIRECT_URL=postgresql://review:review@127.0.0.1:1/review)
build_proxy=()
for key in HTTP_PROXY HTTPS_PROXY NO_PROXY http_proxy https_proxy no_proxy NODE_EXTRA_CA_CERTS SSL_CERT_FILE; do
  if [[ -n "${!key:-}" ]]; then build_proxy+=("$key=${!key}"); fi
done
build_env=("${review_env[@]}" "${build_proxy[@]}")
owns_server() {
  local target="$1" pid="$2"
  [[ "$pid" =~ ^[1-9][0-9]*$ ]] &&
    [[ "$(readlink "/proc/$pid/cwd" 2>/dev/null)" == "$target" ]] &&
    [[ "$(tr '\0' ' ' 2>/dev/null < "/proc/$pid/cmdline")" == "node .output/server/index.mjs " ]]
}
owns_listener() {
  local pid="$1" inode
  # /proc/net/tcp lists the kernel socket inode for 127.0.0.1:3000 in LISTEN.
  inode="$(awk '$2 == "0100007F:0BB8" && $4 == "0A" {print $10}' /proc/net/tcp)"
  [[ "$inode" =~ ^[1-9][0-9]*$ ]] || return 1
  local fd
  for fd in "/proc/$pid/fd/"*; do
    if [[ "$(readlink "$fd" 2>/dev/null)" == "socket:[$inode]" ]]; then return 0; fi
  done
  return 1
}
verified_server() {
  local dir="$1" pid
  pid="$(cat "$cache/pid" 2>/dev/null || true)"
  owns_server "$dir" "$pid" && owns_listener "$pid" && health && owns_listener "$pid"
}
port_free() {
  node -e 'const server = require("node:net").createServer();server.on("error",()=>process.exit(1));server.listen(3000,"127.0.0.1",()=>server.close())'
}
health() { curl --fail --silent --max-time 2 http://127.0.0.1:3000/api/v1/health >/dev/null; }
# The previous launcher recorded the active cached revision, but not its PID.
# Adopt only the process that owns the loopback listener from that exact build.
legacy_pid() {
  local previous target proc pid
  previous="$(cat "$cache/current" 2>/dev/null || true)"
  [[ "$previous" =~ ^[0-9a-f]{40}$ ]] || return 1
  target="$cache/$previous"
  [[ -f "$target/.ready" ]] || return 1
  for proc in /proc/[0-9]*; do
    pid="${proc##*/}"
    if owns_server "$target" "$pid" && owns_listener "$pid"; then
      printf '%s\n' "$pid"
      return 0
    fi
  done
  return 1
}
# Stop only the recorded or precisely identified legacy review server.
stop_review() {
  local pid target i
  pid="$(cat "$cache/pid" 2>/dev/null || true)"
  if [[ ! "$pid" =~ ^[1-9][0-9]*$ ]] || ! owns_listener "$pid"; then
    pid="$(legacy_pid || true)"
  fi
  if [[ "$pid" =~ ^[1-9][0-9]*$ ]]; then
    target="$(readlink "/proc/$pid/cwd" 2>/dev/null || true)"
    if [[ "$target" == "$root" || ( "${target%/*}" == "$cache" && "${target##*/}" =~ ^[0-9a-f]{40}$ ) ]]; then
      if owns_server "$target" "$pid"; then kill "$pid" 2>/dev/null || true; fi
    fi
  fi
  for ((i=0;i<10;i++)); do
    if port_free; then return 0; fi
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
    if verified_server "$dir"; then return 0; fi
    kill -0 "$pid" 2>/dev/null || break
    sleep 1
  done
  kill "$pid" 2>/dev/null || true
  return 1
}
current="$(cat "$cache/current" 2>/dev/null || true)"
command="${1:-refresh}"
temporary=
trap 'if [[ -n "$temporary" ]]; then rm -rf -- "$temporary"; fi' EXIT

case "$command" in
  status)
    if [[ "$current" =~ ^[a-f0-9]{40}$ ]] && verified_server "$cache/$current"; then
      cat "$cache/$current/.review-identity" 2>/dev/null || printf 'Combined %s\n' "$current"
      printf 'Checked out %s\n' "$(git rev-parse HEAD)"
    else
      echo "No verified review process is running." >&2
      exit 1
    fi
    exit 0
    ;;
  rollback)
    sha="$(cat "$cache/previous" 2>/dev/null || true)"
    [[ "$sha" =~ ^[a-f0-9]{40}$ && -f "$cache/$sha/.ready" ]] || { echo "No rollback build"; exit 1; }
    ;;
  feature)
    # A reviewed accessible starter with its runtime configuration dependency.
    [[ "${2:-}" == 18 ]] || { echo "Only the reviewed #18 profile is available."; exit 2; }
    temporary="$(mktemp -d "$cache/.feature.XXXXXX")"
    source="$temporary/source"
    git init -q "$source"
    git -C "$source" remote add origin https://github.com/codewptech/skillor.git
    expected=(9069bfda17030d99102c51ae351eee29a4a3142b 5930f55cb7cbe45b83f7d38f3f99c8c1277d32bd 05bd8fde43f40e9e216ba5c11004c441ff7723c4)
    refs=(refs/heads/development refs/pull/14/head refs/pull/18/head)
    for i in 0 1 2; do
      git -C "$source" fetch -q --no-tags origin "${refs[i]}"
      [[ "$(git -C "$source" rev-parse FETCH_HEAD)" == "${expected[i]}" ]]
      if [[ "$i" == 0 ]]; then git -C "$source" switch -q --detach FETCH_HEAD
      else git -C "$source" -c user.name='Skillor review' -c user.email=review@skillor.invalid merge --no-edit --no-ff FETCH_HEAD
      fi
    done
    sha="$(git -C "$source" rev-parse 'HEAD^{tree}')"
    identity="Feature #18; tree $sha; base/dependencies ${expected[*]}"
    ;;
  refresh|start|build)
    if [[ -n "$(git status --porcelain --untracked-files=normal)" ]]; then
      echo "Uncommitted changes; refusing automatic update" >&2
      exit 1
    fi
    git fetch --no-tags origin refs/heads/review/combined
    sha="$(git rev-parse FETCH_HEAD)"
    if ! git merge-base --is-ancestor HEAD "$sha"; then
      echo "Local review history diverges from origin or contains unpublished commits." >&2
      exit 1
    fi
    git merge --ff-only "$sha"
    source="$root"
    identity="Combined $sha"
    ;;
  *) echo "Usage: review.sh refresh|status|rollback|feature 18" >&2; exit 2 ;;
esac

dir="$cache/$sha"
if [[ "$current" == "$sha" && -f "$dir/.ready" ]] && verified_server "$dir"; then
  echo "Review already serving $sha"
  if [[ "$command" != feature && "$command" != rollback ]]; then bash .devcontainer/preview-launch.sh || echo "Individual gateway needs attention" >&2; fi
  exit 0
fi
if [[ ! -f "$dir/.ready" ]]; then
  [[ -n "$temporary" ]] || temporary="$(mktemp -d "$cache/.build.XXXXXX")"
  candidate="$temporary/candidate"
  mkdir "$candidate"
  git -C "$source" archive HEAD | tar -xf - -C "$candidate"
  (
    cd "$candidate"
    "${build_env[@]}" npm ci --prefer-offline --no-audit --no-fund
    "${build_env[@]}" npm exec --no -- prisma generate
    if node -e 'process.exit(require("./package.json").scripts?.typecheck ? 0 : 1)'; then
      "${build_env[@]}" npm run typecheck
    fi
    "${build_env[@]}" npm run build
    test -f .output/server/index.mjs
    printf '%s\n' "$identity" > .review-identity
    touch .ready
  )
  # Remove only an unpublished build left by the former launcher.
  if [[ -e "$dir" ]]; then
    [[ "$current" != "$sha" ]] && rm -rf -- "$dir"
  fi
  mv -T -- "$candidate" "$dir"
fi

stop_review
if launch "$dir"; then
  if [[ "$current" =~ ^[a-f0-9]{40}$ && "$current" != "$sha" ]]; then
    printf '%s\n' "$current" > "$cache/previous.next"
    mv -Tf "$cache/previous.next" "$cache/previous"
  fi
  printf '%s\n' "$sha" > "$cache/current.next"
  mv -Tf "$cache/current.next" "$cache/current"
  cat "$dir/.review-identity" 2>/dev/null || echo "Review serving $sha"
  echo "Port 3000. Keep visibility Private."
  if [[ "$command" != feature && "$command" != rollback ]]; then bash .devcontainer/preview-launch.sh || echo "Individual gateway needs attention" >&2; fi
  for d in "$cache"/[0-9a-f]*; do
    [[ -d "$d" && "$(basename "$d")" =~ ^[0-9a-f]{40}$ ]] || continue
    [[ "$d" == "$dir" || "$d" == "$cache/$current" ]] || rm -rf -- "$d"
  done
else
  echo "Candidate startup failed; inspect $cache/server.log" >&2
  if [[ "$current" =~ ^[a-f0-9]{40}$ && -f "$cache/$current/.ready" ]]; then
    cp "$cache/server.log" "$cache/failed.log"
    launch "$cache/$current" && echo "Restored $current"
  fi
  exit 1
fi
