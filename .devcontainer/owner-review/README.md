# Fresh Skillor owner review

This tree was composed from the current product branches on the clean development base. No deleted review implementation is restored. This is not the Controller or production.

- One Codespace on review/combined; 2 cores/8 GB class, no new service or capacity upgrade.
- Direct loopback listeners: 3000 combined, 3001 #18, 3002 #6, 3003 #12, 3004 #23, 3005 #24, 3006 #25.
- Each feature branch names its exact implementation and application base. Shared artifact is allowed only after exact application-tree comparison. The feature scope changes the reference site's review focus, not the approved product source. Distinct application trees must be integrated into a fresh combined base before being registered.
- Startup automatically verifies branch refs and profile metadata, archives exact base, locked install, Prisma generation, typecheck, build, health and SSR identity. No credentials or production database. Private forwarded ports are the Codespaces default; verify actual visibility in Ports. No public URL, keepalive or paid infrastructure.
- Registry active=false retires a slot's owned process on the next reconciliation. Shared build stays while any slot uses it. Port forwarding retirement and Codespace deletion require actual lifecycle access. Do not claim those actions from a Git commit.
- A replacement is checked on an unforwarded port before switch; previous runtime is restored when possible on failure. Unknown occupied ports fail closed. After unexpected process loss, restart the fresh Codespace rather than kill unidentified listeners.
- Existing product CI and independent technical review remain separate. Reference content exercises shell, directories, global/scoped search, canonical reading routes, six accents and guest projection only. No real backend publishing, sign-in, enrolment, download or registration is represented.
- Owner operation: create one Codespace on review/combined, open Ports, use private browser links. Stop when not reviewing.

## On-demand specific previews
Combined remains running while the Codespace is active. Six specific loopback HTTP listeners start no Nuxt worker until an actual GET/HEAD request arrives; concurrent cold requests share a startup. A worker is stopped five minutes after its final request finishes. The shared build is cached, so cold start is process startup, not npm/build. Private URLs remain addressable while the Codespace itself is running. The gateway strips credentials, allows read-only requests, rejects unrelated ports and does not poll sleeping workers. In-flight requests are not interrupted by idle expiry. CI uses a three-second idle timeout to exercise sleeping, cold boot, coalescing, shutdown and re-wake. A stopped Codespace must be started through GitHub; this is scale-to-zero inside a VM, not zero Codespaces billing. No extra host or external wake service. Forwarded ports must be Private; only ports 3000–3006 are explicitly forwarded, not worker ports 3201–3206.
