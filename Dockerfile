FROM node:26-slim AS pnpm
WORKDIR /app
COPY package.json ./
RUN npm install --global "pnpm@$(node --print "require('./package.json').devEngines.packageManager.version")"

FROM pnpm AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --frozen-lockfile --offline
RUN pnpm build

FROM pnpm AS server-packages
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --prod --filter "@sarwa-take-home/server..."

FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=server-packages /app/node_modules node_modules
COPY --from=server-packages /app/packages/contracts/node_modules packages/contracts/node_modules
COPY --from=server-packages /app/apps/server/node_modules apps/server/node_modules
COPY packages/contracts packages/contracts
COPY apps/server apps/server
COPY --from=build /app/apps/web/dist apps/web/dist
USER node
CMD ["node", "apps/server/src/main.ts"]
