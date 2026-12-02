type AuthFailure = Error & {
  code?: string;
  statusCode?: number;
  cause?: Response | { code?: string; message?: string };
};

function issuerUnavailable(error: AuthFailure): boolean {
  if (error.cause instanceof Response) {
    return error.cause.status === 429 || error.cause.status >= 500;
  }
  if (error.code === "token_by_code_error") {
    return (
      error.statusCode === 429 ||
      (error.statusCode !== undefined && error.statusCode >= 500) ||
      (error.statusCode === undefined &&
        error.cause?.message === "fetch failed")
    );
  }
  // Node fetch rejects before an HTTP response exists on transport failures.
  return error instanceof TypeError && error.message === "fetch failed";
}

function safeReturnUrl(value: unknown, baseUrl: string): string | undefined {
  if (typeof value !== "string") return;
  try {
    const base = new URL(baseUrl);
    const target = new URL(
      value.replace(/^\//, ""),
      baseUrl.endsWith("/") ? baseUrl : baseUrl + "/",
    );
    if (target.origin === base.origin) return target.href;
  } catch {
    return;
  }
}

const invalidTransactions = new Set([
  "missing_transaction_error",
  "ERR_JWT_EXPIRED",
  "ERR_JWE_INVALID",
  "ERR_JWE_DECRYPTION_FAILED",
]);

export default defineEventHandler(async (event) => {
  if (event.method !== "GET") return;

  // Leave profile, logout and backchannel routes with the Nuxt SDK.
  const { login, callback } = useRuntimeConfig(event).public.auth0.routes;
  const path = getRequestURL(event).pathname.replace(/\/$/, "");
  if (path !== login && path !== callback) return;

  setResponseHeaders(event, {
    "cache-control": "no-store",
    "referrer-policy": "no-referrer",
  });

  const auth = useAuth0(event);
  const { appBaseUrl } = event.context.auth0ClientOptions;
  let redirect: string;
  try {
    if (path === login) {
      const returnTo = safeReturnUrl(
        getQuery(event).returnTo ?? appBaseUrl,
        appBaseUrl,
      );
      const authorizationUrl = await auth.startInteractiveLogin({
        appState: { returnTo },
      });
      redirect = authorizationUrl.href;
    } else {
      const { appState } = await auth.completeInteractiveLogin(
        new URL(event.node.req.url!, appBaseUrl),
      );
      redirect = safeReturnUrl(appState?.returnTo, appBaseUrl) ?? appBaseUrl;
    }
  } catch (error) {
    let status = 500;
    let message = "Sign-in could not be completed.";
    let restart = "";
    if (error instanceof Error) {
      const failure: AuthFailure = error;
      if (issuerUnavailable(failure)) {
        status = 503;
        message = "Sign-in is temporarily unavailable. Try again later.";
      } else if (
        path === callback &&
        invalidTransactions.has(failure.code ?? "")
      ) {
        status = 400;
        message = "This sign-in request is missing, invalid, or expired.";
        restart = '<p><a href="/auth/login">Start sign-in again</a></p>';
      } else if (
        path === callback &&
        failure.code === "token_by_code_error" &&
        (failure.statusCode === undefined || failure.statusCode === 400)
      ) {
        status = 400;
        message = "This sign-in response could not be verified.";
        restart = '<p><a href="/auth/login">Start sign-in again</a></p>';
      }
    }
    if (status === 500)
      console.error("[AUTH] Unexpected interactive sign-in failure");
    setResponseStatus(event, status);
    return send(
      event,
      '<!doctype html><html lang="en"><meta charset="utf-8">' +
        "<title>Sign-in</title><main><h1>Sign-in</h1><p>" +
        message +
        "</p>" +
        restart +
        "</main></html>",
      "text/html; charset=utf-8",
    );
  }

  return sendRedirect(event, redirect);
});
