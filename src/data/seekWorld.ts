import kitchenBg from "@/assets/seek/seek-kitchen.jpg.asset.json";
import homeBg from "@/assets/seek/seek-home.jpg.asset.json";
import gardenBg from "@/assets/seek/seek-garden.jpg.asset.json";
import marketBg from "@/assets/seek/seek-market.jpg.asset.json";
import schoolBg from "@/assets/seek/seek-school.jpg.asset.json";
import voice from "@/assets/seek/seek-voice.mp3.asset.json";
import { KITCHEN_VOICE } from "@/data/kitchenVoice";
import oceanBg from "@/assets/seek-ocean/ocean-reef.webp";
import octopusSwim from "@/assets/seek-ocean/octopus-swim-sheet.webp";
import octopusCamo from "@/assets/seek-ocean/octopus-camo.webp";
import squidSwim from "@/assets/seek-ocean/squid-swim-sheet.webp";
import squidSquirt from "@/assets/seek-ocean/squid-squirt-sheet.webp";
import inkCloud from "@/assets/seek-ocean/ink-cloud.webp";
import crabImg from "@/assets/seek-ocean/crab.webp";
import turtleImg from "@/assets/seek-ocean/turtle.webp";
import starfishImg from "@/assets/seek-ocean/starfish.webp";
import fishSwim from "@/assets/seek-ocean/fish-swim-sheet.webp";

/** One master recording used as an audio sprite: [start, end] seconds. */
export const SEEK_SPRITE_URL = voice.url;
export const SEEK_SPRITE: Record<string, [number, number]> = {
  intro: [0, 1.7], ready: [1.94, 2.6], "yalla-dawwer": [2.88, 3.93], "dawwer-mneeh": [4.14, 5.05],
  wenha: [5.28, 5.85], shater: [6.08, 6.92], mumtaz: [7.06, 7.99], la2ataha: [8.16, 8.84], bravo: [9.0, 10.07],
  "q-apple": [10.33, 11.27], "q-tomato": [11.5, 12.41], "q-cucumber": [12.63, 13.51], "q-eggplant": [13.7, 14.73],
  "q-onion": [14.95, 15.8], "q-garlic": [16.0, 16.79], "q-lemon": [17.03, 17.94], "q-olives": [18.16, 19.06],
  "q-bread": [19.3, 20.15], "q-egg": [20.34, 21.11], "q-spoon": [21.32, 22.17], "q-fork": [22.39, 23.23],
  "q-knife": [23.43, 24.36], "q-cup": [24.58, 25.27], "q-plate": [25.61, 26.39], "q-pot": [26.6, 27.45],
  mashallah: [45.92, 48.15], "another": [48.35, 49.84], "next-round": [50.12, 51.6], "again": [51.84, 53.2],
};

export type Box = { x: number; y: number; w: number; h: number }; // % of the image, centre-based
/**
 * A living creature drawn over the background (% of the scene, centre-based).
 * `src` is one image, or a row of `frames` equal cells that the engine steps through.
 * `aspect` is the width/height of one cell. `squirt` plays once when the object is found;
 * `ink` is a burst image shown where the find happened.
 */
