import { copyFileSync, cpSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  base: "./",
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  plugins: [{
    name: "copy-standalone-assets",
    closeBundle() {
      copyFileSync(resolve(projectRoot, "standalone.js"), resolve(projectRoot, "dist", "standalone.js"));
      copyFileSync(resolve(projectRoot, "LICENSE"), resolve(projectRoot, "dist", "LICENSE"));
      cpSync(resolve(projectRoot, "public"), resolve(projectRoot, "dist", "public"), { recursive: true });
    }
  }]
});
