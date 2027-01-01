// Ocean Dive · غوصة في البحر: the first thing Ocean Explorers opens. One long sea made of the habitat
// pictures, side by side. The child drives a little submarine by tapping the water, meets animals by
// tapping them, and asks about each one with picture buttons. Everything is spoken; nothing has to be read.
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, X } from "lucide-react";
import hamadIdle from "@/assets/kitchen/cast/hamad-idle.png";
import talalIdle from "@/assets/kitchen/cast/talal-idle.png";
import yousefHappy from "@/assets/science/yousef-happy.png";
import fishSheet from "@/assets/seek-ocean/fish-swim-sheet.webp";
import { GameButton } from "@/components/game/GameButton";
import { ANIMALS, animalById } from "@/data/ocean/animals";
import { ANIMAL_ART, sceneArt } from "@/data/ocean/art";
import type { Animal, Level } from "@/data/ocean/types";
import { HABITATS, REGIONS, type Habitat, type Scene, type Secret } from "@/data/ocean/world";
import type { ChildId } from "@/lib/childProfiles";
import { sfx } from "@/lib/explorerSfx";
import { hasCall, playCall } from "@/lib/oceanCalls";
import { habitatState, type OceanProgress } from "@/lib/oceanProgress";
import { sparkle } from "@/lib/rewards";
import { isCalm } from "@/lib/familySettings";
import { cn } from "@/lib/utils";
import { AnimalSprite, INK_MS, squirts } from "./AnimalSprite";
import { OceanMap, project } from "./OceanMap";
import { hush, say, setOceanLang, useOceanLang } from "./shared";

/** Animals are drawn a little smaller than in the habitat scenes, so the submarine reads to scale. */
const SHRINK = 0.8;
/** The dive always teaches the full facts, for every child (the family's request). */
const FACTS: Level = "k1";
/** How much of a closed habitat peeks out past the last open one. */
const PEEK = 0.3;
const SUNNY = new Set(["coral-reef", "open-ocean", "arctic", "rivers"]);
const KID: Record<ChildId, { src: string; m: number }> = {
  hamad: { src: hamadIdle, m: 1.1 },
  talal: { src: talalIdle, m: 1 },
  yousef: { src: yousefHappy, m: 0.75 },
};

type Panel = { h: Habitat; s: Scene; i: number };
const PANELS: Panel[] = HABITATS.flatMap((h) => h.scenes.map((s) => ({ h, s, i: 0 }))).map(
  (p, i) => ({ ...p, i }),
);

type Pick =
  | { kind: "animal"; id: string; panel: number; x: number; y: number; w: number }
  | { kind: "secret"; secret: Secret; panel: number };
type Fx =
  | { kind: "eat"; n: number }
  | { kind: "body"; n: number; icon: string }
  | { kind: "wow"; n: number }
  | { kind: "size"; n: number }
  | { kind: "home"; n: number }
  | { kind: "call"; n: number };

// ---------- What each picture button says ----------
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const num = (n: number) => (n >= 10 ? String(Math.round(n)) : String(Math.round(n * 10) / 10));
const halves = (n: number) => Math.max(1, Math.round(n * 2) / 2);
const many = (n: number, one: string, more: string) =>
  `${n === 1 ? "one" : n === 1.5 ? "one and a half" : num(n)} ${n === 1 ? one : more}`;

export function sizeLine(a: Animal, level: Level, kidM = 1.1): string | null {
  const s = a.size;
  if (!s) return null;
  const top = s.typical?.[1] ?? s.max;
  if (!top) return null;
  const word = s.measure === "long" ? "long" : s.measure === "across" ? "wide" : "wide with my arms out";
  const metres = (m: number) => (m < 1 ? `${Math.round(m * 100)} centimeters` : `${num(m)} meters`);
  const range = s.typical
    ? `${metres(s.typical[0])} to ${metres(s.typical[1])}`
    : `up to ${metres(top)}`;
  const compare =
    top >= 12
      ? `That's as long as ${many(halves(top / 12), "school bus", "school buses")}!`
      : top >= kidM * 1.3
        ? `That's as long as ${many(halves(top / kidM), "kid", "kids")} lying head to toe!`
        : top >= 0.25
          ? "I'm smaller than you!"
          : "I'm smaller than your hand!";
  const big = level === "k1" && s.max && s.typical ? ` The biggest can reach ${metres(s.max)}.` : "";
  return level === "k1" ? `I can be ${range} ${word}. ${compare}${big}` : compare;
}
export const foodLine = (a: Animal, level: Level) =>
  level === "k1" ? a.clues.food : `I eat ${lower(a.diet.text)}.`;
export const homeLine = (a: Animal, level: Level) =>
  level === "k1"
    ? `My home is ${lower(a.homeText)}. ${a.clues.home}${a.depth ? ` ${a.depth.text}` : ""}`
    : `My home is ${lower(a.homeText)}.`;
export function bodyLine(a: Animal, n: number) {
  const list = a.adaptations;
  if (!list.length) return `Look at me! ${a.features.join(". ")}.`;
  // Each tap shows the next body part; after the last one, the child hears what to look for.
  const turn = n % (list.length + 1);
  if (turn === list.length) return `Look closely! ${a.clues.body}`;
  const x = list[turn]!;
  return `Look! I have ${x.has}. It helps me ${x.helps.replace(/\bits\b/g, "my")}.`;
}

