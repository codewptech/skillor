import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { CookieTransactionStore } from "@auth0/auth0-server-js";

const entry = fileURLToPath(
  new URL("../.output/server/index.mjs", import.meta.url),
);
const fixture = fileURLToPath(
  new URL("./fixtures/synthetic-oidc.mjs", import.meta.url),
);
const appBase = "http://127.0.0.1:3103";
const sessionSecret = "ab".repeat(32);
const issuer = "https://issuer.example.invalid";

async function withServer(check, failure) {
  const env = {
    PATH: process.env.PATH,
    NITRO_HOST: "127.0.0.1",
    NITRO_PORT: "0",
    NUXT_AUTH0_APP_BASE_URL: appBase,
    NUXT_AUTH0_DOMAIN: new URL(issuer).hostname,
    NUXT_AUTH0_CLIENT_ID: "synthetic-sde02",
    NUXT_AUTH0_CLIENT_SECRET: "synthetic-client-secret",
    NUXT_AUTH0_SESSION_SECRET: sessionSecret,
    DATABASE_URL: "postgresql://local:local@127.0.0.1:1/local",
    SYNTHETIC_DISCOVERY_FAILURE: failure ?? "",
  };
  const child = spawn(process.execPath, ["--import", fixture, entry], { env });
  const exited = once(child, "exit");
  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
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
      child.once("exit", (code) =>
        reject(new Error(`Early server exit ${code}: ${stderr}`)),
      );
    });
    await check(origin);
    assert.doesNotMatch(
      stderr,
      /private issuer diagnostics|synthetic-client-secret|MissingTransactionError/,
    );
  } finally {
    child.kill();
    await exited;
  }
}

function browser(origin) {
  const cookies = new Map();
  return {
    cookies,
    async request(route) {
      const response = await fetch(origin + route, {
        headers: {
          cookie: [...cookies]
            .map(([key, value]) => key + "=" + value)
            .join("; "),
        },
        redirect: "manual",
        signal: AbortSignal.timeout(5_000),
      });
      for (const value of response.headers.getSetCookie()) {
        const first = value.split(";")[0];
        const separator = first.indexOf("=");
        const key = first.slice(0, separator);
        if (/max-age=0/i.test(value)) cookies.delete(key);
        else cookies.set(key, first.slice(separator + 1));
      }
      return response;
    },
  };
}

async function expectError(response, status, message, restart = false) {
  assert.equal(response.status, status);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.equal(response.headers.get("location"), null);
  assert.deepEqual(response.headers.getSetCookie(), []);
  const body = await response.text();
  assert.match(body, message);
  assert.equal(body.includes('href="/auth/login"'), restart);
  assert.doesNotMatch(
    body,
    /private issuer diagnostics|synthetic-client-secret|MissingTransactionError|invalid_grant|wrong-state|external\.invalid/,
  );
}

test(
  "built app preserves PKCE, sessions, safe return targets and logout",
  { timeout: 15_000 },
  () =>
    withServer(async (origin) => {
      const client = browser(origin);
      const login = await client.request(
        "/auth/login?returnTo=https://external.invalid",
      );
      assert.equal(login.status, 302);
      const authorization = new URL(login.headers.get("location"));
      assert.equal(authorization.origin, issuer);
      assert.equal(
        authorization.searchParams.get("redirect_uri"),
        appBase + "/auth/callback",
      );
      assert.equal(
        authorization.searchParams.get("code_challenge_method"),
        "S256",
      );
      assert.ok(
        login.headers
          .getSetCookie()
          .some(
            (cookie) =>
              /httponly/i.test(cookie) && /samesite=lax/i.test(cookie),
          ),
      );
      const code = authorization.searchParams.get("code_challenge");
      assert.ok(code);
      const callback = await client.request("/auth/callback?code=" + code);
      assert.equal(callback.status, 302);
      assert.equal(callback.headers.get("location"), appBase);
      for (let count = 0; count < 2; count++) {
        assert.equal(
          (await (await client.request("/auth/profile")).json()).sub,
          "synthetic|callback",
        );
      }
      await expectError(
        await client.request("/auth/callback"),
        400,
        /missing, invalid, or expired/,
        true,
      );
      assert.equal(
        (await (await client.request("/auth/profile")).json()).sub,
        "synthetic|callback",
      );
      const logout = await client.request("/auth/logout");
      assert.equal(logout.status, 302);
      assert.ok(
        logout.headers
          .getSetCookie()
          .some(
            (cookie) =>
              cookie.startsWith("__a0_session.") && /max-age=0/i.test(cookie),
          ),
      );
      assert.ok(
        !(await (await client.request("/auth/profile")).text()).includes(
          "synthetic|callback",
        ),
      );
    }),
);

test(
  "missing, expired and tampered transactions have a safe restart",
  { timeout: 15_000 },
  () =>
    withServer(async (origin) => {
      await expectError(
        await browser(origin).request(
          "/auth/callback?returnTo=https://external.invalid",
        ),
        400,
        /expired/,
        true,
      );
      await expectError(
        await browser(origin).request("/auth/callback/"),
        400,
        /expired/,
        true,
      );
      const client = browser(origin);
      await client.request("/auth/login");
      const identifier = [...client.cookies.keys()].find((key) =>
        key.startsWith("__a0"),
      );
      assert.ok(identifier);
      const store = new CookieTransactionStore(
        { secret: sessionSecret },
        {
          setCookie: (key, value) => client.cookies.set(key, value),
        },
      );
      const now = Date.now;
      Date.now = () => now() - 24 * 60 * 60 * 1_000;
      try {
        await store.set(identifier, {
          domain: new URL(issuer).hostname,
          codeVerifier: "expired-verifier",
        });
      } finally {
        Date.now = now;
      }
      await expectError(
        await client.request("/auth/callback?code=expired"),
        400,
        /expired/,
        true,
      );
      client.cookies.set(identifier, "tampered");
      await expectError(
        await client.request("/auth/callback?code=tampered"),
        400,
        /expired/,
        true,
      );
    }),
);

test(
  "invalid state and invalid PKCE fail closed without creating a session",
  { timeout: 15_000 },
  () =>
    withServer(async (origin) => {
      const client = browser(origin);
      const login = await client.request("/auth/login");
      const challenge = new URL(login.headers.get("location")).searchParams.get(
        "code_challenge",
      );
      await expectError(
        await client.request(
          `/auth/callback?code=${challenge}&state=wrong-state`,
        ),
        400,
        /could not be verified/,
        true,
      );
      await expectError(
        await client.request("/auth/callback?code=invalid"),
        400,
        /could not be verified/,
        true,
      );
      assert.ok(
        !(await (await client.request("/auth/profile")).text()).includes(
          "synthetic|callback",
        ),
      );
    }),
);

for (const failure of ["network", "http"]) {
  test(
    `issuer discovery ${failure} failure is sanitized and does not retry`,
    { timeout: 15_000 },
    () =>
      withServer(async (origin) => {
        await expectError(
          await browser(origin).request("/auth/login"),
          503,
          /temporarily unavailable/,
        );
      }, failure),
  );
}

test("issuer token endpoint failure is sanitized", { timeout: 15_000 }, () =>
  withServer(async (origin) => {
    const client = browser(origin);
    assert.equal((await client.request("/auth/login")).status, 302);
    await expectError(
      await client.request("/auth/callback?code=unavailable"),
      503,
      /temporarily unavailable/,
    );
  }),
);
