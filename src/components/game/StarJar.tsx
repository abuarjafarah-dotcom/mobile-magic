import { useState } from "react";
import { sfx } from "@/lib/explorerSfx";
import { JAR_SIZE, jarsOpened, jarState, setJarsOpened } from "@/lib/rewards";
import { giftRandom, type ShopItem } from "@/lib/starShop";
import { speak } from "@/lib/voice";

/**
 * Home-screen star jar: every star from every game drops in. When it holds
 * JAR_SIZE stars it glows and wobbles; a tap opens it and a surprise from the
 * Star Shop comes out, free. The goal that makes "one more round" worth it.
 */
export function StarJar({ stars }: { stars: number }) {
  const [opened, setOpened] = useState(() => jarsOpened());
  const [gift, setGift] = useState<ShopItem | "none" | null>(null);
  const { inJar, full } = jarState(stars, opened);
  const pct = Math.round((inJar / JAR_SIZE) * 100);

  const tap = () => {
    if (!full) {
      // Not full yet: say how many stars are inside.
      sfx("clink");
      void speak(`${inJar}`, "ar");
      return;
    }
    const item = giftRandom();
    const n = opened + 1;
    setJarsOpened(n);
    setOpened(n);
    setGift(item ?? "none");
    sfx("yay");
    if (item) window.setTimeout(() => void speak(item.ar, "ar"), 700);
  };

  return (
    <div className="mm-jar-wrap">
      <button
        type="button"
        onClick={tap}
        className={`mm-jar${full ? " mm-jar-full" : ""}`}
        aria-label={
          full
            ? "Star jar is full, tap to open your surprise"
            : `Star jar: ${inJar} of ${JAR_SIZE} stars`
        }
      >
        <svg viewBox="0 0 100 120" className="h-full w-full" aria-hidden="true">
          <defs>
            <clipPath id="mm-jar-glass">
              <path d="M22 30 Q14 36 14 50 V100 Q14 112 28 112 H72 Q86 112 86 100 V50 Q86 36 78 30 Z" />
            </clipPath>
          </defs>
          <rect
            x="26"
            y="8"
            width="48"
            height="16"
            rx="5"
            fill="var(--mm-red)"
            stroke="var(--ink)"
            strokeWidth="4"
          />
          <g clipPath="url(#mm-jar-glass)">
            <rect x="0" y="0" width="100" height="120" fill="rgb(255 255 255 / 0.75)" />
            <rect
              className="mm-jar-fill"
              x="0"
              y={112 - (82 * pct) / 100}
              width="100"
              height="120"
              fill="var(--primary)"
            />
            {Array.from({ length: inJar }, (_, i) => (
              <text
                key={i}
                x={22 + ((i * 17) % 56)}
                y={108 - Math.floor(i / 4) * 5.4}
                fontSize="11"
                textAnchor="middle"
              >
                ⭐
              </text>
            ))}
          </g>
          <path
            d="M22 30 Q14 36 14 50 V100 Q14 112 28 112 H72 Q86 112 86 100 V50 Q86 36 78 30 Z"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="4"
          />
          <path d="M26 46 V92" stroke="white" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
        </svg>
      </button>
      {/* Dots, not words: how full the jar is. */}
      <div className="mm-jar-dots" aria-hidden="true">
        {Array.from({ length: JAR_SIZE }, (_, i) => (
          <span key={i} className={i < inJar ? "on" : ""} />
        ))}
      </div>

      {gift && (
        <button
          type="button"
          className="mm-jar-gift"
          onClick={() => setGift(null)}
          aria-label="Close surprise"
        >
          <span className="mm-jar-gift-card">
            <span className="text-7xl leading-none">{gift === "none" ? "🎉" : gift.emoji}</span>
            {gift !== "none" && <span className="mm-jar-gift-name">{gift.en}</span>}
          </span>
        </button>
      )}
    </div>
  );
}
