// Starts the web server on 0.0.0.0:$PORT.
//   npm run dev   -> the API + the React pages with hot reload (Vite), on http://localhost:3000
//   npm start     -> production: the API + the built pages from dist/client (as in the container)
import express from "express";
import { join, resolve } from "node:path";
import { createApp } from "./app.js";
import { openDb } from "./db.js";

const port = Number(process.env.PORT ?? 3000);
const dataDir = process.env.DATA_DIR ?? "./data";
const dbFile = process.env.DB_FILE ?? "app.db";
const production = process.env.NODE_ENV === "production";

const app = createApp(openDb(dataDir, dbFile));

if (production) {
  const client = resolve("dist/client");
  app.use(express.static(client));
  // Any other page -> the React app (it shows the right screen itself).
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
    res.sendFile(join(client, "index.html"));
  });
} else {
  const { createServer } = await import("vite");
  const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
  app.use(vite.middlewares);
}

app.listen(port, "0.0.0.0", () => {
  console.log(`listening on http://localhost:${port} (data in ${dataDir}/${dbFile})`);
});
