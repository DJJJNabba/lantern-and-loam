/**
 * Shared material for the soundtrack (files starting with `_` are not loaded as content).
 *
 * THE MAIN THEME ("Nine Steps Up") lives here so every track quotes the same notes. Degrees are relative to each
 * song's key and scale, so writing `THEME_A` into a dorian or minor song automatically re-colours it in that mode.
 * The one chromatic note, `#4` (the "lantern note"), always resolves up a semitone to 5.
 * See README.md for the motif in note names.
 */
import type { InstrumentPatch } from '@/core/schema/audio';

// =============================================================================================== the theme

/** Bar 1, the climb: three terrace steps up, a held top note, a glance back. */
export const HEAD = "3:2 5 6 1':3 6";
/** Bars 1-4: the climb, the answer, the higher climb, the lantern turn (6 #4 5). */
export const THEME_A = "3:2 5 6 1':3 6 | 5:2 3:2 2:4 | 3:2 5 6 2':3 1' | 6:2 #4:2 5:4";
/** Bars 5-8: the settling ("Ottilie's half"). */
export const THEME_B = "6:3 5 3:2 2:2 | 1:2 2 3 5:4 | 3:2 2 1 6,:2 2:2 | 1:6 .:2";
/** All 8 bars, eighth-note grid (grid 2) in 4/4. */
export const THEME = `${THEME_A} | ${THEME_B}`;
/** The theme re-barred for triple time (3/4 at grid 2, or 6/8 at grid 1): six steps per bar, eight bars. */
export const THEME_3 = "3:2 5 6 1':2 | 6 5:2 3 2:2 | 3:2 5 6 2':2 | 1' 6:2 #4 5:2 | 6:3 5 3:2 | 1:2 2 3 5:2 | 3:2 2 1 6,:2 | 1:3 .:3";
/** The lantern turn alone (bar 4). */
export const TURN = '6:2 #4:2 5:4';
/** Harmony of the theme, one entry per bar (degrees, for pads written with `voice`). */
export const THEME_CHORDS = ['1+3+5:4', '5,+7,+2:4', '6,+1+3:4', '2+#4+6:2 5,+7,+2:2', '4,+6,+1:4', '1+3+5:4', '6,+1+3:2 5,+7,+2:2', '1+3+5:4'];
/** Bass under the theme (octave 2). */
export const THEME_BASS = '1:2 5,:2 | 5,:2 2:2 | 6,:2 3:2 | 2:2 5,:2 | 4,:2 1:2 | 1:2 5,:2 | 6,:2 5,:2 | 1:4';

// =============================================================================================== string helpers

/** Join bars with bar lines. */
export const bars = (...b: string[]): string => b.join(' | ');
/** Repeat a bar (or phrase) n times. */
export const rep = (s: string, n: number): string => Array.from({ length: n }, () => s).join(' | ');
/** n bars of rest in a meter (beats per bar) at a grid (steps per beat). */
export const rest = (n: number, meter = 4, grid = 2): string => `.:${n * meter * grid}`;