export type Sea = {
  src: string; frames: number; aspect: number; x: number; y: number; w: number;
  anim: "swim" | "float" | "still"; squirt?: string; ink?: string;
  /** Width ÷ height of one squirt frame: wider than the body, to leave room for the ink. */
  squirtAspect?: number;
  /** Calm wander around (x, y): ax/ay are the drift in % of the scene, period is seconds per lap. */
  move?: { ax: number; ay: number; period: number; phase: number } | undefined;
};
export type SeekObject = {
  id: string; ar: string; en: string; boxes: Box[];
  /** sprite key for "وين ...؟"; or a recorded clip URL for the name only */
  ask?: string | undefined; nameClip?: string | undefined;
  colors: string[]; tags: string[]; difficulty: 1 | 2 | 3;
  sea?: Sea;
  /** A short narrated fact said after the name is found (Arabic). */
  fact?: string;
  enFact?: string | undefined;
  /** A first-person clue for the "Who am I?" guessing game. */
  enRiddle?: string | undefined;
};
export type SeekMode = "find" | "listen" | "describe" | "color";
export type Clue = { id: string; ar: string; en: string; match: (o: SeekObject) => boolean };
export type SeekScene = {
  id: string; ar: string; en: string; icon: string; bg: string; ratio: number; objects: SeekObject[]; ready: boolean;
  /** "arrows": a steering pad moves a marker over the scene, for children who find taps hard. */
  controls?: "arrows" | undefined;
  /** Family guides shown in the corners; the one whose turn it is says the fact. */
  guides?: ("hamad" | "talal" | "yousef")[] | undefined;
  /** Own progress key, so this world never touches the other scenes' progress. */
  saveKey?: string | undefined;
  /** "en": speak and label this scene in English. Unset means Arabic. */
  lang?: "en" | undefined;
  /** The picture never zooms or moves, so repeated taps stay taps. */
  locked?: boolean | undefined;
};

const o = (id: string, ar: string, en: string, boxes: Box[], colors: string[], tags: string[], difficulty: 1 | 2 | 3, extra: Partial<SeekObject> = {}): SeekObject =>
  ({ id, ar, en, boxes, colors, tags, difficulty, ask: `q-${id}`, ...extra });

export const KITCHEN_OBJECTS: SeekObject[] = [
  o("tomato", "بَنْدُورَة", "Tomato", [{ x: 46.5, y: 64, w: 8, h: 12 }], ["red"], ["veg"], 1),
  o("cucumber", "خِيَار", "Cucumber", [{ x: 54.5, y: 71, w: 13, h: 11 }], ["green"], ["veg"], 1),
  o("eggplant", "بَاذِنْجَان", "Eggplant", [{ x: 60, y: 65, w: 15, h: 9 }], ["purple"], ["veg"], 1),
  o("onion", "بَصَل", "Onion", [{ x: 61.6, y: 73.5, w: 6, h: 11 }], ["purple"], ["veg"], 2),
  o("garlic", "ثُوم", "Garlic", [{ x: 65.3, y: 72, w: 5, h: 9 }], ["white"], ["veg"], 2),
  o("lemon", "لَيْمُون", "Lemon", [{ x: 68.2, y: 70.3, w: 6, h: 9 }], ["yellow"], ["fruit"], 1),
  o("olives", "زَيْتُون", "Olives", [{ x: 82, y: 80, w: 21, h: 15 }], ["green", "black"], ["food"], 1),
  o("apple", "تُفَّاحَة", "Apple", [{ x: 56.5, y: 46.5, w: 5, h: 8 }, { x: 68, y: 86, w: 7, h: 12 }, { x: 4, y: 22.5, w: 5, h: 7 }], ["red"], ["fruit"], 1),
  o("bread", "خُبْز", "Bread", [{ x: 91.5, y: 56, w: 12, h: 11 }], ["brown"], ["food"], 1),
  o("egg", "بَيْضَة", "Egg", [{ x: 58.8, y: 48.8, w: 4, h: 6 }, { x: 80, y: 91.5, w: 7, h: 8 }], ["white"], ["food"], 2),
  o("spoon", "مِلْعَقَة", "Spoon", [{ x: 98, y: 33, w: 3.5, h: 18 }, { x: 83, y: 41, w: 8, h: 10 }], ["silver"], ["tool", "eat"], 3),
  o("fork", "شَوْكَة", "Fork", [{ x: 95, y: 33, w: 3.5, h: 18 }], ["silver"], ["tool", "eat"], 3),
  o("knife", "سِكِّينَة", "Knife", [{ x: 92.6, y: 33, w: 3.5, h: 20 }], ["silver"], ["tool"], 3),
  o("cup", "كُوب", "Cup", [{ x: 16.7, y: 62, w: 6.5, h: 8 }], ["white"], ["drink"], 2),
  o("plate", "صَحْن", "Plate", [{ x: 18.5, y: 68.5, w: 11, h: 7 }], ["white"], ["eat"], 2),
  o("pot", "طَنْجَرَة", "Cooking pot", [{ x: 77, y: 47.5, w: 16, h: 13 }], ["orange"], ["cook"], 1),
  o("salt", "مِلْح", "Salt", [{ x: 48.3, y: 38.5, w: 4.5, h: 9 }], ["white"], ["food"], 3, { ask: undefined, nameClip: KITCHEN_VOICE["salt"] }),
  o("oil", "زَيْت", "Oil", [{ x: 65.4, y: 41, w: 7, h: 16 }], ["silver"], ["cook"], 2, { ask: undefined }),
  o("rice", "أَرُزّ", "Rice", [{ x: 54.9, y: 41, w: 9, h: 9 }, { x: 63, y: 23, w: 4, h: 9 }], ["white"], ["food"], 2, { ask: undefined, nameClip: KITCHEN_VOICE["rice"] }),
  o("chicken", "دَجَاج", "Chicken", [{ x: 20.5, y: 90, w: 14, h: 13 }], ["pink"], ["food"], 1, { ask: undefined, nameClip: KITCHEN_VOICE["chicken"] }),
];

