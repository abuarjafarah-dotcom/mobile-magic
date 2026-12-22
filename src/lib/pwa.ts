/** Install + offline support. The worker itself is public/sw.js. */

export type PackName = "app" | "media" | "quran";
type Manifest = Record<PackName, string[]>;

const PACK_CACHE = "mm-pack-v1";
const STATE_KEY = "offline-pack-v1"; // shared across children (see childProfiles SHARED_KEYS)

export type PackState = Partial<Record<PackName, { at: number; files: number }>>;

export function registerServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  // Dev servers skip the worker so cached files never hide edits; VITE_FORCE_SW=1 turns it on for tests.
  if (import.meta.env.DEV && !import.meta.env.VITE_FORCE_SW) return;
  const go = () => void navigator.serviceWorker.register("/sw.js").catch(() => {});
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
}

// --- install prompt (Android/desktop Chrome; iPhone uses Share → Add to Home Screen) ---
type InstallEvent = Event & { prompt: () => Promise<void> };
let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e as InstallEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    installEvent = null;
    listeners.forEach((l) => l());
  });
}

export const canPromptInstall = () => installEvent !== null;
export const onInstallChange = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export async function promptInstall() {
  const e = installEvent;
  if (!e) return;
  installEvent = null;
  listeners.forEach((l) => l());
  await e.prompt();
}
export const isInstalled = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);
export const isIPhone = () =>
  typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

// --- offline packs ---
export function readPackState(): PackState {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY) ?? "{}") as PackState;
  } catch {
    return {};
  }
}

async function loadManifest(): Promise<Manifest> {
  const res = await fetch("/offline-manifest.json", { cache: "no-cache" });
  if (!res.ok) throw new Error("manifest");
  return (await res.json()) as Manifest;
}

export const packsAvailable = () =>
  loadManifest().then(
    (m) => ({ app: m.app.length, media: m.media.length, quran: m.quran.length }),
    () => null,
  );

/** Saves one pack into the cache the worker reads from. Skips files already saved. */
export async function downloadPack(
  name: PackName,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ failed: number }> {
  const files = (await loadManifest())[name];
  const cache = await caches.open(PACK_CACHE);
  let done = 0;
  let failed = 0;
  onProgress(0, files.length);

  const one = async (url: string) => {
    try {
      if (await cache.match(url)) return;
      // CORS first so the worker can answer audio range requests; plain fetch as a fallback.
      let res = await fetch(url, { signal }).catch(() => null);
      if (!res || !res.ok) res = await fetch(url, { mode: "no-cors", signal }).catch(() => null);
      if (res && (res.status === 200 || res.type === "opaque")) await cache.put(url, res);
      else failed++;
    } catch {
      failed++;
    }
  };

  const queue = [...files];
  const worker = async () => {
    for (let u = queue.shift(); u !== undefined && !signal?.aborted; u = queue.shift()) {
      await one(u);
      onProgress(++done, files.length);
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));

  if (!signal?.aborted) {
    const state = readPackState();
    state[name] = { at: Date.now(), files: files.length - failed };
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }
  return { failed };
}

export async function storageUsedMB(): Promise<number | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e?.usage ? Math.round(e.usage / 1048576) : null;
  } catch {
    return null;
  }
}
