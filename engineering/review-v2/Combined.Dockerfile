FROM node:24-bookworm-slim AS builder
WORKDIR /src
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx --no-install prisma generate && SKILLOR_REVIEW_PUBLIC_ONLY=1 npm run build
FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
COPY --from=builder --chown=node:node /src/.output ./.output
ENV NODE_ENV=production NITRO_HOST=0.0.0.0 NITRO_PORT=3000
USER node
EXPOSE 3000
CMD ["sh", "-c", "umask 0007; if [ -n \"${NITRO_UNIX_SOCKET:-}\" ]; then rm -f -- \"$NITRO_UNIX_SOCKET\"; fi; exec node .output/server/index.mjs"]
