/* Mobile Magic service worker: lets the app open and play without internet.
 * - Pages: network first (so updates arrive), cached copy when offline.
 * - Built files, art, audio and fonts: cache first, filled as they are used
 *   and in bulk by the "Download for offline" button (cache mm-pack-v1).
 * Bump VERSION to drop the old caches on the next visit. */
const VERSION = "v2";
const SHELL = `mm-shell-${VERSION}`;
const RUNTIME = `mm-rt-${VERSION}`;
const PACK = "mm-pack-v1"; // filled from the page; kept across versions on purpose
const KEEP = [SHELL, RUNTIME, PACK];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.add("/"))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const SKIP_PATH = /^\/(_|api\/)/; // server functions and API calls are never cached

async function rangeFrom(cached, range) {
  // Safari needs real 206 answers for audio, so cut the saved full file.
  const m = /bytes=(\d+)-(\d*)/.exec(range);
  if (!m || cached.type === "opaque") return cached;
  const buf = await cached.arrayBuffer();
  const start = Number(m[1]);
  const end = m[2] ? Math.min(Number(m[2]), buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
      "Content-Range": `bytes ${start}-${end}/${buf.byteLength}`,
      "Content-Length": String(end - start + 1),
    },
  });
}

async function navigate(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, no) => setTimeout(() => no(new Error("slow")), 4000)),
    ]);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req)) || (await cache.match("/")) || Response.error();
  }
}

async function assetFirst(req) {
  const hit = await caches.match(req, { ignoreVary: true });
  if (hit) {
    const range = req.headers.get("range");
    return range ? rangeFrom(hit, range) : hit;
  }
  const res = await fetch(req);
  // Only whole answers are saved (a 206 slice cannot be reused); opaque CDN files are fine.
  if (res.status === 200 || res.type === "opaque") {
    const copy = res.clone();
    caches.open(RUNTIME).then((c) => c.put(req.url, copy).catch(() => {}));
  }
  return res;
}

// Sound from another site (Qur'an recitations). The browser cannot tell us whether such an answer is
// whole, partial or an error, so it is never saved while playing: a bad copy would stay silent for good.
async function remoteMedia(req) {
  const cache = await caches.open(PACK); // only the "offline" download
  const hit = await cache.match(req.url, { ignoreVary: true });
  if (hit && hit.type !== "opaque") {
    const range = req.headers.get("range");
    return range ? rangeFrom(hit, range) : hit;
  }
  try {
    return await fetch(req);
  } catch {
    return hit || Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(RUNTIME);
  const hit = await cache.match(req);
  const net = fetch(req)
    .then((res) => {
      if (res.ok || res.type === "opaque") cache.put(req, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit || net;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  if (url.origin === self.location.origin && SKIP_PATH.test(url.pathname)) return;

  if (req.mode === "navigate") return void e.respondWith(navigate(req));
  if (/(^|\.)(fonts\.googleapis|fonts\.gstatic)\.com$/.test(url.hostname))
    return void e.respondWith(staleWhileRevalidate(req));
  const media = req.destination === "audio" || req.destination === "video" || req.headers.has("range");
  if (media && url.origin !== self.location.origin) return void e.respondWith(remoteMedia(req));
  e.respondWith(assetFirst(req));
});
