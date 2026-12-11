/**
 * Compiles the theme's front-end bundles from the existing React-site sources.
 * Output: wordpress/theme/trinity-tech/assets/ (+ .vite/manifest.json read by inc/assets.php).
 * Run with: npm run wp:build
 */
import { defineConfig } from "vite";
import fs from "node:fs";
import { fileURLToPath, URL } from "node:url";

const root = fileURLToPath(new URL("./src", import.meta.url));
const outDir = fileURLToPath(new URL("../theme/trinity-tech/assets", import.meta.url));

// Clear only the folders Vite writes, so old hashed bundles never pile up in the zip.
for (const dir of ["js", "css", "files", ".vite"]) {
  fs.rmSync(outDir + "/" + dir, { recursive: true, force: true });
}

export default defineConfig({
  root,
  base: "./",
  publicDir: false,
  resolve: {
    alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) },
  },
  build: {
    outDir,
    // assets/images is written by postbuild.mjs, so only clear what Vite owns
    emptyOutDir: false,
    manifest: true,
    sourcemap: false,
    target: "es2020",
    cssCodeSplit: true,
    rollupOptions: {
      input: { core: fileURLToPath(new URL("./src/core.ts", import.meta.url)) },
      // url(/brand/...) etc. stay as written; postbuild.mjs rewrites them to the theme's images folder
      external: [/^\/(brand|media|assets)\//],
      output: {
        entryFileNames: "js/[name]-[hash].js",
        chunkFileNames: "js/[name]-[hash].js",
        assetFileNames: (info) =>
          info.names?.some((n) => n.endsWith(".css")) ? "css/[name]-[hash][extname]" : "files/[name]-[hash][extname]",
      },
    },
  },
});
