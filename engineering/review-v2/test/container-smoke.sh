#!/usr/bin/env bash
set -euo pipefail
root=$(git rev-parse --show-toplevel)
cd "$root"
suffix="${GITHUB_RUN_ID:-local}-$$"
app="skrv2-app-$suffix"
gateway="skrv2-gateway-$suffix"
appimg="skrv2-app-smoke:$suffix"
gwimg="skrv2-gateway-smoke:$suffix"
tmp=$(mktemp -d)
cleanup() {
  docker rm -f "$gateway" "$app" >/dev/null 2>&1 || true
  docker image rm "$appimg" "$gwimg" >/dev/null 2>&1 || true
  sudo rm -rf -- "$tmp"
}
trap cleanup EXIT
# Names and loopback ports match installer topology, but only on an isolated CI runner.
for p in 3199; do if ss -H -ltn "sport = :$p" | grep -q .; then echo "Reserved smoke port $p already in use"; exit 1; fi; done
docker build -f engineering/review-v2/Combined.Dockerfile -t "$appimg" .
docker build -f engineering/review-v2/Gateway.Dockerfile -t "$gwimg" engineering/review-v2
mkdir -p "$tmp/combined"
chmod 755 "$tmp/combined"
sudo install -d -m 2770 -o 1000 -g 10001 "$tmp/combined/slot-3190"
sock="$tmp/combined/slot-3190/app.sock"
docker run -d --name "$app" --network none -e NITRO_UNIX_SOCKET=/review-socket/app.sock -v "$tmp/combined/slot-3190:/review-socket:rw" --memory 512m --cpus .60 --pids-limit 128 --cap-drop ALL --security-opt no-new-privileges --read-only --tmpfs /tmp:rw,nosuid,nodev,size=64m --init "$appimg" >/dev/null
healthy=no
for i in $(seq 1 45); do
  if sudo curl -fsS --unix-socket "$sock" --max-time 3 http://localhost/api/v1/health >/dev/null 2>&1 && sudo curl -fsS --unix-socket "$sock" --max-time 5 http://localhost/ > "$tmp/root.html" 2>/dev/null; then healthy=yes; break; fi
  sleep 2
done
if [[ $healthy != yes ]]; then docker logs --tail 60 "$app"; sudo ls -la "$tmp/combined/slot-3190"; sudo curl -sv --unix-socket "$sock" --max-time 5 http://localhost/api/v1/health || true; exit 1; fi
test -s "$tmp/root.html"
# The preview is not an authentication bypass. No Auth0 credentials or protected routes.
for p in /auth/login /api/auth/login /api/v1/private-test; do
  [[ $(sudo curl -s --unix-socket "$sock" --max-time 5 -o /dev/null -w '%{http_code}' "http://localhost$p") == 503 ]]
done
if docker logs "$app" 2>&1 | grep -q "Auth0 configuration error"; then echo "Unexpected Auth0 startup in public review"; exit 1; fi
mkdir -p "$tmp/state/home" "$tmp/combined"
sha=$(git rev-parse HEAD)
printf '{"sha":"%s","slot":3190}\n' "$sha" > "$tmp/combined/current.json"
chmod 755 "$tmp/combined"; chmod 644 "$tmp/combined/current.json"
# State must be writable by the gateway's actual non-root runtime user.
docker run --rm --network none --user 0:0 -v "$tmp/state:/state" "$gwimg" sh -c 'chown -R 10001:10001 /state && chmod 700 /state /state/home'
password='ci-fixture-only-never-use-in-deployment'
hash=$(printf '%s' "$password" | docker run --rm -i --network none "$gwimg" node --input-type=module -e 'import {randomBytes,scryptSync} from "node:crypto";let p="";for await(const x of process.stdin)p+=x;const s=randomBytes(16);console.log(s.toString("hex")+":"+scryptSync(p,s,32).toString("hex"));')
# No real credentials, no enabled Codespace compute, no provider writes.
docker run -d --name "$gateway" --network host --memory 256m --cpus .35 --pids-limit 128 --cap-drop ALL --security-opt no-new-privileges --read-only --tmpfs /tmp:rw,nosuid,nodev,size=64m --init -e GH_TOKEN=invalid-ci-fixture -e REVIEW_OWNER_LOGIN=ci-fixture -e REVIEW_PASSWORD_HASH="$hash" -e REVIEW_ZERO_OVERAGE_CONFIRMED=no -v "$tmp/state:/var/lib/skillor-review:rw" -v "$tmp/combined:/var/lib/skillor-review-combined:ro" "$gwimg" >/dev/null
ready=no
for i in $(seq 1 30); do
  if [[ $(curl -s --max-time 2 -o /dev/null -w '%{http_code}' -H 'Host: review.skillor.in' http://127.0.0.1:3199/ || true) == 401 ]]; then ready=yes; break; fi
  sleep 1
done
if [[ $ready != yes ]]; then docker logs --tail 60 "$gateway"; exit 1; fi
curl -fsS --max-time 10 -u "owner:$password" -H 'Host: review.skillor.in' http://127.0.0.1:3199/ > "$tmp/proxied.html"
test -s "$tmp/proxied.html"
curl -fsS --max-time 5 -u "owner:$password" -H 'Host: review.skillor.in' http://127.0.0.1:3199/api/v1/health | grep -q '"status":"ok"'
code=$(curl -s --max-time 5 -o /dev/null -w '%{http_code}' -u "owner:$password" -H 'Host: review.skillor.in' -H 'Origin: https://pr-40.review.skillor.in' -H 'Sec-Fetch-Site: same-site' -d 'pr=40' http://127.0.0.1:3199/_review/retire)
test "$code" = 403
printf 'COMBINED_CONTAINER_ROOT=PASS\nNETWORK_NONE_SOCKET_ISOLATION=PASS\nNONROOT_GATEWAY_PRIVATE_PROXY=PASS\nANONYMOUS_DENIAL=PASS\nCROSS_ORIGIN_RETIREMENT_DENIAL=PASS\nCODESPACE_LIVE_PROVIDER=NOT_TESTED\n'
