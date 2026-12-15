// Kalam Yalla activity engines. Each one takes data from data/kalam.ts and reports back
// through onDone(result). Picture + voice first: no reading is needed to play.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Volume2 } from "lucide-react";
import { GameButton } from "@/components/game/GameButton";
import type { KalamScenario, KalamSentence, KalamWord } from "@/data/kalam";
import { speakArabic, stopArabicVoice, unlockVoice } from "@/lib/arabicVoice";
import { cn } from "@/lib/utils";

export type ActivityResult = { learned?: string[]; done?: string[]; xp: number };

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Big round speaker button. Also unlocks audio on iPad/iPhone with the tap. */
export function Listen({ text, label = "Listen" }: { text: string; label?: string }) {
  return (
    <GameButton
      tone="sky"
      aria-label={label}
      className="inline-flex h-16 items-center gap-2 rounded-full px-6 text-lg"
      onClick={() => {
        unlockVoice();
        void speakArabic(text);
      }}
    >
      <Volume2 className="h-7 w-7" />
      <span className="sr-only">{label}</span>
    </GameButton>
  );
}

function Frame({
  title,
  step,
  total,
  children,
}: {
  title: string;
  step: number;
  total: number;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6 py-4">
      <div className="flex w-full items-center justify-between text-sm font-black text-muted-foreground">
        <span>{title}</span>
        <span>
          {Math.min(step + 1, total)} / {total}
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full bg-success transition-[width]"
          style={{ width: `${(step / Math.max(total, 1)) * 100}%` }}
        />
      </div>
      {children}
    </div>
  );
}

/** Flash cards: picture, big Arabic word, voice plays on open. Grown-up view shows the meaning. */
export function CardsActivity({
  words,
  showMeaning,
  onDone,
}: {
  words: KalamWord[];
  showMeaning: boolean;
  onDone: (r: ActivityResult) => void;
}) {
  const [i, setI] = useState(0);
  const w = words[i]!;

  useEffect(() => {
    void speakArabic(w.ar);
    return () => stopArabicVoice();
  }, [w.ar]);

  return (
    <Frame title="Cards" step={i} total={words.length}>
      <div className="flex w-full flex-col items-center gap-4 rounded-3xl border-[3px] border-[var(--ink)] bg-card p-8 text-center shadow-[6px_6px_0_var(--neutral-shadow)]">
        <span className="text-8xl" aria-hidden="true">
          {w.pic}
        </span>
        <span lang="ar" dir="rtl" className="font-arabic text-5xl font-black text-card-foreground">
          {w.ar}
        </span>
        {showMeaning && (
          <span className="text-sm font-bold text-muted-foreground">
            {w.tr} · {w.en}
          </span>
        )}
        <Listen text={w.ar} label="Hear it again" />
      </div>
      <GameButton
        tone="mint"
        className="h-16 w-full rounded-2xl text-xl"
        onClick={() => {
          unlockVoice();
          if (i + 1 >= words.length) {
            onDone({ learned: words.map((x) => x.id), xp: words.length });
          } else {
            setI(i + 1);
          }
        }}
      >
        {i + 1 >= words.length ? "Finish ⭐" : "Next →"}
      </GameButton>
    </Frame>
  );
}

/** Listen and pick: hear the word, tap the matching picture. Wrong taps just try again. */
export function PickActivity({
  words,
  pool,
  onDone,
}: {
  words: KalamWord[];
  pool: KalamWord[];
  onDone: (r: ActivityResult) => void;
}) {
  const order = useMemo(() => shuffle(words), [words]);
  const [i, setI] = useState(0);
  const [choices, setChoices] = useState<KalamWord[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [right, setRight] = useState(false);
  const target = order[i]!;

  useEffect(() => {
    const others = shuffle(pool.filter((p) => p.id !== target.id && p.pic !== target.pic)).slice(0, 2);
    setChoices(shuffle([target, ...others]));
    setWrong(null);
    setRight(false);
    void speakArabic(target.ar);
    return () => stopArabicVoice();
  }, [target, pool]);

  const pick = (w: KalamWord) => {
    if (right) return;
    if (w.id === target.id) {
      setRight(true);
      window.setTimeout(() => {
        if (i + 1 >= order.length) onDone({ learned: order.map((x) => x.id), xp: order.length * 2 });
        else setI(i + 1);
      }, 900);
    } else {
      setWrong(w.id);
      void speakArabic(target.ar);
    }
  };

  return (
    <Frame title="Find the picture" step={i} total={order.length}>
      <div className="flex items-center gap-4">
        <Listen text={target.ar} label="Hear the word" />
        <span lang="ar" dir="rtl" className="font-arabic text-4xl font-black">
          {target.ar}
        </span>
      </div>
      <div className="grid w-full grid-cols-3 gap-4">
        {choices.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => pick(c)}
            aria-label={`Picture ${c.en}`}
            className={cn(
              "flex aspect-square items-center justify-center rounded-3xl border-[3px] border-[var(--ink)] bg-card text-6xl shadow-[4px_4px_0_var(--neutral-shadow)] transition-transform active:scale-95",
              right && c.id === target.id && "bg-success ring-4 ring-success",
              wrong === c.id && "animate-pulse bg-destructive/20",
            )}
          >
            <span aria-hidden="true">{c.pic}</span>
          </button>
        ))}
      </div>
      {right && <p className="text-3xl font-black text-success">✓ ممتاز!</p>}
    </Frame>
  );
}

