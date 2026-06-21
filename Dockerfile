# Typical:  docker build -t secureid-checkout .
# From monorepo root (small context + secureid-checkout/.dockerignore):  docker build -f secureid-checkout/Dockerfile -t secureid-checkout secureid-checkout
# If context must be ".", use:  docker build -f secureid-checkout/Dockerfile --build-arg APP_DIR=secureid-checkout -t secureid-checkout .
FROM node:20-bookworm-slim AS build-deps

ARG APP_DIR=.

RUN mkdir -p /usr/src/app
WORKDIR /usr/src/app/

COPY ${APP_DIR}/package.json ${APP_DIR}/package-lock.json ./
RUN npm ci

COPY ${APP_DIR}/ .

# Build is environment-agnostic; runtime config is served via /config.json at container start.
RUN npm run test
RUN npm run build

RUN chmod -R u-w,g-w /usr/src/app/dist

FROM nginx:alpine

ARG APP_DIR=.

RUN apk upgrade --no-cache \
  && apk add --no-cache gettext

RUN adduser -D -u 1000 -G nginx checkout

RUN chown -R checkout:nginx /var/cache /var/run /run

COPY ${APP_DIR}/nginx.conf /etc/nginx/nginx.conf
COPY ${APP_DIR}/config.json.template /etc/nginx/templates/config.json.template
COPY ${APP_DIR}/docker-entrypoint.sh /docker-entrypoint.sh
RUN chmod +x /docker-entrypoint.sh

COPY --from=build-deps /usr/src/app/dist/. /usr/share/nginx/html/
RUN chown -R checkout:nginx /usr/share/nginx/html

EXPOSE 8080

USER checkout

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]
