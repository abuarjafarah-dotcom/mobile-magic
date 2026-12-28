import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ANIMAL_ART } from "@/data/ocean/art";
import { animalById } from "@/data/ocean/animals";
import { isCalm } from "@/lib/familySettings";
import { cn } from "@/lib/utils";

/** Milliseconds per frame at speed 1. */
const PACE = { swim: 230, idle: 520 } as const;
const stillPlease = () =>
  typeof window !== "undefined" &&
  (isCalm() || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));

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

  if (!art) return null;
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
              style={{ opacity: i === frame % frames.length ? 1 : 0 }}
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
