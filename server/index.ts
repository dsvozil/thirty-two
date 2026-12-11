// Starts the web server on 0.0.0.0:$PORT.
//   npm run dev   -> the React pages with hot reload (Vite), on http://localhost:3000
//   npm start     -> production: the built pages from dist/client (as in the container)
//
// The local match is a client-only game served by a static host (REQ-105 / DEC-024). Sprint 6
// adds the ONLINE mode (TASK-028 / REQ-016 / DEC-032): a stateful, server-authoritative layer
// under /api/online (SSE + intents), backed by the node:sqlite store (TASK-037 / DEC-033). The
// online service is built here and injected into the app; the static path is untouched.
import { createApp } from "./app.js";
import { openStore } from "./online/db.js";
import { createRoomService } from "./online/room.js";
import { createLikesStore } from "./likes/store.js";

const port = Number(process.env.PORT ?? 3000);
const production = process.env.NODE_ENV === "production";

const online = createRoomService({ store: openStore() });
// The public guestbook (TASK-065): a JSON file on the mounted volume (LIKES_FILE; default
// `/data/likes.json` in production). Loaded once at boot, written atomically (DES-035).
const likes = createLikesStore();

// Production serves the built SPA; in development Vite's middleware serves the app instead.
const app = production ? createApp({ online, likes }) : createApp({ clientDir: null, online, likes });

if (!production) {
  const { createServer } = await import("vite");
  const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
  app.use(vite.middlewares);
}

app.listen(port, "0.0.0.0", () => {
  console.log(`listening on http://localhost:${port}`);
});
