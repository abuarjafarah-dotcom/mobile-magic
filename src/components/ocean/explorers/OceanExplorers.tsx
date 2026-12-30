import { useEffect, useState } from "react";
import { GameButton } from "@/components/game/GameButton";
import { useActiveChild } from "@/components/family/WhoIsPlaying";
import { ANIMALS, animalById } from "@/data/ocean/animals";
import { sceneArt } from "@/data/ocean/art";
import type { Crew, GameId, HabitatId } from "@/data/ocean/types";
import { sfx } from "@/lib/explorerSfx";
import { GAMES } from "@/lib/oceanGames";
import {
  addFound,
  addPlayed,
  levelFor,
  loadOcean,
  saveOcean,
  type OceanProgress,
} from "@/lib/oceanProgress";
import { cn } from "@/lib/utils";
import { AnimalSprite } from "./AnimalSprite";
import { AnimalPage, Encyclopedia } from "./Encyclopedia";
import { GamePlay } from "./GamePlay";
import { HabitatPicker, HabitatScene } from "./Habitats";
import { OceanDive } from "./OceanDive";
import { Guide, Shell, hush, useSay } from "./shared";

type View =
  | { at: "dive" }
  | { at: "hub" }
  | { at: "habitats" }
  | { at: "scene"; id: HabitatId }
  | { at: "book" }
  | { at: "animal"; id: string; from: View }
  | { at: "games"; area: "mysteries" | "missions" }
  | { at: "play"; game: GameId; crew: Crew; from: View };

/**
 * Ocean Explorers · مستكشفو عالم البحار: opens on the Ocean Dive (drive a submarine, tap to meet animals,
 * picture buttons that speak). The hub with habitats, the encyclopedia and the games is one tap away.
 */