/** New scenes speak names with the built-in Arabic voice: no ask sprite, no nameClip. */
const n = (id: string, ar: string, en: string, boxes: Box[], colors: string[], tags: string[], difficulty: 1 | 2 | 3): SeekObject =>
  ({ id, ar, en, boxes, colors, tags, difficulty, ask: undefined, nameClip: undefined });
const B = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export const HOME_OBJECTS: SeekObject[] = [
  n("clock", "سَاعَة", "Clock", [B(67.5, 7.5, 6, 10)], ["brown"], ["tool"], 2),
  n("teddy", "دَبْدُوب", "Teddy bear", [B(67.5, 36, 9, 17)], ["brown"], ["toy"], 1),
  n("door", "بَاب", "Door", [B(87.5, 38, 11, 50)], ["white"], ["home"], 1),
  n("plant", "نَبْتَة", "Plant", [B(97, 44, 7, 22), B(15.5, 41, 6, 9)], ["green"], ["home"], 2),
  n("shoes", "حِذَاء", "Shoes", [B(87, 70, 8, 6), B(94.5, 72, 5, 5)], ["blue", "brown"], ["wear"], 2),
  n("spoon", "مِلْعَقَة", "Spoon", [B(77, 76.5, 5, 4)], ["silver"], ["tool", "eat"], 3),
  n("glasses", "نَظَّارَة", "Glasses", [B(73, 89, 6, 5)], ["black"], ["wear"], 3),
  n("remote", "رِيمُوت", "Remote", [B(65, 96.5, 7, 4)], ["black"], ["tool"], 3),
  n("book", "كِتَاب", "Book", [B(43.5, 79, 9, 6), B(45.5, 88, 12, 8)], ["white"], ["school"], 1),
  n("toycar", "سَيَّارَة لُعْبَة", "Toy car", [B(23, 85.5, 7, 8)], ["brown"], ["toy"], 2),
  n("bag", "حَقِيبَة", "Bag", [B(47.5, 35, 8, 11)], ["brown"], ["wear"], 2),
  n("key", "مِفْتَاح", "Key", [B(47, 48, 3, 6)], ["yellow"], ["tool"], 3),
  n("cushion", "وِسَادَة", "Cushion", [B(61, 58, 17, 14)], ["yellow", "white"], ["home"], 1),
  n("apple", "تُفَّاحَة", "Apple", [B(13, 51, 4, 6)], ["red"], ["fruit", "food"], 2),
  n("orange", "بُرْتُقَالَة", "Orange", [B(16, 51, 3, 4), B(24, 46, 4, 6)], ["orange"], ["fruit", "food"], 2),
];

