// Kalam Yalla — Palestinian-dialect Arabic levels for Hamad and Talal.
// Picture + voice first: every word has an emoji picture and an Arabic line that is spoken aloud.
// Transliteration and English are shown only in the grown-up view. Content is data; the
// activity engines in components/kalam are shared by every level.
// Spellings and dialect forms are a first draft: check them with a native speaker before release.

export type KalamWord = {
  id: string;
  ar: string; // Arabic, spoken by the voice
  tr: string; // transliteration (grown-up view)
  en: string; // English (grown-up view)
  pic: string; // emoji picture shown to the child
};

export type KalamDialogueLine = {
  say: string; // Arabic spoken by Kalam
  en: string;
  choices?: { ar: string; en: string; next: number }[];
  end?: boolean;
};

export type KalamScenario = {
  id: string;
  title: string;
  pic: string;
  lines: KalamDialogueLine[];
};

export type KalamSentence = {
  id: string;
  pic: string;
  en: string;
  words: string[]; // Arabic words in the correct order (shown as tiles, shuffled on screen)
};

export type KalamLevel = {
  id: string;
  num: number;
  title: string; // English title
  ar: string; // Arabic title
  pic: string;
  color: "sun" | "mint" | "sky" | "berry"; // GameButton tone used by the hub
  words: KalamWord[];
  scenarios?: KalamScenario[];
  sentences?: KalamSentence[];
};

