#!/usr/bin/env bash
# Run in a trusted owner Codespace, never in a feature candidate with secrets.
set -euo pipefail
src=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
repo=codewptech/skillor-review-control-v1
app=codewptech/skillor
for cmd in gh git node; do command -v "$cmd" >/dev/null || { echo "Missing $cmd"; exit 1; }; done
test "$(gh api user --jq .login)" = codewptech || { echo 'Authenticate as repository owner first'; exit 1; }
if gh repo view "$repo" >/dev/null 2>&1; then echo 'Control repo already exists; inspect before rerunning'; exit 1; fi
read -r -p 'Confirm hard zero-overage budgets for Actions and Codespaces (type ZERO): ' zero
test "$zero" = ZERO
read -rs -p 'Dedicated fine-grained PAT (Skillor only; Codespaces write/lifecycle write, PR/contents/checks/Actions read): ' lifecycle
printf '\n'
test -n "$lifecycle"
# Check scoped token access without printing any credential or creating compute.
test "$(GH_TOKEN="$lifecycle" gh api user --jq .login)" = codewptech
GH_TOKEN="$lifecycle" gh api "repos/$app" --jq .full_name | grep -Fxq "$app"
GH_TOKEN="$lifecycle" gh api user/codespaces --jq '.codespaces | length' >/dev/null
tmp=$(mktemp -d); trap 'unset lifecycle; rm -rf "$tmp"' EXIT
mkdir -p "$tmp/.github/workflows"
cp "$src/"{engine.mjs,github.mjs,run.mjs,review-links.mjs,review-state.json} "$tmp/"
cp "$src/workflow.yml" "$tmp/.github/workflows/lifecycle.yml"
printf '# Skillor private review lifecycle\nGitHub only. See the private review index issue. No external infrastructure.\n' > "$tmp/README.md"
cd "$tmp"
git init -b main
git -c user.name=codewptech -c user.email=118954375+codewptech@users.noreply.github.com add .
git -c user.name=codewptech -c user.email=118954375+codewptech@users.noreply.github.com commit -m 'Initialize deterministic private review lifecycle'
gh repo create "$repo" --private --source . --push
test "$(gh repo view "$repo" --json isPrivate --jq .isPrivate)" = true
gh variable set REVIEW_OWNER --repo "$repo" --body codewptech
gh variable set REVIEW_TRUSTED_AUTHORS --repo "$repo" --body codewptech
issue=$(gh issue create --repo "$repo" --title 'Skillor private review index' --body 'Initializing registered review entries.')
number=${issue##*/}
[[ $number =~ ^[0-9]+$ ]]
gh variable set REVIEW_INDEX_ISSUE --repo "$repo" --body "$number"
printf '%s' "$lifecycle" | gh secret set REVIEW_CODESPACES_TOKEN --repo "$repo"
unset lifecycle
gh variable set REVIEW_ZERO_OVERAGE --repo "$repo" --body yes
# Do not enable unattended scheduling until live acceptance and budget checks.
for i in $(seq 1 30); do
  if gh workflow view lifecycle.yml --repo "$repo" >/dev/null 2>&1; then break; fi
  sleep 2
done
gh workflow view lifecycle.yml --repo "$repo" >/dev/null
request="bootstrap-$(date +%s)-$$"
gh workflow run lifecycle.yml --repo "$repo" --ref main -f operation=reconcile -f request_id="$request"
run=''
for i in $(seq 1 60); do
  run=$(gh run list --repo "$repo" --workflow lifecycle.yml --event workflow_dispatch --limit 30 --json databaseId,displayTitle --jq ".[] | select(.displayTitle == \"Review reconcile $request\") | .databaseId" | head -n 1)
  [[ -z "$run" ]] || break
  sleep 2
done
[[ $run =~ ^[0-9]+$ ]] || { echo "Dispatch issued; matching run not found. Inspect $issue"; exit 1; }
gh run watch "$run" --repo "$repo" --exit-status
echo "RECONCILIATION_RUN=$run"
echo "REVIEW_INDEX=$issue"
gh issue view "$number" --repo "$repo" --json body --jq .body
echo 'Registry initialization verified. No preview compute was started.'
echo 'Next: use registered /open entries to prove live startup, privacy and idle shutdown.'
