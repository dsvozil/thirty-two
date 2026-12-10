import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist/client", emptyOutDir: true },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      // REQ-102: the floor applies to the rules module (src/game/).
      // RVW-114: it now also measures the play page (src/play/** and its colour-token
      // module), so "UI covered by component tests" is verified, not just asserted.
      include: ["src/game/**/*.ts", "src/play/**/*.{ts,tsx}", "src/theme.ts"],
      reporter: ["text", "json-summary"],
      thresholds: { lines: 60 },
    },
  },
});
