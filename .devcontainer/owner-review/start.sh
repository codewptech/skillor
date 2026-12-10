#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ "${CODESPACES:-}" != true || "$(git branch --show-current)" != review/combined || -e .env ]]; then
  echo "Review only: existing fresh review/combined Codespace required; no .env" >&2
  exit 1
fi
umask 077
cache="$HOME/.cache/skillor-owner-preview"
mkdir -p "$cache"
case "${1:-start}" in
  start) nohup flock -n "$cache/supervisor.lock" node .devcontainer/owner-review/supervisor.mjs >>"$cache/supervisor.log" 2>&1 </dev/null & ;;
  status) cat "$cache/status.json" ;;
  *) echo "Usage: start.sh [start|status]" >&2; exit 2 ;;
esac
