# The co-op relay on its own, for a container host (docs/HOSTING.md §3). Build from the repository root:
#   docker build -f server/Dockerfile -t lantern-and-loam-relay .
# Only `ws` is installed; Node runs the TypeScript sources directly.
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080 DIST=/app/dist RELAY_ONLY=1
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY server/host.ts server/relay.ts ./server/
COPY src/net/relay-protocol.ts ./src/net/
RUN mkdir -p dist
USER node
EXPOSE 8080
CMD ["node", "--experimental-strip-types", "--no-warnings", "server/host.ts"]
