import { Suspense, useEffect, useState } from "react";
import { SeekPlay } from "@/components/arabic/SeekAndFind";
import { OCEAN_SCENE } from "@/data/seekWorld";
import { lazyReload } from "@/lib/lazyReload";
import { preloadSeek, stopSeek } from "@/lib/seekAudio";

// Its art only loads when a child opens it.
const OceanExplorers = lazyReload(() => import("@/components/ocean/explorers/OceanExplorers").then((m) => ({ default: m.OceanExplorers })));

type LockableOrientation = ScreenOrientation & { lock?: (o: "landscape") => Promise<void> };

/** عالم البحار: the sea world as its own home tile, with arrow steering and its own progress. */
export function OceanWorld({ onExit }: { onExit: () => void }) {
  const [portrait, setPortrait] = useState(() => typeof window !== "undefined" && window.matchMedia("(orientation: portrait)").matches);

  useEffect(() => { preloadSeek(); return () => stopSeek(); }, []);
  useEffect(() => {
    const mq = window.matchMedia("(orientation: portrait)");
    const onChange = () => setPortrait(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Android Chrome can go full screen and lock to landscape; iPhone cannot, so there the child turns the phone.
  const bigger = async () => {
    try {
      await document.documentElement.requestFullscreen();
      await (screen.orientation as LockableOrientation).lock?.("landscape");
    } catch { /* not supported here: turning the phone still works */ }
  };

  const [exploring, setExploring] = useState(false);
  const explore = () => { stopSeek(); setExploring(true); };
  if (exploring) {
    return (
      <Suspense fallback={<div className="oe-sea min-h-dvh" />}>
        <OceanExplorers onExit={() => setExploring(false)} />
      </Suspense>
    );
  }

  return (
    <div className="relative">
      {portrait && (
        <button type="button" onClick={explore} dir="ltr" aria-label="Open Ocean Explorers" className="fixed inset-x-4 top-28 z-40 mx-auto flex max-w-sm touch-manipulation items-center gap-3 rounded-3xl border-[3px] border-[var(--ink)] bg-secondary p-3 text-left text-secondary-foreground shadow-[0_5px_0_var(--ink)] active:translate-y-1 active:shadow-none">
          <span className="text-4xl" aria-hidden="true">🐋</span>
          <span className="min-w-0 flex-1 leading-tight">
            <b className="block font-display text-xl">Ocean Explorers</b>
            <span lang="ar" className="font-arabic font-bold">مستكشفو عالم البحار</span>
          </span>
          <span className="text-2xl" aria-hidden="true">🧭</span>
        </button>
      )}
      {portrait && (
        <div dir="ltr" className="fixed inset-x-0 bottom-24 z-50 mx-auto flex w-max max-w-[92vw] items-center gap-2 rounded-full bg-card/95 px-3 py-2 text-sm shadow-lg">
          <span>🔄 Turn your phone sideways for a bigger view · لُفّ التِّلِفُون لِلجَنْب</span>
          <button type="button" onClick={bigger} className="shrink-0 rounded-full bg-primary/20 px-3 py-1 font-semibold">⛶ Full screen</button>
        </div>
      )}
      <SeekPlay
        scene={OCEAN_SCENE}
        extra={!portrait && (
          <button type="button" onClick={explore} dir="ltr" aria-label="Open Ocean Explorers" className="flex h-11 shrink-0 touch-manipulation items-center gap-1 rounded-full border-[3px] border-[var(--ink)] bg-secondary px-3 font-display font-bold text-secondary-foreground">
            <span aria-hidden="true">🐋</span> Explorers
          </button>
        )}
        onBack={() => { stopSeek(); onExit(); }}
      />
    </div>
  );
}
