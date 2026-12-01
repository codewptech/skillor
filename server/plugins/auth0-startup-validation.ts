function isHostname(value: string): boolean {
  return (
    value.length <= 253 &&
    value
      .split(".")
      .every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
  );
}

function isAppBaseUrl(value: string): boolean {
  if (!/^https?:\/\/[^/\\\s?#]+/i.test(value) || /[\\\s]/.test(value)) {
    return false;
  }

  try {
    const url = new URL(value);
    return !url.username && !url.password && !url.search && !url.hash;
  } catch {
    return false;
  }
}

export default defineNitroPlugin(() => {
  const { auth0 } = useRuntimeConfig();
  const settings = [
    ["domain", "NUXT_AUTH0_DOMAIN", isHostname],
    ["clientId", "NUXT_AUTH0_CLIENT_ID"],
    ["clientSecret", "NUXT_AUTH0_CLIENT_SECRET"],
    [
      "sessionSecret",
      "NUXT_AUTH0_SESSION_SECRET",
      (value: string) => Buffer.byteLength(value, "utf8") >= 32,
    ],
    ["appBaseUrl", "NUXT_AUTH0_APP_BASE_URL", isAppBaseUrl],
  ] as const;

  const invalid = settings.flatMap(([key, name, validate]) => {
    const value = auth0?.[key];
    const valid =
      typeof value === "string" &&
      value.length > 0 &&
      value.trim() === value &&
      !/^YOUR_/.test(value) &&
      (!validate || validate(value));
    return valid ? [] : [name];
  });

  if (invalid.length > 0) {
    throw new Error(
      `Invalid Auth0 startup configuration: ${invalid.join(", ")}`,
    );
  }
});
