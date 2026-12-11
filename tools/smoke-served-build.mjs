#!/usr/bin/env node
// Served-build smoke (TASK-074 / OQ-009 / REQ-016 AC6, sprint-7 lesson RVW-800/820).
//
// The suite runs in jsdom, which enforces NO Content-Security-Policy and models NO network
// headers — so a defect in the SERVED artefact (a blocked script, a missing header, a stale
// index.html pointing at a deleted asset) is invisible to `npm run test:run` and could ship.
// This script closes that gap where it can be closed WITHOUT a browser: it builds the app, serves
// the REAL `dist/client` through the production express host, and probes the served responses
// (HTTP status, the CSP + security headers, the SPA fallback, the hashed-asset integrity, and the
// removed-API 404).
//
// SCOPE (P15 — do not overclaim): the browser-level TWO-CLIENT online flow is NOT run here
// (Playwright is off — `testing.visual.enabled: false`, DEC-018; no browser download). OQ-009 is
// therefore PARTIALLY resolved: this smoke covers the served artefact; the live two-client match
// stays deferred with that recorded reason.
//
// Usage:
//   node tools/smoke-served-build.mjs             # build, then probe
//   node tools/smoke-served-build.mjs --no-build  # probe an existing dist/ (SMOKE_SKIP_BUILD=1)
// Exit code: 0 = every check passed; 1 = a check failed (the message names the artefact).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const skipBuild = process.argv.includes("--no-build") || process.env.SMOKE_SKIP_BUILD === "1";
  if (!skipBuild) {
    console.log("smoke: building the app (npm run build)…");
    const build = spawnSync("npm", ["run", "build"], { cwd: ROOT, stdio: "inherit" });
    assert(build.status === 0, "`npm run build` must exit 0");
  }

  const clientDir = path.join(ROOT, "dist", "client");
  const serverApp = path.join(ROOT, "dist", "server", "app.js");
  assert(existsSync(path.join(clientDir, "index.html")), "the build must emit dist/client/index.html");
  assert(existsSync(serverApp), "the build must emit dist/server/app.js");

  // The SERVED app — the built express host, exactly what the container runs (static surface).
  const { createApp } = await import(pathToFileURL(serverApp).href);
  const server = createServer(createApp({ clientDir }));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  let passed = 0;
  const check = (name, condition, detail = "") => {
    if (!condition) throw new Error(`${name}${detail ? ` — ${detail}` : ""}`);
    passed += 1;
    console.log(`  PASS ${name}`);
  };

  try {
    // 1. Health — the root page answers 200 with the SPA shell.
    const root = await fetch(`${base}/`, { headers: { accept: "text/html" } });
    const html = await root.text();
    check("GET / answers 200", root.status === 200, `status ${root.status}`);
    check("GET / is HTML", (root.headers.get("content-type") ?? "").includes("html"));
    check("the shell mounts #root", html.includes('<div id="root">'));

    // 2. The security headers on the served document (REQ-105 / TASK-031).
    const csp = root.headers.get("content-security-policy") ?? "";
    check("a CSP is served", csp.length > 0);
    for (const directive of [
      "default-src 'self'",
      "script-src 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
    ]) {
      check(`CSP contains ${directive}`, csp.includes(directive), csp);
    }
    check(
      "connect-src names an https provider and never a wildcard",
      /connect-src 'self' https:\/\//.test(csp) && !csp.includes("*"),
      csp,
    );
    check("X-Content-Type-Options: nosniff", root.headers.get("x-content-type-options") === "nosniff");
    check("X-Frame-Options: DENY", root.headers.get("x-frame-options") === "DENY");
    check("Referrer-Policy: no-referrer", root.headers.get("referrer-policy") === "no-referrer");
    check("index.html is no-cache", /no-cache/.test(root.headers.get("cache-control") ?? ""));

    // 3. No INLINE <script> in the shell — the CSP (`script-src 'self'`) would block it, so the
    //    bundle must be an external module (vite.config disables the modulepreload polyfill).
    const scriptTags = html.match(/<script\b[^>]*>/gi) ?? [];
    check("the shell emits only external scripts", scriptTags.every((tag) => /\bsrc=/.test(tag)), html);

    // 4. The content-hashed asset the shell names is really served (no stale/missing asset).
    const asset = html.match(/src="\/?(assets\/[^"]+\.js)"/)?.[1];
    check("the shell references a hashed JS asset", Boolean(asset), html);
    const assetRes = await fetch(`${base}/${asset}`);
    check("the referenced JS asset answers 200", assetRes.status === 200, `${asset} → ${assetRes.status}`);
    check(
      "the JS asset is javascript",
      (assetRes.headers.get("content-type") ?? "").includes("javascript"),
    );
    check("the hashed asset is immutable-cached", /immutable/.test(assetRes.headers.get("cache-control") ?? ""));

    // 5. Static fallback — an extension-less navigation returns the SPA shell (RVW-146).
    const fallback = await fetch(`${base}/rules`, { headers: { accept: "text/html" } });
    check("the SPA fallback answers 200", fallback.status === 200, `/rules → ${fallback.status}`);
    check("the SPA fallback is the shell", (await fallback.text()).includes('<div id="root">'));

    // 6. The removed starter API is provably gone — every /api/* path 404s, never the shell.
    const api = await fetch(`${base}/api/health`);
    const apiBody = await api.text();
    check("/api/* answers 404 (no starter API)", api.status === 404, `status ${api.status}`);
    check("the /api 404 is not the SPA shell", !apiBody.includes('<div id="root">'));

    // 7. A version marker is NOT exposed by the served artefact (recorded, not asserted — P15).
    const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
    const versionShown = html.includes(pkg.version);
    console.log(
      `  NOTE version marker "${pkg.version}" is ${versionShown ? "exposed" : "NOT exposed"} by the served artefact`,
    );
    console.log("  NOTE browser two-client flow NOT run (Playwright off — DEC-018); OQ-009 partially resolved");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  console.log(`smoke-served-build: ${passed} checks passed`);
}

main().catch((error) => {
  console.error(`smoke-served-build: FAIL — ${error.message}`);
  process.exitCode = 1;
});
