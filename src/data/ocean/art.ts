// Pictures only. Files are found by name, so a new animal's art appears as soon as it is in its folder.
import inkCloud from "@/assets/seek-ocean/ink-cloud.webp";
import sizes from "./artSizes.json";

const files = import.meta.glob<string>("@/assets/ocean-explorers/animals/*/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const scenes = import.meta.glob<string>("@/assets/ocean-explorers/habitats/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

export type AnimalArt = {
  still: string;
  /** width ÷ height */
  stillAspect: number;
  /** Swim frames in order; empty when an animal has no animation sheet yet. */
  swim: string[];
  swimAspect: number;
  /** Squirting ink, frame by frame. */
  ink: string[];
  inkAspect: number;
  /** Or one cloud that bursts beside the animal. */
  cloud?: string;
  /** Share of the picture's width that is body: the narwhal's tusk is not body length. */
  body: number;
};
const CLOUD: Record<string, string> = { octopus: inkCloud };
const BODY: Record<string, number> = { narwhal: 0.76 };

const entry = (path: string) => /animals\/([^/]+)\/([^/]+)\.webp/.exec(path);
export const ANIMAL_ART: Record<string, AnimalArt> = {};
for (const [id, s] of Object.entries(sizes as Record<string, Record<string, number[]>>)) {
  const mine = Object.entries(files).filter(([p]) => entry(p)?.[1] === id);
  const strip = (name: string) =>
    mine
      .filter(([p]) => new RegExp(`^${name}-\\d+$`).test(entry(p)![2]!))
      .sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
      .map(([, url]) => url);
  const ratio = (d?: number[]) => (d ? d[0]! / d[1]! : 1);
  ANIMAL_ART[id] = {
    still: mine.find(([p]) => entry(p)![2] === "still")?.[1] ?? "",
    stillAspect: ratio(s["still"]),
    swim: strip("swim"),
    ink: strip("ink"),
    inkAspect: ratio(s["ink"] ?? s["still"]),
    ...(CLOUD[id] ? { cloud: CLOUD[id] } : {}),
    swimAspect: ratio(s["swim"] ?? s["still"]),
    body: BODY[id] ?? 1,
  };
}
export const sceneArt = (name: string) =>
  Object.entries(scenes).find(([p]) => p.endsWith(`/${name}.webp`))?.[1] ?? "";
