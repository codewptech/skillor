// https://nuxt.com/docs/api/configuration/nuxt-config
const reviewPublicOnly = process.env.SKILLOR_REVIEW_PUBLIC_ONLY === "1";

export default defineNuxtConfig({
  css: ["~/assets/css/fonts.css", "~/assets/css/foundation.css", "~/assets/css/shell.css"],
  // A deliberately separate preview build: no synthetic Auth0 tenant, credentials or session.
  modules: ["@nuxt/image", "@comark/vue/nuxt", ...(reviewPublicOnly ? [] : ["@auth0/auth0-nuxt"])],
  ...(reviewPublicOnly ? { ignore: ["**/server/middleware/user-sync.ts", "**/server/plugins/user-sync-worker.ts"] } : {}),
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  routeRules: {
    "/_nuxt/**": {
      headers: { "cache-control": "public, max-age=31536000, immutable" },
    },
    "/_nuxt/builds/latest.json": {
      headers: { "cache-control": "no-cache, must-revalidate" },
    },
  },
  runtimeConfig: {
    reviewPublicOnly,
    public: { reviewPublicOnly },
    auth0: {
      domain: process.env.NUXT_AUTH0_DOMAIN,
      clientId: process.env.NUXT_AUTH0_CLIENT_ID,
      clientSecret: process.env.NUXT_AUTH0_CLIENT_SECRET,
      sessionSecret: process.env.NUXT_AUTH0_SESSION_SECRET,
      appBaseUrl: process.env.NUXT_AUTH0_APP_BASE_URL,
    },
  },
});
