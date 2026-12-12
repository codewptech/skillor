FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends gh openssh-client ca-certificates && rm -rf /var/lib/apt/lists/* && groupadd --gid 10001 review && useradd --uid 10001 --gid 10001 --no-create-home --home-dir /var/lib/skillor-review/home review && gh codespace ports --help >/dev/null
WORKDIR /opt/review
COPY --chown=root:root policy.mjs github.mjs manager.mjs state.mjs server.mjs ./
USER 10001:10001
ENV HOME=/var/lib/skillor-review/home
CMD ["node", "server.mjs"]
