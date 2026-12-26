/**
 * Shared rewards: one way for every game to say "round done" or "nice one".
 *
 * - `celebrate({ game, stars })` at the end of a round: the home route shows the
 *   big celebration (confetti, the child cheering, praise voice) and adds the stars.
 * - `sparkle({ x, y })` on a correct answer: a small "+⭐" burst at the tap, with a pop.
 *
 * Games never touch the star counter themselves; the home route owns it and
 * listens for these events. Rounds pay full stars the first few times a day per
 * game, then one star, so replaying one favourite still counts but doesn't
 * drown out the rest.
 */

export type CelebrateDetail = { game: string; stars: number; onAgain?: () => void; silent?: boolean };
export type SparkleDetail = { x: number; y: number; stars: number };

export const CELEBRATE_EVENT = "mm-celebrate";
export const SPARKLE_EVENT = "mm-sparkle";

const KEY = "rewards-v1";
export const FULL_ROUNDS_PER_DAY = 3;

type Log = { day: string; rounds: Record<string, number> };

const today = () => new Date().toISOString().slice(0, 10);

function readLog(): Log {
  try {
    const raw = localStorage.getItem(KEY);
    const p = raw ? (JSON.parse(raw) as Partial<Log>) : null;
    if (p && p.day === today() && p.rounds && typeof p.rounds === "object")
      return { day: p.day, rounds: p.rounds };
  } catch {
    /* fresh day */
  }
  return { day: today(), rounds: {} };
}

/** Stars a round of this game pays right now (and counts the round). */
export function payForRound(game: string, stars: number): number {
  const log = readLog();
  const n = (log.rounds[game] ?? 0) + 1;
  log.rounds[game] = n;
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    /* storage blocked: still pay */
  }
  return n <= FULL_ROUNDS_PER_DAY ? stars : Math.min(1, stars);
}

/** End of a round: big celebration and stars. */
export function celebrate(detail: { game: string; stars?: number; onAgain?: () => void; silent?: boolean }) {
  if (typeof window === "undefined") return;
  const stars = payForRound(detail.game, Math.max(0, Math.round(detail.stars ?? 3)));
  window.dispatchEvent(
    new CustomEvent<CelebrateDetail>(CELEBRATE_EVENT, { detail: { ...detail, stars } }),
  );
}

/**
 * A correct answer: small burst where the child tapped. Pass the click/pointer
 * event, an element, or nothing (bursts in the middle of the screen).
 * `stars` > 0 also adds stars (use sparingly, e.g. one per finished word).
 */
export function sparkle(at?: { clientX: number; clientY: number } | Element | null, stars = 0) {
  if (typeof window === "undefined") return;
  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  if (at && "getBoundingClientRect" in at) {
    const r = at.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  } else if (at && "clientX" in at && (at.clientX || at.clientY)) {
    x = at.clientX;
    y = at.clientY;
  }
  window.dispatchEvent(new CustomEvent<SparkleDetail>(SPARKLE_EVENT, { detail: { x, y, stars } }));
}

// ── Star jar: a shared goal that fills from every game's stars ──

export const JAR_SIZE = 15;
const JAR_KEY = "star-jar-v1";

/** How many jars have been opened (each one gave a surprise). */
export function jarsOpened(): number {
  try {
    const n = Number(localStorage.getItem(JAR_KEY));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function setJarsOpened(n: number) {
  try {
    localStorage.setItem(JAR_KEY, String(n));
  } catch {
    /* ignore */
  }
}

/** Stars in the current jar (0..JAR_SIZE) and whether it is full and waiting to be opened. */
export function jarState(totalStars: number, opened = jarsOpened()) {
  const inJar = Math.max(0, totalStars - opened * JAR_SIZE);
  return { inJar: Math.min(JAR_SIZE, inJar), full: inJar >= JAR_SIZE };
}
