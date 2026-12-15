import { describe, expect, test } from "bun:test";
import { EMPTY_KALAM, applyKalam, levelStars } from "./kalamProgress";

describe("Kalam Yalla progress", () => {
  test("records words per child without touching the other child", () => {
    const s = applyKalam(EMPTY_KALAM, "hamad", { learned: ["baba", "mama"], xp: 4 }, "2026-12-14");
    expect(s.players.hamad.learned).toEqual(["baba", "mama"]);
    expect(s.players.hamad.xp).toBe(4);
    expect(s.players.talal.learned).toEqual([]);
  });

  test("does not duplicate words or days", () => {
    let s = applyKalam(EMPTY_KALAM, "talal", { learned: ["baba"], xp: 1 }, "2026-12-14");
    s = applyKalam(s, "talal", { learned: ["baba"], xp: 1 }, "2026-12-14");
    expect(s.players.talal.learned).toEqual(["baba"]);
    expect(s.players.talal.days).toEqual(["2026-12-14"]);
    expect(s.players.talal.xp).toBe(2);
  });

  test("level stars grow with learned words and finished scenes", () => {
    const p = { learned: [], done: [], xp: 0, days: [] };
    expect(levelStars(p, "ahli")).toBe(0);
    expect(levelStars({ ...p, learned: ["baba"] }, "ahli")).toBe(1);
    expect(levelStars({ ...p, learned: ["baba", "mama", "teta", "jiddo"] }, "ahli")).toBe(2);
    expect(
      levelStars({ ...p, learned: ["baba", "mama", "teta", "jiddo", "akhi", "okhti"] }, "ahli"),
    ).toBe(3);
    expect(levelStars({ ...p, done: ["scn:cafe"] }, "hiwar")).toBe(3);
  });
});
