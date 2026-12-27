import preact from "@preact/preset-vite";
import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // Относительные URL: игра открывается из подпапки сайта, а не из корня.
  base: "./",
  plugins: [preact()],
  resolve: {
    alias: {
      "@game": path.resolve(rootDir, "js"),
    },
  },
  build: {
    outDir: "dist",
    assetsDir: "assets",
  },
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/**/*.test.{js,jsx}"],
    restoreMocks: true,
  },
});
