import { useEffect, useRef, useState } from "react";
import { BookOpen, Lock, X } from "lucide-react";
import { GameButton } from "@/components/game/GameButton";
import { animalById } from "@/data/ocean/animals";
import { sceneArt } from "@/data/ocean/art";
import type { HabitatId, Level } from "@/data/ocean/types";
import { HABITATS, habitatById, habitatFinds, type Secret } from "@/data/ocean/world";
import type { ChildId } from "@/lib/childProfiles";
import { sfx } from "@/lib/explorerSfx";
import { habitatState, type OceanProgress } from "@/lib/oceanProgress";
import { sparkle } from "@/lib/rewards";
import { cn } from "@/lib/utils";
import { AnimalSprite, INK_MS, squirts } from "./AnimalSprite";
import { Guide, Shell, say, useSay } from "./shared";

export function HabitatPicker({
  progress,
  level,
  child,
  onBack,
  onOpen,
}: {
  progress: OceanProgress;
  level: Level;
  child: ChildId | null;
  onBack: () => void;
  onOpen: (id: HabitatId) => void;
}) {
  const [line, setLine] = useState("Where shall we explore?");
  useSay(line, line);
  return (
    <Shell title="Explore Habitats" ar="استكشفوا المواطن البحرية" onBack={onBack} wide>
      <div className="my-3">
        <Guide child={child} text={line} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {HABITATS.map((h) => {
          const s = habitatState(progress, h.id, level);
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => {
                if (s.open) {
                  sfx("water");
                  onOpen(h.id);
                  return;
                }
                const n = s.missing || s.before!.need[level];
                const text = `Find ${n} more in the ${s.before!.en} to open the ${h.en}.`;
                if (text === line) void say(text);
                else setLine(text);
              }}
              aria-label={
                s.open ? `${h.en}, ${s.found} of ${s.total} found` : `${h.en}, not open yet`
              }
              className="relative aspect-[16/9] touch-manipulation overflow-hidden rounded-3xl border-[3px] border-[var(--ink)] text-left shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-none"
            >
              <img
                src={sceneArt(h.scenes[0]!.art)}
                alt=""
                className={cn(
                  "absolute inset-0 h-full w-full object-cover",
                  !s.open && "opacity-40 grayscale",
                )}
              />
              {!s.open && (
                <span className="absolute inset-0 grid place-items-center">
                  <span className="grid h-16 w-16 place-items-center rounded-full border-[3px] border-[var(--ink)] bg-card">
                    <Lock className="h-7 w-7" aria-hidden="true" />
                  </span>
                </span>
              )}
              <span className="absolute inset-x-2 bottom-2 flex items-center gap-2 rounded-2xl bg-card/95 px-3 py-1.5">
                <span className="text-2xl" aria-hidden="true">
                  {h.icon}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <b className="block truncate font-display text-lg">{h.en}</b>
                  <span
                    lang="ar"
                    className="block truncate font-arabic text-sm font-bold text-muted-foreground"
                  >
                    {h.ar}
                  </span>
                </span>
                <span className="shrink-0 font-black" aria-hidden="true">
                  {s.found === s.total ? "🏅" : "🐾"} {s.found}/{s.total}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

export function HabitatScene({
  id,
  progress,
  level,
  onBack,
  onFind,
  onRead,
}: {
  id: HabitatId;
  progress: OceanProgress;
  level: Level;
  onBack: () => void;
  onFind: (id: string) => void;
  onRead: (id: string) => void;
}) {
  const h = habitatById(id);
  const [sceneAt, setSceneAt] = useState(0);
  const scene = h.scenes[sceneAt]!;
  const [met, setMet] = useState<{ animal: string } | { secret: Secret } | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [puffs, setPuffs] = useState<Record<string, number>>({});
  const later = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(later.current), []);
  /** An octopus or squid squirts first; its card waits until the ink clears. */
  const reveal = (art: string | undefined, card: { animal: string } | { secret: Secret }) => {
    window.clearTimeout(later.current);
    if (!art || !squirts(art)) return setMet(card);
    sfx("water");
    setPuffs((p) => ({ ...p, [art]: (p[art] ?? 0) + 1 }));
    later.current = window.setTimeout(() => setMet(card), INK_MS);
  };
  const scroller = useRef<HTMLDivElement>(null);
  const finds = habitatFinds(h);
  const found = finds.filter((x) => progress.found.includes(x)).length;
  const next = HABITATS[HABITATS.findIndex((x) => x.id === id) + 1];
  useSay(h.say, id);

  // On a phone the picture is wider than the screen: start in the middle, then swipe around.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [sceneAt]);

  const meet = (key: string, line: string, at: Element) => {
    if (!progress.found.includes(key)) {
      sparkle(at);
      if (
        next &&
        !habitatState(progress, next.id, level).open &&
        habitatState({ ...progress, found: [...progress.found, key] }, next.id, level).open
      ) {
        setOpened(next.en);
        window.setTimeout(() => sfx("yay"), 300);
      }
    } else sfx("pop");
    onFind(key);
    void say(line);
  };
  const closeCard = () => {
    setMet(null);
    if (opened) void say(`You opened the ${opened}!`);
  };

  const ring = (key: string) => !progress.found.includes(key);
  return (
    <Shell
      title={h.en}
      ar={h.ar}
      onBack={onBack}
      wide
      right={
        <span
          className="shrink-0 rounded-full border-[3px] border-[var(--ink)] bg-card px-3 py-1 font-black"
          aria-label={`${found} of ${finds.length} found`}
        >
          🐾 {found}/{finds.length}
        </span>
      }
    >
      {h.scenes.length > 1 && (
        <div className="mt-2 flex gap-2" role="group" aria-label="Places">
          {h.scenes.map((s, i) => (
            <GameButton
              key={s.art}
              tone={i === sceneAt ? "sky" : "neutral"}
              className="min-h-11 flex-1 px-2 text-sm"
              aria-pressed={i === sceneAt}
              onClick={() => {
                setSceneAt(i);
                void say(i === 0 ? h.say : s.secrets[0]!.say);
              }}
            >
              {s.label}
            </GameButton>
          ))}
        </div>
      )}
      <div
        ref={scroller}
        className="my-3 min-h-0 overflow-x-auto overscroll-x-contain rounded-3xl border-[3px] border-[var(--ink)]"
      >
        <div className="relative aspect-[16/9] h-[min(62dvh,44rem)] min-w-full [@media(max-height:500px)]:h-[calc(100dvh-6rem)] md:h-auto md:w-full">
          <img
            src={sceneArt(scene.art)}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full select-none object-cover"
          />
          {scene.secrets.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-label={progress.found.includes(s.id) ? s.en : "Something to discover"}
              onClick={(e) => {
                reveal(s.art, { secret: s });
                meet(s.id, s.say, e.currentTarget);
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 touch-manipulation rounded-[2rem]"
              style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` }}
            >
              {s.art && (
                <span className="oe-drift grid h-full w-full place-items-center">
                  <AnimalSprite
                    id={s.art}
                    state="swim"
                    speed={0.7}
                    puff={puffs[s.art] ?? 0}
                    alt=""
                    className="h-full"
                  />
                </span>
              )}
              {ring(s.id) && (
                <span className="oe-twinkle absolute left-1/2 top-1/2 text-2xl" aria-hidden="true">
                  ✨
                </span>
              )}
            </button>
          ))}
          {scene.animals.map((a, i) => (
            <button
              key={a.id}
              type="button"
              aria-label={progress.found.includes(a.id) ? animalById(a.id).en : "Meet this animal"}
              onClick={(e) => {
                reveal(a.id, { animal: a.id });
                meet(a.id, animalById(a.id).hello, e.currentTarget);
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 touch-manipulation"
              style={{ left: `${a.x}%`, top: `${a.y}%`, width: `${a.w}%` }}
            >
              <span
                className={cn("block", a.calm ? "oe-bob" : "oe-drift")}
                style={{ animationDelay: `${-i * 2.3}s` }}
              >
                {/* padding makes small animals easier to tap */}
                <span className="block p-[6%]">
                  <AnimalSprite
                    id={a.id}
                    state={a.calm ? "idle" : "swim"}
                    flip={a.flip ?? false}
                    speed={0.8}
                    puff={puffs[a.id] ?? 0}
                    alt=""
                    className={cn("w-full", ring(a.id) && "oe-new")}
                  />
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <p className="text-center text-sm font-bold text-muted-foreground md:hidden [@media(max-height:500px)]:hidden">
        👈 Swipe to look around 👉
      </p>

      {met && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="You found something"
          className="fixed inset-0 z-40 grid place-items-end bg-black/30 p-3 sm:place-items-center"
          onClick={closeCard}
        >
          <div
            className="animate-pop-in relative mx-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-3xl border-[3px] border-[var(--ink)] bg-card p-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeCard}
              aria-label="Close"
              className="absolute right-2 top-2 z-10 grid h-12 w-12 place-items-center rounded-full bg-muted"
            >
              <X className="h-6 w-6" />
            </button>
            {"animal" in met ? (
              <>
                <div className="mx-auto grid h-44 place-items-center [@media(max-height:500px)]:h-28">
                  <Tappable id={met.animal} />
                </div>
                <h2 className="font-display text-2xl font-bold">{animalById(met.animal).en}</h2>
                <p lang="ar" dir="rtl" className="font-arabic text-xl font-bold">
                  {animalById(met.animal).ar}
                </p>
                <Line text={animalById(met.animal).hello} />
                <GameButton
                  tone="sky"
                  className="mt-3 inline-flex min-h-12 items-center gap-2 px-5"
                  onClick={() => onRead(met.animal)}
                >
                  <BookOpen className="h-5 w-5" /> Read more
                </GameButton>
              </>
            ) : (
              <>
                {met.secret.art ? (
                  <div className="mx-auto grid h-44 place-items-center [@media(max-height:500px)]:h-28">
                    <Tappable id={met.secret.art} />
                  </div>
                ) : (
                  <div className="text-7xl leading-tight" aria-hidden="true">
                    {met.secret.icon}
                  </div>
                )}
                <h2 className="font-display text-2xl font-bold">{met.secret.en}</h2>
                <Line text={met.secret.say} />
              </>
            )}
            {opened && (
              <p className="mt-3 rounded-2xl bg-[#FFF4CF] p-3 text-lg font-black">
                🔓 {opened} is open!
              </p>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}

/** On its card an inky animal squirts again whenever it is tapped. */
function Tappable({ id }: { id: string }) {
  const [puff, setPuff] = useState(0);
  const sprite = (
    <AnimalSprite id={id} state="swim" className="max-h-full" width={wide(id)} puff={puff} alt="" />
  );
  if (!squirts(id)) return sprite;
  return (
    <button
      type="button"
      aria-label="Squirt ink"
      onClick={() => {
        sfx("water");
        setPuff((n) => n + 1);
      }}
      className="touch-manipulation"
    >
      {sprite}
    </button>
  );
}

const wide = (id: string) =>
  id === "squid"
    ? "7.4rem"
    : ["seahorse"].includes(id)
      ? "5.5rem"
      : ["octopus", "jellyfish", "sea-star"].includes(id)
        ? "10.5rem"
        : "15rem";
function Line({ text }: { text: string }) {
  return (
    <button
      type="button"
      onClick={() => void say(text)}
      className="mt-2 w-full rounded-2xl bg-muted p-3 text-lg font-bold leading-snug"
      aria-label={`Hear again: ${text}`}
    >
      🔊 {text}
    </button>
  );
}
