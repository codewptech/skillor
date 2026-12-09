import assert from "node:assert/strict";
import { spawnSync, spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const entry = fileURLToPath(
  new URL("../.output/server/index.mjs", import.meta.url),
);
const credentials = {
  NUXT_AUTH0_DOMAIN: "issuer.example.invalid",
  NUXT_AUTH0_CLIENT_ID: "synthetic-client-id",
  NUXT_AUTH0_CLIENT_SECRET: "synthetic-client-secret",
  NUXT_AUTH0_SESSION_SECRET: "ab".repeat(32),
  NUXT_AUTH0_APP_BASE_URL: "http://127.0.0.1:3000",
};

function runtimeEnv(overrides) {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^(NUXT|NITRO)_AUTH0(?:_|$)/.test(key)) delete env[key];
  }
  return {
    ...env,
    HOST: "127.0.0.1",
    NITRO_HOST: "127.0.0.1",
    NITRO_PORT: "0",
    ...credentials,
    ...overrides,
  };
}

const listenGuard = `data:text/javascript,${encodeURIComponent(`
  import { Server } from "node:net";
  Server.prototype.listen = () => { throw new Error("UNEXPECTED_SOCKET_LISTEN"); };
`)}`;

test("missing Auth0 settings prevent the built server from opening a socket", () => {
  const env = runtimeEnv();
  for (const key of Object.keys(credentials)) delete env[key];
  const result = spawnSync(process.execPath, ["--import", listenGuard, entry], {
    env,
    encoding: "utf8",
    timeout: 5_000,
  });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Invalid Auth0 startup configuration/);
  for (const variable of [
    "NUXT_AUTH0_DOMAIN",
    "NUXT_AUTH0_CLIENT_ID",
    "NUXT_AUTH0_CLIENT_SECRET",
    "NUXT_AUTH0_SESSION_SECRET",
    "NUXT_AUTH0_APP_BASE_URL",
  ])
    assert.ok(result.stderr.includes(variable));
  assert.doesNotMatch(result.stderr, /UNEXPECTED_SOCKET_LISTEN/);
});

test("malformed Auth0 settings produce sanitized diagnostics before listening", () => {
  const invalid = {
    NUXT_AUTH0_DOMAIN: "https://private-host.example.invalid/path",
    NUXT_AUTH0_CLIENT_ID: " ",
    NUXT_AUTH0_SESSION_SECRET: "too-short",
    NUXT_AUTH0_APP_BASE_URL:
      "https://user:private-password@example.invalid/path",
  };
  const result = spawnSync(process.execPath, ["--import", listenGuard, entry], {
    env: runtimeEnv(invalid),
    encoding: "utf8",
    timeout: 5_000,
  });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /Invalid Auth0 startup configuration: NUXT_AUTH0_DOMAIN, NUXT_AUTH0_CLIENT_ID, NUXT_AUTH0_SESSION_SECRET, NUXT_AUTH0_APP_BASE_URL/,
  );
  const output = result.stdout + result.stderr;
  for (const value of [
    invalid.NUXT_AUTH0_DOMAIN,
    invalid.NUXT_AUTH0_SESSION_SECRET,
    "private-password",
    credentials.NUXT_AUTH0_CLIENT_SECRET,
  ]) {
    assert.ok(
      !output.includes(value),
      "startup output exposed a configuration value",
    );
  }
  assert.doesNotMatch(output, /UNEXPECTED_SOCKET_LISTEN/);
});

test(
  "valid synthetic configuration starts and serves the existing health response",
  { timeout: 10_000 },
  async () => {
    const child = spawn(process.execPath, [entry], {
      env: runtimeEnv(),
      stdio: ["ignore", "pipe", "pipe"],
    });
    const exited = once(child, "exit");
    try {
      const origin = await new Promise((resolve, reject) => {
        let output = "";
        child.stdout.on("data", (chunk) => {
          output += chunk;
          const listening = output.match(
            /Listening on (http:\/\/127\.0\.0\.1:\d+)/,
          );
          if (listening) resolve(listening[1]);
        });
        child.once("error", reject);
        child.once("exit", (code) =>
          reject(new Error(`Server exited before listening: ${code}`)),
        );
      });
      const response = await fetch(origin + "/api/v1/health", {
        signal: AbortSignal.timeout(5_000),
      });
      assert.equal(response.status, 200);
      const health = await response.json();
      assert.equal(health.status, "ok");
      assert.ok(Number.isFinite(Date.parse(health.timestamp)));
    } finally {
      child.kill();
      await exited;
    }
  },
);
