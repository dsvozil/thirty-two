# The stack of this project — read this before you change the code

TypeScript web app: React pages built by Vite and a Node server (Express) that serves the built
pages AND the online-multiplayer API (the local game is client-only; the online mode adds a
server-authoritative layer with a built-in SQLite store — see `server/app.ts` + `server/online/`). One
container on the course server (ARM64, 512 MB). Follow this structure; do not add a framework,
a second service or a database *server* (the store is the built-in `node:sqlite`).

The project itself is described in `docs/project.md`: the example app of the starter (its table,
routes, pages and tests) is only a model — replace it with the features of the project.

## Structure

| Path | What it holds |
|---|---|
| `server/app.ts` | the static host (DES-011) **and the online API**: serves `dist/client` with the SPA fallback, exposes `/api/online/*` (REQ-016), and returns a JSON 404 for any other `/api/*` |
| `server/index.ts` | starts the server; reads the setting below; dev: Vite middleware, production: `dist/client` |
| `server/online/` | the online mode: a `node:sqlite` store (`db.ts`), the authoritative room engine (`room.ts`), the SSE router (`router.ts`) |
| `src/` | the React pages (the local game is client-only); `src/online/` is the online mode's client — the ONE module that calls the server |
| `tests/` | Vitest: `*.test.ts` for the server/policy scans (supertest, temp `dist/client`), `*.test.tsx` for pages (jsdom) |
| `Dockerfile` | build (tests run, then the build) and run; the course server builds it as is |

## Scaling (online mode) — a documented single-process assumption

The online layer's change-listener map is **in-process** (DES-018 / TASK-040): **one Node process
must serve every client of a room**. A second process holds its own map and would miss the first's
broadcasts, so horizontal scale-out would need a shared broker (or sticky routing + reconnect
polling) — explicitly out of scope for this project. The `node:sqlite` store is **experimental** and
needs Node **≥ 22.13**; the Dockerfile exposes the base image as the `NODE_IMAGE` build arg so it
can be **pinned by digest** for reproducibility. The run stage drops to the unprivileged `node`
user (TASK-032).

## Settings (environment variables, never hard-coded)

| Variable | Default on your laptop | In the container |
|---|---|---|
| `PORT` | 3000 | `ARG PORT` in the Dockerfile |

## How to add…

- **A page or a component**: in `src/`; a test in `tests/*.test.tsx` (jsdom). The local match is
  client-side only; the online mode calls the server through the single `src/online/client.ts` module
  (the only `src/` file with `fetch`/`EventSource` — REQ-105 scoped at sprint 6).
- **A dependency**: `npm install <name>` (runtime) or `npm install -D <name>` (build or test only);
  commit `package.json` and `package-lock.json` together. Pure JavaScript only: no native module.

## The deployment contract (the ARG lines at the top of the Dockerfile)

| ARG | Here | Meaning |
|---|---|---|
| `PORT` | 3000 | the app listens on `0.0.0.0:$PORT` |
| `TEST_CMD` | `npm run test:run` | the tests, run during the build: a failing test stops the deployment |
| `BUILD_CMD` | `npm run build` | the build |
| `BUILD_OUT` | `dist` | the folder the build writes, copied into the running image |
| `START_CMD` | `npm start` | how the app starts (with `NODE_ENV=production`) |
| `HEALTH_PATH` | `/` | the page that must answer 200 |

Change a value only there; the rest of the Dockerfile follows. `~/ai4se/ai4se-kit/tutor stack ts --check`
lists what the project does not meet yet.

## Adapt an existing project (a project you already had)

Keep its code and structure. In its folder: `~/ai4se/ai4se-kit/tutor stack ts --adapt` copies only this
file, the Dockerfile, `.dockerignore` and the missing `.gitignore` lines, then lists what is missing. Then make
the project meet the contract: the npm scripts named by `TEST_CMD`, `BUILD_CMD`, `START_CMD` exist in
`package.json`; a `package-lock.json` is committed; the code reads `PORT` (default 3000). No build step? Set `BUILD_CMD="true"` and `BUILD_OUT=.` in the ARG lines.
Run `tutor stack ts --check` until it says « met », then build locally: `docker build -t test .`

## Commands

`npm install` · `npm test` (watch) · `npm run test:run` (once) · `npm run typecheck` · `npm run dev`
(http://localhost:3000) · `npm run build` then `npm start` (production, as in the container).

## Deploy

`/gse-deploy` uses this `Dockerfile` as is: keep its contract ARG lines. The tests run during the build: a failing test stops the deployment.