export const KALAM_LEVELS: KalamLevel[] = [
  {
    id: "marhaba",
    num: 0,
    title: "Hello!",
    ar: "مرحبا",
    pic: "👋",
    color: "sun",
    words: [
      { id: "marhaba", ar: "مرحبا", tr: "marhaba", en: "hello", pic: "👋" },
      { id: "ahlan", ar: "أهلاً", tr: "ahlan", en: "welcome", pic: "🤗" },
      { id: "sabah", ar: "صباح الخير", tr: "sabah el-kheir", en: "good morning", pic: "🌅" },
      { id: "masa", ar: "مساء الخير", tr: "masa' el-kheir", en: "good evening", pic: "🌙" },
      { id: "shukran", ar: "شكراً", tr: "shukran", en: "thank you", pic: "🙏" },
      { id: "masalama", ar: "مع السلامة", tr: "ma'a is-salame", en: "goodbye", pic: "👋" },
    ],
  },
  {
    id: "ahli",
    num: 1,
    title: "My Family",
    ar: "أهلي",
    pic: "👨‍👩‍👧‍👦",
    color: "berry",
    words: [
      { id: "baba", ar: "بابا", tr: "baba", en: "dad", pic: "👨" },
      { id: "mama", ar: "ماما", tr: "mama", en: "mom", pic: "👩" },
      { id: "teta", ar: "تيتا", tr: "teta", en: "grandma", pic: "👵" },
      { id: "jiddo", ar: "جدو", tr: "jiddo", en: "grandpa", pic: "👴" },
      { id: "akhi", ar: "خيّي", tr: "khayyi", en: "my brother", pic: "🧑" },
      { id: "okhti", ar: "أختي", tr: "okhti", en: "my sister", pic: "👧" },
    ],
  },
  {
    id: "arqam",
    num: 2,
    title: "Numbers",
    ar: "أرقام",
    pic: "🔢",
    color: "sky",
    words: [
      { id: "n1", ar: "واحد", tr: "wahid", en: "one", pic: "1️⃣" },
      { id: "n2", ar: "اثنين", tr: "itnein", en: "two", pic: "2️⃣" },
      { id: "n3", ar: "تلاتة", tr: "talata", en: "three", pic: "3️⃣" },
      { id: "n4", ar: "أربعة", tr: "arba'a", en: "four", pic: "4️⃣" },
      { id: "n5", ar: "خمسة", tr: "khamse", en: "five", pic: "5️⃣" },
      { id: "n6", ar: "ستة", tr: "sitte", en: "six", pic: "6️⃣" },
      { id: "n7", ar: "سبعة", tr: "sab'a", en: "seven", pic: "7️⃣" },
      { id: "n8", ar: "تمانية", tr: "tmanye", en: "eight", pic: "8️⃣" },
      { id: "n9", ar: "تسعة", tr: "tis'a", en: "nine", pic: "9️⃣" },
      { id: "n10", ar: "عشرة", tr: "'ashra", en: "ten", pic: "🔟" },
    ],
  },
  {
    id: "makla",
    num: 3,
    title: "Food",
    ar: "مَكلة",
    pic: "🍽️",
    color: "mint",
    words: [
      { id: "khubz", ar: "خبز", tr: "khubz", en: "bread", pic: "🍞" },
      { id: "haleeb", ar: "حليب", tr: "haleeb", en: "milk", pic: "🥛" },
      { id: "ahwe", ar: "قهوة", tr: "ahwe", en: "coffee", pic: "☕" },
      { id: "tuffaha", ar: "تفاحة", tr: "tuffaha", en: "apple", pic: "🍎" },
      { id: "bateekh", ar: "بطيخ", tr: "bateekh", en: "watermelon", pic: "🍉" },
      { id: "laban", ar: "لبن", tr: "laban", en: "yogurt", pic: "🥣" },
    ],
  },
  {
    id: "souq",
    num: 4,
    title: "Market & Colors",
    ar: "سوق",
    pic: "🛍️",
    color: "sun",
    words: [
      { id: "ahmar", ar: "أحمر", tr: "ahmar", en: "red", pic: "🔴" },
      { id: "azraq", ar: "أزرق", tr: "azraq", en: "blue", pic: "🔵" },
      { id: "akhdar", ar: "أخضر", tr: "akhdar", en: "green", pic: "🟢" },
      { id: "asfar", ar: "أصفر", tr: "asfar", en: "yellow", pic: "🟡" },
      { id: "aswad", ar: "أسود", tr: "aswad", en: "black", pic: "⚫" },
      { id: "abyad", ar: "أبيض", tr: "abyad", en: "white", pic: "⚪" },
    ],
    scenarios: [
      {
        id: "clothing",
        title: "At a Clothing Store",
        pic: "👕",
        lines: [
          {
            say: "أهلاً! كيف بقدر أساعدك؟",
            en: "Hello! Can I help you?",
            choices: [
              { ar: "أيوه، بدي قميص أزرق", en: "Yes, I want a blue shirt", next: 1 },
              { ar: "لا، شكراً", en: "No, thank you", next: 2 },
            ],
          },
          {
            say: "أكيد! عنّا قمصان كتير. شو المقاس؟",
            en: "Sure! We have lots of shirts. What size?",
            choices: [
              { ar: "صغير", en: "Small", next: 3 },
              { ar: "كبير", en: "Large", next: 3 },
            ],
          },
          { say: "ماشي، نهارك سعيد!", en: "Okay, have a nice day!", end: true },
          { say: "تفضل! أهلاً فيك. شكراً!", en: "Here you go! Thank you!", end: true },
        ],
      },
    ],
  },
  {
    id: "amakin",
    num: 5,
    title: "Places",
    ar: "أماكن",
    pic: "🏙️",
    color: "sky",
    words: [
      { id: "masjid", ar: "مسجد", tr: "masjid", en: "mosque", pic: "🕌" },
      { id: "madrasa", ar: "مدرسة", tr: "madrase", en: "school", pic: "🏫" },
      { id: "mustashfa", ar: "مستشفى", tr: "mustashfa", en: "hospital", pic: "🏥" },
      { id: "shajara", ar: "شجرة", tr: "shajara", en: "tree", pic: "🌳" },
      { id: "beit", ar: "بيت", tr: "beit", en: "house", pic: "🏠" },
      { id: "souq", ar: "سوق", tr: "souq", en: "market", pic: "🛒" },
    ],
    scenarios: [
      {
        id: "meet",
        title: "Meet a New Friend",
        pic: "🤝",
        lines: [
          {
            say: "أهلاً! شو اسمك؟",
            en: "Hi! What is your name?",
            choices: [
              { ar: "اسمي حمد", en: "My name is Hamad", next: 1 },
              { ar: "اسمي طلال", en: "My name is Talal", next: 1 },
            ],
          },
          { say: "أهلاً فيك! تشرّفنا!", en: "Welcome! Nice to meet you!", end: true },
        ],
      },
    ],
  },
  {
    id: "hiwar",
    num: 6,
    title: "Talking",
    ar: "حوار",
    pic: "💬",
    color: "berry",
    words: [],
    scenarios: [
      {
        id: "cafe",
        title: "At an Arabic Café",
        pic: "☕",
        lines: [
          {
            say: "أهلاً! شو بدك تشرب؟",
            en: "Hello! What do you want to drink?",
            choices: [
              { ar: "بدي قهوة", en: "I want coffee", next: 1 },
              { ar: "بدي حليب", en: "I want milk", next: 1 },
            ],
          },
          {
            say: "تفضل! شكراً كتير!",
            en: "Here you go! Thank you very much!",
            end: true,
          },
        ],
      },
    ],
  },
  {
    id: "jumal",
    num: 7,
    title: "Sentences",
    ar: "جمل",
    pic: "🧩",
    color: "mint",
    words: [],
    sentences: [
      { id: "s1", pic: "🍎", en: "I like apples", words: ["أنا", "بحب", "التفاح"] },
      { id: "s2", pic: "🍉", en: "I like watermelon", words: ["أنا", "بحب", "البطيخ"] },
      { id: "s3", pic: "🏠", en: "This is my house", words: ["هاد", "بيتي"] },
    ],
  },
];

export const ALL_KALAM_WORDS = KALAM_LEVELS.flatMap((l) => l.words);
export const KALAM_WORD_BY_ID = new Map(ALL_KALAM_WORDS.map((w) => [w.id, w]));
