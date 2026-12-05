# Built by Apiway on every deploy. Keep: the server listens on $PORT (3000).
FROM node:22.23.4-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
# A lock file out of step with package.json (npm on a Mac leaves out Linux-only optional packages) installs anyway.
RUN if [ -f package-lock.json ]; then npm ci || npm install; else npm install; fi

FROM node:22.23.4-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22.23.4-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# The app runs as the image's unprivileged `node` user. It owns /app, so Next can write its cache
# (.next/cache) and the embedded database can create .data when there is no DATABASE_URL.
RUN chown node:node /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/db ./db
USER node
EXPOSE 3000
CMD ["node", "server.js"]
