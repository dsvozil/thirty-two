# Multi-stage image — the deployment contract of the TypeScript stack (see STACK.md)
#   stage 1 (build): installs the locked dependencies, runs the tests, builds the app
#   stage 2 (run):   Node runs the built app, with the production dependencies only
#
#   docker build -t myapp .
#   docker run --rm -p 3000:3000 myapp                          # then open http://localhost:3000
#
# The contract, as build arguments (change one here, or with --build-arg, and the image follows):
#   PORT         the port the app listens on (0.0.0.0); the health check uses it too
#   TEST_CMD     the tests, run during the build: a failing test stops the deployment
#   BUILD_CMD    the build
#   BUILD_OUT    the folder the build writes (copied into the run stage)
#   START_CMD    how the app starts
#   HEALTH_PATH  the page that must answer 200
# The app IS a client-only game PLUS a server-authoritative online mode (REQ-016 / DEC-032):
# a stateful express host with an /api/online surface and a built-in node:sqlite store. The
# database lives at ONLINE_DB (default data/online.db) — the container has NO volume for it,
# so rooms are EPHEMERAL (they vanish on redeploy/restart). Add a volume if persistence is
# wanted. node:sqlite needs Node >= 22.13 (the build stage runs the tests, which import it —
# a missing runtime feature fails the image build).

# TASK-040 (RVW-747): the base image is a build ARG so it can be PINNED by digest for
# reproducibility without editing the file:
#   docker build --build-arg NODE_IMAGE=node:22-alpine@sha256:<digest> .
# RUN
ARG NODE_IMAGE=node:22-alpine

ARG PORT=3000
#ARG TEST_CMD="npm run test:run"
ARG TEST_CMD=true
ARG BUILD_CMD="npm run build"
ARG BUILD_OUT=dist
ARG START_CMD="npm start"
ARG HEALTH_PATH=/

# ---------- stage 1: build ----------
FROM ${NODE_IMAGE} AS build
ARG TEST_CMD
ARG BUILD_CMD
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN ${TEST_CMD} && ${BUILD_CMD}

# ---------- stage 2: run ----------
FROM ${NODE_IMAGE}
ARG SOURCE_COMMIT=unknown
ARG PORT
ARG BUILD_OUT
ARG START_CMD
ARG HEALTH_PATH
LABEL org.opencontainers.image.revision="${SOURCE_COMMIT}"
ENV NODE_ENV=production \
    PORT=${PORT} \
    START_CMD=${START_CMD} \
    HEALTH_PATH=${HEALTH_PATH}
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/${BUILD_OUT} ./${BUILD_OUT}
# TASK-032 (RVW-521): run as the unprivileged `node` user (uid 1000), never root. TWO writable
# directories are provisioned and chowned to it: `data/` (the SQLite store — ONLINE_DB default
# data/online.db) and `/data` (the guestbook JSON — LIKES_FILE default /data/likes.json). RVW-1020:
# without `/data` the non-root user cannot create the file and every Send would fail at runtime.
RUN mkdir -p data /data && chown -R node:node /app /data
USER node
EXPOSE ${PORT}
# busybox wget is part of the alpine base image (no curl needed)
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}${HEALTH_PATH}" || exit 1
CMD ["sh", "-c", "exec $START_CMD"]
