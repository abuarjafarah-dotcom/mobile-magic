// Ocean Explorers progress. Its own localStorage key, so it never touches Ocean World or any other game,
// and childProfiles.ts keeps a separate copy for each child automatically.
import type { ChildId } from "./childProfiles";
import type { GameId, HabitatId, Level } from "../data/ocean/types";
import { HABITATS, habitatFinds, type Habitat } from "../data/ocean/world";

const KEY = "ocean-explorers-v1";
export type OceanProgress = {
  v: 1;
  /** Animals and secrets the child has met. */
  found: string[];
  /** Rounds finished per game. */
  played: Partial<Record<GameId, number>>;
};
export const EMPTY_OCEAN: OceanProgress = { v: 1, found: [], played: {} };

export function parseOcean(raw: string | null): OceanProgress {
  try {
    const p = raw ? (JSON.parse(raw) as Partial<OceanProgress>) : null;
    return {
      v: 1,
      found: Array.isArray(p?.found)
        ? p.found.filter((x): x is string => typeof x === "string")
        : [],
      played: p?.played && typeof p.played === "object" ? p.played : {},
    };
  } catch {
    return EMPTY_OCEAN;
  }
}
export function loadOcean(): OceanProgress {
  try {
    return parseOcean(localStorage.getItem(KEY));
  } catch {
    return EMPTY_OCEAN;
  }
}
export function saveOcean(p: OceanProgress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage blocked: still playable */
  }
}

export const addFound = (p: OceanProgress, ids: string[]): OceanProgress => {
  const fresh = ids.filter((id) => !p.found.includes(id));
  return fresh.length ? { ...p, found: [...p.found, ...new Set(fresh)] } : p;
};
export const addPlayed = (p: OceanProgress, game: GameId): OceanProgress => ({
  ...p,
  played: { ...p.played, [game]: (p.played[game] ?? 0) + 1 },
});

/** Hamad plays the K–1 level; everyone else gets the picture-first level. */
export const levelFor = (child: ChildId | null): Level => (child === "hamad" ? "k1" : "prek");

export type HabitatStatus = {
  open: boolean;
  found: number;
  total: number;
  missing: number;
  before: Habitat | undefined;
};
export function habitatState(p: OceanProgress, id: HabitatId, level: Level): HabitatStatus {
  const i = HABITATS.findIndex((h) => h.id === id);
  const finds = habitatFinds(HABITATS[i]!);
  const found = finds.filter((x) => p.found.includes(x)).length;
  const before = HABITATS[i - 1];
  const missing = before
    ? Math.max(
        0,
        before.need[level] - habitatFinds(before).filter((x) => p.found.includes(x)).length,
      )
    : 0;
  // Animals met in games count as finds, but a habitat only opens when the ones before it are explored.
  const open = !before || (missing === 0 && habitatState(p, before.id, level).open);
  return { open, found, total: finds.length, missing, before };
}
