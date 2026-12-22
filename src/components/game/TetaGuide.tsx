import { useEffect, useState } from "react";
import tetaCheer from "@/assets/kitchen/cast/teta-cheer.png";
import tetaIdle from "@/assets/kitchen/cast/teta-idle.png";
import { CHILDREN, type ChildId } from "@/lib/childProfiles";
import { sayPhrase } from "@/lib/phraseVoice";

const GREETED = "mm-teta-greeted";
// Recorded library lines Teta can say when tapped: invitations, not instructions to read.
const TAP_LINES = ["flow-01", "flow-04", "flow-05", "retry-07", "praise-11"] as const;

/**
 * Teta, the app's guide. She greets the child once per visit ("Welcome back! Let's start!")
 * and points him at Today's path. Tapping her makes her cheer and say something new.
 * Pictures and voice only, so it works for children who can't read yet.
 */
export function TetaGuide({ child, onPoint }: { child: ChildId | null; onPoint?: () => void }) {
  const [cheer, setCheer] = useState(false);
  const [line, setLine] = useState(0);
  const kid = CHILDREN.find((c) => c.id === child);

  useEffect(() => {
    if (!child) return;
    let greeted = false;
    try {
      greeted = sessionStorage.getItem(GREETED) === child;
      sessionStorage.setItem(GREETED, child);
    } catch {
      /* ignore */
    }
    if (greeted) return;
    setCheer(true);
    const t = window.setTimeout(() => {
      void sayPhrase("flow-12").then(() => sayPhrase("flow-01"));
    }, 600);
    const t2 = window.setTimeout(() => setCheer(false), 2600);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(t2);
    };
  }, [child]);

  const tap = () => {
    const id = TAP_LINES[line % TAP_LINES.length]!;
    setLine((n) => n + 1);
    setCheer(true);
    void sayPhrase(id);
    window.setTimeout(() => setCheer(false), 1400);
    onPoint?.();
  };

  return (
    <div className="mm-teta">
      <button
        type="button"
        className="mm-teta-btn"
        onClick={tap}
        aria-label="Teta, tap to hear her"
      >
        <img
          src={cheer ? tetaCheer : tetaIdle}
          alt=""
          className={`mm-teta-img ${cheer ? "mm-teta-hop" : "mm-teta-breathe"}`}
        />
      </button>
      <span className="mm-teta-bubble" aria-hidden="true">
        <span className="text-3xl leading-none">👋</span>
        {kid && (
          <span lang="ar" className="font-arabic text-2xl font-bold leading-none">
            {kid.arabic}
          </span>
        )}
        <span className="text-3xl leading-none">👇</span>
      </span>
    </div>
  );
}
