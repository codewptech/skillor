import { syncUser, type Auth0User } from "../services/user-sync.service";
import { invalidateUserSyncCache, isUserSyncRequired, markUserSynced } from "./user-sync-cache";

interface QueueJob {
  user: Auth0User;
  attempts: number;
  nextRetryAt: number;
}

interface UserSyncQueueState {
  jobs: Map<string, QueueJob>;
  immediate?: Map<string, { user: Auth0User; droppedUpdate: boolean }>;
  workerStarted: boolean;
  processing: boolean;
  timer?: ReturnType<typeof setInterval>;
}

const globalForQueue = globalThis as typeof globalThis & {
  userSyncQueueState?: UserSyncQueueState;
};

const state: UserSyncQueueState = (globalForQueue.userSyncQueueState ??= {
  jobs: new Map<string, QueueJob>(),
  workerStarted: false,
  processing: false,
});

// Retry configuration
const immediate = (state.immediate ??= new Map<string, { user: Auth0User; droppedUpdate: boolean }>());

const WORKER_INTERVAL = 10_000;
const INITIAL_RETRY_DELAY = 5_000;
const MAX_RETRY_DELAY = 5 * 60_000;
const MAX_QUEUE_SIZE = 10_000;

function sameProfile(a: Auth0User, b: Auth0User): boolean {
  return (a.email ?? null) === (b.email ?? null) &&
    (a.name ?? null) === (b.name ?? null) &&
    (a.picture ?? null) === (b.picture ?? null);
}

/**
 * A single process owns at most one immediate write per subject. Later requests
 * coalesce into queued work rather than racing that database write.
 */
export async function requestUserSync(user: Auth0User): Promise<void> {
  const subject = user.sub;
  if (hasPendingUserSync(subject)) {
    enqueueUserSync(user);
    return;
  }

  const writing = immediate.get(subject);
  if (writing) {
    if (!sameProfile(writing.user, user) && !enqueueUserSync(user)) {
      writing.droppedUpdate = true;
      invalidateUserSyncCache(subject);
    }
    return;
  }

  if (!isUserSyncRequired(subject)) return;

  const attempt = { user, droppedUpdate: false };
  immediate.set(subject, attempt);
  try {
    await syncUser(user);
    if (!attempt.droppedUpdate && !hasPendingUserSync(subject)) markUserSynced(subject);
  } catch (error) {
    invalidateUserSyncCache(subject);
    // Never let an older failed write overwrite a newer pending profile.
    if (!attempt.droppedUpdate && !hasPendingUserSync(subject)) enqueueUserSync(user);
    console.error("[USER_SYNC] Synchronization failed", { auth0Id: subject, error });
  } finally {
    immediate.delete(subject);
  }
}

/**
 * Add or update a user synchronization job.
 */
export function enqueueUserSync(user: Auth0User): boolean {
  const existing = state.jobs.get(user.sub);

  // Update the user's latest profile without resetting
  // the retry counter or scheduled retry time.
  if (existing) {
    if (!sameProfile(existing.user, user)) {
      state.jobs.set(user.sub, { ...existing, user });
      invalidateUserSyncCache(user.sub);
    }
    return true;
  }

  // Protect against unbounded memory consumption.
  if (state.jobs.size >= MAX_QUEUE_SIZE) {
    console.error("[USER_SYNC_QUEUE] Queue capacity reached");
    return false;
  }

  state.jobs.set(user.sub, {
    user,
    attempts: 0,
    nextRetryAt: Date.now() + INITIAL_RETRY_DELAY,
  });
  invalidateUserSyncCache(user.sub);

  console.info("[USER_SYNC_QUEUE] Job added", {
    auth0Id: user.sub,
    queueSize: state.jobs.size,
  });

  return true;
}

export function hasPendingUserSync(auth0Id: string): boolean {
  return state.jobs.has(auth0Id);
}

/**
 * Process pending jobs.
 */
export async function processUserSyncQueue(): Promise<void> {
  // Prevent overlapping worker executions.
  if (state.processing) {
    return;
  }

  state.processing = true;

  try {
    const now = Date.now();

    for (const [auth0Id, job] of state.jobs) {
      if (job.nextRetryAt > now || immediate.has(auth0Id)) {
        continue;
      }

      try {
        await syncUser(job.user);

        // A replacement may have arrived while the database write was pending.
        if (state.jobs.get(auth0Id) !== job) {
          continue;
        }

        state.jobs.delete(auth0Id);
        markUserSynced(auth0Id);

        console.info("[USER_SYNC_QUEUE] Job completed", {
          auth0Id,
          remaining: state.jobs.size,
        });
      } catch (error) {
        // Backoff belongs to the subject, including any replacement profile.
        const pending = state.jobs.get(auth0Id) ?? job;
        pending.attempts++;

        const exponentialDelay = Math.min(
          INITIAL_RETRY_DELAY * 2 ** pending.attempts,
          MAX_RETRY_DELAY,
        );

        // Add a small random jitter to avoid synchronized retries.
        const jitter = Math.floor(Math.random() * 1_000);

        pending.nextRetryAt = Date.now() + exponentialDelay + jitter;

        console.error("[USER_SYNC_QUEUE] Job failed", {
          auth0Id,
          attempts: pending.attempts,
          nextRetryAt: new Date(pending.nextRetryAt).toISOString(),
          error,
        });
      }
    }
  } finally {
    state.processing = false;
  }
}

/**
 * Start the background worker.
 */
export function startUserSyncWorker(): void {
  if (state.workerStarted) {
    return;
  }

  state.workerStarted = true;

  state.timer = setInterval(() => {
    void processUserSyncQueue();
  }, WORKER_INTERVAL);

  // Do not keep the Node.js process alive solely for this timer.
  state.timer.unref();

  console.info("[USER_SYNC_QUEUE] Worker started");
}

/**
 * Optional queue statistics for internal diagnostics.
 */
export function getUserSyncQueueStats() {
  return {
    pending: state.jobs.size,
    processing: state.processing,
    workerStarted: state.workerStarted,
  };
}
