export default defineEventHandler((event) => {
  if (!useRuntimeConfig(event).reviewPublicOnly) return;
  const path = getRequestURL(event).pathname;
  setResponseHeader(event, "Cache-Control", "no-store");
  setResponseHeader(event, "X-Robots-Tag", "noindex, nofollow");
  // Deliberately fail closed. Add explicit published-only read API paths only after
  // their contracts and isolated data source have been independently verified.
  const blocked = path === "/auth" || path.startsWith("/auth/") ||
    (path.startsWith("/api/") && path !== "/api/v1/health") ||
    !["GET", "HEAD"].includes(getMethod(event));
  if (blocked) {
    throw createError({
      statusCode: 503,
      statusMessage: "This private preview has no isolated authentication or protected-service configuration",
    });
  }
});
