import { useEffect, useRef, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import {
  canPromptInstall,
  downloadPack,
  isInstalled,
  isIPhone,
  onInstallChange,
  packsAvailable,
  promptInstall,
  readPackState,
  storageUsedMB,
  type PackName,
} from "@/lib/pwa";

type Counts = { app: number; media: number; quran: number } | null;

/** Parent settings: put the app on the home screen and save the games for trips without Wi-Fi. */
export function OfflinePack() {
  const [counts, setCounts] = useState<Counts | undefined>(undefined);
  const [state, setState] = useState(readPackState);
  const [busy, setBusy] = useState<PackName | null>(null);
  const [progress, setProgress] = useState<[number, number]>([0, 0]);
  const [note, setNote] = useState("");
  const [used, setUsed] = useState<number | null>(null);
  const [, bump] = useState(0);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    void packsAvailable().then(setCounts);
    void storageUsedMB().then(setUsed);
    const off = onInstallChange(() => bump((n) => n + 1));
    return () => {
      off();
      abort.current?.abort();
    };
  }, []);

  const run = async (names: PackName[]) => {
    abort.current = new AbortController();
    setNote("");
    for (const name of names) {
      setBusy(name);
      const { failed } = await downloadPack(
        name,
        (d, t) => setProgress([d, t]),
        abort.current.signal,
      );
      if (abort.current.signal.aborted) break;
      if (failed) setNote(`${failed} files could not be saved. Try again on Wi-Fi.`);
    }
    setBusy(null);
    setState(readPackState());
    void storageUsedMB().then(setUsed);
  };

  const gamesReady = !!state.app && !!state.media;
  const pct = progress[1] ? Math.round((progress[0] / progress[1]) * 100) : 0;
  const label: Record<PackName, string> = {
    app: "Saving the app…",
    media: "Saving voices and pictures…",
    quran: "Saving Qur’an recitations…",
  };

  return (
    <section className="mt-6 rounded-3xl border-[3px] border-[var(--ink)] bg-white p-4">
      <h3 className="flex items-center gap-2 text-lg font-black">
        <Download className="h-5 w-5" /> Play without internet
      </h3>

      {!isInstalled() && (
        <div className="mt-3 flex items-start gap-2 text-sm">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0" />
          {canPromptInstall() ? (
            <button
              type="button"
              onClick={() => void promptInstall()}
              className="rounded-full bg-primary px-4 py-2 font-black text-primary-foreground"
            >
              Add Mobile Magic to this device
            </button>
          ) : isIPhone() ? (
            <p>On iPhone: tap Share, then “Add to Home Screen”. It opens like a normal app.</p>
          ) : (
            <p>Open the browser menu and choose “Install app” or “Add to Home screen”.</p>
          )}
        </div>
      )}

      {counts === undefined ? null : counts === null ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Offline download is available on the published app, not in the editor preview.
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void run(["app", "media"])}
            className="w-full rounded-2xl border-[3px] border-[var(--ink)] bg-[#d7f5c8] px-4 py-3 text-left font-black disabled:opacity-60"
          >
            {gamesReady ? "✓ Games saved · update" : "Save the games for offline"}
            <span className="block text-xs font-semibold text-muted-foreground">
              Best on Wi-Fi · {counts.app + counts.media} files
            </span>
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void run(["quran"])}
            className="w-full rounded-2xl border-[3px] border-[var(--ink)] bg-[#fff3b0] px-4 py-3 text-left font-black disabled:opacity-60"
          >
            {state.quran ? "✓ Qur’an recitations saved · update" : "Also save Qur’an recitations"}
            <span className="block text-xs font-semibold text-muted-foreground">
              Large download · {counts.quran} verse recordings
            </span>
          </button>

          {busy && (
            <div role="status" aria-live="polite">
              <p className="text-sm font-bold">
                {label[busy]} {pct}%
              </p>
              <div className="mt-1 h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full bg-primary transition-[width]"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => abort.current?.abort()}
                className="mt-2 text-sm font-bold underline"
              >
                Stop
              </button>
            </div>
          )}
          {note && <p className="text-sm font-semibold text-destructive">{note}</p>}
          {used !== null && !busy && (
            <p className="text-xs text-muted-foreground">Saved on this device: about {used} MB</p>
          )}
        </div>
      )}
    </section>
  );
}
