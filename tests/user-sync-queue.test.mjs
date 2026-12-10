import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { beforeEach, test } from "node:test";

const service = new URL("../server/services/user-sync.service.ts", import.meta.url);
const server = new URL("../server/", import.meta.url).href;
let sync;
let now;
let calls;

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.startsWith(server) && specifier.startsWith(".")) {
      const url = new URL(specifier + ".ts", context.parentURL);
      if (url.href === service.href) {
        return { url: "data:text/javascript,export const syncUser = (...args) => globalThis.runTestUserSync(...args)", shortCircuit: true };
      }
      return nextResolve(url.href, context);
    }
    return nextResolve(specifier, context);
  },
});

globalThis.runTestUserSync = async (user) => {
  calls.push(user);
  return sync(user);
};
globalThis.defineEventHandler = (handler) => handler;
globalThis.getRequestURL = () => new URL("http://localhost/");
globalThis.useAuth0 = (user) => ({ getSession: async () => ({ user }) });

const {
  enqueueUserSync,
  getUserSyncQueueStats,
  hasPendingUserSync,
  processUserSyncQueue,
} = await import("../server/utils/user-sync-queue.ts");
const { isUserSyncRequired, markUserSynced } = await import("../server/utils/user-sync-cache.ts");
const { default: handleRequest } = await import("../server/middleware/user-sync.ts");
hooks.deregister();

const original = { sub: "subject", name: "Original" };
const newer = { ...original, name: "Newer" };
const newest = { ...original, name: "Newest" };
const other = { sub: "other", name: "Other" };

beforeEach(({ mock }) => {
  globalThis.userSyncQueueState.jobs.clear();
  globalThis.userSyncCache.clear();
  now = 100_000;
  calls = [];
  sync = async () => {};
  mock.method(Date, "now", () => now);
  mock.method(Math, "random", () => 0);
  mock.method(console, "info", () => {});
  mock.method(console, "error", () => {});
});

async function startJob(user = original) {
  enqueueUserSync(user);
  now += 5_000;
  await processUserSyncQueue();
}

test("successful synchronization clears the queued subject and refreshes the cache", async () => {
  await startJob();
  assert.deepEqual(calls, [original]);
  assert.equal(hasPendingUserSync(original.sub), false);
  assert.equal(isUserSyncRequired(original.sub), false);
  now += 60_000;
  assert.equal(isUserSyncRequired(original.sub), true);
});

test("an older success leaves a newer profile queued and the cache stale", async () => {
  const write = Promise.withResolvers();
  sync = () => write.promise;
  markUserSynced(original.sub);
  enqueueUserSync(original);
  assert.equal(isUserSyncRequired(original.sub), true);
  now += 5_000;
  const active = processUserSyncQueue();
  enqueueUserSync(newer);
  write.resolve();
  await active;
  assert.equal(getUserSyncQueueStats().pending, 1);
  assert.equal(isUserSyncRequired(original.sub), true);
  assert.deepEqual(calls, [original]);

  await processUserSyncQueue();
  assert.deepEqual(calls, [original, newer]);
  assert.equal(getUserSyncQueueStats().pending, 0);
  assert.equal(isUserSyncRequired(original.sub), false);
});

test("an older failure applies its retry backoff to the newer profile", async () => {
  const write = Promise.withResolvers();
  sync = () => write.promise;
  enqueueUserSync(original);
  now += 5_000;
  const active = processUserSyncQueue();
  enqueueUserSync(newer);
  write.reject(new Error("temporary failure"));
  await active;
  assert.equal(getUserSyncQueueStats().pending, 1);
  assert.equal(isUserSyncRequired(original.sub), true);

  sync = async () => {};
  now += 9_999;
  await processUserSyncQueue();
  assert.deepEqual(calls, [original]);
  now++;
  await processUserSyncQueue();
  assert.deepEqual(calls, [original, newer]);
  assert.equal(getUserSyncQueueStats().pending, 0);
});

