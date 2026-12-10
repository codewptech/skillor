#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
branch="$(git branch --show-current)"
[[ "${CODESPACES:-}" == true && ( "$branch" == review/rebuild-clean || "$branch" == review/combined ) && ! -e .env ]] || { echo "Isolated review Codespace required; refusing non-review checkout or .env"; exit 1; }
umask 077
cache="$HOME/.cache/skillor-review-clean"
mkdir -p "$cache"
nohup flock -n "$cache/lock" node .devcontainer/preview/service.mjs "$branch" >>"$cache/service.log" 2>&1 </dev/null &
echo "Review startup requested; readiness is recorded by the service."
