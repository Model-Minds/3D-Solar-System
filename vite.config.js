import { cpSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  base: "./",
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: true
  },
  plugins: [{
    name: "copy-standalone-runtime",
    closeBundle() {
      const output = resolve(projectRoot, "dist");
      mkdirSync(output, { recursive: true });
      cpSync(resolve(projectRoot, "main.js"), resolve(output, "main.js"));
      cpSync(resolve(projectRoot, "vendor"), resolve(output, "vendor"), { recursive: true });
      cpSync(resolve(projectRoot, "public"), resolve(output, "public"), { recursive: true });
    }
  }]
});
