// Kalam Yalla progress: separate per child, own localStorage key, never gates access.
import { useCallback, useEffect, useState } from "react";
import { KALAM_LEVELS } from "../data/kalam";

export type KalamPlayer = "hamad" | "talal";
export const KALAM_PLAYERS: KalamPlayer[] = ["hamad", "talal"];

export type KalamPlayerProgress = {
  learned: string[]; // word ids the child has heard and matched/said
  done: string[]; // finished activity keys: "scn:<id>" or "sen:<id>"
  xp: number;
  days: string[]; // YYYY-MM-DD days with practice (streak)
};

export type KalamStore = {
  v: 1;
  player: KalamPlayer;
  players: Record<KalamPlayer, KalamPlayerProgress>;
};

const KEY = "kalam-yalla-v1";
const today = () => new Date().toISOString().slice(0, 10);
const emptyPlayer = (): KalamPlayerProgress => ({ learned: [], done: [], xp: 0, days: [] });
export const EMPTY_KALAM: KalamStore = {
  v: 1,
  player: "hamad",
  players: { hamad: emptyPlayer(), talal: emptyPlayer() },
};

const add = (list: readonly string[], v: string) => (list.includes(v) ? [...list] : [...list, v]);

/** Pure update used by the hook; exported for tests. */
export function applyKalam(
  store: KalamStore,
  player: KalamPlayer,
  change: Partial<Pick<KalamPlayerProgress, "learned" | "done">> & { xp?: number },
  now = today(),
): KalamStore {
  const p = store.players[player];
  let learned = p.learned;
  for (const id of change.learned ?? []) learned = add(learned, id);
  let done = p.done;
  for (const key of change.done ?? []) done = add(done, key);
  return {
    ...store,
    players: {
      ...store.players,
      [player]: {
        learned,
        done,
        xp: p.xp + (change.xp ?? 0),
        days: add(p.days, now),
      },
    },
  };
}

/** Stars 0–3 for one level, from words learned plus scenarios/sentences finished. */
export function levelStars(p: KalamPlayerProgress, levelId: string): number {
  const level = KALAM_LEVELS.find((l) => l.id === levelId);
  if (!level) return 0;
  const total = level.words.length + (level.scenarios?.length ?? 0) + (level.sentences?.length ?? 0);
  if (total === 0) return 0;
  const got =
    level.words.filter((w) => p.learned.includes(w.id)).length +
    (level.scenarios ?? []).filter((s) => p.done.includes(`scn:${s.id}`)).length +
    (level.sentences ?? []).filter((s) => p.done.includes(`sen:${s.id}`)).length;
  const ratio = got / total;
  return ratio >= 1 ? 3 : ratio >= 0.66 ? 2 : ratio > 0 ? 1 : 0;
}

export function useKalamProgress() {
  const [store, setStoreState] = useState<KalamStore>(EMPTY_KALAM);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved) setStoreState(JSON.parse(saved) as KalamStore);
    } catch {
      window.localStorage.removeItem(KEY);
    }
  }, []);

  // Functional updates so quick successive records never overwrite each other.
  const update = useCallback((fn: (prev: KalamStore) => KalamStore) => {
    setStoreState((prev) => {
      const next = fn(prev);
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage full or blocked: keep playing, progress stays for this visit */
      }
      return next;
    });
  }, []);

  const setPlayer = useCallback(
    (player: KalamPlayer) => update((prev) => ({ ...prev, player })),
    [update],
  );

  const record = useCallback(
    (change: Parameters<typeof applyKalam>[2]) =>
      update((prev) => applyKalam(prev, prev.player, change)),
    [update],
  );

  return { store, me: store.players[store.player], setPlayer, record };
}
