#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ "${CODESPACES:-}" == true && "$(git branch --show-current)" == review/d006-ui-homepage && ! -e .env ]] || { echo "D006 isolated Codespace only; no .env" >&2; exit 1; }
npm ci --no-audit --no-fund
npm exec --no -- prisma generate
