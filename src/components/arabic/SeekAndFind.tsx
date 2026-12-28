import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { celebrate, sparkle } from "@/lib/rewards";
import { FamilyCharacter } from "@/components/learn/shared";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Volume2, VolumeX } from "lucide-react";
import { GameButton } from "@/components/game/GameButton";
import { CLUES, PRAISE, SEEK_SCENES, type Sea, type SeekMode, type SeekObject, type SeekScene } from "@/data/seekWorld";
import { kart } from "@/data/kitchenRecipes";
import { playSeek, preloadSeek, stopSeek, type Piece } from "@/lib/seekAudio";

const KEY = "seek-find-v1";
type Save = { found: string[]; scenes: string[]; challenges: number; stars: number };
const load = (key: string = KEY): Save => { try { return { found: [], scenes: [], challenges: 0, stars: 0, ...JSON.parse(localStorage.getItem(key) || "{}") }; } catch { return { found: [], scenes: [], challenges: 0, stars: 0 }; } };
const store = (s: Save, key: string = KEY) => { try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* ignore */ } };
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
const SET = 6;
const MODES: { id: SeekMode; icon: string }[] = [{ id: "find", icon: "🔎" }, { id: "listen", icon: "👂" }, { id: "describe", icon: "💭" }, { id: "color", icon: "🎨" }];

type Challenge = { targets: string[]; prompt: Piece[]; label: string; reveal: (o: SeekObject) => Piece[] };

function nameOf(o: SeekObject): Piece { return o.nameClip ? { url: o.nameClip, text: o.ar } : { text: o.ar }; }
function askOf(o: SeekObject): Piece[] { return o.ask ? [{ sprite: o.ask }] : [{ sprite: "wenha" }, nameOf(o)]; }
/** After a find: the name, then the fact, if the object has one. */
function revealOf(o: SeekObject): Piece[] { return [nameOf(o), ...(o.fact ? [{ text: o.fact }] : [])]; }

const PRAISE_EN = ["Well done!", "Excellent!", "Great job!", "Bravo!", "You found it!"];

function makeChallenges(scene: SeekScene, mode: SeekMode): Challenge[] {
  const objs = scene.objects;
  if (scene.lang === "en") {
    const reveal = (o: SeekObject): Piece[] => [{ en: o.en }, ...(o.enFact ? [{ en: o.enFact }] : [])];
    if (mode === "find") {
      // Guessing game: hear a fun fact, then tap who it is.
      return shuffle(objs).slice(0, SET).map((o) => ({
        // Either octopus answers the plain octopus clue.
        targets: o.id === "octopus" ? ["octopus", "octopus-camo"] : [o.id],
        label: "Who am I?",
        prompt: [{ en: `${o.enRiddle} Who am I?` }],
        reveal: (found: SeekObject) => [{ en: `It's the ${found.en.toLowerCase()}!` }],
      }));
    }
    if (mode === "listen") {
      return shuffle(objs).slice(0, SET).map((o) => {
        const label = `Where is the ${o.en.toLowerCase()}?`;
        return { targets: [o.id], label, prompt: [{ en: label }], reveal: () => reveal(o) };
      });
    }
    const pool = CLUES[mode].filter((c) => objs.some(c.match));
    return shuffle(pool).concat(shuffle(pool)).slice(0, SET).map((c) => ({
      targets: objs.filter(c.match).map((o) => o.id), label: c.en, prompt: [{ en: c.en }], reveal,
    }));
  }
  if (mode === "find" || mode === "listen") {
    return shuffle(objs).slice(0, SET).map((o) => ({
      targets: [o.id], label: mode === "find" ? `وين ${o.ar}؟` : o.ar,
      prompt: mode === "find" ? askOf(o) : [nameOf(o)],
      reveal: () => revealOf(o),
    }));
  }
  const pool = CLUES[mode].filter((c) => objs.some(c.match));
  return shuffle(pool).concat(shuffle(pool)).slice(0, SET).map((c) => ({
    targets: objs.filter(c.match).map((o) => o.id), label: c.ar, prompt: [{ text: c.ar }],
    reveal: revealOf,
  }));
}

