import { prisma } from "../utils/db";

export interface Auth0User {
  sub: string;
  email?: string;
  name?: string;
  picture?: string;
}

export async function syncUser(user: Auth0User) {
  if (!user.sub) {
    throw new Error("Auth0 subject is missing");
  }

  return prisma.user.upsert({
    where: {
      auth0Id: user.sub,
    },

    create: {
      auth0Id: user.sub,
      email: user.email ?? null,
      name: user.name ?? null,
      picture: user.picture ?? null,
    },

    update: {
      email: user.email ?? null,
      name: user.name ?? null,
      picture: user.picture ?? null,
    },
  });
}
