#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ "${CODESPACES:-}" == true && "$(git branch --show-current)" =~ ^review-auto/preview-[a-f0-9]{24}$ ]] || exit 1
[[ ! -e .env ]] || exit 1
umask 077
cache="$HOME/.cache/skillor-managed-review"
mkdir -p "$cache"
nohup flock -n "$cache/lock" node .devcontainer/managed-review/runtime.mjs >>"$cache/log" 2>&1 </dev/null &
