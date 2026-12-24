import { useEffect } from "react";
import { SeekPlay } from "@/components/arabic/SeekAndFind";
import { OCEAN_SCENE } from "@/data/seekWorld";
import { preloadSeek, stopSeek } from "@/lib/seekAudio";

/** عالم البحار: the sea world as its own home tile, with arrow steering and its own progress. */
export function OceanWorld({ onExit }: { onExit: () => void }) {
  useEffect(() => { preloadSeek(); return () => stopSeek(); }, []);
  return <SeekPlay scene={OCEAN_SCENE} onBack={() => { stopSeek(); onExit(); }} />;
}
