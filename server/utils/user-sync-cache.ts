const globalForCache = globalThis as typeof globalThis & {
  userSyncCache?: Map<string, number>;
};

const cache = (globalForCache.userSyncCache ??= new Map());

const CACHE_TTL = 60_000;

export function isUserSyncRequired(auth0Id: string): boolean {
  const lastSyncedAt = cache.get(auth0Id);

  if (!lastSyncedAt) {
    return true;
  }

  return Date.now() - lastSyncedAt >= CACHE_TTL;
}

export function markUserSynced(auth0Id: string): void {
  cache.set(auth0Id, Date.now());
}

export function invalidateUserSyncCache(auth0Id: string): void {
  cache.delete(auth0Id);
}
