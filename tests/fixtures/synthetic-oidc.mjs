import { generateKeyPairSync, createHash, sign } from "node:crypto";
const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const jwk = {
  ...publicKey.export({ format: "jwk" }),
  kid: "synthetic",
  alg: "RS256",
  use: "sig",
};
const actualFetch = globalThis.fetch;
const issuer = "https://issuer.example.invalid";
const redirect = process.env.NUXT_AUTH0_APP_BASE_URL + "/auth/callback";
const encode = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
globalThis.fetch = async (input, options) => {
  const url = typeof input === "string" ? input : (input.url ?? input.href);
  if (!url?.startsWith(issuer + "/")) return actualFetch(input, options);
  if (
    url.includes("/.well-known/openid-configuration") &&
    process.env.SYNTHETIC_DISCOVERY_FAILURE === "network"
  )
    throw new TypeError("fetch failed", {
      cause: new Error("private issuer diagnostics"),
    });
  if (
    url.includes("/.well-known/openid-configuration") &&
    process.env.SYNTHETIC_DISCOVERY_FAILURE === "http"
  )
    return new Response("private issuer diagnostics", { status: 503 });
  if (url.includes("/.well-known/openid-configuration"))
    return Response.json({
      issuer,
      authorization_endpoint: issuer + "/authorize",
      token_endpoint: issuer + "/oauth/token",
      jwks_uri: issuer + "/.well-known/jwks.json",
      response_types_supported: ["code"],
      subject_types_supported: ["public"],
      id_token_signing_alg_values_supported: ["RS256"],
      code_challenge_methods_supported: ["S256"],
    });
  if (url.endsWith("/.well-known/jwks.json"))
    return Response.json({ keys: [jwk] });
  if (url.endsWith("/oauth/token")) {
    const submitted = new URLSearchParams(
      options?.body ?? (await input.text()),
    );
    if (submitted.get("code") === "unavailable")
      return new Response("private issuer diagnostics", { status: 503 });
    const challenge = createHash("sha256")
      .update(submitted.get("code_verifier") ?? "")
      .digest("base64url");
    if (
      submitted.get("redirect_uri") !== redirect ||
      submitted.get("grant_type") !== "authorization_code" ||
      submitted.get("code") !== challenge
    )
      return Response.json({ error: "invalid_grant" }, { status: 400 });
    const now = Math.floor(Date.now() / 1000);
    const unsigned =
      encode({ alg: "RS256", kid: "synthetic" }) +
      "." +
      encode({
        iss: issuer,
        aud: "synthetic-sde02",
        sub: "synthetic|callback",
        name: "Callback User",
        iat: now,
        exp: now + 300,
      });
    return Response.json({
      token_type: "Bearer",
      access_token: "synthetic-access",
      expires_in: 300,
      id_token:
        unsigned +
        "." +
        sign("RSA-SHA256", Buffer.from(unsigned), privateKey).toString(
          "base64url",
        ),
    });
  }
  throw Error("Unexpected synthetic issuer request");
};
