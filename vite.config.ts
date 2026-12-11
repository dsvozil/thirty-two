import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist/client",
    emptyOutDir: true,
    // TASK-031: the modulepreload polyfill is an INLINE <script>, which the restrictive CSP
    // (`script-src 'self'`) would block. Modern browsers support modulepreload natively, so it
    // is disabled and the built index.html carries only external module scripts.
    modulePreload: { polyfill: false },
  },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    // RVW-804/840: the default 5 s per-test budget is too tight for the heavier jsdom /
    // server cases when the suite runs under parallel load — they intermittently timed out.
    // A generous ceiling keeps `npm run test:run` deterministically green without hiding a
    // real hang (a genuine deadlock still fails, just later).
    testTimeout: 15000,
    hookTimeout: 15000,
    coverage: {
      provider: "v8",
      // REQ-102: the floor applies to the rules module (src/game/).
      // RVW-114: it now also measures the play page (src/play/** and its colour-token
      // module), so "UI covered by component tests" is verified, not just asserted.
      // TASK-033: it extends to the app shell (src/App.tsx) and the online server
      // (server/online/**), the two surfaces the sprint-6 strategy named but the config missed.
      include: [
        "src/game/**/*.ts",
        "src/play/**/*.{ts,tsx}",
        "src/App.tsx",
        "src/theme.ts",
        "server/online/**/*.ts",
        // TASK-065 (sprint 9): the public guestbook — the likes client + the JSON-file store and
        // its router (REQ-021/REQ-108, DEC-045). The shared same-origin guard is exercised by the
        // online + likes routers.
        "src/likes/**/*.ts",
        "server/likes/**/*.ts",
      ],
      reporter: ["text", "json-summary"],
      thresholds: { lines: 60 },
    },
  },
});
