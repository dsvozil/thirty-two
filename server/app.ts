// The static host (DES-011 / REQ-105): express serves the built SPA from `dist/client` and
// nothing else. The starter JSON API is gone — there are no routes, no JSON body parser and
// no database (RVW-096/147, DEC-024); express stays only as the static file server.
//
// Two guarantees from the SPA-fallback contract (RVW-146):
//   · every `/api/*` path answers 404 — the removed API is provably absent, never index.html
//     with a 200 (a soft-404 that would muddy the "no API surface" claim);
//   · index.html is served only for an HTML navigation with no file extension, never for an
//     asset-looking request (which would otherwise answer HTML where a script/css was asked).
// express.static(…, { setHeaders }) sets the security/caching headers: hashed assets are
// immutable, index.html is no-cache, and every response carries X-Content-Type-Options: nosniff.
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import path from "node:path";
import { createOnlineRouter, type OnlineRouterLimits } from "./online/router.js";
import type { RoomService } from "./online/room.js";
import { createLikesRouter, type LikesRouterLimits } from "./likes/router.js";
import type { LikesStore } from "./likes/store.js";

/** Where `vite build` writes the SPA (see vite.config.ts → build.outDir). */
const DEFAULT_CLIENT_DIR = "dist/client";

/**
 * The default LLM provider origin (REQ-019 / DES-022): the client-side adapter calls the
 * provider **browser-direct**, so the served CSP must permit that egress. Mirrors
 * `DEFAULT_LLM_ENDPOINT` (`src/game/llm.ts`), whose origin is this.
 */
const DEFAULT_LLM_ORIGIN = "https://api.openai.com";

/**
 * The provider origin the browser may reach (RVW-800/820). Env-overridable via `LLM_ENDPOINT`
 * (any absolute URL — only its origin is kept); an absent or unparsable value falls back to
 * {@link DEFAULT_LLM_ORIGIN}. Without this, `connect-src 'self'` silently blocks the
 * browser-direct LLM call in production and the feature degrades to the rule-based bot.
 */
export function llmProviderOrigin(env: NodeJS.ProcessEnv = process.env): string {
  const raw = (env.LLM_ENDPOINT ?? "").trim();
  if (raw === "") return DEFAULT_LLM_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch {
    return DEFAULT_LLM_ORIGIN;
  }
}

/**
 * A restrictive Content-Security-Policy (TASK-031 / RVW-520, extended by RVW-800/820). The app
 * is same-origin: the SPA is served from `dist/client`, assets are same-origin, and the online
 * mode talks to its own origin. `connect-src` additionally allows **exactly** the configured
 * LLM provider's origin (never `*`) so the browser-direct call of REQ-019 is not blocked.
 * Inline STYLES are allowed because React sets `style` attributes throughout the UI; scripts
 * are NOT (the Vite bundle is an external module — the modulepreload polyfill is disabled in
 * vite.config so no inline script is emitted). `object-src`/`base-uri`/`frame-ancestors` are
 * locked down.
 */
