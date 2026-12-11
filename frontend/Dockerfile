FROM docker.io/library/node:26-bookworm-slim AS build

WORKDIR /app

COPY ./pnpm-lock.yaml ./pnpm-workspace.yaml ./package.json .
COPY ./dashboard/package.json ./dashboard/package.json
COPY ./relay-workflows-lib ./relay-workflows-lib
COPY ./workflows-lib ./workflows-lib
COPY ./workflows-lib-shared ./workflows-lib-shared
RUN npm install -g corepack@latest && corepack enable
RUN pnpm install --frozen-lockfile

COPY . .
COPY ./workflows.graphql ./relay-workflows-lib/workflows.graphql
RUN pnpm --filter relay-workflows-lib run relay

COPY ./workflows.graphql ./dashboard/workflows.graphql
RUN pnpm --filter dashboard run build

FROM docker.io/library/nginx:1.31.10-alpine-slim as nginx

WORKDIR /app

COPY ./configure.sh .
COPY --from=build /app/dashboard/dist /usr/share/nginx/html
COPY ./container_utils/default.conf.template /etc/nginx/conf.d/default.conf

EXPOSE 80

ENTRYPOINT ["sh"]
CMD ["/app/configure.sh"]
