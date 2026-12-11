/**
 * Pure music-direction logic used by the engine (no WebAudio, unit-tested):
 *  - MusicStack: a base track (the atmosphere director's choice) under a keyed override stack (cutscenes, festivals,
 *    bosses, shops ...). The top of the stack plays; popping returns to whatever is below, finally the base.
 *  - crossfadePlan: how two tracks hand over (equal-power overlap for similar tempi, a staggered hand-over when the
 *    tempi clash so two pulses never fight).
 *  - restSeconds: the length of a silence between passes ("silence is part of the score").
 */

/** Silence between passes of a looping track: after each full pass the track rests `min..max` seconds. */
export interface RestOpts { min: number; max: number }

export interface MusicOpts {
  /** Cross-fade seconds (default 2). */
  fade?: number;
  /** Rest between passes (outdoors): the track plays one full pass, rests, then starts again from the top. */
  rest?: RestOpts | null;
}

export interface MusicRequest { id: string | null; fade: number; rest: RestOpts | null }

export class MusicStack {
  private base: MusicRequest = { id: null, fade: 2, rest: null };
  private readonly stack: { key: string; req: MusicRequest }[] = [];
  private auto = 0;

  /** The track the director wants when nothing overrides it. */
  setBase(id: string | null, o: MusicOpts = {}): void {
    this.base = { id, fade: o.fade ?? 2, rest: o.rest ?? null };
  }
  get baseId(): string | null { return this.base.id; }

  /** Push an override (replaces an existing entry with the same key, keeping its place). Returns the key. */
  push(id: string | null, o: MusicOpts & { key?: string } = {}): string {
    const key = o.key ?? `push${++this.auto}`;
    const req: MusicRequest = { id, fade: o.fade ?? 2, rest: o.rest ?? null };
    const i = this.stack.findIndex((s) => s.key === key);
    if (i >= 0) this.stack[i] = { key, req }; else this.stack.push({ key, req });
    return key;
  }

  /** Pop an override by key (or the top one). Returns the fade to use for the return, or null if nothing popped. */
  pop(key?: string, fade?: number): number | null {
    const i = key === undefined ? this.stack.length - 1 : this.stack.findIndex((s) => s.key === key);
    if (i < 0) return null;
    const [gone] = this.stack.splice(i, 1);
    return fade ?? gone.req.fade;
  }

  has(key: string): boolean { return this.stack.some((s) => s.key === key); }
  keys(): string[] { return this.stack.map((s) => s.key); }
  clear(): void { this.stack.length = 0; this.base = { id: null, fade: 2, rest: null }; }

  /** What should play now. */
  get want(): MusicRequest { return this.stack.length ? this.stack[this.stack.length - 1].req : this.base; }
}

export interface CrossfadePlan {
  /** Seconds for the outgoing track to fade to silence. */
  outFade: number;
  /** Seconds after "now" before the incoming track starts. */
  inDelay: number;
  /** Seconds for the incoming track to fade in. */
  inFade: number;
}

/**
 * Hand-over between two tracks. Similar tempi (within 12 %) overlap with an equal-power fade. Clashing tempi stagger:
 * the old one leaves faster and the new one waits until the old is mostly gone, so two pulses never overlap at full
 * level. Very short fades (stingers, cuts) stay as given.
 */
export function crossfadePlan(fromBpm: number | null, toBpm: number | null, fade: number): CrossfadePlan {
  const f = Math.max(0.01, fade);
  if (fromBpm == null || toBpm == null || f < 0.6) return { outFade: f, inDelay: 0, inFade: f };
  const ratio = Math.max(fromBpm, toBpm) / Math.max(1, Math.min(fromBpm, toBpm));
  // 2:1 tempi (e.g. 66 vs 132 eighths) share a pulse; treat them as related.
  const related = Math.abs(ratio - 1) <= 0.12 || Math.abs(ratio - 2) <= 0.06;
  if (related) return { outFade: f, inDelay: 0, inFade: f };
  return { outFade: f * 0.7, inDelay: f * 0.45, inFade: f * 0.8 };
}

/** Deterministic-ish rest length from a 0..1 random number. */
export function restSeconds(r: RestOpts, rand01: number): number {
  const lo = Math.max(0, Math.min(r.min, r.max)), hi = Math.max(r.min, r.max);
  return lo + (hi - lo) * Math.max(0, Math.min(1, rand01));
}

/** Equal-power fade curve (0..1 -> gain), `n` points, rising (in) or falling (out). */
export function equalPowerCurve(n: number, rising: boolean, from = 1): Float32Array {
  const c = new Float32Array(Math.max(2, n));
  for (let i = 0; i < c.length; i++) {
    const t = i / (c.length - 1);
    c[i] = rising ? from * Math.sin(t * Math.PI / 2) : from * Math.cos(t * Math.PI / 2);
  }
  if (!rising) c[c.length - 1] = 0;
  return c;
}
