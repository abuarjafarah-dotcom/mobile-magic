// Ocean Explorers discovery engine. Pure: it turns the animal data into rounds, and four players
// (choice, place, order, journey) draw them. New animals need data only, never changes here.
import { ANIMALS, animalById } from "../data/ocean/animals";
import type {
  Animal,
  ClueKind,
  Crew,
  GameId,
  HabitatId,
  Level,
  RegionId,
  Size,
} from "../data/ocean/types";
import {
  ACTIONS,
  CHAINS,
  HABITATS,
  JOURNEYS,
  LITTER,
  REGIONS,
  ZONES,
  habitatById,
  type Journey,
} from "../data/ocean/world";

export type Option = {
  id: string;
  label: string;
  icon?: string;
  animal?: string;
  scene?: string;
  note?: string;
};
export type ClueCard = { icon: string; title: string; text: string };
type Base = {
  ask: string;
  /** Said and shown after the answer. */
  explain: string;
  /** Kind, true words for each other option. */
  whyNot: Record<string, string>;
  /** Animals the child meets by finishing this round. */
  meets: string[];
};
export type ChoiceRound = Base & {
  kind: "choice";
  clues: ClueCard[];
  /** Clues open from the start. */ open: number;
  /** "file": closed clue cards the child opens himself. */ style: "talk" | "file";
  about?: string;
  options: Option[];
  answer: string;
};
export type PlaceRound = Base & {
  kind: "place";
  board: "cards" | "map" | "depth";
  item: Option;
  targets: Option[];
  answer: string;
  hint: string;
};
export type OrderRound = Base & {
  kind: "order";
  style: "size" | "chain";
  items: Option[];
  order: string[];
  ends: [string, string];
  says: Record<string, string>;
};
export type JourneyRound = Base & { kind: "journey"; journey: Journey };
export type Round = ChoiceRound | PlaceRound | OrderRound | JourneyRound;

export type Rand = () => number;
export const mix = <T>(list: readonly T[], rand: Rand = Math.random): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};

// ── Sizes ──
const feet = (m: number) => m / 0.3048;
export function sayLength(m: number): string {
  const ft = feet(m);
  if (ft >= 2.9) return `${Math.round(ft)} feet`;
  const inches = Math.max(1, Math.round(ft * 12));
  return `${inches} inch${inches === 1 ? "" : "es"}`;
}
const MEASURE = { long: "long", across: "across", arm: "for each arm" } as const;
export const typicalText = (s?: Size) =>
  s?.typical
    ? `${sayLength(s.typical[0])} to ${sayLength(s.typical[1])} ${MEASURE[s.measure]}`
    : null;
export const maxText = (s?: Size) =>
  s?.max ? `up to ${sayLength(s.max)} ${MEASURE[s.measure]}` : null;
/** One fair number per animal: the middle of its usual size, or its largest when that is all we know. */
export const compareSize = (a: Animal): number | null => {
  // An arm is not a body, and "seahorses of all kinds" is too wide a spread to compare.
  if (!a.size || a.size.measure === "arm") return null;
  if (a.size.typical) {
    const [lo, hi] = a.size.typical;
    return hi / lo > 4 ? null : (lo + hi) / 2;
  }
  return a.size.max ?? null;
};
/** Animals whose sizes are clearly different, smallest first. */
export function clearlyDifferent(
  pool: Animal[],
  count: number,
  ratio: number,
  rand: Rand,
): Animal[] {
  const picked: Animal[] = [];
  for (const a of mix(pool, rand)) {
    const s = compareSize(a);
    if (s === null) continue;
    if (
      picked.every((b) => {
        const t = compareSize(b)!;
        return Math.max(s, t) / Math.min(s, t) >= ratio;
      })
    )
      picked.push(a);
    if (picked.length === count) break;
  }
  return picked.sort((a, b) => compareSize(a)! - compareSize(b)!);
}

// ── Shared pieces ──
const the = (a: Animal) =>
  `the ${a.en.charAt(0).toLowerCase()}${a.en.slice(1)}`.replace("amazon", "Amazon");
