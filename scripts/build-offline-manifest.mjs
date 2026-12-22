// Lists the files the "Download for offline" button saves, in three packs:
//   app   - the built app itself (scripts, styles, bundled art) so it can start with no internet
//   media - voices and pictures hosted on the asset CDN or in /public
//   quran - verse-by-verse recitation audio (large, optional)
// Runs after `vite build` and writes offline-manifest.json into the build output.
// It must never fail a deploy, so every problem just logs and exits 0.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const outDir = [".vercel/output/static", ".output/public", "dist/client"]
  .map((d) => join(root, d))
  .find((d) => existsSync(d));

try {
  if (!outDir) throw new Error("no build output found");
  const origin =
    process.env.LOVABLE_ASSET_ORIGIN ??
    (process.env.VERCEL ? "https://quick-play-bloom.lovable.app" : "");

  const walk = (dir, out = []) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n);
      statSync(p).isDirectory() ? walk(p, out) : out.push(p);
    }
    return out;
  };
  const web = (f) => "/" + relative(outDir, f).split(sep).join("/");

  const app = new Set(["/"]);
  const media = new Set();
  for (const f of walk(outDir)) {
    const rel = web(f);
    if (/\.(mp4|webm|map)$/.test(rel) || /^\/(sw\.js|_headers|offline-manifest)/.test(rel))
      continue;
    if (rel.startsWith("/assets/")) app.add(rel);
    else if (/\.(js|css|png|ico|webmanifest|svg)$/.test(rel) && !rel.startsWith("/audio"))
      app.add(rel);
    else if (/\.(mp3|wav|m4a|ogg|png|jpe?g|webp|gif|svg|json)$/.test(rel)) media.add(rel);
  }

  const quran = new Set();
  for (const f of walk(join(root, "src"))) {
    if (!/\.(tsx?|json)$/.test(f)) continue;
    const text = readFileSync(f, "utf8");
    for (const m of text.matchAll(
      /\/__l5e\/[A-Za-z0-9_\-./%]+\.(?:mp3|wav|m4a|ogg|png|jpe?g|webp|gif|svg)/g,
    )) {
      const u = origin + m[0];
      (/alnufais/.test(m[0]) ? quran : media).add(u);
    }
  }

  const out = { app: [...app].sort(), media: [...media].sort(), quran: [...quran].sort() };
  writeFileSync(join(outDir, "offline-manifest.json"), JSON.stringify(out));
  console.log(
    `offline manifest: app ${out.app.length}, media ${out.media.length}, quran ${out.quran.length}`,
  );
} catch (e) {
  console.warn("offline manifest skipped:", e.message);
}
