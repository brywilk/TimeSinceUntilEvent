# Two stages: build with the full Node toolchain, then run on a clean Node image that has only the app.
# npm, npx, corepack and yarn are removed from the final image: the app doesn't use them, and the copy of
# npm bundled with Node is where most container-scan findings come from.

# ---- Build ----
FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
COPY client/package*.json ./client/
RUN npm ci --omit=dev && npm ci --prefix client

COPY client/index.html client/vite.config.js ./client/
COPY client/src ./client/src
RUN npm run build

# ---- Run ----
FROM node:22-alpine
WORKDIR /app

# Latest Alpine security fixes, then drop the package managers the app never uses
RUN apk upgrade --no-cache \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
           /opt/yarn* /usr/local/bin/yarn /usr/local/bin/yarnpkg

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/client/dist ./client/dist
COPY server ./server

# Fly mounts the volume here; the server creates/migrates the schema on boot
RUN mkdir -p data

ENV NODE_ENV=production
EXPOSE 3001
CMD ["node", "server/index.js"]
