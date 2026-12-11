/**
 * After `vite build`:
 *  1. copies public/{brand,media,assets} into the theme's assets/images/
 *  2. rewrites root-relative url(/brand/...) in the compiled CSS to that folder
 *  3. exports src/content.ts + src/booking.ts to theme data/content.json
 *     (static copy for the PHP templates: one source of truth with the React site)
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const theme = path.join(repo, "wordpress/theme/trinity-tech");
const assets = path.join(theme, "assets");

// 1. images
for (const dir of ["brand", "media", "assets"]) {
  await fs.cp(path.join(repo, "public", dir), path.join(assets, "images", dir), { recursive: true });
}

// 2. CSS urls: css lives in assets/css, images in assets/images
const cssDir = path.join(assets, "css");
for (const file of await fs.readdir(cssDir)) {
  if (!file.endsWith(".css")) continue;
  const full = path.join(cssDir, file);
  const css = await fs.readFile(full, "utf8");
  const fixed = css.replace(/url\((["']?)\/(brand|media|assets)\//g, "url($1../images/$2/");
  if (fixed !== css) await fs.writeFile(full, fixed);
}

// 3. content.json (functions and other non-JSON values are dropped)
const tmp = path.join(repo, "wordpress/build/.tmp");
await build({
  configFile: false,
  logLevel: "warn",
  build: {
    ssr: true,
    outDir: tmp,
    emptyOutDir: true,
    rollupOptions: {
      input: { content: path.join(repo, "wordpress/build/src/content-export.ts") },
      output: { format: "es", entryFileNames: "[name].mjs" },
    },
  },
});
const mod = await import(pathToFileURL(path.join(tmp, "content.mjs")).href);
await fs.mkdir(path.join(theme, "data"), { recursive: true });
await fs.writeFile(path.join(theme, "data/content.json"), JSON.stringify(mod.default, null, 1) + "\n");
await fs.rm(tmp, { recursive: true, force: true });

console.log("wp:build complete: theme assets, images and data/content.json written.");
