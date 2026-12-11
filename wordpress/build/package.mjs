/**
 * Packages the theme and plugin as installable zips in wordpress/dist/
 * (upload via wp-admin → Appearance/Plugins → Add New → Upload).
 * Pure Node (zlib), so it works the same on Windows, macOS and Linux.
 * Run `npm run wp:build` first: the theme zip must contain the compiled assets.
 */
import fs from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const wp = fileURLToPath(new URL("../", import.meta.url));
const dist = path.join(wp, "dist");
const SKIP = new Set([".DS_Store", "Thumbs.db"]);

async function files(dir, base = dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await files(full, base)));
    else out.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return out.sort();
}

function dosTime(d) {
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
    date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

async function zip(srcDir, folderName, outFile) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  const { time, date } = dosTime(new Date());
  for (const rel of await files(srcDir)) {
    const data = await fs.readFile(path.join(srcDir, rel));
    const deflated = zlib.deflateRawSync(data, { level: 9 });
    const name = Buffer.from(folderName + "/" + rel, "utf8");
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(deflated.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, deflated);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(deflated.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, name);
    offset += local.length + name.length + deflated.length;
  }
  const centralSize = centrals.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(centrals.length / 2, 8);
  end.writeUInt16LE(centrals.length / 2, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  await fs.writeFile(outFile, Buffer.concat([...locals, ...centrals, end]));
  return centrals.length / 2;
}

await fs.mkdir(dist, { recursive: true });
const theme = path.join(wp, "theme/trinity-tech");
try {
  await fs.access(path.join(theme, "assets/.vite/manifest.json"));
} catch {
  console.error("Theme assets are missing. Run `npm run wp:build` first.");
  process.exit(1);
}
const t = await zip(theme, "trinity-tech", path.join(dist, "trinity-tech.zip"));
const p = await zip(path.join(wp, "plugin/trinity-tech-core"), "trinity-tech-core", path.join(dist, "trinity-tech-core.zip"));
console.log(`Packaged wordpress/dist/trinity-tech.zip (${t} files) and trinity-tech-core.zip (${p} files).`);
