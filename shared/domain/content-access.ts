import type {
  ContentSystem,
  PublicContentIdentity,
} from "./content-identity.ts";

export interface Publication {
  readonly published: boolean;
}

export interface DiscoverySource extends Publication, PublicContentIdentity {
  readonly system: ContentSystem;
  readonly title: string;
}

export type DiscoveryMetadata = Pick<
  DiscoverySource,
  "system" | "publicId" | "slug" | "title"
>;

export type ContentAccess = "open" | "authenticated";

export function isPublicationEligible(
  content: Publication,
  ancestors: readonly Publication[] = [],
): boolean {
  return content.published && ancestors.every((parent) => parent.published);
}

export function publicDiscoveryMetadata(
  content: DiscoverySource,
  ancestors: readonly Publication[] = [],
): DiscoveryMetadata | undefined {
  if (!isPublicationEligible(content, ancestors)) return;
  const { system, publicId, slug, title } = content;
  return { system, publicId, slug, title };
}

export function canReadContent(
  content: Publication,
  access: ContentAccess,
  authenticated: boolean,
  ancestors: readonly Publication[] = [],
): boolean {
  return (
    isPublicationEligible(content, ancestors) &&
    (access === "open" || (access === "authenticated" && authenticated))
  );
}

export function canUseProtectedContent(
  content: Publication,
  authenticated: boolean,
  ancestors: readonly Publication[] = [],
): boolean {
  return canReadContent(content, "authenticated", authenticated, ancestors);
}

export function canParticipateInWebinar(
  webinar: Publication,
  authenticated: boolean,
  participantEligible: boolean,
): boolean {
  return participantEligible && canUseProtectedContent(webinar, authenticated);
}

const localOrigin = "https://return-path.invalid";

export function safeAuthenticationReturnPath(
  value: unknown,
): string | undefined {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\s\u0000-\u001f\u007f]/.test(value)
  )
    return;

  const url = new URL(value, localOrigin);
  if (
    url.origin !== localOrigin ||
    url.pathname.startsWith("//") ||
    /%(?:2f|5c|25|0[0-9a-f]|1[0-9a-f]|7f)/i.test(url.pathname)
  )
    return;
  return url.pathname + url.search + url.hash;
}
