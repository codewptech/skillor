#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root="$(pwd -P)"
mode="${1:-start}"
[[ "${CODESPACES:-}" == true && "$(git branch --show-current)" == review/combined && ! -f .env ]] || { echo "Review Codespace only; no .env" >&2; exit 1; }
if [[ "$mode" == status ]]; then exec node .devcontainer/preview-status.mjs; fi
umask 077
cache="${SKILLOR_REVIEW_CACHE:-$HOME/.cache/skillor-review}"
mkdir -p "$cache"
exec 8>"$cache/gateway.lock"
flock 8
version="$(cat .devcontainer/preview-gateway.mjs .devcontainer/preview-profiles.json | sha256sum | cut -d ' ' -f1)"
pid="$(cat "$cache/gateway.pid" 2>/dev/null || true)"
owns_gateway(){
  [[ "$pid" =~ ^[1-9][0-9]*$ ]] && [[ "$(readlink "/proc/$pid/cwd" 2>/dev/null)" == "$root" ]] &&
    [[ "$(tr '\0' ' ' 2>/dev/null < "/proc/$pid/cmdline")" == "node .devcontainer/preview-gateway.mjs " ]]
}
ready(){
  for port in 3001 3002 3003 3004 3005 3006; do
    curl -fsS --max-time 2 "http://127.0.0.1:$port/__review_gateway_status" | grep -Fq "\"version\":\"$version\"" || return 1
  done
}
if [[ "$mode" != retry ]] && owns_gateway && ready; then
  echo "Individual preview preparation is active."
  if [[ "$mode" == --wait ]]; then flock -u 8; exec node .devcontainer/preview-status.mjs --wait; fi
  exit 0
fi
if owns_gateway; then
  kill "$pid"
  for ((i=0;i<50;i++)); do kill -0 "$pid" 2>/dev/null || break; sleep .1; done
fi
gateway_env=(env -i "HOME=$HOME" "PATH=$PATH" "SKILLOR_FEATURE_CACHE=$cache/features" "SKILLOR_GATEWAY_VERSION=$version")
for key in HTTP_PROXY HTTPS_PROXY NO_PROXY http_proxy https_proxy no_proxy NODE_EXTRA_CA_CERTS SSL_CERT_FILE; do
  if [[ -n "${!key:-}" ]]; then gateway_env+=("$key=${!key}"); fi
done
nohup "${gateway_env[@]}" node .devcontainer/preview-gateway.mjs >"$cache/gateway.log" 2>&1 </dev/null 8>&- 9>&- &
pid=$!
printf '%s\n' "$pid" >"$cache/gateway.pid"
for ((i=0;i<20;i++)); do
  if ready && owns_gateway; then
    echo "Automatic preparation of all six individual previews started; keep forwarded ports Private."
    if [[ "$mode" == --wait ]]; then flock -u 8; exec node .devcontainer/preview-status.mjs --wait; fi
    exit 0
  fi
  kill -0 "$pid" 2>/dev/null || break
  sleep .5
done
kill "$pid" 2>/dev/null || true
echo "Preview gateway failed; check $cache/gateway.log" >&2
exit 1