const The = (a: Animal) => {
  const t = the(a);
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const pic = (a: Animal): Option => ({ id: a.id, label: a.en, animal: a.id });
const CLUE: Record<ClueKind, { icon: string; title: string }> = {
  body: { icon: "🔍", title: "Body" },
  food: { icon: "🍽️", title: "Food" },
  home: { icon: "🏠", title: "Home" },
  habit: { icon: "⭐", title: "What I do" },
};
const others = (a: Animal, pool: Animal[], n: number, rand: Rand) =>
  mix(
    pool.filter((b) => b.id !== a.id),
    rand,
  ).slice(0, n);
const lengthOf = (level: Level) => (level === "prek" ? 3 : 4);

type Build = (pool: Animal[], level: Level, rand: Rand) => Round[];

const who: Build = (pool, level, rand) =>
  mix(pool, rand)
    .slice(0, lengthOf(level))
    .map((a): Round => {
      const rivals = others(a, pool, level === "prek" ? 2 : 3, rand);
      const clues: ClueCard[] =
        level === "prek"
          ? a.shortClues.map((text) => ({ icon: "💬", title: "Clue", text }))
          : (["habit", "food", "home", "body"] as const).map((k) => ({
              ...CLUE[k],
              text: a.clues[k],
            }));
      return {
        kind: "choice",
        style: "talk",
        ask: "Who am I?",
        clues,
        open: 1,
        options: mix([a, ...rivals], rand).map(pic),
        answer: a.id,
        explain: `${a.hello} ${level === "k1" ? a.wow : ""}`.trim(),
        whyNot: Object.fromEntries(
          rivals.map((r) => [r.id, `That's ${the(r)}. ${r.shortClues[2]} Here's another clue.`]),
        ),
        meets: [a.id],
      };
    });

const detective: Build = (pool, level, rand) =>
  mix(pool, rand)
    .slice(0, lengthOf(level) - 1)
    .map((a): Round => {
      const kinds: ClueKind[] =
        level === "prek" ? ["food", "body"] : ["home", "food", "habit", "body"];
      const rivals = others(a, pool, level === "prek" ? 2 : 4, rand);
      return {
        kind: "choice",
        style: "file",
        ask: "Open the clues. Who is hiding?",
        open: 0,
        clues: kinds.map((k) => ({ ...CLUE[k], text: a.clues[k] })),
        options: mix([a, ...rivals], rand).map(pic),
        answer: a.id,
        explain: `Case solved! It was ${the(a)}. ${a.wow}`,
        whyNot: Object.fromEntries(
          rivals.map((r) => [
            r.id,
            `Good thinking! But ${the(r)} would say: ${r.clues.body} Check the clues again.`,
          ]),
        ),
        meets: [a.id],
      };
    });

/** Habitats that are truly wrong for this animal. */
export const wrongHabitats = (a: Animal): HabitatId[] =>
  HABITATS.map((h) => h.id).filter((h) => h !== a.home && !a.alsoIn?.includes(h));
export const wrongRegions = (a: Animal): RegionId[] =>
  REGIONS.map((r) => r.id).filter((r) => !a.regions.includes(r) && !a.maybeRegions?.includes(r));

const where: Build = (pool, level, rand) => {
  const canPlace = pool.filter((a) => wrongHabitats(a).length > 0);
  return mix(canPlace, rand)
    .slice(0, lengthOf(level))
    .map((a, i): Round => {
      const badRegions = wrongRegions(a);
      if (level === "k1" && i % 2 === 1 && badRegions.length >= 1) {
        const right = mix(a.regions, rand)[0]!;
        const ids = mix([right, ...mix(badRegions, rand).slice(0, 2)], rand);
        return {
          kind: "place",
          board: "map",
          ask: `Find a place on the map where ${the(a)} lives.`,
          item: pic(a),
          targets: ids.map((id) => ({ id, label: REGIONS.find((r) => r.id === id)!.en })),
          answer: right,
          hint: a.clues.home,
          explain: `Yes! ${The(a)} lives here: ${a.range}.`,
          whyNot: Object.fromEntries(
            badRegions.map((r) => [r, `Not there. Listen: ${a.clues.home}`]),
          ),
          meets: [a.id],
        };
      }
      const wrong = mix(wrongHabitats(a), rand).slice(
        0,
        level === "prek" ? 1 + (i > 0 ? 1 : 0) : 3,
      );
      return {
        kind: "place",
        board: "cards",
        ask: `Where does ${the(a)} live?`,
        item: pic(a),
        targets: mix([a.home, ...wrong], rand).map((id) => {
          const h = habitatById(id);
          return {
            id,
            label: h.en,
            icon: h.icon,
            scene: a.home === id && a.id === "finless-porpoise" ? "estuary" : h.scenes[0]!.art,
            ...(level === "k1" ? { note: h.water } : {}),
          };
        }),
        answer: a.home,
        hint: a.clues.home,
        explain: `Home! ${The(a)} lives here: ${a.homeText.charAt(0).toLowerCase()}${a.homeText.slice(1)}.`,
        whyNot: Object.fromEntries(
          wrong.map((id) => {
            const h = habitatById(id);
            return [
              id,
              id === "rivers"
                ? `Rivers have fresh water. ${The(a)} needs salty sea water.`
                : a.home === "rivers" && a.id === "river-dolphin"
                  ? "That water is salty. The river dolphin needs fresh water."
                  : `The ${h.en.toLowerCase()} is not the right home. ${a.clues.home}`,
            ];
          }),
        ),
        meets: [a.id],
      };
    });
};

const size: Build = (pool, level, rand) => {
  const rounds: Round[] = [];
  for (let i = 0; i < 3; i++) {
    const n = level === "prek" ? (i === 0 ? 2 : 3) : i === 0 ? 3 : 4;
    const set = clearlyDifferent(pool, n, level === "prek" ? 1.7 : 1.35, rand);
    if (set.length < 2) continue;
    const big = set[set.length - 1]!;
    const about = (a: Animal) => sayLength(compareSize(a)!);
    if (level === "prek" && i < 2) {
      rounds.push({
        kind: "choice",
        style: "talk",
        ask: "Who is the giant?",
        open: 1,
        clues: [
          { icon: "📏", title: "Clue", text: "In real life, one of these is much, much bigger." },
          { icon: "💬", title: "Clue", text: big.shortClues[0] },
          { icon: "💬", title: "Clue", text: big.shortClues[2] },
        ],
        options: mix(set, rand).map(pic),
        answer: big.id,
        explain: `Yes! ${The(big)} is the giant, about ${about(big)} ${MEASURE[big.size!.measure]}!`,
        whyNot: Object.fromEntries(
          set
            .slice(0, -1)
            .map((a) => [a.id, `${The(a)} is about ${about(a)}. There is a bigger one!`]),
        ),
        meets: set.map((a) => a.id),
      });
      continue;
    }
    rounds.push({
      kind: "order",
      style: "size",
      ask: "Line them up, smallest to biggest.",
      items: mix(set, rand).map((a) => ({
        ...pic(a),
        ...(level === "k1" ? { note: about(a) } : {}),
      })),
      order: set.map((a) => a.id),
      ends: ["Tiny", "Giant"],
      says: Object.fromEntries(set.map((a) => [a.id, `${The(a)}: about ${about(a)}.`])),
      explain: `${The(big)} measures about ${Math.round(compareSize(big)! / compareSize(set[0]!)!)} times as much as ${the(set[0]!)}!`,
      whyNot: Object.fromEntries(
        set.map((a) => [a.id, `${The(a)} is about ${about(a)}. Who should go here?`]),
      ),
      meets: set.map((a) => a.id),
    });
  }
  return rounds;
};

const power: Build = (pool, level, rand) => {
  const cards = mix(
    pool.flatMap((a) => a.adaptations.map((x) => ({ a, x }))),
    rand,
  );
  const seen = new Set<string>();
  const picked = cards
    .filter(({ a }) => !seen.has(a.id) && seen.add(a.id))
    .slice(0, lengthOf(level));
  return picked.map(({ a, x }): Round => {
    const jobs = new Set([x.job]);
    // Never offer something this same animal's other parts really do.
    a.adaptations.forEach((y) => jobs.add(y.job));
    const wrong: { a: Animal; x: Animal["adaptations"][number] }[] = [];
    for (const c of mix(
      ANIMALS.flatMap((b) => b.adaptations.map((y) => ({ a: b, x: y }))),
      rand,
    )) {
      if (wrong.length === (level === "prek" ? 1 : 2)) break;
      // "Protect", "sense" and "breathe" help can sound right for many parts, so they stay out of the wrong answers.
      if (!jobs.has(c.x.job) && !["protect", "sense", "breathe"].includes(c.x.job)) {
        jobs.add(c.x.job);
        wrong.push(c);
      }
    }
    return {
      kind: "choice",
      style: "talk",
      about: a.id,
      ask: `${The(a)} has ${x.has}. How does that help?`,
      open: 0,
      clues: [
        { icon: "🏠", title: "Think", text: a.clues.home },
        { icon: "🍽️", title: "Think", text: a.clues.food },
      ],
      options: mix([{ a, x }, ...wrong], rand).map((c) => ({
        id: c.x.job,
        label: `To ${c.x.helps}`.replace(", scientists think", ""),
        icon: c.x.icon,
      })),
      answer: x.job,
      explain: `That's its superpower! It helps ${the(a)} ${x.helps}.`,
      whyNot: Object.fromEntries(
        wrong.map((c) => [c.x.job, `That's what helps ${the(c.a)}! It has ${c.x.has}.`]),
      ),
      meets: [a.id],
    };
  });
};

const dinner: Build = (pool, level, rand) =>
  mix(
    CHAINS.filter((c) => pool.some((a) => a.id === c.id)),
    rand,
  )
    .slice(0, 3)
    .map((c): Round => {
      const links = c.links.filter((l) => level === "k1" || !l.extra);
      const eater = links[links.length - 1]!;
      return {
        kind: "order",
        style: "chain",
        ask: `Build ${the(animalById(c.id))}'s food chain. Who gets eaten first?`,
        items: mix(links, rand).map((l) => ({
          id: l.id,
          label: l.en,
          ...(l.icon ? { icon: l.icon } : {}),
          ...(l.animal ? { animal: l.animal } : {}),
        })),
        order: links.map((l) => l.id),
        ends: ["Start", "Dinner time!"],
        says: Object.fromEntries(links.map((l) => [l.id, l.eats])),
        explain: `${eater.eats} Every link needs the one before it.`,
        whyNot: Object.fromEntries(
          links.map((l) => [
            l.id,
            `${l.en} ${l.id === eater.id ? "goes at the end" : "goes in another spot"}. What does the next one eat?`,
          ]),
        ),
        meets: [c.id],
      };
    });

const dive: Build = (_pool, level, rand) => {
  // Whales and reef animals together: the fun is in how different their depths are.
  const all = ANIMALS.filter((a) => a.depth);
  const deep = all.filter((a) => a.depth!.zone !== "sunlight");
  const set = mix(
    [
      ...deep,
      ...mix(
        all.filter((a) => a.depth!.zone === "sunlight"),
        rand,
      ).slice(0, level === "prek" ? 1 : 2),
    ],
    rand,
  );
  return set.map((a): Round => {
    const z = ZONES.find((x) => x.id === a.depth!.zone)!;
    const zones =
      level === "k1"
        ? ZONES
        : ZONES.filter(
            (x) => x.id === "sunlight" || x.id === (z.id === "sunlight" ? "midnight" : z.id),
          );
    return {
      kind: "place",
      board: "depth",
      item: pic(a),
      ask:
        level === "prek"
          ? `Does ${the(a)} stay near the top, or dive down deep?`
          : `How deep does ${the(a)} usually go?`,
      targets: zones.map((x) => ({
        id: x.id,
        label: x.en,
        icon: x.icon,
        ...(level === "k1" ? { note: x.depth } : {}),
      })),
      answer: z.id,
      hint: a.depth!.text,
      explain: `${a.depth!.text} It is ${z.say} there.`,
      whyNot: Object.fromEntries(
        zones.map((x) => [
          x.id,
          `Down there it is ${x.say}. Here's a clue: ${a.depth!.text}`.replace(
            "Down there",
            x.id === "sunlight" ? "Up there" : "Down there",
          ),
        ]),
      ),
      meets: [a.id],
    };
  });
};

const journey: Build = (pool, level, rand) =>
  mix(
    JOURNEYS.filter((j) => pool.some((a) => a.id === j.animal)),
    rand,
  ).flatMap((j): Round[] => {
    const trip: Round = {
      kind: "journey",
      journey: j,
      ask: `Help ${the(animalById(j.animal))} swim from ${j.en.replace(" to ", " to ")}.`,
      explain: `What a long swim! ${j.stops[j.stops.length - 1]!.say}`,
      whyNot: {},
      meets: [j.animal],
    };
    const opts = level === "prek" ? j.think.options.slice(0, 2) : j.think.options;
    return [
      trip,
      {
        kind: "choice",
        style: "talk",
        about: j.animal,
        ask: j.think.ask,
        clues: [{ icon: "💭", title: "Remember", text: j.stops[j.stops.length - 1]!.say }],
        open: 0,
        options: mix(opts, rand),
        answer: j.think.answer,
        explain: j.think.explain,
        whyNot: Object.fromEntries(
          j.think.options.map((o) => [o.id, "Hmm, think about where the whale stopped swimming."]),
        ),
        meets: [j.animal],
      },
    ];
  });

const protect: Build = (_pool, level, rand) => {
  const deck = level === "prek" ? LITTER : ACTIONS;
  const cards = mix(
    [
      ...mix(
        deck.filter((c) => c.good),
        rand,
      ).slice(0, 2),
      ...mix(
        deck.filter((c) => !c.good),
        rand,
      ).slice(0, 3),
    ],
    rand,
  );
  const targets: Option[] =
    level === "prek"
      ? [
          { id: "yes", label: "Stays in the sea", icon: "🌊" },
          { id: "no", label: "Clean it up", icon: "🗑️" },
        ]
      : [
          { id: "yes", label: "Helps the ocean", icon: "💙" },
          { id: "no", label: "Doesn't help", icon: "✋" },
        ];
  return cards.map((c): Round => ({
    kind: "place",
    board: "cards",
    ask:
      level === "prek"
        ? `${c.en}. Does it belong in the sea?`
        : `${c.en}. Does that help the ocean?`,
    item: { id: c.id, label: c.en, icon: c.icon },
    targets,
    answer: c.good ? "yes" : "no",
    hint: c.why,
    explain: c.why,
    whyNot: { yes: c.why, no: c.why },
    meets: [],
  }));
};

export type Game = {
  id: GameId;
  en: string;
  ar: string;
  icon: string;
  area: "mysteries" | "missions";
  build: Build;
  /** Which crews have enough content for this game. */
  crews: Crew[];
};
/** The game list. Titles, order and where each one lives. */
export const GAMES: Game[] = [
  {
    id: "who",
    en: "Who Am I?",
    ar: "من أنا؟",
    icon: "❓",
    area: "mysteries",
    build: who,
    crews: ["whales", "reef"],
  },
  {
    id: "detective",
    en: "Ocean Detective",
    ar: "محقق البحار",
    icon: "🕵️",
    area: "mysteries",
    build: detective,
    crews: ["whales", "reef"],
  },
  {
    id: "where",
    en: "Where Do I Live?",
    ar: "أين أعيش؟",
    icon: "🏠",
    area: "missions",
    build: where,
    crews: ["whales", "reef"],
  },
  {
    id: "size",
    en: "Giant or Tiny?",
    ar: "عملاق أم صغير؟",
    icon: "📏",
    area: "missions",
    build: size,
    crews: ["whales", "reef"],
  },
  {
    id: "journey",
    en: "Follow My Journey",
    ar: "اتبع رحلتي",
    icon: "🗺️",
    area: "missions",
    build: journey,
    crews: ["whales"],
  },
  {
    id: "dinner",
    en: "What's for Dinner?",
    ar: "ماذا على العشاء؟",
    icon: "🍽️",
    area: "missions",
    build: dinner,
    crews: ["whales", "reef"],
  },
  {
    id: "power",
    en: "What's My Superpower?",
    ar: "ما قوتي الخارقة؟",
    icon: "💪",
    area: "missions",
    build: power,
    crews: ["whales", "reef"],
  },
  {
    id: "dive",
    en: "Deep Dive",
    ar: "الغوص العميق",
    icon: "🤿",
    area: "missions",
    build: dive,
    crews: ["whales", "reef"],
  },
  {
    id: "protect",
    en: "Protect the Ocean",
    ar: "احموا المحيط",
    icon: "💙",
    area: "missions",
    build: protect,
    crews: ["whales", "reef"],
  },
];
export const gameById = (id: GameId) => GAMES.find((g) => g.id === id)!;
export const buildGame = (
  id: GameId,
  crew: Crew,
  level: Level,
  rand: Rand = Math.random,
): Round[] =>
  gameById(id).build(
    ANIMALS.filter((a) => a.crew === crew),
    level,
    rand,
  );
/** Games an animal can turn up in, for its encyclopedia page. */
export const gamesFor = (a: Animal): GameId[] =>
  GAMES.filter((g) =>
    g.id === "protect"
      ? false
      : g.id === "dive"
        ? Boolean(a.depth)
        : g.id === "journey"
          ? JOURNEYS.some((j) => j.animal === a.id)
          : g.id === "size"
            ? compareSize(a) !== null
            : g.id === "where"
              ? wrongHabitats(a).length > 0
              : true,
  ).map((g) => g.id);
