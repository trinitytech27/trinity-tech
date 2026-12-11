/**
 * Compiles the theme's front-end bundles from the existing React-site sources.
 * Output: wordpress/theme/trinity-tech/assets/ (+ .vite/manifest.json read by inc/assets.php).
 * Run with: npm run wp:build
 */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import { fileURLToPath, URL } from "node:url";

const root = fileURLToPath(new URL("./src", import.meta.url));
const outDir = fileURLToPath(new URL("../theme/trinity-tech/assets", import.meta.url));

// Clear only the folders Vite writes, so old hashed bundles never pile up in the zip.
for (const dir of ["js", "css", "files", ".vite"]) {
  fs.rmSync(outDir + "/" + dir, { recursive: true, force: true });
}

/**
 * The React components point at images in the web root ("/brand/x.webp",
 * `/brand/types/${id}.webp`). Runs after JSX is compiled and rebases those
 * literals onto the theme's assets/images/ folder, resolved from the chunk's
 * own URL (all chunks live in assets/js/). The source files are not changed.
 */
const IMG = 'new URL(/* @vite-ignore */ "../images/", import.meta.url).href';
// "/brand/a.webp" or a srcSet "/brand/a.webp 1000w, /brand/b.webp 2000w": every path in the string is rebased.
const rebase = (value) =>
  value
    .split(/(?:^|(?<=, ))\/(?=(?:brand|media)\/)/)
    .map((part, i) => (i === 0 ? JSON.stringify(part) : `${IMG}+${JSON.stringify(part)}`))
    .filter((part) => part !== '""')
    .join("+");
function themeImagePaths() {
  return {
    name: "trinity-tech-theme-image-paths",
    enforce: "post",
    transform(code, id) {
      if (!/[\\/]src[\\/].*\.(tsx?|jsx?)$/.test(id) || /[\\/]wordpress[\\/]build[\\/]/.test(id)) return null;
      const out = code
        .replace(/"(\/(?:brand|media)\/[^"\\]*)"/g, (_m, value) => `(${rebase(value)})`)
        .replace(/'(\/(?:brand|media)\/[^'\\]*)'/g, (_m, value) => `(${rebase(value)})`)
        .replace(/`\/(brand|media)\//g, (_m, dir) => "`${" + IMG + "}" + dir + "/");
      return out === code ? null : { code: out, map: null };
    },
  };
}

export default defineConfig({
  plugins: [react(), themeImagePaths()],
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
    target: "es2022",
    cssCodeSplit: true,
    rollupOptions: {
      input: {
        core: fileURLToPath(new URL("./src/core.ts", import.meta.url)),
        app: fileURLToPath(new URL("./src/app.tsx", import.meta.url)),
      },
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
