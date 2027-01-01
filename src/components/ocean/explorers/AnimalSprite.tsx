import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ANIMAL_ART } from "@/data/ocean/art";
import { animalById } from "@/data/ocean/animals";
import { isCalm } from "@/lib/familySettings";
import { cn } from "@/lib/utils";

/** Milliseconds per frame at speed 1. */
const PACE = { swim: 230, idle: 520 } as const;
/** How long an ink squirt lasts, in milliseconds. */
export const INK_MS = 1700;
export const squirts = (id: string) =>
  Boolean(ANIMAL_ART[id]?.ink.length || ANIMAL_ART[id]?.cloud) && !stillPlease();
/** Ocean Explorers moves unless the family turned on Calm mode (the phone's Reduce Motion doesn't still it). */
const stillPlease = () => typeof window !== "undefined" && isCalm();

/**
 * One animal, on its own transparent background, sized by its container or `width`.
 * Loops its swim frames; animals without an animation sheet use their still picture with a gentle sway.
 * Stops by itself when it is off screen, the tab is hidden, or the family asked for calm.
 */
export function AnimalSprite({
  id,
  state = "idle",
  speed = 1,
  paused = false,
  puff = 0,
  flip = false,
  width,
  x,
  y,
  className,
  style,
  alt,
}: {
  id: string;
  state?: "swim" | "idle" | "still";
  speed?: number;
  paused?: boolean;
  /** Raise this number to make an octopus or squid squirt ink once. */
  puff?: number;
  /** Pictures face right; flip to face left. */
  flip?: boolean;
  width?: number | string;
  /** Place the sprite's centre in a positioned parent, in %. */
  x?: number;
  y?: number;
  className?: string;
  style?: CSSProperties;
  /** Empty when the name is already on screen. */
  alt?: string;
}) {
  const art = ANIMAL_ART[id];
  const box = useRef<HTMLSpanElement>(null);
  const [frame, setFrame] = useState(0);
  const [awake, setAwake] = useState(false);
  const [broken, setBroken] = useState(false);
  const frames = art && !broken && state !== "still" ? art.swim : [];
  const moving = awake && !paused && state !== "still";

  useEffect(() => {
    const el = box.current;
    if (!el || stillPlease()) return undefined;
    let seen = true;
    const check = () => setAwake(seen && !document.hidden);
    const io = new IntersectionObserver(([e]) => {
      seen = Boolean(e?.isIntersecting);
      check();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", check);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  useEffect(() => {
    if (!moving || frames.length < 2) return undefined;
    const pace = state === "swim" ? PACE.swim : PACE.idle;
    const t = window.setInterval(
      () => setFrame((f) => (f + 1) % frames.length),
      Math.max(60, pace / Math.max(0.1, speed)),
    );
    return () => window.clearInterval(t);
  }, [moving, frames.length, state, speed]);

  // One squirt per new `puff`; -1 means not squirting.
  const [ink, setInk] = useState(-1);
  useEffect(() => {
    if (!puff || !squirts(id)) return undefined;
    setInk(0);
    const step = window.setInterval(() => setInk((i) => Math.min(3, i + 1)), INK_MS / 4);
    const end = window.setTimeout(() => {
      window.clearInterval(step);
      setInk(-1);
    }, INK_MS);
    return () => {
      window.clearInterval(step);
      window.clearTimeout(end);
      setInk(-1);
    };
  }, [puff, id]);

  if (!art) return null;
  const squirting = ink >= 0;
  const animated = frames.length > 1;
  const placed = x !== undefined && y !== undefined;
  return (
    <span
      ref={box}
      role={alt === "" ? undefined : "img"}
      aria-label={alt === "" ? undefined : (alt ?? animalById(id).en)}
      aria-hidden={alt === "" ? true : undefined}
      className={cn("pointer-events-none relative block select-none", className)}
      style={{
        aspectRatio: String(animated ? art.swimAspect : art.stillAspect),
        width,
        ...(placed
          ? { position: "absolute", left: `${x}%`, top: `${y}%`, translate: "-50% -50%" }
          : {}),
        ...style,
      }}
    >
      <span
        className="absolute inset-0 block"
        style={flip ? { transform: "scaleX(-1)" } : undefined}
      >
        {squirting && art.cloud && (
          <img key={puff} src={art.cloud} alt="" className="oe-ink absolute max-w-none" />
        )}
        {/* The ink pictures are wider than the animal, so they keep its height and spill sideways.
            They stay mounted, hidden, so the first squirt never blinks. */}
        {art.ink.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            draggable={false}
            className="absolute left-1/2 top-0 h-full max-w-none -translate-x-1/2"
            style={{ aspectRatio: String(art.inkAspect), opacity: squirting && i === ink ? 1 : 0 }}
          />
        ))}
        {animated ? (
          frames.map((src, i) => (
            <img
              key={src}
              src={src}
              alt=""
              draggable={false}
              decoding="async"
              onError={() => setBroken(true)}
              className="absolute inset-0 h-full w-full object-contain"
              style={{
                opacity: i === frame % frames.length && !(squirting && art.ink.length) ? 1 : 0,
              }}
            />
          ))
        ) : (
          <img
            src={art.still}
            alt=""
            draggable={false}
            decoding="async"
            className={cn("absolute inset-0 h-full w-full object-contain", moving && "oe-sway")}
            style={{ animationDuration: `${(state === "swim" ? 3.2 : 5) / speed}s` }}
          />
        )}
      </span>
    </span>
  );
}
