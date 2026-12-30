// Animal calls for the Ocean Dive, drawn with the Web Audio API so no recordings are needed.
// They are playful sketches of each sound (a low moan, a rising song, clicks, whistles), not recordings.
let ctx: AudioContext | null = null;

type Voice = (c: AudioContext, t: number, out: AudioNode) => number;

/** A gliding tone with a soft start and end. Returns when it ends. */
function glide(
  c: AudioContext,
  out: AudioNode,
  at: number,
  dur: number,
  from: number,
  to: number,
  vol = 0.2,
  type: OscillatorType = "sine",
  wobble = 0,
) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
  if (wobble) {
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 5;
    lg.gain.value = wobble;
    lfo.connect(lg).connect(o.frequency);
    lfo.start(at);
    lfo.stop(at + dur);
  }
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.25, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.05);
  return at + dur;
}

/** Short clicks, like a dolphin or sperm whale looking with sound. */
function clicks(c: AudioContext, out: AudioNode, at: number, n: number, gap: number, pitch = 2400) {
  for (let i = 0; i < n; i++) {
    const t = at + i * gap;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "square";
    o.frequency.value = pitch;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.04);
  }
  return at + n * gap;
}

const VOICES: Record<string, Voice> = {
  // Very low, long and slow: phone speakers cannot play the real one, so it is pitched up.
  "blue-whale": (c, t, o) => {
    const a = glide(c, o, t, 2.4, 95, 70, 0.28, "sine", 2);
    return glide(c, o, a + 0.2, 1.8, 85, 60, 0.24, "sine", 2);
  },
  // A song of rising and falling notes.
  humpback: (c, t, o) => {
    let at = t;
    for (const [a, b, d] of [
      [220, 420, 0.9],
      [420, 260, 0.7],
      [180, 140, 1.1],
      [300, 520, 0.8],
    ] as const)
      at = glide(c, o, at, d, a, b, 0.18, "triangle", 6) + 0.12;
    return at;
  },
  "sperm-whale": (c, t, o) => {
    const a = clicks(c, o, t, 8, 0.32, 900);
    return clicks(c, o, a + 0.2, 6, 0.14, 900);
  },
  orca: (c, t, o) => {
    const a = glide(c, o, t, 0.5, 900, 1500, 0.16, "sawtooth");
    const b = glide(c, o, a + 0.08, 0.6, 1400, 800, 0.14, "sawtooth");
    return glide(c, o, b + 0.15, 0.45, 1000, 1700, 0.14, "sawtooth");
  },
  narwhal: (c, t, o) => {
    const a = clicks(c, o, t, 10, 0.09, 1800);
    return glide(c, o, a + 0.1, 0.7, 1200, 1900, 0.12, "triangle");
  },
  "common-dolphin": (c, t, o) => {
    const a = glide(c, o, t, 0.45, 1200, 2600, 0.14);
    const b = glide(c, o, a + 0.05, 0.4, 2500, 1500, 0.14);
    return clicks(c, o, b + 0.1, 12, 0.05, 2600);
  },
  "river-dolphin": (c, t, o) => clicks(c, o, t, 14, 0.07, 2000),
  "finless-porpoise": (c, t, o) => clicks(c, o, t, 16, 0.06, 2800),
};

export const hasCall = (id: string) => id in VOICES;

/** Plays an animal's call. Resolves when it has finished. */
export function playCall(id: string): Promise<void> {
  const v = VOICES[id];
  if (!v) return Promise.resolve();
  try {
    ctx ??= new AudioContext();
    const c = ctx;
    void c.resume();
    const out = c.createGain();
    out.gain.value = 0.9;
    out.connect(c.destination);
    const end = v(c, c.currentTime + 0.05, out);
    const ms = Math.max(0, (end - c.currentTime) * 1000) + 150;
    return new Promise((r) => window.setTimeout(r, ms));
  } catch {
    return Promise.resolve();
  }
}