test("successive replacements coalesce to the latest profile", async () => {
  const write = Promise.withResolvers();
  sync = () => write.promise;
  enqueueUserSync(original);
  now += 5_000;
  const active = processUserSyncQueue();
  enqueueUserSync(newer);
  enqueueUserSync(newest);
  write.resolve();
  await active;
  await processUserSyncQueue();
  assert.deepEqual(calls, [original, newest]);
});

test("retries honor the initial delay and successive exponential delays", async () => {
  sync = async () => { throw new Error("temporary failure"); };
  enqueueUserSync(original);
  for (const delay of [5_000, 10_000, 20_000]) {
    const previousCalls = calls.length;
    now += delay - 1;
    await processUserSyncQueue();
    assert.equal(calls.length, previousCalls);
    now++;
    await processUserSyncQueue();
    assert.equal(calls.length, previousCalls + 1);
    assert.equal(isUserSyncRequired(original.sub), true);
  }
});

test("independent subjects advance when a previous subject has a replacement", async () => {
  const write = Promise.withResolvers();
  sync = (user) => user === original ? write.promise : undefined;
  enqueueUserSync(original);
  enqueueUserSync(other);
  now += 5_000;
  const active = processUserSyncQueue();
  enqueueUserSync(newer);
  write.resolve();
  await active;
  assert.deepEqual(calls, [original, other]);
  assert.equal(isUserSyncRequired(other.sub), false);
  assert.equal(isUserSyncRequired(original.sub), true);
  await processUserSyncQueue();
  assert.deepEqual(calls, [original, other, newer]);
});

test("overlapping workers do not start duplicate writes", async () => {
  const write = Promise.withResolvers();
  sync = () => write.promise;
  enqueueUserSync(original);
  now += 5_000;
  const active = processUserSyncQueue();
  await processUserSyncQueue();
  assert.equal(getUserSyncQueueStats().processing, true);
  assert.deepEqual(calls, [original]);
  write.resolve();
  await active;
  assert.equal(getUserSyncQueueStats().processing, false);
});

test("capacity rejects new subjects but allows replacements", async () => {
  for (let index = 0; index < 10_000; index++) {
    assert.equal(enqueueUserSync({ sub: String(index) }), true);
  }
  assert.equal(enqueueUserSync(original), false);
  assert.equal(enqueueUserSync({ sub: "0", name: "Replacement" }), true);
  assert.equal(getUserSyncQueueStats().pending, 10_000);
});

test("middleware coalesces requests into pending work", async () => {
  enqueueUserSync(original);
  await handleRequest(newer);
  assert.deepEqual(calls, []);
  assert.equal(isUserSyncRequired(original.sub), true);
  now += 5_000;
  await processUserSyncQueue();
  assert.equal(calls[0].name, newer.name);
  assert.equal(isUserSyncRequired(original.sub), false);
});

test("an in-flight middleware success leaves the cache stale if work became pending", async () => {
  const write = Promise.withResolvers();
  const started = Promise.withResolvers();
  sync = () => { started.resolve(); return write.promise; };
  const active = handleRequest(original);
  await started.promise;
  enqueueUserSync(newer);
  write.resolve();
  await active;
  assert.equal(hasPendingUserSync(original.sub), true);
  assert.equal(isUserSyncRequired(original.sub), true);
});

test("repeated equivalent requests cannot starve a successful in-flight write", async () => {
  const write = Promise.withResolvers();
  sync = () => write.promise;
  enqueueUserSync(original);
  now += 5_000;
  const active = processUserSyncQueue();
  for (let count = 0; count < 10; count++) {
    await handleRequest({ ...original });
  }
  write.resolve();
  await active;
  assert.equal(hasPendingUserSync(original.sub), false);
  assert.equal(isUserSyncRequired(original.sub), false);
  await processUserSyncQueue();
  assert.deepEqual(calls, [original]);
});

