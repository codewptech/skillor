import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

const host = "127.0.0.1";
const port = "3010";
const baseURL = "http://" + host + ":" + port;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: ".",
  outputDir: "../../.nuxt/playwright-results",
  use: {
    browserName: "chromium",
    baseURL,
    launchOptions: { executablePath },
  },
  webServer: {
    command: "node .output/server/index.mjs",
    cwd: fileURLToPath(new URL("../../", import.meta.url)),
    url: baseURL + "/api/v1/health",
    reuseExistingServer: false,
    env: {
      NITRO_HOST: host,
      NITRO_PORT: port,
      DATABASE_URL: "postgresql://skillor:unused@127.0.0.1:5432/skillor_test",
      DIRECT_URL: "postgresql://skillor:unused@127.0.0.1:5432/skillor_test",
      NUXT_AUTH0_DOMAIN: "example.invalid",
      NUXT_AUTH0_CLIENT_ID: "browser-test",
      NUXT_AUTH0_CLIENT_SECRET: "browser-test-placeholder",
      NUXT_AUTH0_SESSION_SECRET: "0".repeat(64),
      NUXT_AUTH0_APP_BASE_URL: baseURL,
    },
  },
});
