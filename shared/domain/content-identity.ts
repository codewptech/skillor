export type ContentSystem =
  "articles" | "courses" | "careers" | "projects" | "webinars" | "resources";

declare const internalIdBrand: unique symbol;
declare const publicIdBrand: unique symbol;

export type InternalContentId = string & { readonly [internalIdBrand]: true };
export type PublicContentId = string & { readonly [publicIdBrand]: true };

export interface PublicContentIdentity {
  readonly publicId: PublicContentId;
  readonly slug: string;
}

export interface ContentIdentity extends PublicContentIdentity {
  readonly internalId: InternalContentId;
}

const uuidV7 =
  /^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const uuidV4 =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export function isInternalContentId(
  value: unknown,
): value is InternalContentId {
  return typeof value === "string" && uuidV7.test(value);
}

export function isPublicContentId(value: unknown): value is PublicContentId {
  return typeof value === "string" && uuidV4.test(value);
}

export function isContentSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

/** The layout must place the identity in whole segments or one exact joined segment. */
export function canonicalContentPath(
  identity: PublicContentIdentity,
  route: (parts: PublicContentIdentity) => string,
): string {
  if (!isPublicContentId(identity.publicId) || !isContentSlug(identity.slug)) {
    throw new TypeError("Invalid public content identity");
  }
  const publicId = identity.publicId.toLowerCase();
  if (!isPublicContentId(publicId))
    throw new TypeError("Invalid public content ID");
  const path = route({ publicId, slug: identity.slug });
  const segments = path.split("/");
  const { slug } = identity;
  const hasIdentity =
    (segments.includes(publicId) && segments.includes(slug)) ||
    segments.includes(`${slug}-${publicId}`) ||
    segments.includes(`${publicId}-${slug}`);
  if (!/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+$/.test(path) || !hasIdentity) {
    throw new TypeError("Invalid canonical content path");
  }
  return path;
}
