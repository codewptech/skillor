#!/usr/bin/env bash
# Run once from a trusted, reviewed Skillor checkout in GitHub Codespaces.
set -euo pipefail
src=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
repo=codewptech/skillor-review-control-v1
test "$(gh api user --jq .login)" = codewptech || { echo 'Authenticate as repository owner first'; exit 1; }
if gh repo view "$repo" >/dev/null 2>&1; then echo 'Control repo already exists; inspect before rerunning'; exit 1; fi
read -r -p 'Confirm hard zero-overage budgets for Actions and Codespaces (type ZERO): ' zero
test "$zero" = ZERO
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/.github/workflows"
cp "$src/"{engine.mjs,github.mjs,run.mjs,review-links.mjs,review-state.json} "$tmp/"
cp "$src/workflow.yml" "$tmp/.github/workflows/lifecycle.yml"
printf '# Skillor private review lifecycle\nGitHub only. See the private review index issue. No external infrastructure.\n' > "$tmp/README.md"
cd "$tmp";git init -b main;git add .;git commit -m 'Initialize deterministic private review lifecycle'
gh repo create "$repo" --private --source . --push
test "$(gh repo view "$repo" --json isPrivate --jq .isPrivate)" = true
gh variable set REVIEW_OWNER --repo "$repo" --body codewptech
gh variable set REVIEW_TRUSTED_AUTHORS --repo "$repo" --body codewptech
issue=$(gh issue create --repo "$repo" --title 'Skillor private review index' --body 'Run reconcile to register active reviews.')
number=${issue##*/}
[[ $number =~ ^[0-9]+$ ]]
gh variable set REVIEW_INDEX_ISSUE --repo "$repo" --body "$number"
echo 'Enter a fine-grained PAT limited to Skillor with Codespaces write/lifecycle write, PR/contents/checks/Actions read.'
gh secret set REVIEW_CODESPACES_TOKEN --repo "$repo"
gh variable set REVIEW_ZERO_OVERAGE --repo "$repo" --body yes
# Schedule deliberately opt-in after actual provider smoke. No unattended starts.
echo "$issue"
gh workflow run lifecycle.yml --repo "$repo" --ref main -f operation=reconcile
