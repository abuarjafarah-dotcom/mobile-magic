import { useMemo, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { GameButton } from "@/components/game/GameButton";
import { sceneArt, ANIMAL_ART } from "@/data/ocean/art";
import { animalById } from "@/data/ocean/animals";
import type { Crew, GameId, Level } from "@/data/ocean/types";
import { REGIONS } from "@/data/ocean/world";
import type { ChildId } from "@/lib/childProfiles";
import { sfx } from "@/lib/explorerSfx";
import {
  buildGame,
  compareSize,
  gameById,
  sayLength,
  type ChoiceRound,
  type JourneyRound,
  type Option,
  type OrderRound,
  type PlaceRound,
  type Round,
} from "@/lib/oceanGames";
import { celebrate, sparkle } from "@/lib/rewards";
import { cn } from "@/lib/utils";
import { AnimalSprite } from "./AnimalSprite";
import { OceanMap, project } from "./OceanMap";
import { Guide, Shell, say, useDragDrop, useSay } from "./shared";

/** `help` 0 = first try. 1 = another clue. 2+ = the answer glows and is explained, and the child still taps it. */
type Play<R> = {
  round: R;
  level: Level;
  solved: boolean;
  onRight: () => void;
  onOops: (line: string) => void;
  onLine: (line: string) => void;
  help: number;
};

/** Runs any game: asks, listens, gives kinder and kinder help, and lets the child move on when ready. */
export function GamePlay({
  game,
  crew,
  level,
  child,
  onBack,
  onMeet,
  onDone,
  onReplay,
}: {
  game: GameId;
  crew: Crew;
  level: Level;
  child: ChildId | null;
  onBack: () => void;
  onMeet: (ids: string[]) => void;
  onDone: (g: GameId) => void;
  onReplay: () => void;
}) {
  const rounds = useMemo(() => buildGame(game, crew, level), [game, crew, level]);
  const [at, setAt] = useState(0);
  const [help, setHelp] = useState(0);
  const [solved, setSolved] = useState(false);
  const round = rounds[at]!;
  const opening =
    round.kind === "choice" && round.style === "talk" && round.open > 0
      ? `${round.clues[0]!.text} ${round.ask}`
      : round.ask;
  const [line, setLine] = useState(opening);
  const g = gameById(game);
  const top = useRef<HTMLDivElement>(null);
  useSay(opening, String(at));

  const start = (i: number, list: Round[]) => {
    const r = list[i]!;
    setAt(i);
    setHelp(0);
    setSolved(false);
    setLine(
      r.kind === "choice" && r.style === "talk" && r.open > 0
        ? `${r.clues[0]!.text} ${r.ask}`
        : r.ask,
    );
    top.current?.scrollIntoView({ block: "start" });
  };
  const right = () => {
    if (solved) return;
    setSolved(true);
    setLine(round.explain);
    sparkle();
    onMeet(round.meets);
    void say(`${["You found it!", "Great exploring!", "Nice thinking!"][at % 3]} ${round.explain}`);
  };
  const oops = (text: string) => {
    sfx("pop");
    const n = help + 1;
    setHelp(n);
    let full = text;
    if (round.kind === "choice") {
      const clue = round.clues[round.open + n - 1];
      if (clue && round.style === "talk")
        full = round.about ? `${text} Remember, it says: ${clue.text}` : `${text} ${clue.text}`;
    }
    if (n >= 2) full = `${full} Look for the glowing one!`;
    setLine(full);
    void say(full);
  };
  const next = () => {
    if (at + 1 < rounds.length) return start(at + 1, rounds);
    onDone(game);
    void say("Amazing exploring!");
    celebrate({ game: "ocean-explorers", stars: 3, silent: true, onAgain: onReplay });
    onBack();
  };

  const props = {
    level,
    solved,
    onRight: right,
    onOops: oops,
    onLine: (t: string) => {
      setLine(t);
      void say(t);
    },
    help,
  };
  const key = String(at);
  return (
    <Shell
      title={g.en}
      ar={g.ar}
      onBack={onBack}
      wide
      right={
        <span
          className="hidden shrink-0 gap-1.5 min-[420px]:flex"
          role="img"
          aria-label={`Round ${at + 1} of ${rounds.length}`}
        >
          {rounds.map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-3.5 w-3.5 rounded-full border-2 border-[var(--ink)]",
                i < at || (i === at && solved) ? "bg-success" : i === at ? "bg-primary" : "bg-card",
              )}
            />
          ))}
        </span>
      }
    >
      <div ref={top} className="my-3 scroll-mt-4">
        <Guide child={child} text={line} mood={solved ? "yay" : help ? "hint" : "ask"} />
      </div>
      <div className="flex-1">
        {round.kind === "choice" && <Choice key={key} round={round} {...props} />}
        {round.kind === "place" && <Place key={key} round={round} {...props} />}
        {round.kind === "order" && <Order key={key} round={round} {...props} />}
        {round.kind === "journey" && <JourneyMap key={key} round={round} {...props} />}
      </div>
      {solved && (
        <div className="sticky bottom-2 z-30 mt-3 flex justify-center">
          <GameButton
            tone="mint"
            className="animate-pop-in inline-flex min-h-16 items-center gap-2 px-8 text-xl"
            onClick={next}
          >
            {at + 1 < rounds.length ? (
              <>
                Next <ArrowRight className="h-6 w-6" />
              </>
            ) : (
              <>
                Done <Check className="h-6 w-6" />
              </>
            )}
          </GameButton>
        </div>
      )}
    </Shell>
  );
}