export const GARDEN_OBJECTS: SeekObject[] = [
  n("sun", "شَمْس", "Sun", [B(21, 12, 10, 14)], ["yellow"], ["sky"], 1),
  n("cloud", "سَحَابَة", "Cloud", [B(8, 13, 12, 9), B(90, 11, 14, 9)], ["white"], ["sky"], 1),
  n("tree", "شَجَرَة", "Tree", [B(47, 26, 22, 32)], ["green", "brown"], ["plant"], 1),
  n("bench", "مَقْعَد", "Bench", [B(48, 63, 30, 17)], ["brown"], ["home"], 1),
  n("bicycle", "دَرَّاجَة", "Bicycle", [B(69, 59, 11, 12)], ["blue"], ["toy"], 2),
  n("bird", "عُصْفُورَة", "Bird", [B(95, 53, 5, 6)], ["brown"], ["animal"], 3),
  n("kite", "طَائِرَة وَرَقِيَّة", "Kite", [B(65, 17, 12, 22)], ["red", "yellow", "green"], ["toy", "sky"], 1),
  n("flower", "زَهْرَة", "Flower", [B(3, 57, 6, 10), B(14, 89, 10, 9)], ["purple", "yellow"], ["plant"], 2),
  n("butterfly", "فَرَاشَة", "Butterfly", [B(13, 64, 5, 7)], ["yellow", "orange"], ["animal"], 3),
  n("ball", "كُرَة", "Ball", [B(17.5, 57.5, 4, 5), B(87, 67.5, 5, 6)], ["white", "black"], ["toy"], 2),
  n("bee", "نَحْلَة", "Bee", [B(86.5, 74.5, 4, 5)], ["yellow", "black"], ["animal"], 3),
  n("water", "مَاء", "Water", [B(71, 87, 20, 10)], ["blue"], ["drink"], 2),
  n("stone", "حَجَر", "Stone", [B(51, 89, 6, 6)], ["white", "brown"], ["nature"], 3),
  n("leaf", "وَرَقَة", "Leaf", [B(57, 94, 5, 5)], ["yellow"], ["plant"], 3),
  n("hat", "قُبَّعَة", "Hat", [B(26, 91, 12, 12)], ["red", "blue", "yellow"], ["wear"], 1),
  n("shoes", "حِذَاء", "Shoes", [B(37, 87, 7, 7)], ["pink", "white"], ["wear"], 2),
  n("rose", "وَرْدَة", "Rose", [B(9, 73, 16, 14)], ["red", "pink"], ["plant"], 1),
  n("basket", "سَلَّة", "Basket", [B(51, 73, 7, 9)], ["brown"], ["tool"], 2),
];

export const MARKET_OBJECTS: SeekObject[] = [
  n("grapes", "عِنَب", "Grapes", [B(25, 24, 16, 18), B(23, 51, 5, 5)], ["green", "purple"], ["fruit", "food"], 1),
  n("strawberry", "فَرَاوْلَة", "Strawberry", [B(32, 55, 6, 7)], ["red"], ["fruit", "food"], 2),
  n("watermelon", "بَطِّيخ", "Watermelon", [B(19, 63, 15, 15), B(44, 97, 7, 6)], ["green", "red"], ["fruit", "food"], 1),
  n("tomato", "بَنْدُورَة", "Tomato", [B(43, 62, 14, 10)], ["red"], ["veg", "food"], 1),
  n("bread", "خُبْز", "Bread", [B(60, 32, 13, 8), B(56, 49, 7, 5)], ["brown"], ["food", "eat"], 1),
  n("cheese", "جِبْنَة", "Cheese", [B(69, 35, 9, 6)], ["white"], ["food", "eat"], 2),
  n("milk", "حَلِيب", "Milk", [B(78, 32, 7, 14)], ["white"], ["drink"], 2),
  n("waterbottle", "زُجَاجَة مَاء", "Water bottle", [B(82.5, 32, 4, 15)], ["blue"], ["drink"], 2),
  n("coin", "عُمْلَة", "Coin", [B(74, 57, 5, 4), B(66, 53, 4, 3)], ["silver"], ["tool"], 3),
  n("scale", "مِيزَان", "Scale", [B(69, 54, 14, 18)], ["yellow"], ["tool"], 2),
  n("eggplant", "بَاذِنْجَان", "Eggplant", [B(57, 60, 9, 6)], ["purple"], ["veg", "food"], 2),
  n("sack", "كِيس", "Bag", [B(85, 63, 9, 16)], ["brown"], ["tool"], 2),
  n("olives", "زَيْتُون", "Olives", [B(76, 73, 16, 11)], ["green", "black"], ["food", "eat"], 1),
  n("basket", "سَلَّة", "Basket", [B(29, 83, 24, 22)], ["brown"], ["tool"], 1),
];

