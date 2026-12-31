import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ArrowLeft, Volume2 } from "lucide-react";
import hamadIdle from "@/assets/kitchen/cast/hamad-idle.png";
import hamadCheer from "@/assets/kitchen/cast/hamad-cheer.png";
import talalIdle from "@/assets/kitchen/cast/talal-idle.png";
import talalCheer from "@/assets/kitchen/cast/talal-cheer.png";
import yousefHappy from "@/assets/science/yousef-happy.png";
import { GameButton } from "@/components/game/GameButton";
import type { ChildId } from "@/lib/childProfiles";
import { cn } from "@/lib/utils";
import { DIVE_AR } from "@/data/ocean/diveArabic";
import { speakArabic } from "@/lib/arabicVoice";
import { speak, stopVoice } from "@/lib/voice";

/** Which voice the ocean game speaks with: English device voice, or Farah's recorded Arabic. */
export type OceanLang = "en" | "ar";
const LANG_KEY = "ocean-voice-lang-v1";
const langListeners = new Set<() => void>();
export function getOceanLang(): OceanLang {
  if (typeof window === "undefined") return "en";
  try {
    return localStorage.getItem(LANG_KEY) === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}
export function setOceanLang(lang: OceanLang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* ignore */
  }
  langListeners.forEach((l) => l());
}
export function useOceanLang(): OceanLang {
  return useSyncExternalStore(
    (fn) => {
      langListeners.add(fn);
      return () => void langListeners.delete(fn);
    },
    getOceanLang,
    () => "en",
  );
}

/** The Arabic line (and its clip) for an English line, when the dive has one. */
export function arabicFor(text: string) {
  const key = text.trim().replace(/^You have met \d+ ocean friends!$/, "Your sticker book! Meet animals to fill it.");
  return DIVE_AR[key];
}

/** English device voice, or Farah's Arabic recording when Arabic is on and the line has one. */
export const say = (text: string) => {
  stopVoice();
  if (getOceanLang() === "ar") {
    const line = arabicFor(text);
    if (line) return speakArabic(line.ar, `/audio/ocean/ar/${line.id}.mp3`);
  }
  return speak(text, "en");
};
export const hush = stopVoice;

const FACE: Record<ChildId, [string, string]> = {
  hamad: [hamadIdle, hamadCheer],
  talal: [talalIdle, talalCheer],
  yousef: [yousefHappy, yousefHappy],
};

export function Shell({
  title,
  ar,
  onBack,
  right,
  wide,
  children,
}: {
  title: string;
  ar?: string;
  onBack: () => void;
  right?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <section dir="ltr" className="oe-sea min-h-dvh">
      <div
        className={cn(
          "mx-auto flex min-h-dvh w-full flex-col px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(.75rem,env(safe-area-inset-top))] sm:px-5",
          wide ? "max-w-6xl" : "max-w-3xl",
        )}
      >
        {/* pr-16 leaves room for the app's own settings button */}
        <header className="flex min-h-14 items-center gap-3 pr-16">
          <GameButton
            tone="neutral"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full p-0"
            onClick={() => {
              hush();
              onBack();
            }}
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </GameButton>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-xl font-bold leading-tight sm:text-2xl">
              {title}
            </h1>
            {ar && (
              <p
                lang="ar"
                dir="rtl"
                className="truncate text-left font-arabic text-base font-bold leading-snug text-muted-foreground"
              >
                {ar}
              </p>
            )}
          </div>
          {right}
        </header>
        {children}
      </div>
    </section>
  );
}

/** The child who is playing says the line; tap to hear it again. */
export function Guide({
  child,
  text,
  mood = "ask",
  children,
}: {
  child: ChildId | null;
  text: string;
  mood?: "ask" | "yay" | "hint";
  children?: ReactNode;
}) {
  const [idle, cheer] = FACE[child ?? "hamad"];
  return (
    <div className="flex items-end gap-2">
      <img
        src={mood === "yay" ? cheer : idle}
        alt=""
        className={cn(
          "h-20 w-auto shrink-0 object-contain sm:h-28",
          mood === "yay" ? "seek-hop" : "k-breathe",
        )}
      />
      <div
        className={cn(
          "relative min-w-0 flex-1 rounded-3xl rounded-bl-md border-[3px] border-[var(--ink)] bg-card p-3",
          mood === "yay" && "bg-[#E4F8E4]",
          mood === "hint" && "bg-[#FFF4CF]",
        )}
      >
        <button
          type="button"
          onClick={() => void say(text)}
          className="flex w-full items-center gap-2 text-left"
          aria-label={`Hear again: ${text}`}
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
            <Volume2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <span aria-live="polite" className="text-base font-extrabold leading-snug sm:text-lg">
            {text}
          </span>
        </button>
        {children}
      </div>
    </div>
  );
}

/**
 * Drag or tap. Dragging drops on the nearest element marked `data-drop`; a tap without moving calls `onTap`.
 * Everything that can be dragged can also be done with taps alone.
 */
export function useDragDrop(
  onDrop: (item: string, target: string) => void,
  onTap: (item: string) => void,
) {
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  // The browser sends a click after a drag too; that one is not a tap.
  const dragged = useRef(false);
  const targetAt = (x: number, y: number) =>
    document
      .elementsFromPoint(x, y)
      .map((e) => e.closest<HTMLElement>("[data-drop]"))
      .find(Boolean)?.dataset["drop"] ?? null;
  const bind = useCallback(
    (id: string, disabled = false) => ({
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        if (disabled || !e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        dragged.current = false;
        start.current = { id, x: e.clientX, y: e.clientY, moved: false };
      },
      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
        const s = start.current;
        if (!s || s.id !== id) return;
        const dx = e.clientX - s.x,
          dy = e.clientY - s.y;
        if (!s.moved && Math.hypot(dx, dy) < 8) return;
        s.moved = true;
        dragged.current = true;
        setDrag({ id, dx, dy });
        setOver(targetAt(e.clientX, e.clientY));
      },
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
        const s = start.current;
        start.current = null;
        setDrag(null);
        setOver(null);
        if (!s || s.id !== id) return;
        if (!s.moved) return;
        const t = targetAt(e.clientX, e.clientY);
        if (t !== null) onDrop(id, t);
      },
      onPointerCancel: () => {
        start.current = null;
        setDrag(null);
        setOver(null);
      },
      // Clicks cover taps, keyboards and switch controls; a finished drag never counts as one.
      onClick: () => {
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        if (!disabled) onTap(id);
      },
      style:
        drag?.id === id
          ? {
              transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.06)`,
              zIndex: 40,
              position: "relative" as const,
              transition: "none",
            }
          : undefined,
    }),
    [drag, onDrop, onTap],
  );
  return { bind, over, dragging: drag?.id ?? null };
}

/** Speaks a line when it changes. */
export function useSay(text: string, key: unknown) {
  useEffect(() => {
    const t = window.setTimeout(() => void say(text), 250);
    return () => window.clearTimeout(t);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
