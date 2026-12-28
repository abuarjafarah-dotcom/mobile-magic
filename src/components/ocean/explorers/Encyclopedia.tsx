import { useState } from "react";
import { GameButton } from "@/components/game/GameButton";
import { ANIMALS, animalById } from "@/data/ocean/animals";
import type { GameId, HabitatId, Level } from "@/data/ocean/types";
import { REGIONS, habitatById } from "@/data/ocean/world";
import type { ChildId } from "@/lib/childProfiles";
import { gameById, gamesFor, maxText, typicalText } from "@/lib/oceanGames";
import { habitatState, type OceanProgress } from "@/lib/oceanProgress";
import { cn } from "@/lib/utils";
import { AnimalSprite } from "./AnimalSprite";
import { OceanMap, project } from "./OceanMap";
import { Guide, Shell, say, useSay } from "./shared";

export function Encyclopedia({
  progress,
  child,
  level,
  onBack,
  onOpen,
  onGo,
}: {
  progress: OceanProgress;
  child: ChildId | null;
  level: Level;
  onBack: () => void;
  onOpen: (id: string) => void;
  onGo: (h: HabitatId) => void;
}) {
  const n = ANIMALS.filter((a) => progress.found.includes(a.id)).length;
  const line =
    n === ANIMALS.length
      ? "You met every animal! Tap one to read about it."
      : "Here is your animal book. Find more animals to fill it!";
  useSay(line, "book");
  return (
    <Shell
      title="Animal Encyclopedia"
      ar="موسوعة الحيوانات البحرية"
      onBack={onBack}
      wide
      right={
        <span className="shrink-0 rounded-full border-[3px] border-[var(--ink)] bg-card px-3 py-1 font-black">
          📖 {n}/{ANIMALS.length}
        </span>
      }
    >
      <div className="my-3">
        <Guide child={child} text={line} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {ANIMALS.map((a) => {
          const met = progress.found.includes(a.id);
          const h = habitatById(a.home);
          return (
            <button
              key={a.id}
              type="button"
              aria-label={met ? a.en : `Not met yet. Lives in: ${h.en}`}
              onClick={() => {
                if (met) return onOpen(a.id);
                // A shadow is an invitation: go and look for it.
                if (habitatState(progress, a.home, level).open) return onGo(a.home);
                void say(`Shh, someone is hiding in the ${h.en}. We will meet soon!`);
              }}
              className="flex touch-manipulation flex-col items-center rounded-3xl border-[3px] border-[var(--ink)] bg-card p-2 shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-none"
            >
              <span className="grid h-24 w-full place-items-center sm:h-28">
                <AnimalSprite
                  id={a.id}
                  state="still"
                  alt=""
                  width={
                    ["seahorse"].includes(a.id)
                      ? "3.2rem"
                      : ["octopus", "jellyfish", "sea-star"].includes(a.id)
                        ? "6.2rem"
                        : "min(9rem, 92%)"
                  }
                  className={cn(!met && "opacity-30 brightness-0")}
                />
              </span>
              <b className="font-display text-base leading-tight">{met ? a.en : "?"}</b>
              <span lang="ar" className="font-arabic text-sm font-bold text-muted-foreground">
                {met ? a.ar : <span aria-hidden="true">{h.icon}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </Shell>
  );
}

function Fact({
  icon,
  title,
  text,
  children,
}: {
  icon: string;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => void say(`${title}. ${text}`)}
      className="flex w-full touch-manipulation items-start gap-3 rounded-3xl border-[3px] border-[var(--ink)] bg-card p-3 text-left active:translate-y-0.5"
      aria-label={`Hear: ${title}. ${text}`}
    >
      <span
        className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-muted text-3xl"
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block font-display text-lg leading-tight">{title}</b>
        <span className="block font-bold leading-snug">{text}</span>
        {children}
      </span>
    </button>
  );
}

export function AnimalPage({
  id,
  level,
  onBack,
  onPlay,
}: {
  id: string;
  level: Level;
  onBack: () => void;
  onPlay: (g: GameId) => void;
}) {
  const a = animalById(id);
  const h = habitatById(a.home);
  const usual = typicalText(a.size);
  const most = maxText(a.size);
  const sizeText =
    [usual && `Usually ${usual}.`, most && `Can be ${most}.`, a.size?.note]
      .filter(Boolean)
      .join(" ") || "Each kind of moray eel is a different size.";
  const full = level === "k1";
  const [puff, setPuff] = useState(0);
  useSay(a.hello, id);
  return (
    <Shell title={a.en} ar={a.ar} onBack={onBack} wide>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setPuff((n) => n + 1);
            void say(a.hello);
          }}
          aria-label={`Hear: ${a.hello}`}
          className="relative grid min-h-52 place-items-center overflow-hidden rounded-3xl border-[3px] border-[var(--ink)] bg-gradient-to-b from-[#D5F1FA] to-[#7CC6E2] p-4 sm:min-h-72"
        >
          <AnimalSprite
            id={a.id}
            state="swim"
            puff={puff}
            width={
              a.id === "seahorse"
                ? "7rem"
                : ["octopus", "jellyfish", "sea-star"].includes(a.id)
                  ? "min(13rem,60%)"
                  : "min(26rem,92%)"
            }
          />
          <span className="mt-3 rounded-2xl bg-card/95 px-4 py-2 text-lg font-extrabold">
            🔊 {a.hello}
          </span>
        </button>
        <div className="grid content-start gap-3">
          <Fact icon="🤩" title="Wow!" text={a.wow} />
          <Fact icon={h.icon} title="Home" text={`${a.homeText}.`} />
          <Fact
            icon={a.diet.icons.match(/\p{Extended_Pictographic}/u)?.[0] ?? "🍽️"}
            title="Food"
            text={`${a.diet.text}.`}
          />
        </div>
        <Fact icon="📏" title="Size" text={sizeText} />
        <Fact
          icon="💪"
          title="Superpower"
          text={`It has ${a.adaptations[0]!.has}. This helps it ${a.adaptations[0]!.helps}.`}
        />
        {full &&
          a.adaptations
            .slice(1)
            .map((x) => (
              <Fact
                key={x.has}
                icon={x.icon}
                title="Another superpower"
                text={`It has ${x.has}. This helps it ${x.helps}.`}
              />
            ))}
        {full && <Fact icon="🔍" title="Look closely" text={`${a.features.join(". ")}.`} />}
        {full && a.depth && <Fact icon="🤿" title="Diving" text={a.depth.text} />}
        <button
          type="button"
          onClick={() => void say(`Where in the world? ${a.range}.`)}
          className="rounded-3xl border-[3px] border-[var(--ink)] bg-card p-3 text-left lg:col-span-2"
          aria-label={`Hear where it lives: ${a.range}`}
        >
          <b className="font-display text-lg">🗺️ Where in the world?</b>
          <span className="block font-bold leading-snug">{a.range}.</span>
          <OceanMap label={`Map: ${a.range}`} className="mx-auto mt-2 w-full max-w-2xl">
            {REGIONS.filter((r) => a.regions.includes(r.id)).map((r) => {
              const [x, y] = project(r.lat, r.lon);
              return (
                <g key={r.id}>
                  <circle cx={x} cy={y} r="30" fill="#FFC930" opacity=".45" />
                  <circle cx={x} cy={y} r="14" fill="#FFC930" stroke="var(--ink)" strokeWidth="4" />
                </g>
              );
            })}
          </OceanMap>
        </button>
      </div>
      <h2 className="mb-2 mt-5 font-display text-xl font-bold">
        Play with the {a.en.charAt(0).toLowerCase() + a.en.slice(1)}’s friends
      </h2>
      <div className="flex flex-wrap gap-2">
        {gamesFor(a).map((g) => (
          <GameButton key={g} tone="sun" className="min-h-12 px-4" onClick={() => onPlay(g)}>
            <span aria-hidden="true">{gameById(g).icon}</span> {gameById(g).en}
          </GameButton>
        ))}
      </div>
      <details className="mt-5 rounded-2xl bg-card/80 p-3 text-sm font-bold">
        <summary className="min-h-8 cursor-pointer">
          For grown-ups: where these facts come from
        </summary>
        <p className="mt-1">
          {a.factsFor ? `The numbers are for ${a.factsFor}. ` : ""}“Usually” is the usual adult
          size; “can be up to” is the largest size the source gives.
        </p>
        <ul className="mt-1 list-disc pl-5">
          {a.sources.map((s) => (
            <li key={s.url}>
              <a className="underline" href={s.url} target="_blank" rel="noreferrer">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </Shell>
  );
}
