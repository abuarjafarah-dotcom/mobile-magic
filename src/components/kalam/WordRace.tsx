// Arabic Word Race: a voice says a word, the child taps the lane showing that picture.
// Picture + voice only, no timer, no losing. Five hits finishes the race and earns a sticker.
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Volume2 } from "lucide-react";
import { GameButton } from "@/components/game/GameButton";
import { KALAM_LEVELS, type KalamWord } from "@/data/kalam";
import { speakArabic, stopArabicVoice, unlockVoice } from "@/lib/arabicVoice";
import { randomPhrase, phraseClipUrl } from "@/lib/phraseVoice";
import { sfx } from "@/lib/explorerSfx";
import { shuffle } from "./activities";

const GOAL = 5;
const STORE = "kalam-race-v1";
const STICKERS = ["⭐", "🌈", "⚡", "🦁", "🚀", "🌸", "🐯", "👑", "🍉", "🎈"];
const CAR_COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#f59e0b", "#a855f7"];
// Tracks use levels whose pictures can't be mistaken for one another.
const TRACKS = KALAM_LEVELS.filter((l) => ["makla", "souq", "amakin", "arqam"].includes(l.id));

type Garage = Record<string, { color: string; stickers: string[] }>;

function loadGarage(): Garage {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") as Garage;
  } catch {
    return {};
  }
}

function Car({ color, stickers, face }: { color: string; stickers: string[]; face: string }) {
  return (
    <div className="relative h-28 w-24">
      <svg viewBox="0 0 96 112" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {[14, 74].map((y) => (
          <g key={y} fill={INK}>
            <rect x="2" y={y} width="16" height="26" rx="7" />
            <rect x="78" y={y} width="16" height="26" rx="7" />
          </g>
        ))}
        <rect
          x="12"
          y="4"
          width="72"
          height="104"
          rx="30"
          fill={color}
          stroke={INK}
          strokeWidth="4"
        />
        <rect
          x="22"
          y="30"
          width="52"
          height="52"
          rx="22"
          fill="#e0f2fe"
          stroke={INK}
          strokeWidth="3"
        />
      </svg>
      <img
        src={face}
        alt=""
        draggable={false}
        className="absolute left-1/2 top-7 h-12 w-12 -translate-x-1/2 rounded-full object-cover object-top"
      />
      <span className="absolute bottom-1 left-0 right-0 text-center text-base" aria-hidden="true">
        {stickers.slice(-3).join("")}
      </span>
    </div>
  );
}

const INK = "#2b2a4c";

/** Original round bird who cheers from the roadside. */
function Buddy({ happy }: { happy: boolean }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={`h-16 w-16 ${happy ? "motion-safe:animate-bounce" : ""}`}
      aria-hidden="true"
    >
      <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M30 70v7M50 70v7" />
        <circle cx="40" cy="42" r="30" fill="#ffd23f" />
        <path
          d={happy ? "M12 40L2 24l18 8M68 40l10-16-18 8" : "M12 42L4 56l16-4M68 42l8 14-16-4"}
          fill="#ffb627"
        />
        <path d="M32 47h16L40 58z" fill="#ff7a45" />
        <path d="M34 13q2-10 10-9q-4 3-3 8" fill="#ffb627" />
      </g>
      <circle cx="30" cy="36" r="5" fill={INK} />
      <circle cx="50" cy="36" r="5" fill={INK} />
      <circle cx="32" cy="34" r="1.8" fill="#fff" />
      <circle cx="52" cy="34" r="1.8" fill="#fff" />
    </svg>
  );
}

function Sky({ happy }: { happy: boolean }) {
  return (
    <div className="relative h-24 w-full" aria-hidden="true">
      <svg
        viewBox="0 0 400 96"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full"
      >
        <rect width="400" height="96" fill="#8fd8ff" />
        <circle cx="352" cy="28" r="18" fill="#ffd23f" stroke={INK} strokeWidth="3" />
        <g fill="#fff">
          <path d="M40 40q0-16 18-14q8-14 26-5q18-2 16 19z" />
          <path d="M210 30q0-12 14-10q8-12 22-3q14 0 12 13z" />
        </g>
        <g stroke={INK} strokeWidth="3">
          <path d="M-10 100q90-70 190 0z" fill="#8ed16f" />
          <path d="M130 100q130-80 290 0z" fill="#6cc24a" />
        </g>
      </svg>
      <div className="absolute bottom-0 left-3">
        <Buddy happy={happy} />
      </div>
    </div>
  );
}

