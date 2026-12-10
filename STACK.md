# The stack of this project — read this before you change the code

TypeScript web app: React pages built by Vite, a Node server (Express) that serves the pages and a JSON
API, and a SQLite database built into Node (`node:sqlite`, Node 22.13 or later). One container on the
course server (ARM64, 512 MB). Follow this structure; do not add a framework, a second service or a
database server.

The project itself is described in `docs/project.md`: the example app of the starter (its table,
routes, pages and tests) is only a model — replace it with the features of the project.

## Structure

| Path | What it holds |
|---|---|
| `server/db.ts` | the database: tables (`CREATE TABLE IF NOT EXISTS` in `openDb`) and the functions that read and write them |
| `server/app.ts` | the JSON API: one `app.get` / `app.post` … per route, under `/api/` |
| `server/index.ts` | starts the server; reads the settings below; dev: Vite middleware, production: `dist/client` |
| `src/` | the React pages; `src/api.ts` is the only file that calls the server |
| `tests/` | Vitest: `*.test.ts` for the API (supertest, in-memory database), `*.test.tsx` for pages (jsdom) |
| `Dockerfile` | build (tests run, then the build) and run; the course server builds it as is |

## Settings (environment variables, never hard-coded)

| Variable | Default on your laptop | In the container |
|---|---|---|
| `PORT` | 3000 | `ARG PORT` in the Dockerfile |
| `DATA_DIR` | `./data` (ignored by git) | `/data` — the only folder the course server keeps across deployments |
| `DB_FILE` | `app.db` | `<app name>.db` — all your apps share one `/data` folder on the course server |

## How to add…

- **A table**: one more `CREATE TABLE IF NOT EXISTS` in `openDb` (`server/db.ts`), plus its read/write
  functions next to `listItems` / `addItem`. Never drop or rename a table that holds data on the server.
- **A route**: in `createApp` (`server/app.ts`), validate the input, answer 400 with `{ error }` when it is
  wrong; a test in `tests/api.test.ts` first.
- **A page or a component**: in `src/`, calling the server only through `src/api.ts`; a test in
  `tests/*.test.tsx` that replaces `src/api` with `vi.mock`.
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
`package.json`; a `package-lock.json` is committed; the code reads `PORT` (default 3000) and keeps its data
under `DATA_DIR` (default `./data`). No build step? Set `BUILD_CMD="true"` and `BUILD_OUT=.` in the ARG lines.
Run `tutor stack ts --check` until it says « met », then build locally: `docker build -t test .`

## Commands

`npm install` · `npm test` (watch) · `npm run test:run` (once) · `npm run typecheck` · `npm run dev`
(http://localhost:3000) · `npm run build` then `npm start` (production, as in the container).

## Deploy

`/gse-deploy` uses this `Dockerfile` as is: keep its contract ARG lines and `DATA_DIR=/data`. The tests run during the build: a failing test stops the deployment.
After the first successful deployment, run `~/ai4se/ai4se-kit/tutor data` once so that `/data` survives
redeployments.
