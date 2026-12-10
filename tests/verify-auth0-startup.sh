#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

unset NUXT_AUTH0 NITRO_AUTH0 NITRO_AUTH0_DOMAIN NITRO_AUTH0_CLIENT_ID \
  NITRO_AUTH0_CLIENT_SECRET NITRO_AUTH0_SESSION_SECRET NITRO_AUTH0_APP_BASE_URL
export NUXT_TELEMETRY_DISABLED=1
export NUXT_AUTH0_DOMAIN=build-only.example.invalid
export NUXT_AUTH0_CLIENT_ID=build-only-client-id
export NUXT_AUTH0_CLIENT_SECRET=build-only-client-secret
export NUXT_AUTH0_SESSION_SECRET=build-only-synthetic-session-secret-0000
export NUXT_AUTH0_APP_BASE_URL=http://127.0.0.1:3199

npm run build
node --test tests/auth0-startup.test.mjs
