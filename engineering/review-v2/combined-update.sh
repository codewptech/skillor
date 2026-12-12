#!/usr/bin/env bash
# Separate privileged deployer. Never receives the Codespaces credential or production env.
set -euo pipefail
umask 027
repo=codewptech/skillor
state=/var/lib/skillor-review-combined
mkdir -p "$state"
exec 9>"$state/update.lock"
flock -n 9 || exit 0
sha=$(gh api "repos/$repo/branches/development" --jq .commit.sha)
[[ $sha =~ ^[0-9a-f]{40}$ ]] || exit 1
current=$(python3 - "$state/current.json" <<'PY'
import sys,json
try:
 d=json.load(open(sys.argv[1])); print(d['sha'],d['slot'])
except FileNotFoundError: pass
PY
)
read -r oldsha oldport <<<"$current"
if [[ "$oldsha" == "$sha" && ( "$oldport" == 3190 || "$oldport" == 3191 ) ]]; then
  if curl -fsS --unix-socket "$state/slot-$oldport/app.sock" --max-time 3 "http://localhost/api/v1/health" >/dev/null; then exit 0; fi
  oldname="skillor-combined-review-$oldport"
  if [[ $(docker inspect -f '{{ index .Config.Labels "skillor.review.managed" }} {{ index .Config.Labels "skillor.review.sha" }}' "$oldname" 2>/dev/null || true) == "v2 $sha" ]]; then
    docker restart "$oldname" >/dev/null
    for i in $(seq 1 20); do curl -fsS --unix-socket "$state/slot-$oldport/app.sock" --max-time 2 "http://localhost/api/v1/health" >/dev/null 2>&1 && exit 0; sleep 2; done
  fi
fi
[[ -z "$oldport" || "$oldport" == 3190 || "$oldport" == 3191 ]] || exit 1
run=$(gh run list -R "$repo" -w engineering-combined-review-v2.yml -b development -L 30 --json databaseId,headSha,status,conclusion,event --jq ".[]|select(.headSha==\"$sha\" and .status==\"completed\" and .conclusion==\"success\" and (.event==\"push\" or .event==\"workflow_dispatch\"))|.databaseId" | head -n 1)
[[ $run =~ ^[0-9]+$ ]] || { echo 'No verified artifact for current development; retaining last good preview'; exit 0; }
# No build on the shared VPS. Do not take production capacity.
mem=$(awk '/MemAvailable:/{print $2}' /proc/meminfo)
free_k=$(df -Pk "$state" | awk 'NR==2{print $4}')
[[ ${mem:-0} -ge 1048576 && ${free_k:-0} -ge 2097152 ]] || { echo 'Insufficient headroom; retaining last good preview'; exit 1; }
work=$(mktemp -d "$state/download.XXXXXX"); trap 'rm -rf "$work"' EXIT
# GitHub Actions artifact download authorized by separate read-only token.
gh run download "$run" -R "$repo" -n "skillor-combined-$sha" -D "$work"
[[ $(cat "$work/commit.txt") == "$sha" ]] || exit 1
(cd "$work" && sha256sum --strict -c image.sha256)
[[ $(gh api "repos/$repo/branches/development" --jq .commit.sha) == "$sha" ]] || exit 0
docker load -i "$work/image.tar.gz"
docker image inspect "skillor-combined-review:$sha" >/dev/null
port=3190; [[ "$oldport" == 3190 ]] && port=3191
name="skillor-combined-review-$port"
# Only remove our exact reserved container; reject an unrelated name collision.
if docker container inspect "$name" >/dev/null 2>&1; then
  [[ $(docker inspect -f '{{ index .Config.Labels "skillor.review.managed" }}' "$name") == v2 ]] || exit 1
  docker rm -f "$name" >/dev/null
fi
# No network at all: the dedicated Unix socket is the only application transport.
slotdir="$state/slot-$port"
[[ ! -L "$slotdir" ]] || exit 1
install -d -m 2770 -o 1000 -g 10001 "$slotdir"
docker run -d --name "$name" --label skillor.review.managed=v2 --label "skillor.review.sha=$sha" --restart unless-stopped --network none -e NITRO_UNIX_SOCKET=/review-socket/app.sock -v "$slotdir:/review-socket:rw" --memory 512m --cpus 0.60 --pids-limit 128 --cap-drop ALL --security-opt no-new-privileges --read-only --tmpfs /tmp:rw,nosuid,nodev,size=64m --init --log-opt max-size=5m --log-opt max-file=2 "skillor-combined-review:$sha" >/dev/null
healthy=no
for i in $(seq 1 45); do if curl -fsS --unix-socket "$slotdir/app.sock" --max-time 2 "http://localhost/api/v1/health" >/dev/null 2>&1 && curl -fsS --unix-socket "$slotdir/app.sock" --max-time 5 "http://localhost/" >/dev/null 2>&1; then healthy=yes; break; fi; sleep 2; done
if [[ $healthy != yes || $(gh api "repos/$repo/branches/development" --jq .commit.sha) != "$sha" ]]; then docker rm -f "$name" >/dev/null; echo 'Candidate not ready/current; retaining last good preview'; exit 1; fi
printf '{"sha":"%s","slot":%s}\n' "$sha" "$port" > "$state/current.json.new"
chmod 644 "$state/current.json.new"; mv "$state/current.json.new" "$state/current.json"
echo "Combined preview now serving $sha"
if [[ -n "$oldport" && "$oldport" != "$port" ]]; then
  old="skillor-combined-review-$oldport"; sleep 10
  if [[ $(docker inspect -f '{{ index .Config.Labels "skillor.review.managed" }}' "$old" 2>/dev/null || true) == v2 ]]; then docker rm -f "$old" >/dev/null; fi
  if [[ "$oldsha" =~ ^[0-9a-f]{40}$ && "$oldsha" != "$sha" ]]; then docker image rm "skillor-combined-review:$oldsha" >/dev/null 2>&1 || true; fi
fi
