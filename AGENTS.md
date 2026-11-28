# AGENTS.md

## Context & Architecture

- **Stack & layout:** Brief summary of key services/packages and entry points [0.6.3, 0.6.4].
- **Source of truth:** Note schema/generated files and docs to read before changing core logic (e.g., `docs/architecture.md`) [0.6.4, 0.6.6].

## Commands & Verification

- **Install / setup:** Exact package manager and flags (e.g., `pnpm install` from root; avoid unmentioned defaults) [0.6.3, 0.6.4].
- **Build & typecheck:** Exact commands to compile and typecheck [0.6.5].
- **Test:** How to run the full suite and a single test file quickly [0.6.4, 0.6.5].
- **Lint:** Exact lint/format check command [0.6.4, 0.6.5].

## Boundaries

- **Always:** Run relevant tests/checks before finishing; keep changes scoped to the task [0.6.2, 0.6.4].
- **Ask first:** Schema migrations, new dependencies, auth/billing changes, or CI/CD edits [0.6.2, 0.6.6].
- **Never:** Commit secrets/credentials, edit generated outputs directly, or touch disallowed directories [0.6.2, 0.6.4].
