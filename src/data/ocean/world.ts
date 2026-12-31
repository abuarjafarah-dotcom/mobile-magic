// Places, depths, journeys, food chains and sea care for Ocean Explorers. Data only.
import type { Crew, HabitatId, Level, RegionId, Source, ZoneId } from "./types";

export type Spot = { x: number; y: number; w: number }; // % of the picture, centre-based
/** `art` names a moving picture in art.ts, for a secret that swims. */
export type Secret = Spot & {
  art?: string;
  id: string;
  h: number;
  en: string;
  icon: string;
  say: string;
};
export type Scene = {
  /** File name in src/assets/ocean-explorers/habitats */
  art: string;
  label?: string;
  animals: (Spot & { id: string; flip?: boolean; calm?: boolean })[];
  secrets: Secret[];
};
export type Habitat = {
  id: HabitatId;
  en: string;
  ar: string;
  icon: string;
  water: string;
  say: string;
  scenes: Scene[];
  /** Finds that open the next habitat. */
  need: Record<Level, number>;
};

/** In the order they open. */
export const HABITATS: Habitat[] = [
  {
    id: "coral-reef",
    en: "Coral Reef",
    ar: "الشعاب المرجانية",
    icon: "🪸",
    water: "Warm, shallow, salty water",
    say: "Welcome to the coral reef! Tap the animals to meet them.",
    need: { prek: 4, k1: 6 },
    scenes: [
      {
        art: "coral-reef",
        animals: [
          { id: "sea-turtle", x: 60, y: 28, w: 19 },
          { id: "clownfish", x: 68, y: 66, w: 9, flip: true },
          { id: "octopus", x: 39, y: 74, w: 14, calm: true },
          { id: "seahorse", x: 30, y: 46, w: 6, calm: true },
          { id: "jellyfish", x: 43, y: 24, w: 10, calm: true },
          { id: "stingray", x: 52, y: 88, w: 15 },
          { id: "moray-eel", x: 86, y: 52, w: 14, flip: true, calm: true },
          { id: "sea-star", x: 29, y: 90, w: 8, calm: true },
          { id: "crab", x: 80, y: 85, w: 9, calm: true },
        ],
        secrets: [
          {
            id: "coral",
            x: 16.5,
            y: 63,
            w: 11,
            h: 21,
            en: "Coral",
            icon: "🪸",
            say: "Coral looks like a plant, but it is made of tiny animals!",
          },
          {
            id: "anemone",
            x: 78,
            y: 82,
            w: 10,
            h: 17,
            en: "Sea anemone",
            icon: "🌺",
            say: "This is a sea anemone. It stings, but clownfish can live inside it.",
          },
        ],
      },
    ],
  },
  {
    id: "deep-ocean",
    en: "Deep Ocean",
    ar: "أعماق المحيط",
    icon: "🌌",
    water: "Dark, cold, salty water",
    say: "It's dark down here! Look for things that glow.",
    need: { prek: 3, k1: 4 },
    scenes: [
      {
        art: "deep-ocean",
        animals: [{ id: "sperm-whale", x: 38, y: 27, w: 34 }],
        secrets: [
          {
            id: "squid",
            art: "squid",
            x: 64,
            y: 43,
            w: 13,
            h: 33,
            en: "Squid",
            icon: "🦑",
            say: "A squid! It squirts ink to get away. Sperm whales dive down here to eat squid.",
          },
          {
            id: "vent",
            x: 31,
            y: 72,
            w: 12,
            h: 30,
            en: "Hot vent",
            icon: "🌋",
            say: "Hot water comes up out of the sea floor here.",
          },
          {
            id: "tube-worms",
            x: 72.5,
            y: 65,
            w: 9,
            h: 20,
            en: "Tube worms",
            icon: "🪱",
            say: "Giant tube worms live near hot vents. They have no mouth! Tiny helpers inside them make their food.",
          },
          {
            id: "glow",
            x: 13,
            y: 45,
            w: 8,
            h: 19,
            en: "Glowing jelly",
            icon: "✨",
            say: "Many deep-sea animals make their own light.",
          },
        ],
      },
    ],
  },
  {
    id: "arctic",
    en: "Arctic Ocean",
    ar: "المحيط المتجمد الشمالي",
    icon: "🧊",
    water: "Icy, salty water",
    say: "Brrr! Welcome to the Arctic. Who lives under the ice?",
    need: { prek: 3, k1: 4 },
    scenes: [
      {
        art: "arctic",
        animals: [{ id: "narwhal", x: 60, y: 60, w: 27, flip: true }],
        secrets: [
          {
            id: "beluga",
            art: "beluga",
            x: 40.5,
            y: 47.5,
            w: 22,
            h: 13,
            en: "Belugas",
            icon: "🐋",
            say: "Beluga whales! Babies are gray, and they turn white as they grow up. They chirp and whistle like birds.",
          },
          {
            id: "cod",
            x: 88,
            y: 38,
            w: 19,
            h: 17,
            en: "Arctic fish",
            icon: "🐟",
            say: "Little Arctic fish. Narwhals love to eat Arctic cod.",
          },
          {
            id: "ice",
            x: 10,
            y: 13,
            w: 20,
            h: 10,
            en: "Sea ice",
            icon: "🧊",
            say: "This ice floats on top of the sea. Animals swim right under it.",
          },
        ],
      },
    ],
  },
  {
    id: "rivers",
    en: "Rivers & Estuaries",
    ar: "الأنهار ومصباتها",
    icon: "🏞️",
    water: "Fresh river water, and mixed water where rivers meet the sea",
    say: "This is a river. River water is fresh, not salty!",
    need: { prek: 3, k1: 4 },
    scenes: [
      {
        art: "river",
        label: "River · fresh water",
        animals: [{ id: "river-dolphin", x: 55, y: 43, w: 26, flip: true }],
        secrets: [
          {
            id: "flooded-trees",
            x: 13,
            y: 42,
            w: 16,
            h: 34,
            en: "Flooded trees",
            icon: "🌳",
            say: "When it rains a lot, the river floods the forest. Dolphins swim between the trees!",
          },
          {
            id: "river-ray",
            x: 84,
            y: 87,
            w: 12,
            h: 13,
            en: "River stingray",
            icon: "🟤",
            say: "Most stingrays live in the sea, but this kind lives in the river.",
          },
        ],
      },
      {
        art: "estuary",
        label: "Estuary · river meets sea",
        animals: [{ id: "finless-porpoise", x: 48, y: 36, w: 32 }],
        secrets: [
          {
            id: "estuary",
            x: 22,
            y: 62,
            w: 30,
            h: 40,
            en: "Estuary",
            icon: "🌾",
            say: "An estuary is where a river meets the sea. Fresh water and salty water mix together.",
          },
        ],
      },
    ],
  },
  {
    id: "open-ocean",
    en: "Open Ocean",
    ar: "المحيط المفتوح",
    icon: "🌊",
    water: "Wide, deep, salty water",
    say: "Wow, the open ocean! Here come the giants.",
    need: { prek: 3, k1: 4 },
    scenes: [
      {
        art: "open-ocean",
        animals: [
          { id: "blue-whale", x: 37, y: 62, w: 48 },
          { id: "humpback", x: 74, y: 39, w: 30, flip: true },
          { id: "orca", x: 24, y: 34, w: 17 },
          { id: "common-dolphin", x: 73, y: 84, w: 12 },
        ],
        secrets: [
          {
            id: "surface",
            x: 50,
            y: 9,
            w: 26,
            h: 15,
            en: "The surface",
            icon: "💨",
            say: "Whales and dolphins breathe air, so they swim up here to take a breath.",
          },
        ],
      },
    ],
  },
];
export const habitatById = (id: HabitatId) => HABITATS.find((h) => h.id === id)!;
export const habitatFinds = (h: Habitat) =>
  h.scenes.flatMap((s) => [...s.animals.map((a) => a.id), ...s.secrets.map((x) => x.id)]);

