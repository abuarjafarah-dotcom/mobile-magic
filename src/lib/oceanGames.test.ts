import { describe, expect, test } from "bun:test";
import { ANIMALS } from "../data/ocean/animals";
import sizes from "../data/ocean/artSizes.json";
import type { Crew, Level } from "../data/ocean/types";
import { CHAINS, HABITATS, JOURNEYS, habitatFinds } from "../data/ocean/world";
import { GAMES, buildGame, compareSize, gamesFor } from "./oceanGames";
import { EMPTY_OCEAN, addFound, habitatState, levelFor, parseOcean } from "./oceanProgress";

const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const LEVELS: Level[] = ["prek", "k1"];

describe("animal registry", () => {
  test("17 animals, each with art, sources, a chain and a home it appears in", () => {
    expect(ANIMALS.length).toBe(17);
    expect(new Set(ANIMALS.map((a) => a.id)).size).toBe(17);
    for (const a of ANIMALS) {
      expect((sizes as Record<string, unknown>)[a.id]).toBeDefined();
      expect(a.sources.length).toBeGreaterThan(0);
      expect(CHAINS.some((c) => c.id === a.chain)).toBe(true);
      const home = HABITATS.find((h) => h.id === a.home)!;
      expect(habitatFinds(home)).toContain(a.id);
      expect(gamesFor(a).length).toBeGreaterThan(4);
      if (a.size?.typical && a.size.max) expect(a.size.max).toBeGreaterThan(a.size.typical[1]);
    }
  });
  test("salt and fresh water are never mixed up", () => {
    const river = ANIMALS.find((a) => a.id === "river-dolphin")!;
    expect(river.alsoIn ?? []).toEqual([]);
    expect(river.regions).toEqual(["amazon"]);
    expect(HABITATS.find((h) => h.id === "rivers")!.scenes[0]!.animals.map((a) => a.id)).toEqual([
      "river-dolphin",
    ]);
  });
  test("journeys belong to real animals and carry a source", () => {
    for (const j of JOURNEYS) {
      expect(ANIMALS.some((a) => a.id === j.animal)).toBe(true);
      expect(j.sources.length).toBeGreaterThan(0);
    }
  });
});

describe("rounds", () => {
  for (const g of GAMES)
    for (const crew of g.crews)
      for (const level of LEVELS)
        test(`${g.id} / ${crew} / ${level}`, () => {
          for (let seed = 1; seed <= 150; seed++) {
            const rounds = buildGame(g.id, crew as Crew, level, seeded(seed));
            expect(rounds.length).toBeGreaterThanOrEqual(2);
            for (const r of rounds) {
              expect(r.explain.length).toBeGreaterThan(5);
              if (r.kind === "journey") continue;
              const opts =
                r.kind === "choice" ? r.options : r.kind === "place" ? r.targets : r.items;
              expect(new Set(opts.map((o) => o.id)).size).toBe(opts.length);
              if (level === "prek") expect(opts.length).toBeLessThanOrEqual(3);
              expect(opts.length).toBeGreaterThanOrEqual(2);
              if (r.kind === "order") {
                expect([...r.order].sort()).toEqual(opts.map((o) => o.id).sort());
                if (r.style === "size") {
                  const s = r.order.map((id) => compareSize(ANIMALS.find((a) => a.id === id)!)!);
                  s.forEach((x, i) => i && expect(x).toBeGreaterThan(s[i - 1]! * 1.3));
                }
              } else {
                expect(opts.filter((o) => o.id === r.answer).length).toBe(1);
                // Every other option has a kind explanation.
                for (const o of opts) if (o.id !== r.answer) expect(r.whyNot[o.id]).toBeTruthy();
              }
              // A true home is never marked wrong.
              if (r.kind === "place" && g.id === "where") {
                const a = ANIMALS.find((x) => x.id === r.item.id)!;
                const alsoTrue =
                  r.board === "map"
                    ? [...a.regions, ...(a.maybeRegions ?? [])]
                    : [a.home, ...(a.alsoIn ?? [])];
                expect(
                  opts.filter((o) => (alsoTrue as string[]).includes(o.id)).map((o) => o.id),
                ).toEqual([r.answer]);
              }
            }
          }
        });
});

describe("progress", () => {
  test("levels", () => {
    expect(levelFor("hamad")).toBe("k1");
    expect(levelFor("talal")).toBe("prek");
    expect(levelFor(null)).toBe("prek");
  });
  test("reef first, then each habitat opens in turn and can always be reached", () => {
    for (const level of LEVELS) {
      let p = EMPTY_OCEAN;
      HABITATS.forEach((h, i) => {
        expect(habitatState(p, h.id, level).open).toBe(true);
        const next = HABITATS[i + 1];
        if (next) expect(habitatState(p, next.id, level).open).toBe(false);
        expect(h.need[level]).toBeLessThanOrEqual(habitatFinds(h).length);
        p = addFound(p, habitatFinds(h).slice(0, h.need[level]));
      });
    }
  });
  test("bad saves start fresh, and finds are not counted twice", () => {
    expect(parseOcean("{oops")).toEqual(EMPTY_OCEAN);
    expect(parseOcean('{"found":3}').found).toEqual([]);
    expect(addFound(addFound(EMPTY_OCEAN, ["orca"]), ["orca"]).found).toEqual(["orca"]);
  });
});

test("meeting whales in a game does not skip ahead to the open ocean", () => {
  const p = addFound(EMPTY_OCEAN, ["blue-whale", "orca"]);
  expect(habitatState(p, "open-ocean", "prek").open).toBe(false);
  expect(habitatState(p, "open-ocean", "prek").found).toBe(2);
});

describe("Ocean Dive Arabic voice", () => {
  test("every animal's hello, food line and wow fact has an Arabic line", async () => {
    const { DIVE_AR } = await import("../data/ocean/diveArabic");
    for (const a of ANIMALS) {
      for (const line of [a.hello, a.clues.food, a.wow]) expect(DIVE_AR[line.trim()]?.ar, `${a.id}: ${line}`).toBeTruthy();
    }
  });
  test("every Arabic line has its recorded clip", async () => {
    const { DIVE_AR } = await import("../data/ocean/diveArabic");
    const { existsSync } = await import("node:fs");
    for (const { id } of Object.values(DIVE_AR))
      expect(existsSync(new URL(`../../public/audio/ocean/ar/${id}.mp3`, import.meta.url)), id).toBe(true);
  });
});