const PART = /^([#b]?)(\d+)([',]*)$/;

/** Rewrite every pitch in a note string. `f` gets the absolute diatonic index (1 = degree 1 in the base octave). */
function mapDegrees(s: string, f: (idx: number, acc: number) => [number, number]): string {
  return s.split(/\s+/).map((tok) => {
    if (!tok || tok === '|' || tok === '-') return tok;
    const cut = tok.search(/[:@?]/);
    const pitch = cut < 0 ? tok : tok.slice(0, cut);
    const rest = cut < 0 ? '' : tok.slice(cut);
    if (pitch === '.') return tok;
    const parts = pitch.split('+').map((p) => {
      const m = PART.exec(p);
      if (!m) return p;
      let oct = 0;
      for (const c of m[3]) oct += c === "'" ? 1 : -1;
      const [idx, acc] = f(Number(m[2]) + 7 * oct, m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0);
      return degToken(idx, acc);
    });
    return parts.join('+') + rest;
  }).join(' ');
}

/** Absolute diatonic index -> token: 8 -> "1'", 0 -> "7,", -2 -> "5,". */
export function degToken(idx: number, acc = 0): string {
  const n = ((((idx - 1) % 7) + 7) % 7) + 1;
  const o = Math.floor((idx - 1) / 7);
  return (acc > 0 ? '#' : acc < 0 ? 'b' : '') + n + (o > 0 ? "'".repeat(o) : ','.repeat(-o));
}

/** Diatonic transposition by n scale steps (heptatonic keys). */
export const shift = (s: string, n: number): string => mapDegrees(s, (i, a) => [i + n, a]);
/** Mirror inversion around a pivot degree (accidentals flip: #4 around 3 becomes b2). */
export const invert = (s: string, pivot: number): string => mapDegrees(s, (i, a) => [2 * pivot - i, -a]);
/** Octave shift. */
export const oct = (s: string, n: number): string => shift(s, 7 * n);

/** Multiply every duration (augmentation k > 1, diminution k < 1). Tokens without `:len` count as 1. */
export function stretch(s: string, k: number): string {
  return s.split(/\s+/).map((tok) => {
    if (!tok || tok === '|') return tok;
    if (tok === '-') return `.:${k}`; // never used with ties in our material
    const m = /^([^:@?]+)(?::([\d.]+))?(.*)$/.exec(tok);
    if (!m) return tok;
    const len = (m[2] ? Number(m[2]) : 1) * k;
    return `${m[1]}:${+len.toFixed(3)}${m[3]}`;
  }).join(' ');
}

/** Set (or override) the velocity of every note in a string. */
export function vel(s: string, v: number): string {
  return s.split(/\s+/).map((tok) => {
    if (!tok || tok === '|' || tok === '-' || tok.startsWith('.')) return tok;
    return tok.replace(/@[\d.]+/, '').replace(/(\?[\d.]+)?$/, (q) => `@${v}${q}`);
  }).join(' ');
}

/**
 * Re-voice chord tokens ("1+3+5:4") so each chord moves as little as possible from the previous one, staying inside
 * [lo, hi] (diatonic indices: 1 = degree 1 of the track octave, 8 = 1', -2 = 5,). Durations and velocities are kept.
 */
export function voice(s: string, lo = -1, hi = 11): string {
  let prev: number[] | null = null;
  return s.split(/\s+/).map((tok) => {
    if (!tok || tok === '|' || tok === '-') return tok;
    const cut = tok.search(/[:@?]/);
    const pitch = cut < 0 ? tok : tok.slice(0, cut);
    const tail = cut < 0 ? '' : tok.slice(cut);
    if (pitch === '.' || !pitch.includes('+')) return tok;
    const tones = pitch.split('+').map((p) => {
      const m = PART.exec(p);
      if (!m) return null;
      return { n: Number(m[2]), acc: m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0 };
    });
    if (tones.some((t) => !t)) return tok;
    const ts = tones as { n: number; acc: number }[];
    let best: { idx: number[]; cost: number; acc: number[] } | null = null;
    for (let r = 0; r < ts.length; r++) {
      for (let base = lo - 7; base <= hi; base++) {
        // stack the rotation upward starting at or above `base`
        const idx: number[] = [];
        const acc: number[] = [];
        let floor = base;
        for (let k = 0; k < ts.length; k++) {
          const t = ts[(r + k) % ts.length];
          let i = t.n;
          while (i < floor) i += 7;
          while (i - 7 >= floor) i -= 7;
          idx.push(i); acc.push(t.acc); floor = i + 1;
        }
        if (idx[0] < lo || idx[idx.length - 1] > hi) continue;
        const centre = (lo + hi) / 2;
        const cost = prev
          ? idx.reduce((c, v, k) => c + Math.abs(v - (prev![k] ?? prev![prev!.length - 1])), 0)
          : Math.abs((idx[0] + idx[idx.length - 1]) / 2 - centre);
        if (!best || cost < best.cost) best = { idx, cost, acc };
      }
    }
    if (!best) return tok;
    prev = best.idx;
    return best.idx.map((v, k) => degToken(v, best!.acc[k])).join('+') + tail;
  }).join(' ');
}

/**
 * Arpeggio figure: `tones` is a space-separated list of tokens ("1 5 1' 3'"), `figure` picks from it by index and may
 * carry lengths/velocities/probabilities or rests: fig("1 5 1' 3'", "0 1 2 3:2 . 2?0.5") -> "1 5 1' 3':2 . 1'?0.5".
 */
export function fig(tones: string, figure: string): string {
  const t = tones.split(/\s+/).filter(Boolean);
  return figure.split(/\s+/).filter(Boolean).map((f) => {
    if (f === '|' || f.startsWith('.') || f === '-') return f;
    const m = /^(\d+)(.*)$/.exec(f);
    return m ? (t[Number(m[1])] ?? '.') + m[2] : f;
  }).join(' ');
}

/** Open arpeggio tones on a root (diatonic index): root, 5th, octave, 10th, 12th. tones(-1) = "6, 3 6 1' 3'". */
export function tones(root: number): string {
  return [0, 4, 7, 9, 11].map((o) => degToken(root + o)).join(' ');
}
/** The default 8-step arpeggio figure (up and back). */
export const ARP8 = '0 1 2 3 4 3 2 1';
/** One bar of arpeggio per root (number = `tones(root)`, string = explicit tone list). */
export const arp = (roots: (number | string)[], figure = ARP8): string =>
  roots.map((r) => fig(typeof r === 'number' ? tones(r) : r, figure)).join(' | ');

// =============================================================================================== instrument palette

/**
 * The soundtrack's instruments. Gains are pre-balanced so tracks built from them land near -25 dBFS RMS at
 * MusicDef.gain 0.8. Override per song: `P.gtr({ decay: 2.4 })`.
 */
const mk = (base: InstrumentPatch) => (o: Partial<InstrumentPatch> = {}): InstrumentPatch => ({ ...base, ...o });
export const P = {
  /** warm plucked string (koto / lute-ish) */
  gtr: mk({ type: 'pluck', gain: 0.4, decay: 1.8, bright: 0.45 }),
  /** breathy bamboo flute */
  flute: mk({ type: 'flute', gain: 0.3, breath: 0.35, vibrato: { rate: 5, depth: 12, delay: 0.3 } }),
  /** low, darker flute */
  lowFlute: mk({ type: 'flute', gain: 0.32, breath: 0.45, bright: 0.3, vibrato: { rate: 4.5, depth: 10, delay: 0.4 } }),
  /** kalimba / soft mallet */
  kal: mk({ type: 'mallet', gain: 0.32, decay: 1.3, bright: 0.42 }),
  /** piano-like mallet: long ring, mellow */
  piano: mk({ type: 'mallet', gain: 0.36, decay: 2.4, bright: 0.3 }),
  /** FM bell / chime */
  bell: mk({ type: 'bell', gain: 0.2, decay: 2.8, bright: 0.38 }),
  /** warm pad (keep quiet: it sums) */
  pad: mk({ type: 'pad', gain: 0.075, attack: 1.3, release: 2.2, bright: 0.4 }),
  /** soft round bass */
  bass: mk({ type: 'bass', gain: 0.17, bright: 0.3 }),
  /** hand percussion */
  hand: mk({ type: 'perc', gain: 0.3 }),
  /** pitched woodblock */
  wood: mk({ type: 'wood', gain: 0.3, decay: 0.14 }),
};
