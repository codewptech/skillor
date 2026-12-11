import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

const host = "127.0.0.1";
const port = process.env.SKILLOR_BROWSER_TEST_PORT ?? "3010";
const portNumber = Number(port);
if (!/^[1-9][0-9]{3,4}$/.test(port) || portNumber < 1024 || portNumber > 65535) {
  throw new Error("SKILLOR_BROWSER_TEST_PORT must be a decimal port from 1024 to 65535");
}
const baseURL = "http://" + host + ":" + port;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: ".",
  outputDir: "../../.nuxt/playwright-results/" + port,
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
      NUXT_CONTENT_SOURCE: "reference",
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