const tall = (id: string) => (ANIMAL_ART[id]?.stillAspect ?? 1) < 1.3;
/** The picture for an option: an animal, or a big symbol. */
function Pic({ o, big, live }: { o: Option; big?: boolean; live?: boolean }) {
  if (!o.animal)
    return (
      <span aria-hidden="true" className={big ? "text-7xl leading-none" : "text-5xl leading-none"}>
        {o.icon}
      </span>
    );
  const w = (ANIMAL_ART[o.animal]?.stillAspect ?? 1) < 0.8 ? "34%" : tall(o.animal) ? "62%" : "96%";
  return (
    <AnimalSprite
      id={o.animal}
      state={live ? "swim" : "idle"}
      puff={live ? 1 : 0}
      speed={0.8}
      alt=""
      width={w}
    />
  );
}
const card =
  "relative touch-manipulation select-none rounded-3xl border-[3px] border-[var(--ink)] bg-card p-2 shadow-[0_5px_0_var(--ink)] transition-[opacity,transform] active:translate-y-1 active:shadow-none";
const glow = "oe-glow";

function Choice({ round, solved, onRight, onOops, help, level }: Play<ChoiceRound>) {
  const [tried, setTried] = useState<string[]>([]);
  const [opened, setOpened] = useState<number[]>([]);
  const file = round.style === "file";
  const shown = file
    ? round.clues.map((_, i) => i)
    : round.clues
        .map((_, i) => i)
        .filter((i) => i < round.open + help || (solved && round.open > 0));
  const pictures = round.options.every((o) => o.animal);
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-start">
      <div className="grid gap-2">
        {round.about && (
          <div className="mx-auto grid w-full max-w-xs place-items-center">
            <Pic o={{ id: round.about, label: "", animal: round.about }} live />
          </div>
        )}
        <div className={cn("grid gap-2", file && "grid-cols-2")}>
          {shown.map((i) => {
            const c = round.clues[i]!;
            const open = !file || opened.includes(i) || solved || help >= 2;
            return (
              <button
                key={i}
                type="button"
                aria-label={open ? `Hear: ${c.text}` : `Open the ${c.title} clue`}
                onClick={() => {
                  if (!open) sfx("rustle");
                  if (file) setOpened((l) => (l.includes(i) ? l : [...l, i]));
                  void say(c.text);
                }}
                className={cn(
                  "animate-pop-in flex min-h-16 touch-manipulation items-center gap-2 rounded-2xl border-[3px] border-[var(--ink)] p-2 text-left",
                  open ? "bg-card" : "justify-center bg-primary",
                )}
              >
                <span className="text-3xl" aria-hidden="true">
                  {c.icon}
                </span>
                {open ? (
                  <span className="text-sm font-extrabold leading-snug sm:text-base">{c.text}</span>
                ) : (
                  <b className="font-display text-lg">{c.title}</b>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div
        className={cn(
          "grid gap-3",
          pictures
            ? round.options.length === 3 && level === "prek"
              ? "grid-cols-2 sm:grid-cols-3"
              : "grid-cols-2"
            : "grid-cols-1",
        )}
      >
        {round.options.map((o) => {
          const yes = o.id === round.answer;
          const out = tried.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              disabled={solved}
              aria-label={o.label}
              onClick={() => {
                if (yes) return onRight();
                setTried((t) => [...t, o.id]);
                onOops(round.whyNot[o.id] ?? "Let's look again.");
              }}
              className={cn(
                card,
                pictures
                  ? "grid min-h-32 place-items-center sm:min-h-40"
                  : "flex min-h-20 items-center gap-3 text-left",
                out && !yes && "opacity-45",
                solved && (yes ? "bg-[#E4F8E4]" : "opacity-40"),
                help >= 2 && yes && !solved && glow,
              )}
            >
              <span className={pictures ? "grid min-h-20 w-full place-items-center" : "shrink-0"}>
                <Pic o={o} live={solved && yes} />
              </span>
              <span
                className={cn(
                  "font-display font-bold leading-tight",
                  pictures ? "text-base" : "text-lg",
                )}
              >
                {o.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Place({ round, solved, onRight, onOops, help }: Play<PlaceRound>) {
  const answer = (t: string) => {
    if (solved) return;
    if (t === round.answer) onRight();
    else onOops(round.whyNot[t] ?? round.hint);
  };
  const { bind, over } = useDragDrop(
    (_, t) => answer(t),
    () => void say(`${round.item.label}. ${round.ask}`),
  );
  const item = (
    <button
      type="button"
      aria-label={`${round.item.label}. Drag it, or tap a place.`}
      {...bind(round.item.id, solved)}
      className={cn(
        "oe-grab mx-auto grid w-56 max-w-full touch-none place-items-center rounded-3xl p-2",
        !solved && "k-breathe",
        solved && "pointer-events-none",
      )}
    >
      <Pic o={round.item} big live />
      <span className="mt-1 rounded-full bg-card/95 px-3 py-0.5 font-display font-bold">
        {round.item.label}
      </span>
    </button>
  );
  const lit = (id: string) =>
    cn(
      over === id && "scale-[1.03] ring-4 ring-primary",
      help >= 2 && id === round.answer && !solved && glow,
      solved && id !== round.answer && "opacity-40",
    );

  if (round.board === "map")
    return (
      <div className="grid gap-2">
        {item}
        <div className="overflow-hidden rounded-3xl border-[3px] border-[var(--ink)] bg-card p-1">
          <div className="relative mx-auto" style={{ maxWidth: "calc(58dvh * 1.92)" }}>
            <OceanMap label="World map" className="block w-full" />
            {round.targets.map((t, i) => {
              const r = REGIONS.find((x) => x.id === t.id)!;
              const [x, y] = project(r.lat, r.lon);
              return (
                <button
                  key={t.id}
                  type="button"
                  data-drop={t.id}
                  onClick={() => answer(t.id)}
                  aria-label={t.label}
                  className={cn(
                    "absolute grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 touch-manipulation place-items-center rounded-full border-[3px] border-[var(--ink)] bg-primary font-display text-2xl font-black sm:h-16 sm:w-16",
                    lit(t.id),
                    solved && t.id === round.answer && "bg-success",
                  )}
                  style={{ left: `${x / 10}%`, top: `${y / 5.2}%` }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {round.targets.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => void say(t.label)}
              className="min-h-11 rounded-full border-2 border-[var(--ink)] bg-card px-3 font-bold"
              aria-label={`Hear: ${t.label}`}
            >
              {i + 1}. {t.label}
            </button>
          ))}
        </div>
      </div>
    );

  if (round.board === "depth")
    return (
      <div className="grid gap-3">
        {item}
        <div className="overflow-hidden rounded-3xl border-[3px] border-[var(--ink)]">
          {round.targets.map((t, i) => (
            <button
              key={t.id}
              type="button"
              data-drop={t.id}
              onClick={() => answer(t.id)}
              aria-label={t.label}
              className={cn(
                "relative flex min-h-24 w-full touch-manipulation items-center gap-3 px-4 text-left font-display text-xl font-bold",
                t.id === "sunlight"
                  ? "bg-[#8ED6EE] text-[var(--ink)]"
                  : t.id === "twilight"
                    ? "bg-[#2F6EA3] text-white"
                    : "bg-[#132B4F] text-white",
                i > 0 && "border-t-[3px] border-[var(--ink)]",
                help >= 2 && t.id === round.answer && !solved && glow,
                over === t.id && "brightness-125",
                solved && t.id !== round.answer && "opacity-60",
              )}
            >
              <span className="text-4xl" aria-hidden="true">
                {t.icon}
              </span>
              <span className="min-w-0 flex-1">
                {t.label}
                {t.note && <small className="block font-sans text-sm font-bold">{t.note}</small>}
              </span>
              {solved && t.id === round.answer && (
                <span className="w-28 shrink-0 sm:w-40">
                  <AnimalSprite id={round.item.animal!} state="swim" alt="" width="100%" />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    );

  return (
    <div className="grid gap-3">
      {item}
      <div
        className={cn(
          "grid gap-3",
          round.targets.length === 4 || round.targets.length === 2
            ? "grid-cols-2"
            : "grid-cols-2 sm:grid-cols-3",
          round.targets.length === 4 && "lg:grid-cols-4",
        )}
      >
        {round.targets.map((t) => (
          <button
            key={t.id}
            type="button"
            data-drop={t.id}
            onClick={() => answer(t.id)}
            aria-label={t.label}
            className={cn(
              card,
              "overflow-hidden p-0",
              t.scene ? "aspect-[4/3]" : "grid min-h-36 place-items-center p-3",
              lit(t.id),
              solved && t.id === round.answer && "bg-[#E4F8E4]",
            )}
          >
            {t.scene ? (
              <img
                src={sceneArt(t.scene)}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <span className="text-6xl" aria-hidden="true">
                {t.icon}
              </span>
            )}
            {t.scene && solved && t.id === round.answer && round.item.animal && (
              <AnimalSprite
                id={round.item.animal}
                state="swim"
                alt=""
                x={50}
                y={36}
                width={tall(round.item.animal) ? "34%" : "66%"}
              />
            )}
            <span
              className={cn(
                "font-display text-base font-bold leading-tight",
                t.scene && "absolute inset-x-1.5 bottom-1.5 rounded-xl bg-card/95 px-2 py-1",
              )}
            >
              {t.label}
              {t.note && (
                <small className="block font-sans text-xs font-bold leading-tight text-muted-foreground">
                  {t.note}
                </small>
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Order({ round, solved, onRight, onOops, onLine, help }: Play<OrderRound>) {
  const [placed, setPlaced] = useState<string[]>([]);
  const want = round.order[placed.length];
  const put = (id: string) => {
    if (solved || placed.includes(id)) return;
    if (id !== want)
      return onOops(
        round.style === "size"
          ? `${round.whyNot[id]} Look for ${placed.length ? "the next smallest" : "the smallest"}.`
          : placed.length
            ? round.whyNot[id]!
            : "Good try! Start with the one that doesn't eat anybody.",
      );
    const list = [...placed, id];
    setPlaced(list);
    if (list.length === round.order.length) onRight();
    else {
      sfx("click");
      onLine(round.says[id]!);
    }
  };
  const { bind, over } = useDragDrop((id) => put(id), put);
  const opt = (id: string) => round.items.find((i) => i.id === id)!;
  const n = round.order.length;
  return (
    <div className="grid gap-4">
      <div className="rounded-3xl border-[3px] border-[var(--ink)] bg-card/80 p-2">
        <div className="flex justify-between px-2 text-sm font-black">
          <span>{round.ends[0]}</span>
          <span>{round.ends[1]}</span>
        </div>
        <ol
          className="mt-1 grid gap-1"
          style={{ gridTemplateColumns: `repeat(${n}, minmax(0,1fr))` }}
        >
          {round.order.map((_, i) => {
            const id = placed[i];
            const next = i === placed.length;
            return (
              <li
                key={i}
                data-drop="line"
                className={cn(
                  "relative grid min-h-28 place-items-center rounded-2xl border-[3px] border-dashed border-[var(--ink)]/40 p-1 text-center sm:min-h-36",
                  id && "border-solid border-[var(--ink)] bg-card",
                  next && !solved && "bg-primary/30",
                  next && over && "ring-4 ring-primary",
                )}
              >
                {id ? (
                  <span className="animate-pop-in grid w-full place-items-center gap-1">
                    <Pic o={opt(id)} live />
                    <b className="text-xs leading-tight sm:text-sm">{opt(id).label}</b>
                  </span>
                ) : (
                  <span
                    className="font-display text-3xl font-black opacity-40"
                    aria-label={`Spot ${i + 1}`}
                  >
                    {i + 1}
                  </span>
                )}
                {i < n - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-3 top-1/2 z-10 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full border-2 border-[var(--ink)] bg-primary text-xs font-black"
                  >
                    {round.style === "size" ? "<" : "→"}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {round.style === "chain" && (
          <p className="mt-2 text-center text-sm font-bold">
            → means “is eaten by” (or “helps grow”)
          </p>
        )}
      </div>
      {!solved && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {round.items
            .filter((i) => !placed.includes(i.id))
            .map((i) => (
              <button
                key={i.id}
                type="button"
                aria-label={i.label}
                {...bind(i.id)}
                className={cn(
                  card,
                  "oe-grab grid min-h-32 touch-none place-items-center gap-1",
                  help >= 2 && i.id === want && glow,
                )}
              >
                <span className="grid min-h-16 w-full place-items-center">
                  <Pic o={i} />
                </span>
                <b className="font-display text-base leading-tight">{i.label}</b>
                {i.note && (
                  <span className="rounded-full bg-muted px-2 text-sm font-black">{i.note}</span>
                )}
              </button>
            ))}
        </div>
      )}
      {solved && round.style === "size" && <RealScale ids={round.order} />}
    </div>
  );
}

/** The animals drawn to one scale, so the size difference is real. */
function RealScale({ ids }: { ids: string[] }) {
  const biggest = Math.max(...ids.map((id) => compareSize(animalById(id))!));
  return (
    <figure className="rounded-3xl border-[3px] border-[var(--ink)] bg-gradient-to-b from-[#D5F1FA] to-[#7CC6E2] p-3">
      <figcaption className="mb-2 font-display text-lg font-bold">
        Their real sizes, side by side
      </figcaption>
      <div className="grid gap-2">
        {[...ids].reverse().map((id) => {
          const m = compareSize(animalById(id))!;
          // Width is body length, so the narwhal's tusk may stick out past its bar.
          const width = (m / biggest) * 74;
          return (
            <div key={id} className="flex items-center gap-2">
              <AnimalSprite
                id={id}
                state="idle"
                alt=""
                width={`${width / (ANIMAL_ART[id]?.body ?? 1)}%`}
                style={{ minWidth: 8 }}
                className="shrink-0"
              />
              <span className="text-sm font-black leading-tight">
                {animalById(id).en}
                <br />
                {sayLength(m)}
              </span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}

function JourneyMap({ round, solved, onRight, onLine }: Play<JourneyRound>) {
  const j = round.journey;
  const [stop, setStop] = useState(0);
  const pts = j.stops.map((s) => project(s.lat, s.lon));
  const [vx, vy, vw, vh] = j.view;
  const pos = (i: number) => ({
    left: `${((pts[i]![0] - vx) / vw) * 100}%`,
    top: `${((pts[i]![1] - vy) / vh) * 100}%`,
  });
  const west = pts[pts.length - 1]![0] < pts[0]![0];
  const go = () => {
    if (solved) return;
    const n = stop + 1;
    setStop(n);
    sfx("water");
    if (n === j.stops.length - 1) onRight();
    else onLine(j.stops[n]!.say);
  };
  const { bind, over } = useDragDrop(
    () => go(),
    () => onLine(j.stops[stop]!.say),
  );
  const line = (a: number, b: number) =>
    pts
      .slice(a, b + 1)
      .map((p) => p.join(","))
      .join(" ");
  return (
    <div className="grid gap-2">
      <div className="overflow-hidden rounded-3xl border-[3px] border-[var(--ink)] bg-[#A9DDF0]">
        <div
          className="relative mx-auto"
          style={{ aspectRatio: `${vw} / ${vh}`, maxWidth: `calc(62dvh * ${vw / vh})` }}
        >
          <OceanMap view={j.view} label={`Map: ${j.en}`} className="absolute inset-0 h-full w-full">
            <polyline
              points={line(0, pts.length - 1)}
              fill="none"
              stroke="#fff"
              strokeWidth="3"
              strokeDasharray="1 6"
              strokeLinecap="round"
            />
            <polyline
              points={line(0, stop)}
              fill="none"
              stroke="#E0393E"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </OceanMap>
          {j.stops.map((s, i) => (
            <button
              key={s.en}
              type="button"
              disabled={i !== stop + 1 || solved}
              {...(i === stop + 1 ? { "data-drop": "next" } : {})}
              onClick={go}
              aria-label={i === stop + 1 ? `Swim to ${s.en}` : s.en}
              className="absolute z-10 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 touch-manipulation place-items-center"
              style={pos(i)}
            >
              <span
                className={cn(
                  "grid h-12 w-12 place-items-center rounded-full border-[3px] border-[var(--ink)] text-2xl",
                  i <= stop
                    ? "bg-success"
                    : i === stop + 1
                      ? cn("bg-primary", glow, over && "scale-110")
                      : "bg-card",
                )}
                aria-hidden="true"
              >
                {s.icon}
              </span>
              <span className="absolute left-[calc(100%-.25rem)] whitespace-nowrap rounded-full bg-card/95 px-2 text-sm font-black">
                {s.en}
              </span>
            </button>
          ))}
          {/* The outer box glides between stops; the inner one follows the finger. */}
          <span
            className="pointer-events-none absolute z-20 w-28 -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-1000 sm:w-40"
            style={{ ...pos(stop), marginTop: "-2.4rem" }}
          >
            <button
              type="button"
              aria-label={`${animalById(j.animal).en}. Drag it to the glowing stop, or tap the stop.`}
              {...bind(j.animal, solved)}
              className="oe-grab pointer-events-auto block w-full touch-none"
            >
              <AnimalSprite id={j.animal} state="swim" flip={west} alt="" width="100%" />
            </button>
          </span>
        </div>
      </div>
      <p className="px-1 text-center text-sm font-bold text-muted-foreground">{j.note}</p>
    </div>
  );
}
