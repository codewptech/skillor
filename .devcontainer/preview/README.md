# Review rebuild — isolated candidate

This is a new review implementation, not the Controller. The old four review infrastructure files are absent from this tree; their historical Git objects remain recoverable. No production or integration ref is changed.

- Browser review uses the existing private Codespace only. No new machine, service, paid hosting, keepalive, laptop dependency or production credentials.
- Seven direct app slots: 3000 combined; 3001 #18; 3002 #6; 3003 #12; 3004 #23; 3005 #24; 3006 #25. Ports 3200–3206 are local candidate checks, not forwarded.
- Registry nominates exact application and implementation revisions. The current individual scopes use the combined application where no unique feature delta exists. A distinct future candidate must be pinned and descend from the combined source and implementation commit. Synthetic review content only.
- Immutable archive builds, locked install, Prisma generation, typecheck, Nuxt build, separate pre-switch runtime check, listener/PID ownership, SSR markers and health checks, previous-working rollback, private status. No owner interaction with commands intended.
- The supervisor polls only its authorized review ref while the Codespace is running. No automatic host wake. Local readiness does not prove the actual browser URL is reachable or private.
- Acceptance retires an explicit registry slot; only supervisor-owned processes and unused new-generation artifacts are removed. Retirement does not imply merge approval.
- On first startup under the new generation lock, retire only exact known legacy launchers, supervisors and cached runtimes owned by the Codespace user. Refuse unknown listeners and unsafe cache paths; remove only the two old disposable review cache roots after process/port checks. No automatic deletion of a workspace, Controller, user edits or old Git refs. Activation still requires independent engineering review, real application build, private forwarding and resource verification.
- Verify exact protected refs and controller before and after cleanup. Do not start a second Codespace or incur spend. URL-only owner workflow is mandatory.
