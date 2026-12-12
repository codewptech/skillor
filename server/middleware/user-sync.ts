import { syncUser } from "../services/user-sync.service";
import { enqueueUserSync } from "../utils/user-sync-queue";
import {
  isUserSyncRequired,
  markUserSynced,
  invalidateUserSyncCache,
} from "../utils/user-sync-cache";

export default defineEventHandler(async (event) => {
  // Public-only preview never creates or consumes a student session.
  if (useRuntimeConfig(event).reviewPublicOnly) return;
  const path = getRequestURL(event).pathname;

  if (
    path.startsWith("/auth/") ||
    path.startsWith("/api/auth/") ||
    path.startsWith("/_nuxt/") ||
    path === "/favicon.ico"
  ) {
    return;
  }

  const auth0 = useAuth0(event);

  let session;

  try {
    session = await auth0.getSession();
  } catch {
    return;
  }

  const auth0User = session?.user;

  if (!auth0User?.sub) {
    return;
  }

  const user = {
    sub: auth0User.sub,
    email: auth0User.email,
    name: auth0User.name,
    picture: auth0User.picture,
  };

  if (!isUserSyncRequired(user.sub)) {
    return;
  }

  try {
    await syncUser(user);

    markUserSynced(user.sub);
  } catch (error) {
    invalidateUserSyncCache(user.sub);

    enqueueUserSync(user);

    console.error("[USER_SYNC] Synchronization failed", {
      auth0Id: user.sub,
      error,
    });
  }
});
