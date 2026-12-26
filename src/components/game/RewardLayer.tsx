import { useCallback, useEffect, useRef, useState } from "react";
import { Check, RotateCcw, Star } from "lucide-react";
import hamadCelebrating from "@/assets/science/hamad-celebrating.png";
import talalCelebrating from "@/assets/science/talal-celebrating.png";
import yousefCelebrating from "@/assets/science/yousef-celebrating.png";
import tetaCheer from "@/assets/kitchen/cast/teta-cheer.png";
import type { ChildId } from "@/lib/childProfiles";
import { sfx } from "@/lib/explorerSfx";
import { isCalm } from "@/lib/familySettings";
import { randomPhrase, sayPhrase } from "@/lib/phraseVoice";
import {
  CELEBRATE_EVENT,
  SPARKLE_EVENT,
  type CelebrateDetail,
  type SparkleDetail,
} from "@/lib/rewards";

const CHEER_ART: Record<ChildId, string> = {
  hamad: hamadCelebrating,
  talal: talalCelebrating,
  yousef: yousefCelebrating,
};
// "Bravo ya Hamad!" etc. from the recorded name lines.
const NAME_PRAISE: Record<ChildId, string> = {
  hamad: "name-01",
  talal: "name-02",
  yousef: "name-03",
};
const CONFETTI = ["#FFC930", "#E0393E", "#1DA5E0", "#3DBE6B", "#B05CC8", "#FF8A3D"];

type Burst = SparkleDetail & { id: number };

/**
 * Mounted once by the home route. Turns `celebrate()` and `sparkle()` events from
 * any game into the big round-end party and the little "+⭐" bursts, and hands
 * the stars to the route's counter. No text to read: pictures, stars, sound, voice.
 */
export function RewardLayer({
  child,
  onStars,
}: {
  child: ChildId | null;
  onStars: (n: number) => void;
}) {
  const [party, setParty] = useState<CelebrateDetail | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const nextId = useRef(0);
  const starsRef = useRef(onStars);
  starsRef.current = onStars;
  const childRef = useRef(child);
  childRef.current = child;

  useEffect(() => {
    const onCelebrate = (e: Event) => {
      const d = (e as CustomEvent<CelebrateDetail>).detail;
      if (d.stars > 0) starsRef.current(d.stars);
      setParty(d);
      sfx("yay");
      // Let the cheer land first so the praise isn't swallowed on iPad.
      const kid = childRef.current;
      const line =
        kid && Math.random() < 0.6 ? NAME_PRAISE[kid] : (randomPhrase("praise") ?? "praise-01");
      // A game speaking another language says its own praise.
      if (!d.silent) window.setTimeout(() => void sayPhrase(line, "ar"), 700);
    };
    const onSparkle = (e: Event) => {
      const d = (e as CustomEvent<SparkleDetail>).detail;
      if (d.stars > 0) starsRef.current(d.stars);
      sfx(d.stars > 0 ? "coin" : "pop");
      const id = nextId.current++;
      setBursts((b) => [...b.slice(-5), { ...d, id }]);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 950);
    };
    window.addEventListener(CELEBRATE_EVENT, onCelebrate);
    window.addEventListener(SPARKLE_EVENT, onSparkle);
    return () => {
      window.removeEventListener(CELEBRATE_EVENT, onCelebrate);
      window.removeEventListener(SPARKLE_EVENT, onSparkle);
    };
  }, []);

  const close = useCallback(() => setParty(null), []);
  const again = useCallback(() => {
    const fn = party?.onAgain;
    setParty(null);
    fn?.();
  }, [party]);

  const calm = typeof window !== "undefined" && isCalm();
  const pieces = calm ? 14 : 44;

  return (
    <>
      {bursts.map((b) => (
        <span
          key={b.id}
          aria-hidden="true"
          className="mm-burst pointer-events-none fixed z-[60]"
          style={{ left: b.x, top: b.y }}
        >
          {Array.from({ length: 8 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  "--a": `${i * 45}deg`,
                  background: CONFETTI[i % CONFETTI.length],
                } as React.CSSProperties
              }
            />
          ))}
          <b>{b.stars > 0 ? `+${b.stars}⭐` : "✨"}</b>
        </span>
      ))}

      {party && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Round complete${party.stars ? `, ${party.stars} stars` : ""}`}
          className="mm-party fixed inset-0 z-[70] grid place-items-center overflow-hidden px-6"
        >
          <div className="mm-confetti" aria-hidden="true">
            {Array.from({ length: pieces }, (_, i) => (
              <i
                key={i}
                style={
                  {
                    left: `${(i * 37) % 100}%`,
                    background: CONFETTI[i % CONFETTI.length],
                    animationDelay: `${(i % 11) * 0.09}s`,
                    animationDuration: `${1.6 + (i % 5) * 0.25}s`,
                    "--r": `${(i * 53) % 360}deg`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          <div className="mm-party-card relative grid w-full max-w-sm place-items-center gap-3 text-center">
            <div className="flex items-end justify-center gap-1">
              <img
                src={tetaCheer}
                alt=""
                className="mm-party-kid h-40 w-auto drop-shadow-xl sm:h-52"
                style={{ animationDelay: "0.3s" }}
              />
              {child && (
                <img
                  src={CHEER_ART[child]}
                  alt=""
                  className="mm-party-kid h-44 w-auto drop-shadow-xl sm:h-56"
                />
              )}
            </div>
            {party.stars > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5" aria-hidden="true">
                {Array.from({ length: Math.min(party.stars, 10) }, (_, i) => (
                  <Star
                    key={i}
                    className="mm-party-star h-12 w-12 fill-primary text-[var(--ink)]"
                    style={{ animationDelay: `${0.25 + i * 0.12}s` }}
                  />
                ))}
              </div>
            )}
            <div className="mt-2 flex gap-4">
              {party.onAgain && (
                <button
                  type="button"
                  aria-label="Play again"
                  className="mm-party-btn mm-party-again"
                  onClick={again}
                >
                  <RotateCcw className="h-9 w-9" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                aria-label="Keep going"
                className="mm-party-btn mm-party-ok"
                onClick={close}
              >
                <Check className="h-10 w-10" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
