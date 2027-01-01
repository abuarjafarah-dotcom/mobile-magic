import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { KALAM_LEVELS } from "../data/kalam";
import { KALAM_CLIPS, kalamClipFor } from "../data/kalamAudio";

/** Every Arabic line Kalam Yalla speaks aloud. */
const spoken = () =>
  KALAM_LEVELS.flatMap((l) => [
    ...l.words.map((w) => w.ar),
    ...(l.scenarios ?? []).flatMap((s) => s.lines.flatMap((x) => [x.say, ...(x.choices ?? []).map((c) => c.ar)])),
    ...(l.sentences ?? []).flatMap((s) => [s.words.join(" "), ...s.words]),
  ]);

describe("Kalam Yalla voice", () => {
  test("every spoken line has a recorded clip", () => {
    for (const ar of spoken()) expect(kalamClipFor(ar), ar).toBeTruthy();
  });
  test("every Kalam clip file exists", () => {
    for (const { id } of KALAM_CLIPS)
      expect(existsSync(new URL(`../../public/audio/kalam/ar/${id}.mp3`, import.meta.url)), id).toBe(true);
  });
});
