// Kalam Yalla: Farah's ElevenLabs clips (voice 4wf10lgibMnboGJGCLrP, eleven_multilingual_v2, Palestinian colloquial).
// One entry per spoken line in src/data/kalam.ts (words, Kalam's lines, the child's replies, sentences and tiles).
// Clips live at public/audio/kalam/ar/<id>.mp3. If you change or add a Kalam line, record a clip and add it here, or the test fails.
// Same loose match as normalizeArabic in src/lib/phraseVoice.ts, kept here so `bun test` needs no path alias.
const normalizeArabic = (raw: string) =>
  String(raw ?? "")
    .replace(/[ً-ٰٟۖ-ۭـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^ء-ي\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const KALAM_CLIPS: { id: string; ar: string }[] = [
  { id: "k000", ar: "مرحبا" },
  { id: "k001", ar: "أهلاً" },
  { id: "k002", ar: "صباح الخير" },
  { id: "k003", ar: "مساء الخير" },
  { id: "k004", ar: "شكراً" },
  { id: "k005", ar: "مع السلامة" },
  { id: "k006", ar: "بابا" },
  { id: "k007", ar: "ماما" },
  { id: "k008", ar: "تيتا" },
  { id: "k009", ar: "جدو" },
  { id: "k010", ar: "خيّي" },
  { id: "k011", ar: "أختي" },
  { id: "k012", ar: "واحد" },
  { id: "k013", ar: "اثنين" },
  { id: "k014", ar: "تلاتة" },
  { id: "k015", ar: "أربعة" },
  { id: "k016", ar: "خمسة" },
  { id: "k017", ar: "ستة" },
  { id: "k018", ar: "سبعة" },
  { id: "k019", ar: "تمانية" },
  { id: "k020", ar: "تسعة" },
  { id: "k021", ar: "عشرة" },
  { id: "k022", ar: "خبز" },
  { id: "k023", ar: "حليب" },
  { id: "k024", ar: "قهوة" },
  { id: "k025", ar: "تفاحة" },
  { id: "k026", ar: "بطيخ" },
  { id: "k027", ar: "لبن" },
  { id: "k028", ar: "أحمر" },
  { id: "k029", ar: "أزرق" },
  { id: "k030", ar: "أخضر" },
  { id: "k031", ar: "أصفر" },
  { id: "k032", ar: "أسود" },
  { id: "k033", ar: "أبيض" },
  { id: "k034", ar: "مسجد" },
  { id: "k035", ar: "مدرسة" },
  { id: "k036", ar: "مستشفى" },
  { id: "k037", ar: "شجرة" },
  { id: "k038", ar: "بيت" },
  { id: "k039", ar: "سوق" },
  { id: "k040", ar: "أهلاً! كيف بقدر أساعدك؟" },
  { id: "k041", ar: "أكيد! عنّا قمصان كتير. شو المقاس؟" },
  { id: "k042", ar: "ماشي، نهارك سعيد!" },
  { id: "k043", ar: "تفضل! أهلاً فيك. شكراً!" },
  { id: "k044", ar: "أهلاً! شو اسمك؟" },
  { id: "k045", ar: "أهلاً فيك! تشرّفنا!" },
  { id: "k046", ar: "أهلاً! شو بدك تشرب؟" },
  { id: "k047", ar: "تفضل! شكراً كتير!" },
  { id: "k048", ar: "أيوه، بدي قميص أزرق" },
  { id: "k049", ar: "لا، شكراً" },
  { id: "k050", ar: "صغير" },
  { id: "k051", ar: "كبير" },
  { id: "k052", ar: "اسمي حمد" },
  { id: "k053", ar: "اسمي طلال" },
  { id: "k054", ar: "بدي قهوة" },
  { id: "k055", ar: "بدي حليب" },
  { id: "k056", ar: "أنا بحب التفاح" },
  { id: "k057", ar: "أنا" },
  { id: "k058", ar: "بحب" },
  { id: "k059", ar: "التفاح" },
  { id: "k060", ar: "أنا بحب البطيخ" },
  { id: "k061", ar: "البطيخ" },
  { id: "k062", ar: "هاد بيتي" },
  { id: "k063", ar: "هاد" },
  { id: "k064", ar: "بيتي" },
];

const byText = new Map(KALAM_CLIPS.map((c) => [normalizeArabic(c.ar), c.id]));

/** Recorded Kalam Yalla clip for an Arabic line, if there is one (harakat and punctuation ignored). */
export function kalamClipFor(text: string): string | undefined {
  const id = byText.get(normalizeArabic(text));
  return id ? `/audio/kalam/ar/${id}.mp3` : undefined;
}
