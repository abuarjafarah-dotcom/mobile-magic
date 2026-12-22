// كلام يلا — Kalam Yalla: Palestinian-dialect Arabic for Hamad and Talal inside the Arabic section.
// Hub: pick a child, see the level map, streak and XP. Every level opens into its own activities.
// Nothing is locked; stars only show progress (same rule as the rest of the app).
import { useMemo, useState } from "react";
import { celebrate } from "@/lib/rewards";
import { ArrowLeft, Flame, Star } from "lucide-react";
import { GameButton } from "@/components/game/GameButton";
import {
  ALL_KALAM_WORDS,
  KALAM_LEVELS,
  KALAM_WORD_BY_ID,
  type KalamLevel,
  type KalamScenario,
  type KalamSentence,
  type KalamWord,
} from "@/data/kalam";
import hamadIdle from "@/assets/kitchen/cast/hamad-idle.png";
import talalIdle from "@/assets/kitchen/cast/talal-idle.png";
import { stopArabicVoice } from "@/lib/arabicVoice";
import {
  KALAM_PLAYERS,
  levelStars,
  useKalamProgress,
  type KalamPlayer,
  type KalamPlayerProgress,
} from "@/lib/kalamProgress";
import {
  CardsActivity,
  DialogueActivity,
  PickActivity,
  SayActivity,
  SentenceActivity,
  shuffle,
  type ActivityResult,
} from "./activities";
import { WordRace } from "./WordRace";

const CAST: Record<KalamPlayer, { src: string; name: string }> = {
  hamad: { src: hamadIdle, name: "Hamad" },
  talal: { src: talalIdle, name: "Talal" },
};

type Activity =
  | { kind: "cards" }
  | { kind: "pick" }
  | { kind: "say" }
  | { kind: "scn"; scenario: KalamScenario }
  | { kind: "sen"; sentence: KalamSentence };

type Route =
  | { name: "hub" }
  | { name: "level"; levelId: string }
  | { name: "run"; levelId: string; activity: Activity }
  | { name: "review" }
  | { name: "race" };