function Tree({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 40 56"
      className={`pointer-events-none absolute w-8 ${className}`}
      aria-hidden="true"
    >
      <g stroke={INK} strokeWidth="3">
        <rect x="16" y="32" width="8" height="20" rx="3" fill="#a86b3c" />
        <circle cx="20" cy="22" r="17" fill="#3fae5a" />
      </g>
    </svg>
  );
}

export function WordRace({
  player,
  face,
  onExit,
  onFinish,
}: {
  player: string;
  face: string;
  onExit: () => void;
  onFinish: (learned: string[]) => void;
}) {
  const [garage, setGarage] = useState<Garage>(loadGarage);
  const mine = garage[player] ?? { color: CAR_COLORS[0]!, stickers: [] };
  const [words, setWords] = useState<KalamWord[] | null>(null);
  const [lanes, setLanes] = useState<KalamWord[]>([]);
  const [target, setTarget] = useState<KalamWord | null>(null);
  const [lane, setLane] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [state, setState] = useState<"ready" | "boost" | "bump" | "done">("ready");
  const [prize, setPrize] = useState("");
  const timers = useRef<number[]>([]);
  const learned = useRef<string[]>([]);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  };
  useEffect(
    () => () => {
      clearTimers();
      stopArabicVoice();
    },
    [],
  );

  const save = (next: Garage) => {
    setGarage(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  // Two lanes to start, three after two wins.
  const deal = useCallback((pool: KalamWord[], won: number, previous?: string) => {
    const next = shuffle(pool.filter((w) => w.id !== previous))[0]!;
    const count = won < 2 ? 2 : 3;
    const others = shuffle(pool.filter((w) => w.id !== next.id)).slice(0, count - 1);
    setTarget(next);
    setLanes(shuffle([next, ...others]));
    setLane(Math.floor(count / 2));
    setMisses(0);
    setState("ready");
    void speakArabic(next.ar);
  }, []);

  const start = (pool: KalamWord[]) => {
    unlockVoice();
    clearTimers();
    learned.current = [];
    setWords(pool);
    setHits(0);
    deal(pool, 0);
  };

  const steer = (i: number) => {
    if (!target || !words || state !== "ready") return;
    unlockVoice();
    setLane(i);
    if (lanes[i]!.id !== target.id) {
      setState("bump");
      setMisses((m) => m + 1);
      sfx("rustle");
      const id = randomPhrase("retry");
      void speakArabic(target.ar, id === "retry-02" ? phraseClipUrl(id) : undefined);
      later(() => setState("ready"), 700);
      return;
    }
    const won = hits + 1;
    learned.current.push(target.id);
    setHits(won);
    setState("boost");
    sfx("coin");
    if (won < GOAL) {
      const praise = randomPhrase("praise");
      void speakArabic(target.ar, praise ? phraseClipUrl(praise) : undefined);
      later(() => deal(words, won, target.id), 1600);
      return;
    }
    later(() => {
      const sticker = STICKERS[mine.stickers.length % STICKERS.length]!;
      setPrize(sticker);
      setState("done");
      save({ ...garage, [player]: { ...mine, stickers: [...mine.stickers, sticker] } });
      sfx("yay");
      void speakArabic("نجحت!");
      onFinish(learned.current);
    }, 900);
  };

  const back = (
    <GameButton
      tone="neutral"
      aria-label="Back"
      onClick={() => {
        clearTimers();
        stopArabicVoice();
        if (words) setWords(null);
        else onExit();
      }}
      className="flex h-12 w-12 items-center justify-center rounded-full"
    >
      <ArrowLeft className="h-6 w-6" />
    </GameButton>
  );

  if (!words) {
    return (
      <section className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-4 pb-16 pt-4">
        <div className="flex w-full items-center justify-between">
          {back}
          <h2 lang="ar" dir="rtl" className="font-arabic text-3xl font-black">
            سباق الكلمات
          </h2>
          <span className="w-12" />
        </div>
        <Car color={mine.color} stickers={mine.stickers} face={face} />
        <div className="flex gap-3" role="group" aria-label="Car color">
          {CAR_COLORS.map((c, i) => (
            <button
              key={c}
              type="button"
              aria-label={`Car color ${i + 1}`}
              aria-pressed={mine.color === c}
              onClick={() => {
                sfx("pop");
                save({ ...garage, [player]: { ...mine, color: c } });
              }}
              style={{ background: c }}
              className={`h-12 w-12 rounded-full border-[3px] border-[var(--ink)] ${mine.color === c ? "ring-4 ring-primary" : ""}`}
            />
          ))}
        </div>
        <div className="grid w-full grid-cols-2 gap-4">
          {TRACKS.map((t) => (
            <GameButton
              key={t.id}
              tone={t.color}
              aria-label={t.title}
              onClick={() => start(t.words)}
              className="flex min-h-32 flex-col items-center justify-center rounded-3xl"
            >
              <span className="text-6xl">{t.pic}</span>
              <span className="text-2xl">🏁</span>
            </GameButton>
          ))}
        </div>
        {mine.stickers.length > 0 && (
          <p className="text-center text-3xl" aria-label="My stickers">
            {mine.stickers.join(" ")}
          </p>
        )}
      </section>
    );
  }

  const width = 100 / Math.max(lanes.length, 1);
  return (
    <section className="mx-auto flex w-full max-w-md flex-col items-center gap-3 px-4 pb-8 pt-4">
      <style>{`@keyframes race-road{to{background-position:0 80px}}@keyframes race-bump{25%{transform:rotate(-10deg)}75%{transform:rotate(10deg)}}@media(prefers-reduced-motion:reduce){.race-anim{animation:none!important}}`}</style>
      <div className="flex w-full items-center justify-between">
        {back}
        <div className="flex gap-0.5 text-2xl" aria-label={`${hits} of ${GOAL}`}>
          {Array.from({ length: GOAL }, (_, i) => (
            <span key={i} className={i < hits ? "" : "opacity-25 grayscale"}>
              🏁
            </span>
          ))}
        </div>
        <GameButton
          tone="sky"
          aria-label="Hear the word again"
          onClick={() => {
            unlockVoice();
            if (target) void speakArabic(target.ar);
          }}
          className="mr-14 flex h-14 w-14 items-center justify-center rounded-full"
        >
          <Volume2 className="h-7 w-7" />
        </GameButton>
      </div>

      {state === "done" ? (
        <div className="flex flex-col items-center gap-5 py-8 text-center">
          <Buddy happy />
          <span className="text-8xl">🏆</span>
          <span className="text-7xl motion-safe:animate-bounce">{prize}</span>
          <Car color={mine.color} stickers={mine.stickers} face={face} />
          <GameButton
            tone="mint"
            className="h-20 w-56 rounded-3xl text-4xl"
            aria-label="Race again"
            onClick={() => start(words)}
          >
            🔁 🏎️
          </GameButton>
        </div>
      ) : (
        <div className="w-full overflow-hidden rounded-3xl border-4 border-[#2b2a4c] bg-[#6cc24a]">
          <Sky happy={state === "boost"} />
          <div className="relative h-[52vh] max-h-[500px] min-h-[340px] w-full border-t-4 border-[#2b2a4c]">
            <div
              className="race-anim absolute inset-y-0 left-7 right-7 border-x-4 border-[#2b2a4c] bg-[#7b7fa8]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(to bottom, transparent 0 40px, rgba(255,255,255,.18) 40px 80px)",
                animation: `race-road ${state === "boost" ? "0.25s" : "1.2s"} linear infinite`,
              }}
            />
            <Tree className="left-0 top-6" />
            <Tree className="left-0 top-1/2" />
            <Tree className="right-0 top-1/4" />
            <Tree className="bottom-6 right-0" />
            <div className="absolute inset-y-0 left-8 right-8">
              <div className="absolute inset-0 flex">
                {lanes.map((w, i) => (
                  <button
                    key={`${target?.id}-${w.id}`}
                    type="button"
                    aria-label={w.en}
                    onClick={() => steer(i)}
                    className="flex flex-1 touch-manipulation flex-col items-center border-x-2 border-dashed border-white/40 pt-6"
                  >
                    <span
                      className={`flex h-24 w-24 max-w-full items-center justify-center rounded-[2rem] border-4 border-[#2b2a4c] bg-[#fff8e7] text-6xl shadow-[0_6px_0_#2b2a4c] ${misses >= 2 && w.id === target?.id ? "ring-8 ring-yellow-300 motion-safe:animate-pulse" : ""}`}
                    >
                      {w.pic}
                    </span>
                  </button>
                ))}
              </div>
              <div
                className="pointer-events-none absolute flex justify-center transition-all duration-500"
                style={{
                  left: `${lane * width}%`,
                  width: `${width}%`,
                  bottom: state === "boost" ? "42%" : "3%",
                }}
              >
                <div
                  className="race-anim"
                  style={{ animation: state === "bump" ? "race-bump .35s 2" : undefined }}
                >
                  <Car color={mine.color} stickers={mine.stickers} face={face} />
                </div>
              </div>
              {state === "boost" && (
                <span className="pointer-events-none absolute bottom-6 w-full text-center text-5xl">
                  ✨💨✨
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