export const SCHOOL_OBJECTS: SeekObject[] = [
  n("board", "سَبُّورَة", "Board", [B(64, 23, 22, 31)], ["green"], ["school"], 1),
  n("scissors", "مِقَصّ", "Scissors", [B(36.5, 31, 3, 9)], ["blue"], ["tool", "school"], 3),
  n("clock", "سَاعَة", "Clock", [B(88, 20, 8, 14)], ["white", "brown"], ["tool"], 1),
  n("waterbottle", "زُجَاجَة مَاء", "Water bottle", [B(56, 39, 3, 11)], ["silver"], ["drink"], 2),
  n("plant", "نَبْتَة", "Plant", [B(79, 39, 6, 11)], ["green"], ["plant"], 2),
  n("eraser", "طَرْسَة", "Eraser", [B(39.5, 61, 4, 3)], ["red", "white"], ["school"], 3),
  n("sharpener", "مِبْرَاة", "Sharpener", [B(84, 41, 3, 5)], ["black"], ["school"], 3),
  n("pencilcase", "مِقْلَمَة", "Pencil case", [B(33.5, 60.5, 7, 6)], ["blue"], ["school"], 2),
  n("pen", "قَلَم", "Pen", [B(29.5, 65, 4, 3)], ["yellow"], ["school"], 3),
  n("bag", "حَقِيبَة", "Bag", [B(71, 66, 8, 17)], ["blue", "green"], ["school", "wear"], 1),
  n("crayon", "قَلَم تَلْوِين", "Crayon", [B(86.5, 45, 4, 3)], ["blue"], ["school"], 3),
  n("colors", "أَلْوَان", "Colours", [B(93, 42, 11, 11)], ["red", "green", "yellow", "blue"], ["school"], 2),
  n("notebook", "دَفْتَر", "Notebook", [B(40, 67, 15, 9)], ["white"], ["school"], 1),
  n("block", "مُكَعَّب", "Block", [B(89, 88, 14, 12), B(88, 72, 6, 6)], ["red", "green", "yellow", "blue"], ["toy"], 2),
  n("shoe", "حِذَاء", "Shoe", [B(49, 93, 6, 6)], ["pink"], ["wear"], 2),
];

const SCENE_RATIO = 1376 / 768;
/** Hit area for a creature: its drawn box, a little larger so small taps still count. */
const seaBoxes = (s: Sea): Box[] => [{ x: s.x, y: s.y, w: s.w * 1.15, h: (s.w * SCENE_RATIO) / s.aspect * 1.15 }];
const sea = (id: string, ar: string, en: string, colors: string[], tags: string[], difficulty: 1 | 2 | 3, s: Sea, boxes?: Box[]): SeekObject =>
  ({ ...n(id, ar, en, boxes ?? seaBoxes(s), colors, tags, difficulty), sea: s });

