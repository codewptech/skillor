#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[[ "${CODESPACES:-}" == true && "$(git branch --show-current)" == review/combined && ! -f .env ]] || { echo "Private review Codespace only; no .env"; exit 1; }
umask 077
cache="$HOME/.cache/skillor-review-v2"
mkdir -p "$cache"
case "${1:-start}" in
  start|refresh|previews)
    if [[ "${2:-}" == status ]]; then cat "$cache/status.json"; exit 0; fi
    # flock owns the lifetime lock; repeated start/attach cannot spawn duplicates.
    nohup flock -n "$cache/run.lock" node .devcontainer/review.mjs >>"$cache/launcher.log" 2>&1 </dev/null &
    echo "Review supervisor start requested. Check status.json for actual readiness."
    ;;
  status) cat "$cache/status.json" ;;
  *) echo "Usage: review.sh start|status"; exit 2 ;;
esac
