// Starts the web server on 0.0.0.0:$PORT.
//   npm run dev   -> the React pages with hot reload (Vite), on http://localhost:3000
//   npm start     -> production: the built pages from dist/client (as in the container)
//
// The server is static-only (DES-011 / REQ-105): createApp() serves the SPA and answers 404
// for the removed /api/*, with no database and no JSON body parser (DEC-024).
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
const production = process.env.NODE_ENV === "production";

// Production serves the built SPA; in development Vite's middleware serves the app instead.
const app = production ? createApp() : createApp({ clientDir: null });

if (!production) {
  const { createServer } = await import("vite");
  const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
  app.use(vite.middlewares);
}

app.listen(port, "0.0.0.0", () => {
  console.log(`listening on http://localhost:${port}`);
});
