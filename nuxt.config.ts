import { existsSync } from "node:fs";

const globalScss = new URL("./app/assets/scss/main.scss", import.meta.url);

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // The Issue #4 foundation lives on a separate branch until integration.
  css: existsSync(globalScss) ? ["~/assets/scss/main.scss"] : [],
  modules: ["@nuxt/image", "@comark/vue/nuxt", "@auth0/auth0-nuxt"],
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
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
