#!/usr/bin/env bash
# Run once on the existing Skillor VPS, never on the laptop. Source must be independently reviewed first.
set -euo pipefail
umask 077
[[ $(id -u) == 0 ]] || { echo 'Run using sudo on your existing VPS.'; exit 1; }
[[ -t 0 ]] || { echo 'Interactive terminal required for secrets.'; exit 1; }
src=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
conf=/etc/skillor-review-v2; opt=/opt/skillor-review-v2; gateway=skillor-review-gateway-v2
for x in docker nginx systemctl python3 openssl curl ss apt-get; do command -v "$x" >/dev/null || { echo "Missing required VPS software: $x"; exit 1; }; done
[[ ! -e "$conf" && ! -e "$opt" && ! -e /etc/nginx/conf.d/skillor-review-v2.conf ]] || { echo 'Review V2 installation already exists or is partial; inspect before rerunning.'; exit 1; }
if docker container inspect "$gateway" >/dev/null 2>&1; then echo 'Gateway name already exists'; exit 1; fi
for p in 3190 3191 3199; do if ss -H -ltn "sport = :$p" | grep -q .; then echo "Port $p occupied; refusing to affect another service"; exit 1; fi; done
if nginx -T 2>/dev/null | grep -E 'server_name[^;]*(review\.skillor\.in|\*\.review\.skillor\.in)' >/dev/null; then echo 'Existing review virtual host detected; inspect before installing'; exit 1; fi
mem=$(awk '/MemAvailable:/{print $2}' /proc/meminfo); disk=$(df -Pk /var/lib | awk 'NR==2{print $4}')
[[ ${mem:-0} -ge 1048576 && ${disk:-0} -ge 4194304 ]] || { echo 'Not enough available memory/disk to isolate preview safely; production untouched.'; exit 1; }
nginx -t
printf '\nThis installs a private review-only gateway, two new DNS records and a separate combined preview. No production files or services are replaced.\n'
read -r -p 'Confirm your Codespaces paid-overage budget is blocked (type ZERO): ' zero
[[ $zero == ZERO ]] || { echo 'Stopped: no paid overages authorized.'; exit 1; }
read -r -p 'Existing VPS public IPv4: ' public_ip
python3 -c 'import ipaddress,sys; x=ipaddress.IPv4Address(sys.argv[1]); assert x.is_global' "$public_ip"
read -r -p 'Email for free TLS certificate: ' email
[[ $email =~ ^[^[:space:]@]+@[^[:space:]@]+$ ]] || exit 1
read -rs -p 'GitHub fine-grained review token (Skillor only): ' token; echo
read -rs -p 'GitHub fine-grained read-only Actions artifact token (Skillor only): ' artifact_token; echo
read -rs -p 'Cloudflare DNS-only API token (skillor.in zone): ' cf_token; echo
for t in "$token" "$artifact_token" "$cf_token"; do [[ $t =~ ^[A-Za-z0-9_.-]+$ ]] || { echo 'Invalid or missing token'; exit 1; }; done
# API authentication checks use credentials only in process environments and suppress response bodies.
owner=$(GH_REVIEW_TOKEN="$token" python3 - <<'PY'
import os,json,urllib.request
h={'Authorization':'Bearer '+os.environ['GH_REVIEW_TOKEN'],'Accept':'application/vnd.github+json','User-Agent':'skillor-review-preflight'}
def get(p):
 with urllib.request.urlopen(urllib.request.Request('https://api.github.com'+p,headers=h),timeout=20) as r:return json.load(r)
a=get('/user'); get('/repos/codewptech/skillor/pulls?state=open&per_page=1'); get('/user/codespaces?per_page=1'); get('/repos/codewptech/skillor/actions/runs?per_page=1'); print(a['login'])
PY
)
[[ $owner =~ ^[A-Za-z0-9-]+$ ]] || exit 1
GH_REVIEW_TOKEN="$artifact_token" python3 - <<'PY'
import os,urllib.request
req=urllib.request.Request('https://api.github.com/repos/codewptech/skillor/actions/runs?per_page=1',headers={'Authorization':'Bearer '+os.environ['GH_REVIEW_TOKEN'],'User-Agent':'skillor-review-preflight'})
with urllib.request.urlopen(req,timeout=20) as r: assert r.status==200
PY
read -r -p "Trusted Skillor PR author logins, comma-separated (default $owner; add engineering bots as needed): " authors
authors=${authors:-$owner}; python3 -c 'import re,sys; assert all(re.fullmatch(r"[A-Za-z0-9_-]+(?:\[bot\])?",x) for x in sys.argv[1].split(","))' "$authors"
read -rs -p 'Choose private review password (at least 16 characters): ' password; echo
read -rs -p 'Repeat password: ' password2; echo
[[ ${#password} -ge 16 && $password == "$password2" ]] || { echo 'Password mismatch or too short'; exit 1; }
# Install only missing tooling, no system upgrade.
if ! command -v gh >/dev/null || ! command -v certbot >/dev/null || ! certbot plugins 2>/dev/null | grep -q dns-cloudflare; then
  apt-get update; apt-get install -y gh certbot python3-certbot-dns-cloudflare
fi
install -d -m 700 "$conf" "$opt"
install -d -m 700 -o 10001 -g 10001 /var/lib/skillor-review /var/lib/skillor-review/home
install -d -m 755 /var/lib/skillor-review-combined
# Source files are dedicated to this installation; do not pull mutable candidate code on the VPS.
cp -a "$src"/. "$opt/"
chown -R root:root "$opt"
chmod -R go-w "$opt"
chmod 755 "$opt/combined-update.sh"
docker build -f "$opt/Gateway.Dockerfile" -t skillor-review-gateway:v2 "$opt"
hash=$(printf '%s' "$password" | docker run --rm -i --network none skillor-review-gateway:v2 node --input-type=module -e 'import {randomBytes,scryptSync} from "node:crypto";let s="";for await(const x of process.stdin)s+=x;const salt=randomBytes(16);console.log(salt.toString("hex")+":"+scryptSync(s,salt,32).toString("hex"));')
unset password password2
[[ $hash =~ ^[a-f0-9]{32}:[a-f0-9]{64}$ ]] || exit 1
cat > "$conf/gateway.env" <<ENV
GH_TOKEN=$token
REVIEW_HOST=review.skillor.in
REVIEW_USER=owner
REVIEW_OWNER_LOGIN=$owner
REVIEW_TRUSTED_AUTHORS=$authors
REVIEW_PASSWORD_HASH=$hash
REVIEW_ZERO_OVERAGE_CONFIRMED=yes
REVIEW_MAX_SPACES=7
REVIEW_MAX_RUNNING=2
ENV
printf 'GH_TOKEN=%s\n' "$artifact_token" > "$conf/artifacts.env"
printf 'dns_cloudflare_api_token = %s\n' "$cf_token" > "$conf/cloudflare.ini"
chmod 600 "$conf"/*
REVIEW_CF_TOKEN="$cf_token" python3 "$opt/dns-setup.py" "$public_ip"
unset token artifact_token cf_token hash
certbot certonly --dns-cloudflare --dns-cloudflare-credentials "$conf/cloudflare.ini" --dns-cloudflare-propagation-seconds 30 -d review.skillor.in -d '*.review.skillor.in' --cert-name skillor-review-v2 --non-interactive --agree-tos --email "$email"
cert=/etc/letsencrypt/live/skillor-review-v2
[[ -s "$cert/fullchain.pem" && -s "$cert/privkey.pem" ]] || exit 1
# Gateway has no Docker socket, production secrets, or production mounts.
docker run -d --name "$gateway" --restart unless-stopped --network host --memory 256m --cpus 0.35 --pids-limit 128 --cap-drop ALL --security-opt no-new-privileges --read-only --tmpfs /tmp:rw,nosuid,nodev,size=64m --init --env-file "$conf/gateway.env" -v /var/lib/skillor-review:/var/lib/skillor-review:rw -v /var/lib/skillor-review-combined:/var/lib/skillor-review-combined:ro --log-opt max-size=5m --log-opt max-file=2 skillor-review-gateway:v2 >/dev/null
for i in $(seq 1 15); do [[ $(curl -s --max-time 1 -o /dev/null -w '%{http_code}' -H 'Host: review.skillor.in' http://127.0.0.1:3199/_review/ || true) == 401 ]] && break; sleep 1; done
[[ $(curl -s --max-time 3 -o /dev/null -w '%{http_code}' -H 'Host: review.skillor.in' http://127.0.0.1:3199/_review/) == 401 ]] || { echo 'Gateway did not prove anonymous access denial'; exit 1; }
cat > /etc/nginx/conf.d/skillor-review-v2.conf <<'NGINX'
server {
    listen 80;
    server_name review.skillor.in *.review.skillor.in;
    return 301 https://$host$request_uri;
}
server {
    listen 443 ssl;
    server_name review.skillor.in *.review.skillor.in;
    ssl_certificate /etc/letsencrypt/live/skillor-review-v2/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/skillor-review-v2/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    client_max_body_size 10m;
    add_header X-Robots-Tag "noindex, nofollow" always;
    location / {
      proxy_pass http://127.0.0.1:3199;
      proxy_set_header Host $host;
      proxy_set_header Authorization $http_authorization;
      proxy_http_version 1.1;
      proxy_set_header Connection "";
      proxy_read_timeout 75s;
      proxy_buffering off;
    }
}
NGINX
if ! nginx -t; then mv /etc/nginx/conf.d/skillor-review-v2.conf "$conf/nginx-rejected.conf"; echo 'New virtual host rejected; existing nginx configuration preserved'; exit 1; fi
systemctl reload nginx
cat > /etc/systemd/system/skillor-review-combined-v2.service <<'UNIT'
[Unit]
Description=Activate exact development review artifact (isolated)
After=docker.service network-online.target
Requires=docker.service
[Service]
Type=oneshot
EnvironmentFile=/etc/skillor-review-v2/artifacts.env
ExecStart=/opt/skillor-review-v2/combined-update.sh
TimeoutStartSec=600
Nice=10
UNIT
cat > /etc/systemd/system/skillor-review-combined-v2.timer <<'UNIT'
[Unit]
Description=Follow latest integrated Skillor development
[Timer]
OnBootSec=30s
OnUnitInactiveSec=45s
Unit=skillor-review-combined-v2.service
[Install]
WantedBy=timers.target
UNIT
# Reload nginx on successful certificate renewal; dedicated hook only for this certificate.
install -d -m 755 /etc/letsencrypt/renewal-hooks/deploy
cat > /etc/letsencrypt/renewal-hooks/deploy/skillor-review-v2 <<'HOOK'
#!/bin/sh
case "${RENEWED_LINEAGE:-}" in /etc/letsencrypt/live/skillor-review-v2) nginx -t && systemctl reload nginx ;; esac
HOOK
chmod 755 /etc/letsencrypt/renewal-hooks/deploy/skillor-review-v2
systemctl daemon-reload
systemctl enable --now skillor-review-combined-v2.timer
printf '\nGATEWAY_ANONYMOUS_DENIAL=PASS\nREVIEW_GATEWAY_INSTALLED=YES\nCOMBINED_URL=https://review.skillor.in/\nREVIEW_INDEX=https://review.skillor.in/_review/\nSPECIFIC_URL_TEMPLATE=https://pr-<number>.review.skillor.in/\nCOMBINED_AND_CODESPACE_LIVE_ACCEPTANCE=PENDING\n'
