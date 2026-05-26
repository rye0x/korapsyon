# syntax=docker/dockerfile:1.7
#
# Build context for this Dockerfile is the REPO ROOT (one level above server/).
# We need that because the `shared/` folder — imported by the server — lives
# alongside `server/`, not inside it. fly.toml under [build] sets dockerfile =
# "server/Dockerfile" and Fly automatically uses the directory containing
# fly.toml's parent as the build context when we point flyctl at the repo root.

# --- build stage ---
FROM node:20-alpine AS build
WORKDIR /app

COPY server/package.json server/package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY server/tsconfig.json ./
COPY server/src ./src
COPY shared ./shared
RUN npx tsc -p tsconfig.json

# --- runtime stage ---
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY server/package.json server/package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

COPY --from=build /app/dist ./dist

EXPOSE 8080
# Compiled output is nested because tsc's rootDir spans repo root (server/src + shared/).
CMD ["node", "dist/server/src/index.js"]