const OCEAN_LIST: SeekObject[] = [
  sea("octopus", "أُخْطُبُوط", "Octopus", ["purple"], ["sea", "ink"], 1,
    { src: octopusSwim, frames: 4, aspect: 1.0, x: 24, y: 58, w: 16, anim: "swim", ink: inkCloud }),
  // Hidden on the grey rock: it only shows when you look closely.
  sea("octopus-camo", "أُخْطُبُوط مُخْتَبِي", "Hidden octopus", ["brown"], ["sea", "ink"], 3,
    { src: octopusCamo, frames: 1, aspect: 1.1, x: 9, y: 46, w: 13, anim: "float", ink: inkCloud }),
  sea("squid", "حُبَّار", "Squid", ["pink"], ["sea", "ink"], 2,
    { src: squidSwim, frames: 4, aspect: 0.705, x: 45, y: 40, w: 12, anim: "swim", squirt: squidSquirt, squirtAspect: 0.895 }),
  sea("crab", "سَرَطَان", "Crab", ["red"], ["sea"], 1,
    { src: crabImg, frames: 1, aspect: 1.36, x: 36, y: 86, w: 12, anim: "float" }),
  sea("turtle", "سُلَحْفَاة", "Turtle", ["green"], ["sea"], 2,
    { src: turtleImg, frames: 1, aspect: 1.92, x: 67, y: 52, w: 15, anim: "float" }),
  sea("starfish", "نَجْمَة بَحْر", "Starfish", ["red"], ["sea"], 1,
    { src: starfishImg, frames: 1, aspect: 1.04, x: 11, y: 84, w: 10, anim: "float" }),
  sea("fish", "سَمَكَة", "Fish", ["yellow", "blue"], ["sea"], 2,
    { src: fishSwim, frames: 4, aspect: 1.37, x: 72, y: 27, w: 13, anim: "float" }),
  // The shell is painted into the reef: no sprite, just a hit area over it.
  n("shell", "صَدَفَة", "Shell", [B(80, 89, 9, 12)], ["white"], ["sea"], 3),
];

// Short facts in the style of a nature programme: one line, said after the find.
const OCEAN_FACTS: Record<string, string> = {
  octopus: "الأُخْطُبُوط لَهُ تَلَاثَة قُلُوب",
  "octopus-camo": "الأُخْطُبُوط يِخْتَبِي وِيِتْلَوَّن زَيّ الصَّخْر",
  squid: "الحُبَّار يِرْمِي حِبْر أَسْوَد لِيِهْرُب",
  crab: "السَّرَطَان يِمْشِي عَلَى جَنْبُه",
  turtle: "السُّلَحْفَاة البَحْرِيَّة تِعِيش سِنِين كْتِير",
  starfish: "نَجْمَة البَحْر مَا عِنْدَهَا دِمَاغ",
  fish: "السَّمَك يِتَنَفَّس بِالخَيَاشِيم",
  shell: "الصَّدَفَة بَيْت لِلحَلَزُون البَحْرِي",
};
const OCEAN_FACTS_EN: Record<string, string> = {
  octopus: "An octopus has three hearts.",
  "octopus-camo": "An octopus can hide by changing color, just like the rocks.",
  squid: "A squid squirts black ink so it can get away.",
  crab: "A crab walks sideways.",
  turtle: "Sea turtles live for many years.",
  starfish: "A starfish has no brain.",
  fish: "Fish breathe with their gills.",
  shell: "A shell is a home for a sea snail.",
};
const OCEAN_RIDDLES_EN: Record<string, string> = {
  octopus: "I have eight arms and three hearts.",
  "octopus-camo": "I change color to hide on the rocks.",
  squid: "I am long and pink, and I squirt ink to get away.",
  crab: "I walk sideways and I have two claws.",
  turtle: "I carry a hard shell and I swim with flippers.",
  starfish: "I have five arms and no brain.",
  fish: "I have scales, fins and a tail.",
  shell: "I am a little home for a sea snail.",
};
// Slow, gentle wandering: long periods and small drift, so children can follow a creature with a tap.
const OCEAN_MOVES: Record<string, NonNullable<Sea["move"]>> = {
  octopus: { ax: 9, ay: 4, period: 16, phase: 0.5 },
  "octopus-camo": { ax: 1, ay: 1, period: 20, phase: 0 },
  squid: { ax: 12, ay: 5, period: 22, phase: 0 },
  crab: { ax: 12, ay: 1.5, period: 18, phase: 1 },
  turtle: { ax: 14, ay: 4, period: 26, phase: 2 },
  starfish: { ax: 0.5, ay: 0.5, period: 30, phase: 0 },
  fish: { ax: 16, ay: 4, period: 14, phase: 3 },
};
export const OCEAN_OBJECTS: SeekObject[] = OCEAN_LIST.map((x) => ({
  ...x,
  fact: OCEAN_FACTS[x.id],
  enFact: OCEAN_FACTS_EN[x.id],
  enRiddle: OCEAN_RIDDLES_EN[x.id],
  ...(x.sea ? { sea: { ...x.sea, move: OCEAN_MOVES[x.id] } } : {}),
}));

