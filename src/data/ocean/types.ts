// Ocean Explorers content model. Facts live here and in animals.ts; pictures live in art.ts.

/** "prek": short spoken clues, 2–3 pictures. "k1": more clues, numbers, maps and reasoning. */
export type Level = "prek" | "k1";
export type Crew = "whales" | "reef";
export type HabitatId = "coral-reef" | "deep-ocean" | "arctic" | "rivers" | "open-ocean";
export type RegionId =
  | "arctic"
  | "north-atlantic"
  | "south-atlantic"
  | "north-pacific"
  | "south-pacific"
  | "indian"
  | "southern"
  | "asia-coasts"
  | "amazon";
export type ZoneId = "sunlight" | "twilight" | "midnight";
export type ClueKind = "body" | "food" | "home" | "habit";
export type GameId =
  "who" | "where" | "size" | "journey" | "power" | "dinner" | "dive" | "detective" | "protect";

export type Source = { label: string; url: string };

/** What a body part is for. Two adaptations with the same job are never offered as rival answers. */
export type Job =
  | "eat"
  | "hunt"
  | "sense"
  | "hide"
  | "swim"
  | "warm"
  | "breathe"
  | "protect"
  | "hold"
  | "talk"
  | "dive"
  | "turn"
  | "escape";

export type Adaptation = {
  job: Job;
  icon: string;
  /** Fits after "The <animal> has …" */
  has: string;
  /** Fits after "It helps the animal …" */
  helps: string;
};

export type Size = {
  measure: "long" | "across" | "arm";
  /** Usual adult size in metres, only where a source gives one. */
  typical?: [number, number];
  /** Largest size a source gives, in metres. Always shown as "can reach", never as the usual size. */
  max?: number;
  note?: string;
};

export type Animal = {
  id: string;
  en: string;
  ar: string;
  crew: Crew;
  /** The exact kind the numbers describe, when the picture stands for a whole group. */
  factsFor?: string;
  home: HabitatId;
  /** Also true, so never used as a wrong answer. */
  alsoIn?: HabitatId[];
  homeText: string;
  range: string;
  regions: RegionId[];
  /** Places it may also be found, so never used as a wrong answer. */
  maybeRegions?: RegionId[];
  size?: Size;
  diet: { text: string; icons: string };
  features: string[];
  adaptations: Adaptation[];
  /** One spoken line for the youngest, said when the animal is met. */
  hello: string;
  wow: string;
  /** Usual diving zone, only where a source gives a depth. */
  depth?: { zone: ZoneId; text: string };
  /** Short spoken clues, hardest first. */
  shortClues: [string, string, string];
  clues: Record<ClueKind, string>;
  chain?: string;
  sources: Source[];
};
