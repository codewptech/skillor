// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  css: ["~/assets/css/foundation.css"],
  modules: ["@nuxt/image", "@comark/vue/nuxt", "@auth0/auth0-nuxt"],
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
    auth0: {
      domain: process.env.NUXT_AUTH0_DOMAIN,
      clientId: process.env.NUXT_AUTH0_CLIENT_ID,
      clientSecret: process.env.NUXT_AUTH0_CLIENT_SECRET,
      sessionSecret: process.env.NUXT_AUTH0_SESSION_SECRET,
      appBaseUrl: process.env.NUXT_AUTH0_APP_BASE_URL,
    },
  },
});