export type Region = { id: RegionId; en: string; lat: number; lon: number };
export const REGIONS: Region[] = [
  { id: "arctic", en: "Arctic Ocean", lat: 76, lon: 4 },
  { id: "north-atlantic", en: "North Atlantic Ocean", lat: 38, lon: -42 },
  { id: "south-atlantic", en: "South Atlantic Ocean", lat: -28, lon: -14 },
  { id: "north-pacific", en: "North Pacific Ocean", lat: 34, lon: -158 },
  { id: "south-pacific", en: "South Pacific Ocean", lat: -28, lon: -125 },
  { id: "indian", en: "Indian Ocean", lat: -20, lon: 78 },
  { id: "southern", en: "Southern Ocean", lat: -62, lon: 25 },
  { id: "asia-coasts", en: "Coasts of Asia", lat: 8, lon: 105 },
  { id: "amazon", en: "Amazon River", lat: -4, lon: -62 },
];

/** Depth limits are the usual ocean zones: 200 m and 1,000 m. */
export const ZONES: {
  id: ZoneId;
  en: string;
  ar: string;
  depth: string;
  icon: string;
  say: string;
  color: string;
}[] = [
  {
    id: "sunlight",
    en: "Sunlight zone",
    ar: "منطقة ضوء الشمس",
    depth: "0–650 ft",
    icon: "☀️",
    say: "bright and sunny",
    color: "#6EC6E6",
  },
  {
    id: "twilight",
    en: "Twilight zone",
    ar: "منطقة الشفق",
    depth: "650–3,300 ft",
    icon: "🌘",
    say: "dim, with only a little light",
    color: "#2F6EA3",
  },
  {
    id: "midnight",
    en: "Midnight zone",
    ar: "منطقة منتصف الليل",
    depth: "below 3,300 ft",
    icon: "🌑",
    say: "dark all the time",
    color: "#132B4F",
  },
];

