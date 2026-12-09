// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  css: ["~/assets/scss/main.scss"],
  modules: ["@nuxt/image", "@comark/vue/nuxt", "@auth0/auth0-nuxt"],
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  runtimeConfig: {
    public: { reviewLabel: "Review build", reviewProfile: "combined", reviewRevision: "" },
    auth0: {
      // Nitro resolves the NUXT_AUTH0_* overrides when the server starts.
      domain: "",
      clientId: "",
      clientSecret: "",
      sessionSecret: "",
      appBaseUrl: "",
    },
  },
});