test("equivalent requests preserve failed-write backoff and allow its retry to finish", async () => {
  const first = Promise.withResolvers();
  const retry = Promise.withResolvers();
  sync = () => calls.length === 1 ? first.promise : retry.promise;
  enqueueUserSync(original);
  now += 5_000;
  const active = processUserSyncQueue();
  await handleRequest({ ...original });
  first.reject(new Error("temporary failure"));
  await active;
  assert.equal(isUserSyncRequired(original.sub), true);

  now += 9_999;
  await handleRequest({ ...original });
  await processUserSyncQueue();
  assert.equal(calls.length, 1);
  now++;
  const retrying = processUserSyncQueue();
  await handleRequest({ ...original });
  retry.resolve();
  await retrying;
  assert.deepEqual(calls, [original, original]);
  assert.equal(hasPendingUserSync(original.sub), false);
  assert.equal(isUserSyncRequired(original.sub), false);
});

test("each persisted field change supersedes the in-flight profile", async () => {
  for (const replacement of [
    { ...original, name: "Changed" },
    { ...original, email: "changed@example.invalid" },
    { ...original, picture: "https://example.invalid/avatar" },
  ]) {
    const write = Promise.withResolvers();
    sync = () => write.promise;
    enqueueUserSync(original);
    now += 5_000;
    const active = processUserSyncQueue();
    enqueueUserSync(replacement);
    enqueueUserSync({ ...replacement });
    write.resolve();
    await active;
    assert.equal(hasPendingUserSync(original.sub), true);
    assert.equal(isUserSyncRequired(original.sub), true);
    await processUserSyncQueue();
    assert.deepEqual(calls.slice(-2), [original, replacement]);
    assert.equal(hasPendingUserSync(original.sub), false);
  }
});


test("overlapping middleware requests serialize same-subject writes and coalesce changes", async () => {
  const write = Promise.withResolvers();
  const started = Promise.withResolvers();
  sync = (user) => {
    if (user.name === "Original") { started.resolve(); return write.promise; }
  };
  const active = handleRequest(original);
  await started.promise;
  await handleRequest({ ...original });
  await handleRequest(newer);
  await handleRequest(newest);
  assert.equal(calls.length, 1);
  now += 5_000;
  await processUserSyncQueue();
  assert.equal(calls.length, 1, "worker must not race immediate write");
  write.resolve();
  await active;
  assert.equal(isUserSyncRequired(original.sub), true);
  await processUserSyncQueue();
  assert.deepEqual(calls.map(user => user.name), ["Original", "Newest"]);
  assert.equal(isUserSyncRequired(original.sub), false);
});

test("failed older middleware write cannot overwrite a newer queued profile", async () => {
  const write = Promise.withResolvers();
  const started = Promise.withResolvers();
  sync = (user) => {
    if (user.name === "Original") { started.resolve(); return write.promise; }
  };
  const active = handleRequest(original);
  await started.promise;
  await handleRequest(newer);
  write.reject(new Error("temporary failure"));
  await active;
  now += 5_000;
  await processUserSyncQueue();
  assert.deepEqual(calls.map(user => user.name), ["Original", "Newer"]);
  assert.equal(hasPendingUserSync(original.sub), false);
});


test("queue capacity rejection never marks an older direct write as current", async () => {
  const write = Promise.withResolvers();
  const started = Promise.withResolvers();
  sync = (user) => {
    if (user.name === "Original") { started.resolve(); return write.promise; }
  };
  for (let index = 0; index < 10_000; index++) {
    assert.equal(enqueueUserSync({ sub: String(index) }), true);
  }
  const active = handleRequest(original);
  await started.promise;
  await handleRequest(newer);
  write.resolve();
  await active;
  assert.equal(isUserSyncRequired(original.sub), true);
  assert.equal(hasPendingUserSync(original.sub), false);
});