export type Journey = {
  id: string;
  animal: string;
  en: string;
  /** Map window: x, y, width, height on the 1000×520 world map. */
  view: [number, number, number, number];
  stops: { lat: number; lon: number; en: string; icon: string; say: string }[];
  /** Shown to grown-ups and older children: how sure scientists are about the path. */
  note: string;
  think: {
    ask: string;
    options: { id: string; label: string; icon: string }[];
    answer: string;
    explain: string;
  };
  sources: Source[];
};
/** Only journeys a source describes. The line joins the places; it is not a tracked path. */
export const JOURNEYS: Journey[] = [
  {
    id: "humpback-hawaii",
    animal: "humpback",
    en: "Alaska to Hawaii",
    view: [55, 60, 250, 190],
    stops: [
      {
        lat: 57,
        lon: -139,
        en: "Alaska",
        icon: "❄️",
        say: "In summer the humpback eats and eats in cold Alaska.",
      },
      {
        lat: 44,
        lon: -145,
        en: "Open ocean",
        icon: "🌊",
        say: "Then it swims south, across the wide ocean.",
      },
      {
        lat: 32,
        lon: -151,
        en: "Almost there",
        icon: "🌤️",
        say: "The water gets warmer. Keep going!",
      },
      {
        lat: 20.5,
        lon: -156.5,
        en: "Hawaii",
        icon: "🌴",
        say: "It made it to warm Hawaii! That's about 3,000 miles.",
      },
    ],
    note: "NOAA: about 3,000 miles, in as few as 28 days. The line is a simple sketch, not a tracked path.",
    think: {
      ask: "Why does the humpback swim to warm Hawaii?",
      options: [
        { id: "baby", label: "To have its baby", icon: "🍼" },
        { id: "ice", label: "To play on the ice", icon: "🧊" },
        { id: "river", label: "To live in a river", icon: "🏞️" },
      ],
      answer: "baby",
      explain: "Humpbacks eat in cold water and have their babies in warm water.",
    },
    sources: [
      { label: "NOAA Fisheries", url: "https://www.fisheries.noaa.gov/species/humpback-whale" },
    ],
  },
  {
    id: "blue-whale-pacific",
    animal: "blue-whale",
    en: "California to Costa Rica",
    view: [140, 120, 230, 175],
    stops: [
      {
        lat: 35,
        lon: -123,
        en: "California",
        icon: "🦐",
        say: "In summer the blue whale eats krill near California.",
      },
      { lat: 25, lon: -115, en: "Mexico", icon: "🌊", say: "Then it swims south, past Mexico." },
      {
        lat: 15,
        lon: -103,
        en: "Keep going",
        icon: "🌤️",
        say: "The water gets warmer and warmer.",
      },
      {
        lat: 9,
        lon: -91,
        en: "Near Costa Rica",
        icon: "🌴",
        say: "Winter near Costa Rica! Blue whales can eat and have babies here.",
      },
    ],
    note: "Sources name the summer and winter places. The exact paths are not well known, so the line is a simple sketch.",
    think: {
      ask: "What changes as the whale swims south?",
      options: [
        { id: "warm", label: "The water gets warmer", icon: "☀️" },
        { id: "ice", label: "There is more ice", icon: "🧊" },
        { id: "fresh", label: "The sea turns into a river", icon: "🏞️" },
      ],
      answer: "warm",
      explain: "Costa Rica is closer to the middle of the Earth, where the Sun keeps the sea warm.",
    },
    sources: [
      { label: "NOAA Fisheries", url: "https://www.fisheries.noaa.gov/species/blue-whale" },
      { label: "Wikipedia", url: "https://en.wikipedia.org/wiki/Blue_whale" },
    ],
  },
];