export function contentSecurityPolicy(env: NodeJS.ProcessEnv = process.env): string {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${llmProviderOrigin(env)}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/** Vite content-hashes emitted assets (`app-9f8c1a2b.js`) → safe to cache forever. */
const HASHED_ASSET = /-[A-Za-z0-9_-]{8,}\.[a-z0-9]+$/;
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * The Express `trust proxy` setting (RVW-1019 / RVW-1040), read from the `TRUST_PROXY` env.
 *
 * The SAFE default is `false`: a request's `X-Forwarded-For` is IGNORED, so `req.ip` is the real
 * socket address and a forged XFF **cannot** rotate the per-IP rate-limit buckets when the origin
 * is reachable directly (e.g. the documented `docker run -p 3000:3000`, where the container is the
 * public origin). Put the origin behind EXACTLY one trusted reverse proxy (Traefik/Coolify) and set
 * `TRUST_PROXY=1` so `req.ip` is the last XFF hop (the true client); a larger integer trusts that
 * many hops, `true` trusts all (UNSAFE — never behind a directly reachable origin), and an absent
 * or malformed value falls back to the safe default.
 */
export function trustProxySetting(env: NodeJS.ProcessEnv = process.env): number | boolean {
  const raw = (env.TRUST_PROXY ?? "").trim().toLowerCase();
  if (raw === "" || raw === "false" || raw === "0") return false;
  if (raw === "true") return true;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : false;
}

export interface CreateAppOptions {
  /**
   * The built SPA to serve. Defaults to `dist/client` (production and the server test).
   * Pass `null` in development, where Vite's middleware serves the app instead.
   */
  readonly clientDir?: string | null;
  /**
   * The online room service (TASK-028) to mount at `/api/online`. When omitted the app is
   * the sprint-4 static host only (no online surface); `index.ts` injects the real service.
   */
  readonly online?: RoomService;
  /** Overrides for the online DoS bounds (RVW-703/722) — tests pin them; production uses env. */
  readonly onlineLimits?: OnlineRouterLimits;
  /**
   * The "Leave a like" store (TASK-065 / REQ-021). When omitted the likes surface is not mounted
   * (the static host stays unchanged); `index.ts` injects the real JSON-file store.
   */
  readonly likes?: LikesStore;
  /** Overrides for the likes rate-limit buckets (RVW-967) — tests pin them; production uses env. */
  readonly likesLimits?: LikesRouterLimits;
}

/** True for a GET/HEAD request that reads as an HTML navigation, not an asset fetch. */
function isHtmlNavigation(req: Request): boolean {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  if (req.accepts("html") === false) return false;
  const lastSegment = req.path.split("/").pop() ?? "";
  return !lastSegment.includes("."); // "/rules" → navigation; "/app.js" → asset
}

export function createApp({ clientDir = DEFAULT_CLIENT_DIR, online, onlineLimits, likes, likesLimits }: CreateAppOptions = {}): Express {
  const app = express();
  // Computed per app so the LLM provider origin reflects the current environment (RVW-800/820).
  const csp = contentSecurityPolicy();

  // Behind a DECLARED reverse proxy (Traefik/Coolify) the true client IP is in `X-Forwarded-For`
  // (RVW-962): without trusting it the per-IP token buckets collapse to ONE global bucket. But
  // trusting it unconditionally is FORGEABLE when the origin is reachable directly (RVW-1040), so
  // it is explicit: `TRUST_PROXY` (default `false` — safe; set `1` behind exactly one proxy). The
  // setting applies to every rate-limited surface (online + likes).
  app.set("trust proxy", trustProxySetting());

  // Baseline security headers on every response (RVW-723): no framework banner, no MIME
  // sniffing, no framing, no referrer, and a restrictive CSP (TASK-031). The online router
  // layers `Cache-Control: no-store` on top for its private projections.
  app.disable("x-powered-by");
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Content-Security-Policy", csp);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  // The online mode (TASK-028 / REQ-016): a stateful, server-authoritative surface mounted
  // ahead of the /api 404. Absent unless a service is injected (the static host stays
  // unchanged for the local match — REQ-105, DEC-024).
  if (online !== undefined) {
    app.use("/api/online", createOnlineRouter({ service: online, ...onlineLimits }));
  }

  // The public "Leave a like" guestbook (TASK-065 / REQ-021 / REQ-108): a same-origin JSON API
  // mounted ahead of the /api 404. Absent unless a store is injected (the static host stays
  // unchanged otherwise — REQ-105).
  if (likes !== undefined) {
    app.use("/api/likes", createLikesRouter({ store: likes, ...likesLimits }));
  }

  // The removed starter API (REQ-105): every other /api/* path is explicitly 404 — no route,
  // no database for the local-only game.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "not found" });
  });

  // Development: Vite's middleware is added by the caller; serve no static files here.
  if (clientDir === null) return app;

  const root = path.resolve(clientDir);

  app.use(
    express.static(root, {
      setHeaders(res, filePath) {
        // CSP on every static response too (TASK-031) — the header is also set globally above,
        // but the static host is the primary HTML/JS surface, so it is set here explicitly.
        res.setHeader("Content-Security-Policy", csp);
        res.setHeader("X-Content-Type-Options", "nosniff");
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache");
        } else if (HASHED_ASSET.test(filePath)) {
          res.setHeader("Cache-Control", `public, max-age=${ONE_YEAR_SECONDS}, immutable`);
        }
      },
    }),
  );

  // SPA fallback: an extension-less HTML navigation → index.html. Anything else that got this
  // far is a genuinely missing asset → express's default 404 (never index.html).
  app.use((req, res, next) => {
    if (!isHtmlNavigation(req)) return next();
    // sendFile would otherwise default to `public, max-age=0`; index.html must not be cached
    // (it names the current content-hashed assets). Set them before sending.
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "no-cache");
    // Serve "index.html" RELATIVE to `root` (not as an absolute path): `send` applies its
    // dotfile filter to the pathname, so an absolute path under a dot-directory (e.g. a
    // `.worktrees/…` checkout) would be treated as a dotfile and 404.
    res.sendFile("index.html", { root });
  });

  return app;
}