/** Days in a row up to today (or yesterday, so an unfinished today still counts). */
function streakDays(days: readonly string[]): number {
  const key = (d: Date) => d.toISOString().slice(0, 10);
  const d = new Date();
  if (!days.includes(key(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.includes(key(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

const learnedIn = (p: KalamPlayerProgress, words: KalamWord[]) =>
  words.filter((w) => p.learned.includes(w.id)).length;

export function KalamYalla({ onExit }: { onExit: () => void }) {
  const { store, me, setPlayer, record } = useKalamProgress();
  const [route, setRoute] = useState<Route>({ name: "hub" });
  const [grownUp, setGrownUp] = useState(false);
  const [cheer, setCheer] = useState<string | null>(null);

  const level = (id: string) => KALAM_LEVELS.find((l) => l.id === id)!;
  const streak = useMemo(() => streakDays(me.days), [me.days]);
  const totalLearned = me.learned.length;
  const reviewWords = useMemo(
    () => me.learned.map((id) => KALAM_WORD_BY_ID.get(id)).filter((w): w is KalamWord => Boolean(w)),
    [me.learned],
  );

  const goHub = () => {
    stopArabicVoice();
    setRoute({ name: "hub" });
  };
  const goLevel = (levelId: string) => {
    stopArabicVoice();
    setRoute({ name: "level", levelId });
  };

  const finish = (levelId: string, result: ActivityResult) => {
    record({
      learned: result.learned,
      done: result.done,
      xp: result.xp,
    });
    setCheer(`⭐ +${result.xp} XP`);
    window.setTimeout(() => setCheer(null), 1600);
    goLevel(levelId);
    celebrate({ game: "kalam", stars: 3 });
  };

  const header = (title: string, back: () => void) => (
    <div className="mb-4 flex items-center justify-between gap-3">
      <GameButton
        tone="neutral"
        aria-label="Back"
        onClick={back}
        className="flex h-12 w-12 items-center justify-center rounded-full"
      >
        <ArrowLeft className="h-6 w-6" />
      </GameButton>
      <h2 className="text-center text-2xl font-black">{title}</h2>
      <GameButton
        tone="neutral"
        aria-pressed={grownUp}
        onClick={() => setGrownUp((v) => !v)}
        className="rounded-full px-3 py-2 text-xs"
      >
        {grownUp ? "Grown-up ✓" : "Grown-up"}
      </GameButton>
    </div>
  );

  // ---------- Run an activity ----------
  if (route.name === "run") {
    const lv = level(route.levelId);
    const back = () => goLevel(lv.id);
    const a = route.activity;
    const words = lv.words;
    const pool = words.length >= 3 ? words : ALL_KALAM_WORDS;
    const body =
      a.kind === "cards" ? (
        <CardsActivity
          words={words}
          showMeaning={grownUp}
          onDone={(r) => finish(lv.id, r)}
        />
      ) : a.kind === "pick" ? (
        <PickActivity
          words={words}
          pool={pool}
          onDone={(r) => finish(lv.id, r)}
        />
      ) : a.kind === "say" ? (
        <SayActivity words={words} onDone={(r) => finish(lv.id, r)} />
      ) : a.kind === "scn" ? (
        <DialogueActivity scenario={a.scenario} onDone={(r) => finish(lv.id, r)} />
      ) : (
        <SentenceActivity sentence={a.sentence} onDone={(r) => finish(lv.id, r)} />
      );
    return (
      <section className="mx-auto w-full max-w-2xl px-4 pb-16 pt-4">
        {header(lv.title, back)}
        {body}
      </section>
    );
  }

  // ---------- Word race ----------
  if (route.name === "race") {
    return (
      <WordRace
        key={store.player}
        player={store.player}
        face={CAST[store.player].src}
        onExit={goHub}
        onFinish={(learned) => record({ learned, xp: learned.length })}
      />
    );
  }

  // ---------- Review ----------
  if (route.name === "review") {
    return (
      <section className="mx-auto w-full max-w-2xl px-4 pb-16 pt-4">
        {header("Review", goHub)}
        <PickActivity
          words={reviewWords}
          pool={reviewWords.length >= 3 ? reviewWords : ALL_KALAM_WORDS}
          onDone={(r) => {
            record({ xp: r.xp });
            setCheer(`⭐ +${r.xp} XP`);
            window.setTimeout(() => setCheer(null), 1600);
            goHub();
          }}
        />
      </section>
    );
  }

  // ---------- Level page ----------
  if (route.name === "level") {
    const lv = level(route.levelId);
    const p = me;
    const stars = levelStars(p, lv.id);
    return (
      <section className="mx-auto w-full max-w-2xl px-4 pb-16 pt-4">
        {header(lv.title, goHub)}
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="text-7xl" aria-hidden="true">
            {lv.pic}
          </span>
          <span lang="ar" dir="rtl" className="font-arabic text-3xl font-black">
            {lv.ar}
          </span>
          <Stars count={stars} />
        </div>
        <div className="grid gap-3">
          {lv.words.length > 0 && (
            <>
              <ActivityButton
                emoji="🃏"
                label="Cards"
                detail={`${learnedIn(p, lv.words)} / ${lv.words.length} learned`}
                onClick={() => setRoute({ name: "run", levelId: lv.id, activity: { kind: "cards" } })}
              />
              <ActivityButton
                emoji="👀"
                label="Find the picture"
                detail="Listen, then tap the picture"
                onClick={() => setRoute({ name: "run", levelId: lv.id, activity: { kind: "pick" } })}
              />
              <ActivityButton
                emoji="🗣️"
                label="Say it!"
                detail="Say each word out loud"
                onClick={() => setRoute({ name: "run", levelId: lv.id, activity: { kind: "say" } })}
              />
            </>
          )}
          {(lv.scenarios ?? []).map((s) => (
            <ActivityButton
              key={s.id}
              emoji={s.pic}
              label={s.title}
              detail={p.done.includes(`scn:${s.id}`) ? "Done ✓" : "Talk with Kalam"}
              onClick={() => setRoute({ name: "run", levelId: lv.id, activity: { kind: "scn", scenario: s } })}
            />
          ))}
          {(lv.sentences ?? []).map((s) => (
            <ActivityButton
              key={s.id}
              emoji={s.pic}
              label={s.en}
              detail={p.done.includes(`sen:${s.id}`) ? "Done ✓" : "Put the words in order"}
              onClick={() => setRoute({ name: "run", levelId: lv.id, activity: { kind: "sen", sentence: s } })}
            />
          ))}
        </div>
        {grownUp && lv.words.length > 0 && (
          <ul className="mt-6 grid grid-cols-2 gap-2 text-sm font-bold text-muted-foreground">
            {lv.words.map((w) => (
              <li key={w.id}>
                {w.pic} {w.tr} · {w.en}
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  // ---------- Hub ----------
  return (
    <section className="mx-auto w-full max-w-3xl px-4 pb-16 pt-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <GameButton tone="neutral" aria-label="Back" onClick={onExit} className="flex h-12 w-12 items-center justify-center rounded-full">
          <ArrowLeft className="h-6 w-6" />
        </GameButton>
        <div className="text-center">
          <p className="text-sm font-black uppercase text-muted-foreground">Kalam Yalla</p>
          <h2 lang="ar" dir="rtl" className="font-arabic text-3xl font-black">
            كلام يلا
          </h2>
        </div>
        <span className="w-12" aria-hidden="true" />
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3" role="group" aria-label="Who is learning">
        {KALAM_PLAYERS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={store.player === id}
            onClick={() => setPlayer(id)}
            className={`flex items-center gap-3 rounded-3xl border-[3px] border-[var(--ink)] bg-card p-3 text-left transition-transform active:scale-95 ${store.player === id ? "ring-4 ring-primary" : ""}`}
          >
            <img src={CAST[id].src} alt="" draggable={false} className="h-14 w-14 rounded-2xl object-contain" />
            <span className="font-black">{CAST[id].name}</span>
          </button>
        ))}
      </div>

      <div className="mb-6 flex justify-center gap-3">
        <span className="flex items-center gap-2 rounded-full border-[3px] border-[var(--ink)] bg-card px-4 py-2 font-black">
          <Flame className="h-5 w-5 text-destructive" /> {streak} {streak === 1 ? "day" : "days"}
        </span>
        <span className="flex items-center gap-2 rounded-full border-[3px] border-[var(--ink)] bg-card px-4 py-2 font-black">
          <Star className="h-5 w-5 text-primary" /> {me.xp} XP
        </span>
        <span className="flex items-center gap-2 rounded-full border-[3px] border-[var(--ink)] bg-card px-4 py-2 font-black">
          🗂️ {totalLearned} words
        </span>
      </div>

      {cheer && (
        <p role="status" className="mb-4 text-center text-2xl font-black text-success">
          {cheer}
        </p>
      )}

      <GameButton
        tone="mint"
        aria-label="Word race"
        className="mb-5 flex min-h-28 w-full flex-col items-center justify-center rounded-3xl p-4"
        onClick={() => setRoute({ name: "race" })}
      >
        <span className="text-5xl">🏎️ 💨 🏁</span>
        <span lang="ar" dir="rtl" className="font-arabic text-2xl font-black">
          سباق الكلمات
        </span>
      </GameButton>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {KALAM_LEVELS.map((lv) => (
          <LevelTile key={lv.id} lv={lv} stars={levelStars(me, lv.id)} onOpen={() => goLevel(lv.id)} />
        ))}
      </div>

      <GameButton
        tone="berry"
        disabled={me.learned.length < 2}
        className="mt-6 flex min-h-20 w-full flex-col items-center justify-center rounded-3xl p-4"
        onClick={() => setRoute({ name: "review" })}
      >
        <span className="text-3xl">🔁 ⭐</span>
        <span className="text-xl font-black">Review my words</span>
        <span className="text-sm font-bold opacity-80">
          {me.learned.length < 2 ? "Learn two words first" : `${me.learned.length} words to practice`}
        </span>
      </GameButton>
    </section>
  );
}

function LevelTile({ lv, stars, onOpen }: { lv: KalamLevel; stars: number; onOpen: () => void }) {
  return (
    <GameButton
      tone={lv.color}
      aria-label={`Level ${lv.num}: ${lv.title}`}
      onClick={onOpen}
      className="flex min-h-40 flex-col items-center justify-center gap-1 rounded-3xl p-4"
    >
      <span className="text-xs font-black uppercase opacity-80">Level {lv.num}</span>
      <span className="text-5xl" aria-hidden="true">
        {lv.pic}
      </span>
      <span className="text-lg font-black">{lv.title}</span>
      <Stars count={stars} />
    </GameButton>
  );
}

function Stars({ count }: { count: number }) {
  return (
    <span className="flex gap-1" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <Star key={n} className={`h-5 w-5 ${n <= count ? "fill-primary text-primary" : "text-muted-foreground/40"}`} />
      ))}
    </span>
  );
}

function ActivityButton({
  emoji,
  label,
  detail,
  onClick,
}: {
  emoji: string;
  label: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <GameButton
      tone="sun"
      onClick={onClick}
      className="flex min-h-20 w-full items-center gap-4 rounded-3xl px-5 py-3 text-left"
    >
      <span className="text-4xl" aria-hidden="true">
        {emoji}
      </span>
      <span className="flex flex-col">
        <span className="text-lg font-black">{label}</span>
        <span className="text-sm font-bold opacity-80">{detail}</span>
      </span>
    </GameButton>
  );
}