// ---------- The dive ----------
export function OceanDive({
  child,
  level,
  progress,
  onFind,
  onMore,
  onExit,
}: {
  child: ChildId | null;
  level: Level;
  progress: OceanProgress;
  onFind: (id: string) => void;
  onMore: () => void;
  onExit: () => void;
}) {
  const [box, setBox] = useState({ w: 390, h: 700 });
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return undefined;
    const measure = () => setBox({ w: el.clientWidth || 390, h: el.clientHeight || 700 });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = box.h;
  const PW = (H * 16) / 9;

  // Every place is open in the dive (Farah, Dec 30: the whales felt missing behind the locks).
  // The habitat picker in the hub still opens them in turn.
  const openCount = useMemo(() => PANELS.length, []);
  const shut = PANELS[openCount];
  const openRight = openCount * PW;
  const worldW = openRight + (shut ? PW * PEEK : 0);
  const subW = Math.min(190, Math.max(104, Math.min(box.w * 0.3, H * 0.34)));
  const subH = subW / SUB_ASPECT;

  const [sub, setSub] = useState({ x: PW * 0.5, y: H * 0.45, left: false });
  const [cam, setCam] = useState(0);
  const [ms, setMs] = useState(0);
  const subRef = useRef(sub);
  const camRef = useRef(cam);
  subRef.current = sub;
  camRef.current = cam;
  const camFor = useCallback(
    (x: number) => Math.max(0, Math.min(worldW - box.w, x - box.w / 2)),
    [worldW, box.w],
  );
  // First layout, and whenever the screen turns: keep the submarine where it is on the picture.
  const placed = useRef(false);
  const lastH = useRef(H);
  useEffect(() => {
    if (!placed.current && box.h > 0) {
      placed.current = true;
      const x = PW * 0.5,
        y = H * 0.45;
      setSub({ x, y, left: false });
      setMs(0);
      setCam(camFor(x));
      lastH.current = H;
      return;
    }
    if (lastH.current !== H) {
      const k = H / lastH.current;
      lastH.current = H;
      setMs(0);
      setSub((s) => ({ ...s, x: s.x * k, y: s.y * k }));
      setCam((c) => Math.max(0, Math.min(worldW - box.w, c * k)));
    }
  }, [H, PW, box.w, box.h, worldW, camFor]);

  const [pick, setPick] = useState<Pick | null>(null);
  const [fx, setFx] = useState<Fx | null>(null);
  const [card, setCard] = useState<"size" | "home" | null>(null);
  const [wiggle, setWiggle] = useState(0);
  const [puffs, setPuffs] = useState<Record<string, number>>({});
  const [book, setBook] = useState(false);
  const lang = useOceanLang();
  const [hint, setHint] = useState<{ x: number; y: number } | "left" | "right" | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const bodyTurn = useRef(0);
  const spokenHabitat = useRef<string>("coral-reef");
  const idle = useRef<number>(undefined);
  const later = useRef<number>(undefined);
  const kid = KID[child ?? "hamad"];

  useEffect(() => {
    const t = window.setTimeout(
      () =>
        void say(
          progress.found.length
            ? "Welcome back, explorer! Tap the water to drive your submarine."
            : "All aboard, explorer! Tap the water to drive your submarine. Tap an animal to say hello.",
        ),
      400,
    );
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(later.current);
      hush();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Drives the submarine to a spot on the picture. Returns how long the trip takes. */
  const swim = useCallback(
    (tx: number, ty: number) => {
      const x = Math.max(subW / 2, Math.min(openRight - subW / 2, tx));
      const y = Math.max(H * 0.16, Math.min(H * 0.88, ty));
      const s = subRef.current;
      const took = Math.round(Math.min(2400, Math.max(500, Math.hypot(x - s.x, y - s.y) * 1.6)));
      const next = { x, y, left: Math.abs(x - s.x) > 4 ? x < s.x : s.left };
      subRef.current = next;
      setSub(next);
      setMs(took);
      setCam(camFor(x));
      return took;
    },
    [H, subW, openRight, camFor],
  );

  const habitatAt = (x: number) => PANELS[Math.min(PANELS.length - 1, Math.floor(x / PW))]!.h;

  // A gentle pointer after a quiet while, never a quiz: "someone is over here".
  const nudge = useCallback(() => {
    window.clearTimeout(idle.current);
    setHint(null);
    idle.current = window.setTimeout(() => {
      const spots: { x: number; y: number }[] = [];
      PANELS.slice(0, openCount).forEach((p) => {
        for (const a of p.s.animals)
          if (!progress.found.includes(a.id))
            spots.push({ x: p.i * PW + (a.x / 100) * PW, y: (a.y / 100) * H });
        for (const s of p.s.secrets)
          if (!progress.found.includes(s.id))
            spots.push({ x: p.i * PW + (s.x / 100) * PW, y: (s.y / 100) * H });
      });
      if (!spots.length) {
        if (shut) {
          setHint("right");
          void say("Swim this way to the next place!");
        }
        return;
      }
      const s = subRef.current;
      const c = camRef.current;
      const near = spots.sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0]!;
      if (near.x < c + 30) setHint("left");
      else if (near.x > c + box.w - 30) setHint("right");
      else setHint(near);
      void say("Psst! Somebody is hiding over here.");
    }, 16000);
  }, [openCount, progress.found, PW, H, shut, box.w]);
  useEffect(() => {
    nudge();
    return () => window.clearTimeout(idle.current);
  }, [nudge]);

  const meet = (key: string, line: string, at: Element | { clientX: number; clientY: number }) => {
    const fresh = !progress.found.includes(key);
    let unlock: string | null = null;
    if (fresh) {
      sparkle(at);
      sfx("chime");
      const next = PANELS[openCount];
      if (
        next &&
        habitatState({ ...progress, found: [...progress.found, key] }, next.h.id, level).open
      )
        unlock = next.h.en;
    } else sfx("pop");
    onFind(key);
    void say(line).then(() => {
      if (unlock) {
        sfx("yay");
        setOpened(unlock);
        void say(`Hooray! You opened the ${unlock}! Swim this way to explore it.`);
        window.setTimeout(() => setOpened(null), 6000);
      }
    });
  };

  const choose = (p: Pick, at: Element) => {
    nudge();
    setFx(null);
    setCard(null);
    setBook(false);
    window.clearTimeout(later.current);
    const left = p.panel * PW;
    if (p.kind === "animal") {
      const a = animalById(p.id);
      const cx = left + (p.x / 100) * PW;
      const cy = (p.y / 100) * H;
      const reach = (p.w / 200) * PW + subW * 0.45;
      const fromLeft = sub.x <= cx;
      const tx = fromLeft || cx + reach > openRight - subW / 2 ? cx - reach : cx + reach;
      swim(tx, cy);
      subRef.current = { ...subRef.current, left: tx > cx };
      setSub(subRef.current);
      setPick(p);
      setWiggle((n) => n + 1);
      spokenHabitat.current = habitatAt(cx).id;
      if (squirts(p.id)) {
        sfx("water");
        setPuffs((x) => ({ ...x, [p.id]: (x[p.id] ?? 0) + 1 }));
        later.current = window.setTimeout(() => meet(p.id, a.hello, at), INK_MS * 0.6);
      } else meet(p.id, a.hello, at);
    } else {
      const s = p.secret;
      swim(left + (s.x / 100) * PW - subW * 0.8, (s.y / 100) * H);
      setPick(p);
      if (s.art && squirts(s.art)) {
        sfx("water");
        setPuffs((x) => ({ ...x, [s.art!]: (x[s.art!] ?? 0) + 1 }));
      }
      meet(s.id, s.say, at);
    }
  };

  // ---------- Touch: tap the water to drive, drag to look around ----------
  const drag = useRef<{ x: number; y: number; cam: number; moved: boolean; id: number } | null>(
    null,
  );
  const panned = useRef(0);
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return;
    drag.current = { x: e.clientX, y: e.clientY, cam, moved: false, id: e.pointerId };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 10) return;
    if (!d.moved) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setMs(0);
    setCam(Math.max(0, Math.min(worldW - box.w, d.cam - dx)));
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    nudge();
    if (d.moved) {
      panned.current = Date.now();
      // Bring the submarine along to the middle of what the child is looking at.
      swimKeepCam(camRef.current + box.w / 2, subRef.current.y);
      return;
    }
    if ((e.target as HTMLElement).closest("[data-od-tap]")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const wx = e.clientX - rect.left + cam;
    const wy = e.clientY - rect.top;
    if (wx > openRight && shut) return gate();
    setPick(null);
    setFx(null);
    setCard(null);
    sfx("water");
    swim(wx, wy);
    const h = habitatAt(Math.min(wx, openRight - 1));
    if (h.id !== spokenHabitat.current) {
      spokenHabitat.current = h.id;
      void say(h.say.replace(/Tap the animals to meet them\.?/, "Tap an animal to say hello."));
    }
  };
  // After a drag the view already moved; only the submarine follows.
  const swimKeepCam = (tx: number, ty: number) => {
    const x = Math.max(subW / 2, Math.min(openRight - subW / 2, tx));
    const s = subRef.current;
    const next = { x, y: ty, left: Math.abs(x - s.x) > 4 ? x < s.x : s.left };
    subRef.current = next;
    setSub(next);
    setMs(900);
  };
  const step = (dir: -1 | 1) => {
    nudge();
    setPick(null);
    setFx(null);
    setCard(null);
    if (dir === 1 && sub.x >= openRight - subW && shut) return gate();
    sfx("water");
    swim(sub.x + dir * box.w * 0.6, sub.y);
    const h = habitatAt(Math.max(0, Math.min(openRight - 1, sub.x + dir * box.w * 0.6)));
    if (h.id !== spokenHabitat.current) {
      spokenHabitat.current = h.id;
      void say(h.say.replace(/Tap the animals to meet them\.?/, "Tap an animal to say hello."));
    }
  };
  const gate = () => {
    if (!shut) return;
    const s = habitatState(progress, shut.h.id, level);
    const n = s.missing || s.before!.need[level];
    sfx("bell");
    void say(
      `The ${shut.h.en} is still closed. Meet ${n} more ${n === 1 ? "friend" : "friends"} in the ${s.before!.en} to open it!`,
    );
  };

  // ---------- Picture buttons for the animal that was met ----------
  const animal = pick?.kind === "animal" ? animalById(pick.id) : null;
  const ask = (kind: Fx["kind"]) => {
    if (!animal) return;
    nudge();
    sfx("click");
    setWiggle((n) => n + 1);
    const n = (fx?.n ?? 0) + 1;
    setCard(kind === "size" || kind === "home" ? kind : null);
    switch (kind) {
      case "eat":
        setFx({ kind, n });
        void say(foodLine(animal, FACTS));
        break;
      case "body": {
        const i = bodyTurn.current++;
        const icon = animal.adaptations[i % (animal.adaptations.length + 1)]?.icon ?? "🔍";
        setFx({ kind, n, icon });
        void say(bodyLine(animal, i));
        break;
      }
      case "size":
        setFx({ kind, n });
        void say(sizeLine(animal, FACTS, kid.m) ?? "");
        break;
      case "home":
        setFx({ kind, n });
        void say(homeLine(animal, FACTS));
        break;
      case "wow":
        setFx({ kind, n });
        sfx("yay");
        void say(animal.wow);
        break;
      case "call":
        setFx({ kind, n });
        hush();
        void playCall(animal.id).then(() =>
          say(animal.crew === "whales" ? "That's how I talk to my friends!" : ""),
        );
        break;
    }
  };

  const met = ANIMALS.filter((a) => progress.found.includes(a.id)).length;
  const pickCentre =
    pick?.kind === "animal"
      ? { x: pick.panel * PW + (pick.x / 100) * PW, y: (pick.y / 100) * H, w: (pick.w / 100) * PW }
      : null;

  return (
    <section dir="ltr" className="od-stage oe-motion fixed inset-0 z-30 overflow-hidden" aria-label="Ocean Dive">
      <h1 className="sr-only">Ocean Explorers</h1>
      <div
        ref={stage}
        className="absolute inset-0 touch-none select-none overflow-clip"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
      >
        {/* The world: every open habitat side by side, then a peek of the next one. */}
        <div
          className="absolute left-0 top-0 h-full"
          style={{
            width: worldW,
            transform: `translate3d(${-cam}px,0,0)`,
            transition: ms ? `transform ${ms}ms cubic-bezier(.45,.05,.35,1)` : "none",
          }}
        >
          {PANELS.slice(0, openCount + (shut ? 1 : 0)).map((p) => {
            const locked = p.i >= openCount;
            const deep = p.h.id === "deep-ocean";
            return (
              <div
                key={`${p.h.id}-${p.s.art}`}
                className="absolute top-0 h-full overflow-hidden"
                style={{ left: p.i * PW, width: PW }}
              >
                <img
                  src={sceneArt(p.s.art)}
                  alt=""
                  draggable={false}
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover",
                    locked && "brightness-50 grayscale",
                  )}
                />
                {SUNNY.has(p.h.id) && !locked && <div className="od-rays" aria-hidden="true" />}
                {(p.h.id === "coral-reef" || p.h.id === "open-ocean") && !locked && (
                  <>
                    <span className="od-school" style={{ top: "22%", animationDelay: "-4s" }} aria-hidden="true">
                      <i style={{ backgroundImage: `url(${fishSheet})` }} />
                      <i style={{ backgroundImage: `url(${fishSheet})` }} />
                      <i style={{ backgroundImage: `url(${fishSheet})` }} />
                    </span>
                    <span className="od-school od-back" style={{ top: "58%", animationDelay: "-17s" }} aria-hidden="true">
                      <i style={{ backgroundImage: `url(${fishSheet})` }} />
                      <i style={{ backgroundImage: `url(${fishSheet})` }} />
                    </span>
                  </>
                )}
                {!locked &&
                  p.s.secrets.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      data-od-tap
                      aria-label={progress.found.includes(s.id) ? s.en : "Something to discover"}
                      onClick={(e) => {
                        if (Date.now() - panned.current < 350) return;
                        choose({ kind: "secret", secret: s, panel: p.i }, e.currentTarget);
                      }}
                      className={cn("absolute -translate-x-1/2 -translate-y-1/2 touch-manipulation rounded-[2rem]", s.art ? "z-[3]" : "z-[2]")}
                      style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` }}
                    >
                      {s.art && (
                        <span className="oe-drift grid h-full w-full place-items-center">
                          <span className="od-float grid h-full place-items-center">
                            <AnimalSprite id={s.art} state="swim" speed={0.7} puff={puffs[s.art] ?? 0} alt="" className="h-full" />
                          </span>
                        </span>
                      )}
                      {pick?.kind === "secret" && pick.secret.id === s.id && (
                        <span className="od-pop absolute left-1/2 top-0 text-5xl" aria-hidden="true">
                          {s.icon}
                        </span>
                      )}
                    </button>
                  ))}
                {!locked &&
                  p.s.animals.map((a, i) => {
                    const chosen = pick?.kind === "animal" && pick.id === a.id;
                    const isNew = !progress.found.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        data-od-tap
                        aria-label={isNew ? "Meet this animal" : animalById(a.id).en}
                        onClick={(e) => {
                          if (Date.now() - panned.current < 350) return;
                          choose({ kind: "animal", id: a.id, panel: p.i, x: a.x, y: a.y, w: a.w * SHRINK }, e.currentTarget);
                        }}
                        className="absolute z-[2] -translate-x-1/2 -translate-y-1/2 touch-manipulation"
                        style={{ left: `${a.x}%`, top: `${a.y}%`, width: `${a.w * SHRINK}%` }}
                      >
                        <span
                          className={cn("block", a.calm ? "oe-bob" : "oe-drift")}
                          style={{ animationDelay: `${-i * 2.3}s` }}
                        >
                          <span className="od-float block" style={{ animationDelay: `${-i * 1.7}s`, animationDuration: `${9 + (i % 3) * 1.5}s` }}>
                          <span
                            key={chosen ? wiggle : 0}
                            className={cn("block p-[6%]", chosen && "od-wiggle", chosen && fx?.kind === "eat" && "od-chomp")}
                          >
                            <AnimalSprite
                              id={a.id}
                              state={a.calm ? "idle" : "swim"}
                              flip={a.flip ?? false}
                              speed={chosen ? 1.4 : 0.8}
                              puff={puffs[a.id] ?? 0}
                              alt=""
                              className={cn("w-full", isNew && "oe-new", chosen && "od-chosen")}
                            />
                          </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                {/* The deep is dark: the submarine's lamp lights the way. */}
                {deep && !locked && (
                  <div className="pointer-events-none absolute inset-0 z-[3] overflow-hidden" aria-hidden="true">
                    <div
                      className="od-lamp"
                      style={{
                        width: Math.max(260, H * 0.62),
                        height: Math.max(260, H * 0.62),
                        transform: `translate3d(${sub.x - p.i * PW - Math.max(130, H * 0.31) + (sub.left ? -subW * 0.35 : subW * 0.35)}px, ${sub.y - Math.max(130, H * 0.31)}px, 0)`,
                        transition: ms ? `transform ${ms}ms cubic-bezier(.45,.05,.35,1)` : "none",
                      }}
                    />
                    {GLOW.map((g, k) => (
                      <span key={k} className="od-glowdot" style={{ left: `${g[0]}%`, top: `${g[1]}%`, animationDelay: `${-g[2]}s` }} />
                    ))}
                  </div>
                )}
                {!locked && (
                  <div className="pointer-events-none absolute inset-0 z-[4]" aria-hidden="true">
                    {[...p.s.animals, ...p.s.secrets]
                      .filter((x) => !progress.found.includes(x.id))
                      .map((x) => (
                        <span key={x.id} className="oe-twinkle absolute text-2xl" style={{ left: `${x.x}%`, top: `${x.y}%` }}>
                          ✨
                        </span>
                      ))}
                  </div>
                )}
                {locked && (
                  <button
                    type="button"
                    data-od-tap
                    onClick={gate}
                    aria-label={`Locked: ${p.h.en}`}
                    className="od-gate absolute inset-y-0 left-0 z-[5] grid touch-manipulation place-items-center"
                    style={{ width: PW * PEEK }}
                  >
                    <span className="grid place-items-center gap-1 rounded-3xl border-[3px] border-[var(--ink)] bg-card/95 px-3 py-2 text-center shadow-[0_5px_0_var(--ink)]">
                      <span className="text-4xl" aria-hidden="true">🔒</span>
                      <span className="text-3xl" aria-hidden="true">{p.h.icon}</span>
                    </span>
                  </button>
                )}
              </div>
            );
          })}

          {/* What the picture buttons show, right next to the animal. */}
          {pickCentre && fx?.kind === "eat" && animal && (
            <div key={fx.n} className="pointer-events-none absolute z-[6]" style={{ left: pickCentre.x, top: pickCentre.y }} aria-hidden="true">
              {Array.from({ length: 9 }, (_, k) => {
                const icons = [...animal.diet.icons];
                const ang = (k / 9) * Math.PI * 2;
                const r = pickCentre.w * 0.55 + 70;
                return (
                  <span
                    key={k}
                    className="od-eat absolute text-4xl"
                    style={{
                      ["--dx" as string]: `${Math.cos(ang) * r}px`,
                      ["--dy" as string]: `${Math.sin(ang) * r * 0.7}px`,
                      animationDelay: `${k * 0.12}s`,
                    }}
                  >
                    {icons[k % icons.length]}
                  </span>
                );
              })}
            </div>
          )}
          {pickCentre && fx?.kind === "body" && (
            <span
              key={fx.n}
              className="od-pop pointer-events-none absolute z-[6] grid h-24 w-24 place-items-center rounded-full border-[3px] border-[var(--ink)] bg-card text-6xl shadow-[0_0_0_8px_rgb(255_201_48/.6)]"
              style={{ left: pickCentre.x + pickCentre.w * 0.3, top: Math.max(60, pickCentre.y - pickCentre.w * 0.25 - 40) }}
              aria-hidden="true"
            >
              {fx.icon}
            </span>
          )}
          {pickCentre && fx?.kind === "wow" && (
            <div key={fx.n} className="pointer-events-none absolute z-[6]" style={{ left: pickCentre.x, top: pickCentre.y }} aria-hidden="true">
              {Array.from({ length: 10 }, (_, k) => (
                <span
                  key={k}
                  className="od-burst absolute text-3xl"
                  style={{
                    ["--dx" as string]: `${Math.cos((k / 10) * Math.PI * 2) * (pickCentre.w * 0.5 + 60)}px`,
                    ["--dy" as string]: `${Math.sin((k / 10) * Math.PI * 2) * (pickCentre.w * 0.35 + 60)}px`,
                  }}
                >
                  {k % 2 ? "⭐" : "✨"}
                </span>
              ))}
            </div>
          )}
          {pickCentre && fx?.kind === "call" && (
            <div key={fx.n} className="pointer-events-none absolute z-[6]" style={{ left: pickCentre.x, top: pickCentre.y }} aria-hidden="true">
              {[0, 1, 2].map((k) => (
                <span key={k} className="od-ring absolute" style={{ animationDelay: `${k * 0.5}s`, width: pickCentre.w * 0.9, height: pickCentre.w * 0.9 }} />
              ))}
            </div>
          )}
          {hint && typeof hint === "object" && (
            <span className="od-finger pointer-events-none absolute z-[7] text-5xl" style={{ left: hint.x, top: hint.y }} aria-hidden="true">
              👆
            </span>
          )}

          <Submarine x={sub.x} y={sub.y} w={subW} h={subH} left={sub.left} ms={ms} face={kid.src} />
        </div>
        <div className="od-bubbles pointer-events-none absolute inset-0 z-[8]" aria-hidden="true">
          {BUBBLES.map((b, k) => (
            <span key={k} style={{ left: `${b[0]}%`, width: b[1], height: b[1], animationDelay: `${-b[2] * 1.8}s`, animationDuration: `${b[3] * 1.8}s` }} />
          ))}
        </div>
        <div className="od-caustics pointer-events-none absolute inset-x-0 top-0 h-1/3" aria-hidden="true" />
      </div>

      {/* Top: back, sticker book, more games. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-3 pt-[max(.6rem,env(safe-area-inset-top))]">
        <GameButton
          tone="neutral"
          className="pointer-events-auto grid h-14 w-14 shrink-0 place-items-center rounded-full p-0"
          onClick={() => {
            hush();
            onExit();
          }}
          aria-label="Back"
        >
          <ArrowLeft className="h-6 w-6" />
        </GameButton>
        <div className="pointer-events-auto flex gap-2">
          <GameButton
            tone="neutral"
            className="grid h-14 w-14 place-items-center rounded-full p-0 text-xl font-black"
            onClick={() => {
              sfx("click");
              const next = lang === "ar" ? "en" : "ar";
              setOceanLang(next);
              void say(next === "ar" ? "Now I speak Arabic!" : "Now I speak English!");
            }}
            aria-label={lang === "ar" ? "Voice: Arabic. Tap for English" : "Voice: English. Tap for Arabic"}
            aria-pressed={lang === "ar"}
          >
            <span aria-hidden="true" lang={lang === "ar" ? "ar" : "en"}>
              {lang === "ar" ? "ع" : "EN"}
            </span>
          </GameButton>
          <GameButton
            tone="sun"
            className="flex h-14 items-center gap-1 rounded-full px-3 text-lg"
            onClick={() => {
              sfx("click");
              setBook((b) => !b);
              void say(met ? `You have met ${met} ocean friends!` : "Your sticker book! Meet animals to fill it.");
            }}
            aria-label="Sticker book"
          >
            <span aria-hidden="true">📖</span> {met}/{ANIMALS.length}
          </GameButton>
          <GameButton
            tone="sky"
            className="grid h-14 w-14 place-items-center rounded-full p-0 text-2xl"
            onClick={() => {
              hush();
              onMore();
            }}
            aria-label="More ocean games"
          >
            <span aria-hidden="true">🎮</span>
          </GameButton>
        </div>
      </div>

      {/* Swim left and right. */}
      <button
        type="button"
        onClick={() => step(-1)}
        aria-label="Swim left"
        className={cn("od-arrow left-2", hint === "left" && "od-hint", cam <= 2 && "opacity-0 pointer-events-none")}
      >
        <ChevronLeft className="h-9 w-9" />
      </button>
      <button
        type="button"
        onClick={() => step(1)}
        aria-label="Swim right"
        className={cn("od-arrow right-2", hint === "right" && "od-hint", cam >= worldW - box.w - 2 && !shut && "opacity-0 pointer-events-none")}
      >
        <ChevronRight className="h-9 w-9" />
      </button>

      {opened && (
        <div className="animate-pop-in pointer-events-none absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-full border-[3px] border-[var(--ink)] bg-[#FFF4CF] px-5 py-2 text-2xl font-black shadow-[0_5px_0_var(--ink)]" aria-live="polite">
          🔓 {opened}
        </div>
      )}

      {/* The animal's picture buttons. Every one speaks; the words are only for grown-ups. */}
      {animal && (
        <div className="animate-pop-in absolute inset-x-0 bottom-0 z-20 px-2 pb-[max(.6rem,env(safe-area-inset-bottom))]">
          <div className="relative mx-auto flex max-w-3xl items-center gap-1.5 rounded-[2rem] border-[3px] border-[var(--ink)] bg-card/95 p-2 shadow-[0_6px_0_var(--ink)] sm:gap-2">
            <button
              type="button"
              onClick={() => void say(animal.hello)}
              className="flex min-w-0 shrink-0 flex-col items-center px-1"
              aria-label={`Hear ${animal.en} again`}
            >
              <AnimalSprite id={animal.id} state="still" alt="" className="w-[2.8rem] sm:w-[3.6rem]" />
              <span className="hidden max-w-[5.5rem] truncate text-[11px] font-black leading-tight sm:block">{animal.en}</span>
              <span lang="ar" className="hidden max-w-[5.5rem] truncate font-arabic text-[11px] font-bold leading-tight sm:block">
                {animal.ar}
              </span>
            </button>
            <div className="flex min-w-0 flex-1 justify-around gap-1 overflow-x-auto py-1 pr-4 sm:pr-0">
              <Tool label="What do I eat?" icon={[...animal.diet.icons][0] ?? "🍽️"} badge="🍽️" on={fx?.kind === "eat"} onClick={() => ask("eat")} />
              <Tool label="Where do I live?" icon="🏠" on={card === "home"} onClick={() => ask("home")} />
              <Tool label="My body" icon={animal.adaptations[0]?.icon ?? "🔍"} badge="🔍" on={fx?.kind === "body"} onClick={() => ask("body")} />
              {animal.size && <Tool label="How big am I?" icon="📏" on={card === "size"} onClick={() => ask("size")} />}
              <Tool label="Wow fact" icon="⭐" on={fx?.kind === "wow"} onClick={() => ask("wow")} />
              {hasCall(animal.id) && <Tool label="Hear my call" icon="🔊" on={fx?.kind === "call"} onClick={() => ask("call")} />}
            </div>
            <button
              type="button"
              onClick={() => {
                hush();
                setPick(null);
                setFx(null);
                setCard(null);
              }}
              aria-label="Close"
              className="absolute -right-2 -top-4 grid h-10 w-10 place-items-center rounded-full border-[3px] border-[var(--ink)] bg-card sm:static sm:h-11 sm:w-11 sm:shrink-0 sm:border-0 sm:bg-muted"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {animal && card === "size" && animal.size && (
        <SizeCard animal={animal} kid={kid} onClose={() => setCard(null)} />
      )}
      {animal && card === "home" && <HomeCard animal={animal} onClose={() => setCard(null)} />}

      {book && (
        <div className="animate-pop-in absolute inset-x-2 top-[calc(max(.6rem,env(safe-area-inset-top))+4.2rem)] z-30 mx-auto max-w-3xl rounded-3xl border-[3px] border-[var(--ink)] bg-card/95 p-3 shadow-[0_6px_0_var(--ink)]">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {ANIMALS.map((a) => {
              const known = progress.found.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  aria-label={known ? `Swim to the ${a.en}` : "Not met yet"}
                  onClick={(e) => {
                    if (!known) {
                      sfx("pop");
                      void say("Keep exploring to find me!");
                      return;
                    }
                    const p = PANELS.slice(0, openCount).find((x) => x.s.animals.some((y) => y.id === a.id));
                    const spot = p?.s.animals.find((y) => y.id === a.id);
                    setBook(false);
                    if (p && spot) choose({ kind: "animal", id: a.id, panel: p.i, x: spot.x, y: spot.y, w: spot.w * SHRINK }, e.currentTarget);
                    else void say(a.hello);
                  }}
                  className="grid aspect-square place-items-center rounded-2xl bg-muted p-1"
                >
                  <AnimalSprite id={a.id} state="still" alt="" width="100%" className={cn(!known && "od-shadow")} />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function Tool({
  label,
  icon,
  badge,
  on,
  onClick,
}: {
  label: string;
  icon: string;
  badge?: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={on}
      className={cn(
        "relative grid h-[2.9rem] w-[2.9rem] shrink-0 touch-manipulation place-items-center rounded-full border-[3px] border-[var(--ink)] bg-secondary text-2xl shadow-[0_4px_0_var(--ink)] transition-transform active:translate-y-1 active:shadow-none sm:h-16 sm:w-16 sm:text-4xl",
        on && "bg-primary scale-110",
      )}
    >
      <span aria-hidden="true">{icon}</span>
      {badge && (
        <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border-2 border-[var(--ink)] bg-card text-sm" aria-hidden="true">
          {badge}
        </span>
      )}
    </button>
  );
}

// Farah's Gemini submarine, four frames of a spinning propeller.
const SUB_FRAMES = Object.entries(
  import.meta.glob<string>("@/assets/ocean-explorers/sub/swim-*.webp", {
    eager: true,
    query: "?url",
    import: "default",
  }),
)
  .sort(([x], [y]) => x.localeCompare(y, "en", { numeric: true }))
  .map(([, url]) => url);
/** Width ÷ height of one submarine frame. */
export const SUB_ASPECT = 512 / 380;

/** The child who is playing looks out of the middle window. */
function Submarine({
  x,
  y,
  w,
  h,
  left,
  ms,
  face,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  left: boolean;
  ms: number;
  face: string;
}) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (isCalm()) return undefined;
    const t = window.setInterval(() => setFrame((f) => (f + 1) % Math.max(1, SUB_FRAMES.length)), 240);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div
      className="pointer-events-none absolute left-0 top-0 z-[5]"
      style={{
        width: w,
        height: h,
        transform: `translate3d(${x - w / 2}px, ${y - h / 2}px, 0)`,
        transition: ms ? `transform ${ms}ms cubic-bezier(.45,.05,.35,1)` : "none",
      }}
      aria-hidden="true"
    >
      <div className="od-sub relative h-full w-full" style={{ transform: left ? "scaleX(-1)" : undefined }}>
        {/* headlight from the nose */}
        <svg viewBox="0 0 100 60" className="absolute overflow-visible" style={{ left: "96%", top: "37%", width: "80%", height: "60%" }}>
          <defs>
            <linearGradient id="od-beam" x1="0" x2="1">
              <stop offset="0" stopColor="#FFF6B0" stopOpacity=".75" />
              <stop offset="1" stopColor="#FFF6B0" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className="od-beam" d="M0 30 L100 4 L100 56 Z" fill="url(#od-beam)" />
        </svg>
        {SUB_FRAMES.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain"
            style={{ opacity: i === frame ? 1 : 0 }}
          />
        ))}
        <span
          className="absolute overflow-hidden rounded-full bg-[#BFEAF7]"
          style={{ left: "45.7%", top: "52.6%", width: "14.8%", aspectRatio: "1" }}
        >
          <img src={face} alt="" className="absolute left-0 top-0 w-full object-cover object-top" style={{ height: "180%" }} />
          <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,rgb(255_255_255/.55),transparent_45%)]" />
        </span>
      </div>
    </div>
  );
}

function Card({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  return (
    <div
      role="dialog"
      aria-label={label}
      className="animate-pop-in absolute inset-x-3 top-[calc(max(.6rem,env(safe-area-inset-top))+4.2rem)] z-30 mx-auto max-w-xl rounded-3xl border-[3px] border-[var(--ink)] bg-card/95 p-3 shadow-[0_6px_0_var(--ink)]"
    >
      <button type="button" onClick={onClose} aria-label="Close picture" className="absolute right-2 top-2 z-10 grid h-10 w-10 place-items-center rounded-full bg-muted">
        <X className="h-5 w-5" />
      </button>
      {children}
    </div>
  );
}

/** The animal beside the child who is playing, on one scale. */
function SizeCard({ animal, kid, onClose }: { animal: Animal; kid: { src: string; m: number }; onClose: () => void }) {
  const s = animal.size!;
  const len = s.typical?.[1] ?? s.max ?? 1;
  const art = ANIMAL_ART[animal.id];
  const aspect = art?.stillAspect ?? 1.6;
  const body = art?.body ?? 1;
  const room = 300; // drawing units across
  const scale = Math.min((room * 0.78) / len, 120 / kid.m); // units per metre
  const aw = (len * scale) / body;
  const kh = kid.m * scale;
  return (
    <Card onClose={onClose} label="How big">
      <svg viewBox={`0 0 ${room} 140`} className="mt-6 w-full">
        <line x1="0" y1="132" x2={room} y2="132" stroke="#8fcde4" strokeWidth="4" strokeDasharray="8 6" />
        <image href={kid.src} x="6" y={132 - kh} height={kh} width={kh * 0.4} preserveAspectRatio="xMidYMax meet" />
        <image
          href={art?.still ?? ""}
          x={Math.max(6 + kh * 0.4 + 6, room - aw - 6)}
          y={132 - Math.min(124, aw / aspect)}
          width={aw}
          height={Math.min(124, aw / aspect)}
          preserveAspectRatio="xMidYMax meet"
          className="od-grow"
        />
      </svg>
      {len >= 12 && (
        <div className="mt-1 flex justify-center gap-1 text-3xl" aria-hidden="true">
          {Array.from({ length: Math.min(4, Math.round(len / 12)) }, (_, k) => (
            <span key={k}>🚌</span>
          ))}
        </div>
      )}
    </Card>
  );
}

function HomeCard({ animal, onClose }: { animal: Animal; onClose: () => void }) {
  return (
    <Card onClose={onClose} label="Where I live">
      <OceanMap label="Where I live" className="mx-auto mt-6 w-full">
        {REGIONS.filter((r) => animal.regions.includes(r.id)).map((r) => {
          const [x, y] = project(r.lat, r.lon);
          return (
            <g key={r.id}>
              <circle cx={x} cy={y} r="34" fill="#FFC930" opacity=".45" className="od-pulse" />
              <circle cx={x} cy={y} r="15" fill="#FFC930" stroke="var(--ink)" strokeWidth="4" />
            </g>
          );
        })}
      </OceanMap>
    </Card>
  );
}

// Fixed sprinkles so every visit looks the same: [x%, size px, delay s, duration s].
const BUBBLES: [number, number, number, number][] = [
  [3, 10, 0, 9], [9, 16, 4, 12], [16, 8, 7, 8], [24, 12, 2, 11], [31, 18, 9, 13],
  [38, 9, 5, 9], [45, 14, 1, 12], [52, 10, 8, 10], [59, 16, 3, 14], [66, 8, 6, 9],
  [73, 12, 10, 11], [80, 18, 2, 13], [87, 9, 7, 10], [94, 14, 4, 12],
];
const GLOW: [number, number, number][] = [
  [12, 30, 0], [22, 64, 1.2], [34, 44, 2.1], [47, 78, 0.6], [58, 22, 1.7],
  [66, 56, 2.6], [76, 36, 0.9], [84, 70, 1.4], [91, 18, 2.3], [8, 82, 0.3],
];
