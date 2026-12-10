import { requestUserSync } from "../utils/user-sync-queue";

export default defineEventHandler(async (event) => {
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

  await requestUserSync(user);
});