/** Say it: picture and word, hear it, say it out loud, then tap "I said it". Grown-up checks. */
export function SayActivity({
  words,
  onDone,
}: {
  words: KalamWord[];
  onDone: (r: ActivityResult) => void;
}) {
  const [i, setI] = useState(0);
  const w = words[i]!;
  useEffect(() => {
    void speakArabic(w.ar);
    return () => stopArabicVoice();
  }, [w.ar]);

  return (
    <Frame title="Say it!" step={i} total={words.length}>
      <div className="flex w-full flex-col items-center gap-4 rounded-3xl border-[3px] border-[var(--ink)] bg-card p-8 text-center shadow-[6px_6px_0_var(--neutral-shadow)]">
        <span className="text-7xl" aria-hidden="true">
          {w.pic}
        </span>
        <span lang="ar" dir="rtl" className="font-arabic text-4xl font-black">
          {w.ar}
        </span>
        <Listen text={w.ar} label="Hear it" />
        <p className="text-base font-bold text-muted-foreground">🎤 Say it out loud!</p>
      </div>
      <GameButton
        tone="mint"
        className="h-16 w-full rounded-2xl text-xl"
        onClick={() => {
          if (i + 1 >= words.length) {
            onDone({ learned: words.map((x) => x.id), xp: words.length * 2 });
          } else {
            setI(i + 1);
          }
        }}
      >
        ✓ I said it!
      </GameButton>
    </Frame>
  );
}

/** A scripted conversation: Kalam speaks, the child picks a reply by tapping it (its voice plays too). */
export function DialogueActivity({
  scenario,
  onDone,
}: {
  scenario: KalamScenario;
  onDone: (r: ActivityResult) => void;
}) {
  const [at, setAt] = useState(0);
  const line = scenario.lines[at]!;

  useEffect(() => {
    void speakArabic(line.say);
    return () => stopArabicVoice();
  }, [line.say]);

  return (
    <Frame title={scenario.title} step={at} total={scenario.lines.length}>
      <span className="text-6xl" aria-hidden="true">
        {scenario.pic}
      </span>
      <div className="flex w-full flex-col items-center gap-4 rounded-3xl border-[3px] border-[var(--ink)] bg-card p-6 text-center shadow-[6px_6px_0_var(--neutral-shadow)]">
        <p className="text-sm font-black uppercase text-muted-foreground">Kalam</p>
        <span lang="ar" dir="rtl" className="font-arabic text-3xl font-black leading-loose">
          {line.say}
        </span>
        <Listen text={line.say} label="Hear Kalam" />
      </div>
      {line.end ? (
        <GameButton
          tone="mint"
          className="h-16 w-full rounded-2xl text-xl"
          onClick={() =>
            onDone({ done: [`scn:${scenario.id}`], xp: 5 })
          }
        >
          Finish ⭐
        </GameButton>
      ) : (
        <div className="grid w-full gap-3">
          {(line.choices ?? []).map((c) => (
            <GameButton
              key={c.ar}
              tone="sun"
              className="min-h-16 w-full rounded-2xl px-4 py-3 text-xl"
              onClick={() => {
                unlockVoice();
                void speakArabic(c.ar);
                setAt(c.next);
              }}
            >
              <span lang="ar" dir="rtl" className="font-arabic text-2xl font-black">
                {c.ar}
              </span>
            </GameButton>
          ))}
        </div>
      )}
    </Frame>
  );
}

/** Build a sentence: tap word tiles in order. Wrong order resets softly. */
export function SentenceActivity({
  sentence,
  onDone,
}: {
  sentence: KalamSentence;
  onDone: (r: ActivityResult) => void;
}) {
  const tiles = useMemo(() => shuffle(sentence.words.map((w, idx) => ({ w, idx }))), [sentence]);
  const [picked, setPicked] = useState<number[]>([]);
  const [shake, setShake] = useState(false);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (picked.length !== sentence.words.length) return;
    const correct = picked.every((idx, pos) => idx === pos);
    if (correct) {
      setOk(true);
      void speakArabic(sentence.words.join(" "));
      const t = window.setTimeout(() => onDone({ done: [`sen:${sentence.id}`], learned: [], xp: 5 }), 1400);
      return () => window.clearTimeout(t);
    }
    setShake(true);
    const t = window.setTimeout(() => {
      setPicked([]);
      setShake(false);
    }, 700);
    return () => window.clearTimeout(t);
  }, [picked, sentence, onDone]);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6 py-4">
      <span className="text-7xl" aria-hidden="true">
        {sentence.pic}
      </span>
      <p className="text-lg font-black">{sentence.en}</p>
      <div
        className={cn(
          "flex min-h-20 w-full flex-wrap items-center justify-center gap-2 rounded-3xl border-[3px] border-dashed border-[var(--ink)] bg-card p-4",
          shake && "animate-pulse",
        )}
        dir="rtl"
      >
        {picked.map((idx, pos) => (
          <span key={pos} lang="ar" className="font-arabic rounded-2xl bg-success px-4 py-2 text-2xl font-black text-success-foreground">
            {sentence.words[idx]}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-3" dir="rtl">
        {tiles.map(({ w, idx }) => (
          <button
            key={idx}
            type="button"
            disabled={picked.includes(idx) || ok}
            onClick={() => {
              unlockVoice();
              void speakArabic(w);
              setPicked((p) => [...p, idx]);
            }}
            className="font-arabic min-h-14 rounded-2xl border-[3px] border-[var(--ink)] bg-secondary px-5 py-2 text-2xl font-black text-secondary-foreground disabled:opacity-30"
          >
            <span lang="ar">{w}</span>
          </button>
        ))}
      </div>
      {ok && <p className="text-3xl font-black text-success">✓ ممتاز!</p>}
      {picked.length > 0 && !ok && (
        <GameButton tone="neutral" className="rounded-2xl px-5 py-2" onClick={() => setPicked([])}>
          Start over
        </GameButton>
      )}
    </div>
  );
}
