FROM node:22-alpine

WORKDIR /app

# Copy all package files first
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# Copy client source BEFORE build
COPY client/index.html ./client/
COPY client/vite.config.js ./client/
COPY client/src ./client/src

# Install dependencies
RUN npm ci
RUN cd client && npm ci

# Build client
RUN cd client && npm run build

# Copy server
COPY server ./server

# Fly mounts the volume here; the server creates/migrates the schema on boot
RUN mkdir -p data

EXPOSE 3001

# Start server (serves built client as static files)
ENV NODE_ENV production
CMD ["npm", "start"]