export function SeekAndFind({ onExit }: { onExit: () => void }) {
  const [scene, setScene] = useState<SeekScene | null>(null);
  useEffect(() => { preloadSeek(); return () => stopSeek(); }, []);
  if (!scene) return <ScenePicker onExit={onExit} onPick={setScene} />;
  return <SeekPlay scene={scene} onBack={() => { stopSeek(); setScene(null); }} />;
}

function ScenePicker({ onExit, onPick }: { onExit: () => void; onPick: (s: SeekScene) => void }) {
  const save = useMemo(load, []);
  return (
    <main className="mx-auto min-h-screen max-w-3xl p-4" dir="rtl">
      <div className="flex items-center justify-between">
        <GameButton tone="neutral" className="h-12 w-12 rounded-full p-0" onClick={onExit} aria-label="Back"><ArrowLeft className="h-6 w-6 rotate-180" /></GameButton>
        <span className="rounded-full bg-card px-4 py-1 text-lg font-black shadow-sm">⭐ {save.stars}</span>
      </div>
      <div className="my-6 flex items-end justify-center gap-3">
        <img src={kart("cast/hamad-idle")} alt="" className="k-breathe h-28 object-contain -scale-x-100" />
        <div className="text-center">
          <span className="text-6xl">🔎</span>
          <h1 lang="ar" className="font-arabic text-4xl font-black">أَدُوِّر وَأَلَاقِي</h1>
        </div>
        <img src={kart("cast/talal-idle")} alt="" className="k-breathe h-28 object-contain" style={{ animationDelay: "1s" }} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SEEK_SCENES.map((s) => (
          <GameButton key={s.id} tone={s.ready ? "sun" : "neutral"} disabled={!s.ready} className="relative flex min-h-36 flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl p-3"
            onClick={() => { void playSeek([{ sprite: "intro" }, { sprite: "ready" }]); onPick(s); }} aria-label={s.en}>
            {s.bg && <img src={s.bg} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />}
            <span className="relative text-5xl">{s.icon}</span>
            <span lang="ar" className="relative font-arabic text-2xl font-black">{s.ar}</span>
            {!s.ready && <span className="relative text-xs font-bold opacity-70">قَرِيبًا</span>}
            {save.scenes.includes(s.id) && <span className="absolute left-2 top-2 rounded-full bg-card px-2 text-sm">✓</span>}
          </GameButton>
        ))}
      </div>
    </main>
  );
}

type Fx = { id: number; x: number; y: number; ok: boolean; ink?: string; quiet?: boolean };

// Reduced motion keeps the creatures where they are; the sprite frames still cycle.
const DRIFT = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : 1;

/** Where a creature is at time t (seconds). Pure, so taps and the picture always agree. */
function seaAt(s: Sea, t: number): { x: number; y: number } {
  const m = s.move;
  if (!m || !DRIFT) return { x: s.x, y: s.y };
  const k = (2 * Math.PI) / m.period;
  return { x: s.x + m.ax * Math.sin(k * t + m.phase), y: s.y + m.ay * Math.sin(k * 1.37 * t + m.phase * 1.6) };
}