export const CLUES: Record<"describe" | "color", Clue[]> = {
  describe: [
    { id: "cook", en: "Find something we cook with", ar: "دَوِّر عَلَى إِشِي بِنُطْبُخ فِيه", match: (x) => x.tags.includes("cook") },
    { id: "drink", en: "Find something we drink from", ar: "دَوِّر عَلَى إِشِي بِنِشْرَب فِيه", match: (x) => x.tags.includes("drink") },
    { id: "fruit", en: "Find a fruit", ar: "دَوِّر عَلَى فَاكْهَة", match: (x) => x.tags.includes("fruit") },
    { id: "veg", en: "Find a vegetable", ar: "دَوِّر عَلَى خُضْرَة", match: (x) => x.tags.includes("veg") },
    { id: "eat", en: "Find something we eat with", ar: "دَوِّر عَلَى إِشِي بِنُوكُل فِيه", match: (x) => x.tags.includes("eat") },
    { id: "sea", en: "Find a sea animal", ar: "دَوِّر عَلَى حَيَوَان بِالبَحْر", match: (x) => x.tags.includes("sea") },
    { id: "ink", en: "Find an animal that squirts ink", ar: "دَوِّر عَلَى إِشِي بِيِرْمِي حِبْر", match: (x) => x.tags.includes("ink") },
  ],
  color: [
    { id: "red", en: "Find something red", ar: "دَوِّر عَلَى إِشِي أَحْمَر", match: (x) => x.colors.includes("red") },
    { id: "green", en: "Find something green", ar: "دَوِّر عَلَى إِشِي أَخْضَر", match: (x) => x.colors.includes("green") },
    { id: "yellow", en: "Find something yellow", ar: "دَوِّر عَلَى إِشِي أَصْفَر", match: (x) => x.colors.includes("yellow") },
    { id: "purple", en: "Find something purple", ar: "دَوِّر عَلَى إِشِي بَنَفْسَجِي", match: (x) => x.colors.includes("purple") },
    { id: "white", en: "Find something white", ar: "دَوِّر عَلَى إِشِي أَبْيَض", match: (x) => x.colors.includes("white") },
  ],
};

export const SEEK_SCENES: SeekScene[] = [
  { id: "kitchen", ar: "الْمَطْبَخ", en: "Kitchen", icon: "🍳", bg: kitchenBg.url, ratio: 1376 / 768, objects: KITCHEN_OBJECTS, ready: true },
  { id: "home", ar: "الْبَيْت", en: "Home", icon: "🏠", bg: homeBg.url, ratio: 1376 / 768, objects: HOME_OBJECTS, ready: true },
  { id: "market", ar: "السُّوق", en: "Market", icon: "🛒", bg: marketBg.url, ratio: 1376 / 768, objects: MARKET_OBJECTS, ready: true },
  { id: "garden", ar: "الْحَدِيقَة", en: "Garden", icon: "🌳", bg: gardenBg.url, ratio: 1376 / 768, objects: GARDEN_OBJECTS, ready: true },
  { id: "school", ar: "الْمَدْرَسَة", en: "School", icon: "🏫", bg: schoolBg.url, ratio: 1376 / 768, objects: SCHOOL_OBJECTS, ready: true },
];

/** Its own world on the home screen (عالم البحار), with arrow steering and its own progress. */
export const OCEAN_SCENE: SeekScene = {
  id: "ocean", ar: "عالم البحار", en: "Ocean World", icon: "🐠", bg: oceanBg, ratio: 1376 / 768,
  objects: OCEAN_OBJECTS, ready: true, controls: "arrows", saveKey: "ocean-world-v1",
  guides: ["hamad", "talal", "yousef"],
  // English for now, until there are good Arabic recordings. Delete this line to go back to Arabic.
  lang: "en",
  locked: true,
};

export const PRAISE = ["shater", "mumtaz", "la2ataha", "bravo", "mashallah"];
