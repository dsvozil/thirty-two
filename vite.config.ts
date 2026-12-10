import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist/client", emptyOutDir: true },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      // REQ-102: the coverage floor applies to the rules module (src/game/).
      include: ["src/game/**/*.ts"],
      reporter: ["text", "json-summary"],
      thresholds: { lines: 60 },
    },
  },
});