/** A living creature over the background: it wanders calmly, its sprite frames cycle, and an ink squirt plays when found. */
function SeaLayer({ s, id, puff, wiggle, clock, frozenAt }: { s: Sea; id: string; puff: boolean; wiggle: boolean; clock: () => number; frozenAt: { current: Record<string, number> } }) {
  const motion = s.anim === "swim" ? "sea-swim" : s.anim === "float" ? "sea-float" : "";
  const box = useRef<HTMLDivElement>(null);
  const place = () => {
    const el = box.current;
    if (!el) return;
    const p = seaAt(s, frozenAt.current[id] ?? clock());
    el.style.left = `${p.x}%`;
    el.style.top = `${p.y}%`;
  };
  useLayoutEffect(() => {
    place();
    let raf = 0;
    const loop = () => {
      place();
      // A found creature stops where it was caught, so its ring stays on it.
      if (frozenAt.current[id] === undefined) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={box} className="pointer-events-none absolute" style={{ width: `${s.w}%`, aspectRatio: String(s.aspect), transform: "translate(-50%, -50%)" }}>
      {/* While the squirt plays it replaces the body, so the creature is never drawn twice. */}
      {puff && s.squirt && DRIFT ? (
        <div className="sea-squirt absolute left-1/2 top-0 h-full -translate-x-1/2" style={{ backgroundImage: `url(${s.squirt})`, aspectRatio: String(s.squirtAspect ?? s.aspect) }} />
      ) : (
        <div className={`h-full w-full ${wiggle ? "sea-wiggle" : ""}`}>
          <div className={`h-full w-full ${motion}`}>
            <div className={`h-full w-full ${s.frames > 1 ? "sea-cycle" : ""}`} style={{ backgroundImage: `url(${s.src})`, backgroundSize: `${s.frames * 100}% 100%` }} />
          </div>
        </div>
      )}
    </div>
  );
}

/** One steering button: holding it keeps the marker moving until it is released. */
function ArrowBtn({ label, icon, onHold, onRelease }: { label: string; icon: ReactNode; onHold: () => void; onRelease: () => void }) {
  return (
    <button type="button" aria-label={label} className="flex h-12 w-12 touch-none items-center justify-center rounded-2xl bg-primary/20 active:bg-primary/40"
      onPointerDown={(e) => { e.preventDefault(); onHold(); }} onPointerUp={onRelease} onPointerLeave={onRelease} onPointerCancel={onRelease}>
      {icon}
    </button>
  );
}

export function SeekPlay({ scene, onBack, extra }: { scene: SeekScene; onBack: () => void; /** One more header button, for a world that leads somewhere else. */ extra?: ReactNode }) {
  const saveKey = scene.saveKey ?? KEY;
  const [mode, setMode] = useState<SeekMode>("find");
  const [list, setList] = useState(() => makeChallenges(scene, "find"));
  const [idx, setIdx] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [fx, setFx] = useState<Fx[]>([]);
  const [puffs, setPuffs] = useState<string[]>([]);
  const [wiggles, setWiggles] = useState<string[]>([]);
  const english = scene.lang === "en";
  const [speaker, setSpeaker] = useState<number | null>(null);
  // Creatures wander on one clock; a found one freezes where it was caught.
  const t0 = useRef(performance.now());
  const clock = () => (performance.now() - t0.current) / 1000;
  const frozenAt = useRef<Record<string, number>>({});
  const boxesAt = (o: SeekObject, t: number = frozenAt.current[o.id] ?? clock()): SeekObject["boxes"] => {
    if (!o.sea) return o.boxes;
    const p = seaAt(o.sea, t);
    const dx = p.x - o.sea.x;
    const dy = p.y - o.sea.y;
    return o.boxes.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy }));
  };
  // The arrow pad can be hidden; tapping the scene always works.
  const arrowsKey = `${saveKey}-arrows`;
  const [arrowsOn, setArrowsOn] = useState(() => { try { const v = localStorage.getItem(arrowsKey); return v ? v !== "off" : scene.lang !== "en"; } catch { return true; } });
  const arrowsRef = useRef(arrowsOn);
  arrowsRef.current = arrowsOn;
  const toggleArrows = () => {
    const next = !arrowsOn;
    setArrowsOn(next);
    try { localStorage.setItem(arrowsKey, next ? "on" : "off"); } catch { /* ignore */ }
  };
  const [busy, setBusy] = useState(false);
  const [cheer, setCheer] = useState(false);
  const [party, setParty] = useState(false);
  const [muted, setMuted] = useState(false);
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, dist: 0, sx: 0, sy: 0, vs: 1, vx: 0, vy: 0 });
  const fxId = useRef(0);
  const ch = list[idx];
  // Arrow steering: a marker moves over the scene and "look" checks what is under it.
  const [cur, setCur] = useState({ x: 50, y: 50 });
  const curRef = useRef(cur);
  curRef.current = cur;
  const repeat = useRef<number | null>(null);
  const nudge = (dx: number, dy: number) => setCur((c) => ({ x: Math.min(97, Math.max(3, c.x + dx)), y: Math.min(95, Math.max(5, c.y + dy)) }));
  const stopRepeat = () => { if (repeat.current !== null) { clearInterval(repeat.current); repeat.current = null; } };
  const holdArrow = (dx: number, dy: number) => { stopRepeat(); nudge(dx, dy); repeat.current = window.setInterval(() => nudge(dx, dy), 110); };
  useEffect(() => stopRepeat, []); // eslint-disable-line react-hooks/exhaustive-deps

  const say = (p: Piece[]) => { if (!muted) return playSeek(p); stopSeek(); return Promise.resolve(); };

  useEffect(() => {
    const s = load(saveKey); if (!s.scenes.includes(scene.id)) store({ ...s, scenes: [...s.scenes, scene.id] }, saveKey);
  }, [scene.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ch && !party) { const t = setTimeout(() => void say(ch.prompt), idx === 0 ? 2600 : 300); return () => clearTimeout(t); } return undefined; }, [ch, party]); // eslint-disable-line react-hooks/exhaustive-deps

  const newSet = (m: SeekMode) => { setMode(m); setList(makeChallenges(scene, m)); setIdx(0); setParty(false); setBusy(false); };

  // Stops the iPhone's own pinch zoom too, which ignores the page's settings.
  useEffect(() => {
    if (!scene.locked) return undefined;
    const stop = (e: Event) => e.preventDefault();
    const events = ["gesturestart", "gesturechange", "dblclick"];
    events.forEach((n) => document.addEventListener(n, stop, { passive: false }));
    return () => events.forEach((n) => document.removeEventListener(n, stop));
  }, [scene.locked]);

  const clamp = (v: { s: number; x: number; y: number }) => {
    if (scene.locked) return { s: 1, x: 0, y: 0 };
    const r = wrap.current?.getBoundingClientRect(); const s = Math.min(3, Math.max(1, v.s));
    if (!r) return { s, x: 0, y: 0 };
    const mx = (r.width * (s - 1)) / 2, my = (r.height * (s - 1)) / 2;
    return { s, x: Math.min(mx, Math.max(-mx, v.x)), y: Math.min(my, Math.max(-my, v.y)) };
  };

  const down = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current; g.moved = ptrs.current.size > 1 ? 99 : 0; g.sx = e.clientX; g.sy = e.clientY; g.vs = view.s; g.vx = view.x; g.vy = view.y;
    if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; g.dist = Math.hypot(a!.x - b!.x, a!.y - b!.y); }
  };
  const move = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; setView(clamp({ s: g.vs * (Math.hypot(a!.x - b!.x, a!.y - b!.y) / (g.dist || 1)), x: g.vx, y: g.vy })); return; }
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy; g.moved = Math.max(g.moved, Math.hypot(dx, dy));
    if (g.moved > 10 && view.s > 1) setView(clamp({ s: view.s, x: g.vx + dx, y: g.vy + dy }));
  };
  const up = (e: React.PointerEvent) => {
    const had = ptrs.current.delete(e.pointerId);
    if (!had || (!scene.locked && (gesture.current.moved > 10 || ptrs.current.size > 0))) return;
    const img = wrap.current?.querySelector("[data-scene]")?.getBoundingClientRect(); if (!img) return;
    tap(((e.clientX - img.left) / img.width) * 100, ((e.clientY - img.top) / img.height) * 100);
  };
  const wheel = (e: React.WheelEvent) => setView((v) => clamp({ ...v, s: v.s * (e.deltaY < 0 ? 1.15 : 0.87) }));

  const hit = (o: SeekObject, x: number, y: number, pad: number) => boxesAt(o).some((b) => Math.abs(x - b.x) <= b.w / 2 + pad && Math.abs(y - b.y) <= b.h / 2 + pad);

  // Any creature answers a touch: ink for the ones that have it, a wiggle for the rest.
  function react(o: SeekObject) {
    const oid = o.id;
    const add = (set: typeof setPuffs, ms: number) => {
      set((p) => (p.includes(oid) ? p : [...p, oid]));
      setTimeout(() => set((p) => p.filter((q) => q !== oid)), ms);
    };
    if (o.sea?.squirt && DRIFT) add(setPuffs, 2100);
    else add(setWiggles, 900);
    if (o.sea?.ink) {
      const b = boxesAt(o)[0]!;
      const id = ++fxId.current;
      setFx((f) => [...f, { id, x: b.x, y: b.y, ok: true, ink: o.sea!.ink, quiet: true }]);
      setTimeout(() => setFx((f) => f.filter((q) => q.id !== id)), 1400);
    }
  }

  function tap(x: number, y: number) {
    if (!ch) return;
    // A fingertip is about 28px: on a small screen that is a wider slice of the picture.
    const width = wrap.current?.querySelector<HTMLElement>("[data-scene]")?.offsetWidth ?? 800;
    const pad = english ? Math.max(2.5, (2800 / width)) / view.s : 2.5 / view.s;
    // Where creatures are close together, the one nearest the finger wins.
    const away = (o: SeekObject) => Math.min(...boxesAt(o).map((b) => Math.hypot((x - b.x) * scene.ratio, y - b.y)));
    const creature = scene.objects.filter((o) => o.sea && hit(o, x, y, pad)).sort((a, b) => away(a) - away(b))[0];
    // While a line is playing, or after the round, creatures still react but nothing is scored.
    if (busy || party) {
      if (creature) react(creature);
      return;
    }
    const hitObj = creature
      ? ch.targets.includes(creature.id) ? creature : undefined
      : scene.objects.find((o) => ch.targets.includes(o.id) && hit(o, x, y, pad));
    const id = ++fxId.current;
    if (!hitObj && creature) {
      react(creature);
      void say(english
        ? [{ en: `That's the ${creature.en.toLowerCase()}.` }, ...ch.prompt]
        : [nameOf(creature), ...ch.prompt]);
      return;
    }
    if (!hitObj) {
      setFx((f) => [...f, { id, x, y, ok: false }]);
      setTimeout(() => setFx((f) => f.filter((q) => q.id !== id)), 900);
      void say(english ? [{ en: "Try again!" }] : [{ sprite: Math.random() < 0.5 ? "wenha" : "dawwer-mneeh" }]);
      return;
    }
    const b = boxesAt(hitObj).find((q) => Math.abs(x - q.x) <= q.w / 2 + pad && Math.abs(y - q.y) <= q.h / 2 + pad)!;
    setFx((f) => [...f, { id, x: b.x, y: b.y, ok: true, ink: hitObj.sea?.ink }]);
    sparkle();
    setTimeout(() => setFx((f) => f.filter((q) => q.id !== id)), 1400);
    if (hitObj.sea?.squirt) {
      const oid = hitObj.id;
      setPuffs((p) => [...p, oid]);
      setTimeout(() => setPuffs((p) => p.filter((q) => q !== oid)), 2100);
    }
    if (scene.guides?.length) {
      // The next guide in turn says this find's fact.
      setSpeaker(found.length % scene.guides.length);
      setTimeout(() => setSpeaker(null), 3500);
    }
    if (hitObj.sea) frozenAt.current[hitObj.id] = clock();
    setFound((f) => f.includes(hitObj.id) ? f : [...f, hitObj.id]);
    setBusy(true); setCheer(true);
    const s = load(saveKey); store({ ...s, found: s.found.includes(`${scene.id}:${hitObj.id}`) ? s.found : [...s.found, `${scene.id}:${hitObj.id}`], challenges: s.challenges + 1 }, saveKey);
    const pickOne = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]!;
    void say([english ? { en: pickOne(PRAISE_EN) } : { sprite: pickOne(PRAISE) }, ...ch.reveal(hitObj)]).then(() => {
      setTimeout(() => {
        setCheer(false);
        if (idx + 1 >= list.length) {
          setParty(true); setBusy(false);
          const s2 = load(saveKey); store({ ...s2, stars: s2.stars + 1 }, saveKey);
          // The shared party (confetti, stars) comes once Teta's lines finish.
          void say(english ? [{ en: "Amazing! You found them all." }] : [{ sprite: "mashallah" }, { sprite: "next-round" }]).then(() => celebrate({ game: "seek", stars: 3, silent: english }));
        } else { setIdx(idx + 1); setBusy(false); }
      }, 700);
    });
  }

  // Keyboard steering mirrors the pad: arrows move, Enter or Space looks.
  const tapRef = useRef(tap);
  tapRef.current = tap;
  useEffect(() => {
    if (scene.controls !== "arrows") return undefined;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] };
    const onKey = (e: KeyboardEvent) => {
      if (!arrowsRef.current) return;
      const m = moves[e.key];
      if (m) { e.preventDefault(); nudge(m[0], m[1]); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapRef.current(curRef.current.x, curRef.current.y); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene.controls]); // eslint-disable-line react-hooks/exhaustive-deps

  const foundBoxes = scene.objects.filter((o) => found.includes(o.id));

  return (
    <main className={`flex h-[100dvh] flex-col bg-background ${scene.locked ? "touch-none select-none overscroll-none [-webkit-touch-callout:none]" : ""}`} dir="rtl">
      <header className="flex items-center gap-2 p-2 pr-16">
        <GameButton tone="neutral" className="h-11 w-11 shrink-0 rounded-full p-0" onClick={onBack} aria-label="Back"><ArrowLeft className="h-5 w-5 rotate-180" /></GameButton>
        <GameButton tone="sun" className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-3" onClick={() => ch && void say(ch.prompt)} aria-label="Hear again">
          <span className="text-2xl">🔎</span><Volume2 className="h-5 w-5" />
          <span lang={english ? "en" : "ar"} dir={english ? "ltr" : "rtl"} className={`truncate text-base font-bold opacity-70 ${english ? "" : "font-arabic"}`}>{party ? "" : ch?.label}</span>
        </GameButton>
        {extra}
        {scene.controls === "arrows" && (
          <GameButton tone={arrowsOn ? "sun" : "neutral"} className="h-11 w-11 shrink-0 rounded-full p-0 text-xl" onClick={toggleArrows} aria-label={arrowsOn ? "Hide arrows" : "Show arrows"} aria-pressed={arrowsOn}>🕹️</GameButton>
        )}
        <GameButton tone="neutral" className="h-11 w-11 shrink-0 rounded-full p-0" onClick={() => { setMuted((m) => !m); stopSeek(); }} aria-label={muted ? "Sound on" : "Sound off"}>{muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</GameButton>
      </header>
      <div className="flex items-center justify-center gap-1 px-2 pb-1">
        {MODES.map((m) => (
          <button key={m.id} onClick={() => newSet(m.id)} aria-label={m.id} className={`h-9 w-11 rounded-full text-xl transition ${mode === m.id ? "bg-primary/20 ring-2 ring-primary" : "opacity-60"}`}>{m.icon}</button>
        ))}
        <span className="mx-2 flex gap-1">{list.map((_, i) => <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < idx || party ? "bg-primary" : i === idx ? "bg-primary/50" : "bg-muted"}`} />)}</span>
      </div>

      <div ref={wrap} className="relative flex-1 touch-none select-none overflow-hidden" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => ptrs.current.delete(e.pointerId)} onWheel={wheel}
        onDoubleClick={() => setView((v) => clamp(v.s > 1 ? { s: 1, x: 0, y: 0 } : { ...v, s: 2 }))}>
        <div className="flex h-full w-full items-center justify-center transition-transform duration-75" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}>
          <div data-scene className="relative max-h-full w-full" style={{ aspectRatio: String(scene.ratio), maxWidth: `calc((100dvh - 7rem) * ${scene.ratio})` }}>
            <img src={scene.bg} alt="" draggable={false} className="h-full w-full rounded-2xl object-cover" />
            {scene.objects.filter((o) => o.sea).map((o) => <SeaLayer key={o.id} id={o.id} s={o.sea!} puff={puffs.includes(o.id)} wiggle={wiggles.includes(o.id)} clock={clock} frozenAt={frozenAt} />)}
            {foundBoxes.flatMap((o) => boxesAt(o).map((b, i) => (
              <span key={`${o.id}${i}`} className="seek-found pointer-events-none absolute rounded-full" style={{ left: `${b.x - b.w / 2}%`, top: `${b.y - b.h / 2}%`, width: `${b.w}%`, height: `${b.h}%` }} />
            )))}
            {fx.map((f) => f.ok ? (
              <span key={f.id} className="pointer-events-none absolute" style={{ left: `${f.x}%`, top: `${f.y}%` }}>
                {f.ink && <img src={f.ink} alt="" className={`seek-ink absolute left-0 top-0 max-w-none ${scene.locked ? "w-24" : "w-40"}`} />}
                {!f.quiet && Array.from({ length: 10 }, (_, i) => <span key={i} className="seek-spark absolute text-xl" style={{ "--a": `${i * 36}deg` } as React.CSSProperties}>✨</span>)}
              </span>
            ) : (
              <span key={f.id} className="seek-ripple pointer-events-none absolute h-14 w-14 rounded-full border-4 border-card/80" style={{ left: `${f.x}%`, top: `${f.y}%` }} />
            ))}
            {scene.controls === "arrows" && arrowsOn && (
              <span className="pointer-events-none absolute h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-primary/80 shadow-[0_0_0_4px_rgba(255,255,255,0.5)]" style={{ left: `${cur.x}%`, top: `${cur.y}%` }} />
            )}
          </div>
        </div>

        {scene.guides ? (
          <div className="pointer-events-none absolute bottom-1 left-1 right-1 flex items-end justify-between">
            {scene.guides.map((g, i) => (
              <FamilyCharacter key={g} name={g} size="small" className="h-14 w-14" speaking={speaker === i} />
            ))}
          </div>
        ) : (
          <>
            <img src={kart(`cast/hamad-${cheer || party ? "cheer" : "idle"}`)} alt="" className={`pointer-events-none absolute bottom-1 left-1 h-[16%] max-h-28 object-contain -scale-x-100 ${cheer || party ? "seek-hop" : "k-breathe"}`} />
            <img src={kart(`cast/talal-${cheer || party ? "cheer" : "idle"}`)} alt="" className={`pointer-events-none absolute bottom-1 right-1 h-[16%] max-h-28 object-contain ${cheer || party ? "seek-hop" : "k-breathe"}`} style={{ animationDelay: ".3s" }} />
          </>
        )}

        {scene.controls === "arrows" && arrowsOn && (
          // The pad stops pointer events here so a press on it never counts as a tap on the scene.
          // dir="ltr": the page is right-to-left, which would otherwise flip the left and right arrows.
          <div role="group" aria-label="Steer" dir="ltr" className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-3xl bg-card/90 p-2 shadow-lg"
            onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} onPointerUp={(e) => { e.stopPropagation(); stopRepeat(); }} onPointerCancel={stopRepeat}>
            <div className="grid grid-cols-3 gap-1">
              <span />
              <ArrowBtn label="Up" icon={<ArrowUp className="h-7 w-7" />} onHold={() => holdArrow(0, -3)} onRelease={stopRepeat} />
              <span />
              <ArrowBtn label="Left" icon={<ArrowLeft className="h-7 w-7" />} onHold={() => holdArrow(-3, 0)} onRelease={stopRepeat} />
              <GameButton tone="sun" className="h-12 w-12 rounded-2xl p-0 text-2xl" onClick={() => tap(cur.x, cur.y)} aria-label="Look here">👀</GameButton>
              <ArrowBtn label="Right" icon={<ArrowRight className="h-7 w-7" />} onHold={() => holdArrow(3, 0)} onRelease={stopRepeat} />
              <span />
              <ArrowBtn label="Down" icon={<ArrowDown className="h-7 w-7" />} onHold={() => holdArrow(0, 3)} onRelease={stopRepeat} />
              <span />
            </div>
          </div>
        )}

        {party && (
          <div className="absolute inset-x-0 bottom-4 flex justify-center">
            <div className="flex items-center gap-3 rounded-full bg-card/95 px-4 py-2 shadow-lg">
              <span className="text-3xl">⭐🎉</span>
              <GameButton tone="berry" className="rounded-full px-5 text-2xl" onClick={() => { newSet(mode); void say(english ? [{ en: "Let's play again!" }] : [{ sprite: "again" }]); }} aria-label="Play again">🔁</GameButton>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
