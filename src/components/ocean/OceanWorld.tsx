import { useEffect, useState } from "react";
import { SeekPlay } from "@/components/arabic/SeekAndFind";
import { OCEAN_SCENE } from "@/data/seekWorld";
import { preloadSeek, stopSeek } from "@/lib/seekAudio";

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

  return (
    <div className="relative">
      {portrait && (
        <div dir="ltr" className="fixed inset-x-0 bottom-24 z-50 mx-auto flex w-max max-w-[92vw] items-center gap-2 rounded-full bg-card/95 px-3 py-2 text-sm shadow-lg">
          <span>🔄 Turn your phone sideways for a bigger view · لُفّ التِّلِفُون لِلجَنْب</span>
          <button type="button" onClick={bigger} className="shrink-0 rounded-full bg-primary/20 px-3 py-1 font-semibold">⛶ Full screen</button>
        </div>
      )}
      <SeekPlay scene={OCEAN_SCENE} onBack={() => { stopSeek(); onExit(); }} />
    </div>
  );
}
