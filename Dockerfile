FROM node:20-slim

WORKDIR /app

# Lockfile first so the dependency layer is cached and, more importantly, so the
# build is reproducible: without it, npm resolves "latest matching semver" and a
# legacy codebase quietly breaks against a newer driver.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
EXPOSE 5000

CMD ["node", "server.js"]
