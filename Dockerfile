# syntax=docker/dockerfile:1.7
# Ditchroll — production image.
#   docker build --build-arg BUILD_NUMBER=42 --build-arg GIT_SHA=$(git rev-parse HEAD) -t ditchroll .
# Override to pull Node from a mirror, e.g. public.ecr.aws/docker/library/node:22-alpine
ARG NODE_IMAGE=node:22-alpine

FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG BUILD_NUMBER=0
ARG GIT_SHA=local
ENV BUILD_NUMBER=${BUILD_NUMBER} GIT_SHA=${GIT_SHA}
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM ${NODE_IMAGE} AS runtime
ARG VERSION=dev
ARG GIT_SHA=local
LABEL org.opencontainers.image.title="Ditchroll" \
      org.opencontainers.image.description="Member rolls, water turns and dues for acequias" \
      org.opencontainers.image.source="https://github.com/lobojoel2003/Ditchroll" \
      org.opencontainers.image.licenses="AGPL-3.0-or-later" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${GIT_SHA}"
ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_URL=pglite:///data/pglite \
    MIGRATIONS_DIR=/app/drizzle
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
COPY --from=build --chown=node:node /app/drizzle ./drizzle
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1
CMD ["node", "build"]
