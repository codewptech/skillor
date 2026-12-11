export default defineNuxtConfig({
  css: ["~/assets/scss/main.scss"],
  modules: ["@nuxt/image", "@comark/vue/nuxt", "@auth0/auth0-nuxt"],
  compatibilityDate: "2025-07-15", devtools: { enabled: false },
  runtimeConfig: {
    contentSource: "",
    reviewedSupportFile: "",
    contentAudience: "",
    referenceMediaRoot: "",
    public: { reviewProfile: "combined", reviewRevision: "", reviewSource: "" },
    auth0: { domain: "", clientId: "", clientSecret: "", sessionSecret: "", appBaseUrl: "" },
  },
  routeRules: { "/**": { headers: { "x-robots-tag": "noindex, nofollow", "cache-control": "no-store" } } },
});