/** `eats` is said when the link snaps in. `extra` steps are only for the older level. */
export type Link = {
  id: string;
  en: string;
  icon?: string;
  animal?: string;
  eats: string;
  extra?: boolean;
};
export type Chain = { id: string; crew: Crew; links: Link[] };
const PLANTS: Link = {
  id: "sea-plants",
  en: "Tiny sea plants",
  icon: "🟢",
  eats: "Tiny sea plants make food from sunlight.",
};
const KRILL: Link = {
  id: "krill",
  en: "Krill",
  icon: "🦐",
  eats: "Krill eat the tiny sea plants.",
};
const DRIFTERS: Link = {
  id: "drifters",
  en: "Tiny drifting animals",
  icon: "🫧",
  eats: "Tiny drifting animals eat the sea plants.",
};
const SMALL: Link = {
  id: "small-fish",
  en: "Small fish",
  icon: "🐟",
  eats: "Small fish eat the tiny drifting animals.",
};
const last = (animal: string, en: string, eats: string): Link => ({ id: animal, animal, en, eats });
export const CHAINS: Chain[] = [
  {
    id: "blue-whale",
    crew: "whales",
    links: [
      PLANTS,
      KRILL,
      last("blue-whale", "Blue whale", "The giant blue whale eats the tiny krill!"),
    ],
  },
  {
    id: "humpback",
    crew: "whales",
    links: [
      PLANTS,
      { ...DRIFTERS, extra: true },
      { ...SMALL, eats: "Small fish find their food in the sea." },
      last("humpback", "Humpback whale", "The humpback traps the fish with bubbles!"),
    ],
  },
  {
    id: "sperm-whale",
    crew: "whales",
    links: [
      { ...DRIFTERS, eats: "Tiny drifting animals float in the sea.", extra: true },
      { ...SMALL, eats: "Small fish find tiny food." },
      { id: "squid", en: "Squid", animal: "squid", eats: "Squid catch small fish." },
      last("sperm-whale", "Sperm whale", "The sperm whale dives deep to eat the squid!"),
    ],
  },
  {
    id: "orca",
    crew: "whales",
    links: [
      { ...DRIFTERS, eats: "Tiny drifting animals float in the sea.", extra: true },
      { ...SMALL, eats: "Small fish find tiny food." },
      { id: "salmon", en: "Salmon", icon: "🐠", eats: "Salmon eat small fish." },
      last("orca", "Orca", "Some orcas eat mostly salmon!"),
    ],
  },
  {
    id: "narwhal",
    crew: "whales",
    links: [
      { ...PLANTS, extra: true },
      DRIFTERS,
      {
        id: "arctic-cod",
        en: "Arctic cod",
        icon: "🐟",
        eats: "Arctic cod eat the tiny drifting animals.",
      },
      last("narwhal", "Narwhal", "The narwhal eats the Arctic cod!"),
    ],
  },
  {
    id: "common-dolphin",
    crew: "whales",
    links: [
      { ...PLANTS, extra: true },
      DRIFTERS,
      SMALL,
      last("common-dolphin", "Common dolphin", "The dolphin eats the small fish!"),
    ],
  },
  {
    id: "river-dolphin",
    crew: "whales",
    links: [
      {
        id: "river-plants",
        en: "River plants",
        icon: "🌿",
        eats: "River plants grow in fresh water.",
      },
      { id: "river-fish", en: "River fish", icon: "🐟", eats: "Some river fish eat plants." },
      last("river-dolphin", "Amazon river dolphin", "The river dolphin eats the river fish!"),
    ],
  },
  {
    id: "finless-porpoise",
    crew: "whales",
    links: [
      PLANTS,
      { id: "shrimp", en: "Shrimp", icon: "🦐", eats: "Shrimp eat tiny bits of plants." },
      last("finless-porpoise", "Finless porpoise", "The porpoise eats the shrimp!"),
    ],
  },
  {
    id: "stingray",
    crew: "reef",
    links: [
      PLANTS,
      { id: "clam", en: "Clam", icon: "🐚", eats: "Clams filter tiny plants from the water." },
      last("stingray", "Stingray", "The stingray eats the clam!"),
    ],
  },
  {
    id: "sea-star",
    crew: "reef",
    links: [
      PLANTS,
      {
        id: "mussel",
        en: "Mussel",
        icon: "🐚",
        eats: "Mussels filter tiny plants from the water.",
      },
      last("sea-star", "Sea star", "The sea star pulls the mussel open!"),
    ],
  },
  {
    id: "octopus",
    crew: "reef",
    links: [
      { ...PLANTS, extra: true },
      { id: "clam", en: "Clam", icon: "🐚", eats: "Clams filter tiny food from the water." },
      { id: "crab", en: "Crab", icon: "🦀", eats: "Crabs crack open clams." },
      last("octopus", "Octopus", "The octopus eats the crab!"),
    ],
  },
  {
    id: "crab",
    crew: "reef",
    links: [
      PLANTS,
      { id: "clam", en: "Clam", icon: "🐚", eats: "Clams filter tiny plants from the water." },
      last("crab", "Crab", "The crab cracks open the clam!"),
    ],
  },
  {
    id: "sea-turtle",
    crew: "reef",
    links: [
      { id: "sun", en: "Sunlight", icon: "☀️", eats: "Sunlight helps plants grow." },
      { id: "seagrass", en: "Seagrass", icon: "🌿", eats: "Seagrass uses the sunlight to grow." },
      last("sea-turtle", "Green sea turtle", "The turtle munches the seagrass!"),
    ],
  },
  {
    id: "seahorse",
    crew: "reef",
    links: [
      PLANTS,
      { id: "tiny-shrimp", en: "Tiny shrimp", icon: "🦐", eats: "Tiny shrimp eat the sea plants." },
      last("seahorse", "Seahorse", "The seahorse sucks up the tiny shrimp!"),
    ],
  },
  {
    id: "jellyfish",
    crew: "reef",
    links: [
      PLANTS,
      DRIFTERS,
      last("jellyfish", "Jellyfish", "The jellyfish catches the tiny animals!"),
    ],
  },
  {
    id: "clownfish",
    crew: "reef",
    links: [
      PLANTS,
      DRIFTERS,
      last("clownfish", "Clownfish", "The clownfish eats the tiny animals!"),
    ],
  },
  {
    id: "moray-eel",
    crew: "reef",
    links: [
      { ...PLANTS, extra: true },
      DRIFTERS,
      SMALL,
      last("moray-eel", "Moray eel", "The moray eel catches the fish!"),
    ],
  },
];

