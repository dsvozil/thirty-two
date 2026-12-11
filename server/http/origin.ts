// The shared same-origin / cross-site guard (RVW-725, RVW-963 / DES-036).
//
// Two independent CSRF signals, in one place so the online router (intents) and the likes
// router (the public write) cannot drift:
//   · `Origin` — a browser attaches it to a cross-site POST; a same-origin fetch (or a
//     non-browser client) sends none, and a same-origin value matches the request `Host`;
//   · `Sec-Fetch-Site` — the Fetch-Metadata header, when present, must be same-origin /
//     same-site / none; a cross-site value is refused even if `Origin` were absent.
import type { NextFunction, Request, Response } from "express";

/** True when the request's Origin is absent (non-browser/same-origin fetch) or same-origin. */
export function sameOrigin(req: Request): boolean {
  const origin = req.get("origin");
  if (origin === undefined || origin === "") return true;
  const host = req.get("host");
  if (host === undefined) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * The browsers' `Sec-Fetch-Site` Fetch-Metadata header, when present, must be same-origin /
 * same-site / none. A cross-site value is refused even if the `Origin` header were somehow
 * absent — a second, independent CSRF signal.
 */
export function crossSiteFetch(req: Request): boolean {
  const site = req.get("sec-fetch-site");
  if (site === undefined || site === "") return false;
  return site !== "same-origin" && site !== "same-site" && site !== "none";
}

/** Express middleware refusing a cross-origin state change with 403 (never a silent accept). */
export function requireSameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (!crossSiteFetch(req) && sameOrigin(req)) {
    next();
    return;
  }
  res.status(403).json({ error: "cross-origin request refused" });
}