export function OceanExplorers({ onExit }: { onExit: () => void }) {
  const { ready, child } = useActiveChild();
  const level = levelFor(child);
  const [view, setView] = useState<View>({ at: "dive" });
  const [crew, setCrew] = useState<Crew>("whales");
  const [progress, setProgress] = useState<OceanProgress>(loadOcean);
  useEffect(() => hush, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const change = (f: (p: OceanProgress) => OceanProgress) =>
    setProgress((p) => {
      const n = f(p);
      if (n !== p) saveOcean(n);
      return n;
    });
  const meet = (ids: string[]) => change((p) => addFound(p, ids));
  const hub = () => setView({ at: "hub" });
  if (!ready) return <div className="oe-sea min-h-dvh" />;

  switch (view.at) {
    case "dive":
      return (
        <OceanDive
          child={child}
          level={level}
          progress={progress}
          onFind={(id) => meet([id])}
          onMore={hub}
          onExit={onExit}
        />
      );
    case "habitats":
      return (
        <HabitatPicker
          progress={progress}
          level={level}
          child={child}
          onBack={hub}
          onOpen={(id) => setView({ at: "scene", id })}
        />
      );
    case "scene":
      return (
        <HabitatScene
          key={view.id}
          id={view.id}
          progress={progress}
          level={level}
          onBack={() => setView({ at: "habitats" })}
          onFind={(id) => meet([id])}
          onRead={(id) => setView({ at: "animal", id, from: view })}
        />
      );
    case "book":
      return (
        <Encyclopedia
          progress={progress}
          child={child}
          level={level}
          onBack={hub}
          onOpen={(id) => setView({ at: "animal", id, from: view })}
          onGo={(id) => setView({ at: "scene", id })}
        />
      );
    case "animal":
      return (
        <AnimalPage
          id={view.id}
          level={level}
          onBack={() => setView(view.from)}
          onPlay={(game) => {
            hush();
            setView({ at: "play", game, crew: animalById(view.id).crew, from: view });
          }}
        />
      );
    case "games":
      return (
        <GamePicker
          area={view.area}
          progress={progress}
          crew={crew}
          onCrew={setCrew}
          child={child}
          onBack={hub}
          onPlay={(game) => setView({ at: "play", game, crew, from: view })}
        />
      );
    case "play":
      return (
        <GamePlay
          game={view.game}
          crew={view.crew}
          level={level}
          child={child}
          onBack={() => setView(view.from)}
          onMeet={meet}
          onDone={(g) => change((p) => addPlayed(p, g))}
          onReplay={() => setView({ ...view })}
        />
      );
    default:
      return (
        <Hub progress={progress} child={child} onExit={() => setView({ at: "dive" })} onGo={setView} />
      );
  }
}

function Hub({
  progress,
  child,
  onExit,
  onGo,
}: {
  progress: OceanProgress;
  child: ReturnType<typeof useActiveChild>["child"];
  onExit: () => void;
  onGo: (v: View) => void;
}) {
  const met = ANIMALS.filter((a) => progress.found.includes(a.id)).length;
  const played = GAMES.reduce((n, g) => n + (progress.played[g.id] ? 1 : 0), 0);
  const line = met
    ? "Welcome back, explorer! Where shall we go?"
    : "Welcome, explorer! Let's start in the coral reef.";
  useSay(line, "hub");
  const doors: {
    v: View;
    en: string;
    ar: string;
    art: string;
    animal: string;
    tag: string;
    flip?: boolean;
  }[] = [
    {
      v: { at: "habitats" },
      en: "Explore Habitats",
      ar: "استكشفوا المواطن",
      art: "coral-reef",
      animal: "sea-turtle",
      tag: "🧭",
    },
    {
      v: { at: "book" },
      en: "Animal Encyclopedia",
      ar: "موسوعة الحيوانات",
      art: "open-ocean",
      animal: "blue-whale",
      tag: `📖 ${met}/${ANIMALS.length}`,
    },
    {
      v: { at: "games", area: "mysteries" },
      en: "Ocean Mysteries",
      ar: "ألغاز المحيط",
      art: "deep-ocean",
      animal: "sperm-whale",
      tag: "🕵️",
    },
    {
      v: { at: "games", area: "missions" },
      en: "Ocean Missions",
      ar: "مهمات المحيط",
      art: "arctic",
      animal: "narwhal",
      tag: `🎯 ${played}/${GAMES.length}`,
    },
  ];
  return (
    <Shell title="Ocean Explorers" ar="مستكشفو عالم البحار" onBack={onExit} wide>
      <div className="my-3">
        <Guide child={child} text={line} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {doors.map((d) => (
          <button
            key={d.en}
            type="button"
            onClick={() => {
              sfx("water");
              onGo(d.v);
            }}
            aria-label={d.en}
            className="relative aspect-[16/8.4] touch-manipulation overflow-hidden rounded-3xl border-[3px] border-[var(--ink)] text-left shadow-[0_6px_0_var(--ink)] active:translate-y-1 active:shadow-none"
          >
            <img
              src={sceneArt(d.art)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <AnimalSprite
              id={d.animal}
              state="swim"
              speed={0.7}
              alt=""
              x={54}
              y={38}
              width={d.animal === "sea-turtle" ? "36%" : "62%"}
            />
            <span
              className="absolute right-2 top-2 rounded-full border-2 border-[var(--ink)] bg-card px-3 py-0.5 text-lg font-black"
              aria-hidden="true"
            >
              {d.tag}
            </span>
            <span className="absolute inset-x-2 bottom-2 flex items-baseline justify-between gap-2 rounded-2xl bg-card/95 px-3 py-1.5">
              <b className="font-display text-lg leading-tight sm:text-xl">{d.en}</b>
              <span lang="ar" dir="rtl" className="shrink-0 font-arabic font-bold">
                {d.ar}
              </span>
            </span>
          </button>
        ))}
      </div>
    </Shell>
  );
}

function GamePicker({
  area,
  progress,
  crew,
  onCrew,
  child,
  onBack,
  onPlay,
}: {
  area: "mysteries" | "missions";
  progress: OceanProgress;
  crew: Crew;
  onCrew: (c: Crew) => void;
  child: ReturnType<typeof useActiveChild>["child"];
  onBack: () => void;
  onPlay: (g: GameId) => void;
}) {
  const line = area === "mysteries" ? "Pick a mystery to solve!" : "Pick a mission, explorer!";
  useSay(line, area);
  return (
    <Shell
      title={area === "mysteries" ? "Ocean Mysteries" : "Ocean Missions"}
      ar={area === "mysteries" ? "ألغاز المحيط" : "مهمات المحيط"}
      onBack={onBack}
      wide
    >
      <div className="my-3">
        <Guide child={child} text={line} />
      </div>
      <div className="mb-3 grid grid-cols-2 gap-3" role="group" aria-label="Which animals?">
        {(
          [
            ["whales", "Whales & dolphins", "humpback"],
            ["reef", "Reef friends", "clownfish"],
          ] as const
        ).map(([id, label, animal]) => (
          <GameButton
            key={id}
            tone={crew === id ? "sky" : "neutral"}
            aria-pressed={crew === id}
            onClick={() => onCrew(id)}
            className="flex min-h-16 items-center justify-center gap-2 px-2 text-sm sm:text-lg"
          >
            <AnimalSprite id={animal} state="still" alt="" width="3.6rem" className="shrink-0" />{" "}
            {label}
          </GameButton>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {GAMES.filter((g) => g.area === area && g.crews.includes(crew)).map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => {
              sfx("click");
              onPlay(g.id);
            }}
            aria-label={g.en}
            className={cn(
              "relative grid min-h-40 touch-manipulation place-items-center content-center gap-1 rounded-3xl border-[3px] border-[var(--ink)] bg-card p-3 text-center shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-none",
            )}
          >
            <span className="text-6xl leading-tight" aria-hidden="true">
              {g.icon}
            </span>
            <b className="font-display text-lg leading-tight">{g.en}</b>
            <span
              lang="ar"
              dir="rtl"
              className="font-arabic text-base font-bold text-muted-foreground"
            >
              {g.ar}
            </span>
            {progress.played[g.id] ? (
              <span className="absolute right-2 top-2 text-xl" role="img" aria-label="Played">
                🏅
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </Shell>
  );
}