/** Sea care. "litter": does it belong in the sea? "action": does it help? */
export type CareCard = { id: string; en: string; icon: string; good: boolean; why: string };
export const LITTER: CareCard[] = [
  {
    id: "bottle",
    en: "Plastic bottle",
    icon: "🧴",
    good: false,
    why: "Plastic can hurt sea animals. Let's take it out!",
  },
  {
    id: "bag",
    en: "Plastic bag",
    icon: "🛍️",
    good: false,
    why: "An animal could eat a bag by mistake. Out it goes!",
  },
  {
    id: "balloon",
    en: "Balloon",
    icon: "🎈",
    good: false,
    why: "Balloons can blow into the sea and hurt turtles.",
  },
  {
    id: "can",
    en: "Old can",
    icon: "🥫",
    good: false,
    why: "Cans go in the recycling, not in the sea.",
  },
  { id: "fish", en: "Fish", icon: "🐠", good: true, why: "The sea is the fish's home!" },
  {
    id: "shell",
    en: "Shell",
    icon: "🐚",
    good: true,
    why: "Shells are homes for small sea animals.",
  },
  {
    id: "seaweed",
    en: "Seaweed",
    icon: "🌿",
    good: true,
    why: "Seaweed gives animals food and places to hide.",
  },
  {
    id: "coral",
    en: "Coral",
    icon: "🪸",
    good: true,
    why: "Coral is alive, and many animals live in it.",
  },
];
export const ACTIONS: CareCard[] = [
  {
    id: "slow",
    en: "Boats go slowly near whales",
    icon: "🚤",
    good: true,
    why: "Slow boats give whales time to swim away safely.",
  },
  {
    id: "far",
    en: "Watch whales from far away",
    icon: "🔭",
    good: true,
    why: "Boats should stay at least 100 yards from humpbacks.",
  },
  {
    id: "dark",
    en: "Keep turtle beaches dark at night",
    icon: "🌙",
    good: true,
    why: "Turtles need a dark beach to nest.",
  },
  {
    id: "tidy",
    en: "Pick up our trash at the beach",
    icon: "🧹",
    good: true,
    why: "Then it can't wash into the sea.",
  },
  {
    id: "release",
    en: "Let balloons fly away",
    icon: "🎈",
    good: false,
    why: "They can land in the sea, and animals may eat them.",
  },
  {
    id: "nets",
    en: "Leave old fishing nets in the water",
    icon: "🥅",
    good: false,
    why: "Whales and turtles can get tangled in old nets.",
  },
  {
    id: "chase",
    en: "Chase a dolphin in a boat",
    icon: "💨",
    good: false,
    why: "Chasing scares animals. We give them space.",
  },
  {
    id: "touch",
    en: "Pick up a sick seal ourselves",
    icon: "🤲",
    good: false,
    why: "Stay back and call a helper who knows what to do.",
  },
];
