/**
 * THE TENSION LINE — Lantern & Loam's own fishing fight (GDD §8). Pure, deterministic, DOM-free.
 *
 * One button. Holding REELS: tension climbs toward a working level, and while the fish RESTS that fills the reel
 * meter. The fish alternates RESTS and SURGES (each surge is TELEGRAPHED a beat early). Holding into a surge drives
 * tension past the top of the safe band — stay up there too long and the line SNAPS. Letting go lets tension fall —
 * slack too long and the fish SLIPS. Easing off during a surge keeps the line in the band but the fish takes line
 * (the reel meter drains); feathering (short holds) keeps the meter without snapping. Working the fish inside the band
 * tires it (stamina), which softens its surges and speeds the reel.
 *
 * Pattern personalities: steady (long even beats) · darter (short, sudden spikes) · diver (holding during rests makes
 * tension creep up: release often) · leaper (surges end in a jump: TAP during the leap to "bow" or lose line) ·
 * bulldog (long heavy surges, slow tension response, patience) · phantom (irregular; telegraphs are faint — cosmetic).
 *
 * The client runs this at 60 Hz with the player's input and sends the list of hold toggles; the authority replays it
 * with the same seed and trusts only its own result.
 */

export const SIM_HZ = 60;
export const SIM_DT = 1 / SIM_HZ;
/** A fight that is not won within this many seconds is lost (the fish wins). */
export const MAX_FIGHT_S = 120;
export const MAX_STEPS = MAX_FIGHT_S * SIM_HZ;

export type Pattern = 'steady' | 'darter' | 'diver' | 'leaper' | 'bulldog' | 'phantom';
export const PATTERNS: readonly Pattern[] = ['steady', 'darter', 'diver', 'leaper', 'bulldog', 'phantom'];
export type FishPhase = 'rest' | 'tell' | 'surge' | 'leap';
export type Outcome = 'caught' | 'snap' | 'slip';

/** Modifiers from skill, rod, tackle, buffs and perks (all 1 / 0 = neutral). JSON. */
export interface FightMods {
  /** Safe band width multiplier (> 1 = wider). */
  band: number;
  /** Tension rise speed multiplier (< 1 = slower). */
  rise: number;
  /** Reel (progress) speed multiplier. */
  reel: number;
  /** Slack grace multiplier (time before a slack fish slips). */
  slack: number;
  /** Strain tolerance multiplier (time above the band before the line snaps). */
  snap: number;
  /** Extra telegraph seconds. */
  tell: number;
  /** Surge strength multiplier. */
  surge: number;
  /** Rest duration multiplier. */
  rest: number;
  /** 0..1 how faint the telegraphs are drawn (cosmetic only: phantom fish, mist, night). */
  faint: number;
}

export const NEUTRAL_MODS: Readonly<FightMods> = Object.freeze({ band: 1, rise: 1, reel: 1, slack: 1, snap: 1, tell: 0, surge: 1, rest: 1, faint: 0 });

export interface FightParams {
  pattern: string;
  /** 1..100 */
  difficulty: number;
  seed: number;
  mods: FightMods;
}

/** Everything the UI / world view needs to draw one frame of the fight. */
export interface FightView {
  step: number;
  phase: FishPhase;
  /** 0..1 progress through the current fish phase. */
  phaseT: number;
  /** Seconds left in the current phase. */
  phaseLeft: number;
  /** Strength of the current/next surge 0..1. */
  strength: number;
  tension: number;
  progress: number;
  stamina: number;
  /** Safe band [lo, hi] of the tension gauge 0..1. */
  lo: number;
  hi: number;
  /** 0..1 of strain / slack budgets used. */
  strain: number;
  slack: number;
  holding: boolean;
  perfect: boolean;
  /** Last leap result (for juice): 0 none, 1 bowed, -1 missed — with the step it happened. */
  leapResult: number;
  leapStep: number;
  outcome: Outcome | null;
}

interface PatternSpec {
  rest: [number, number];
  tell: number;
  surge: [number, number];
  strength: [number, number];
  /** Tension response multiplier during surges (darters spike, bulldogs lean). */
  spike: number;
  /** Progress rate multiplier. */
  reel: number;
  /** Stamina drain multiplier. */
  tire: number;
}

const SPECS: Record<Pattern, PatternSpec> = {
  steady: { rest: [1.7, 2.5], tell: 0.65, surge: [0.9, 1.3], strength: [0.25, 0.4], spike: 1, reel: 1.05, tire: 1.1 },
  darter: { rest: [0.75, 1.4], tell: 0.38, surge: [0.4, 0.65], strength: [0.45, 0.65], spike: 1.9, reel: 1, tire: 1 },
  diver: { rest: [1.3, 1.9], tell: 0.55, surge: [1.1, 1.6], strength: [0.4, 0.55], spike: 1.1, reel: 0.95, tire: 1 },
  leaper: { rest: [1.0, 1.6], tell: 0.42, surge: [0.8, 1.15], strength: [0.48, 0.66], spike: 1.5, reel: 1, tire: 0.9 },
  bulldog: { rest: [1.5, 2.1], tell: 0.75, surge: [1.8, 2.7], strength: [0.5, 0.7], spike: 0.6, reel: 0.85, tire: 0.85 },
  phantom: { rest: [0.9, 2.0], tell: 0.45, surge: [0.5, 1.2], strength: [0.35, 0.6], spike: 1.3, reel: 1, tire: 1 },
};

export const patternOf = (p: string): Pattern => ((PATTERNS as readonly string[]).includes(p) ? p as Pattern : 'steady');

/** Small seeded PRNG (mulberry32) so client and authority roll the same fish behaviour. */
export function prng(seed: number): () => number {
  let a = seed >>> 0 || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * How difficulty (0..1) scales the fight. One table so feel can be tuned against the QA anglers
 * (tests/qa/depths/fishing.test.ts: easy fish ≥ 90 % for a novice, hard 30–60 % mid skill, legends 10–30 % for an
 * expert with good tackle). Never mutate at runtime: client and authority must replay identically.
 */
export const TUNING = {
  /** Safe band width = clamp(bandBase − d·bandPerD, bandMin, 0.6) × mods.band. */
  bandBase: 0.5, bandPerD: 0.46, bandMin: 0.1,    // fix-depths: 0.14 → 0.1 (legends kept narrowing past d≈0.8)
  /** Seconds of strain above the band before the line snaps. */
  snapBase: 1.0, snapPerD: 1.0, snapMin: 0.3,     // fix-depths: 0.95 / 0.5 → 1.0 / 0.3 (top end bites an expert too)
  /** Seconds of slack before the fish slips. */
  slackBase: 1.9, slackPerD: 0.75, slackMin: 0.9,
  /** Telegraph length × clamp(1 − d·tellPerD, tellMin, 1). */
  tellPerD: 0.5, tellMin: 0.45,
  /** Strain recovers at this rate (per s) once back in the band, × (1 − d·strainKeepPerD). */
  strainDecay: 0.8, strainKeepPerD: 0.5,           // was 0
  /** Surge tension response × (1 + d·spikePerD). */
  spikePerD: 0,
  /** Reel speed = (0.24 − d·reelPerD) × pattern × mods: harder fish take longer (more surges to survive). */
  reelPerD: 0.16,                                  // was 0.1
  /** Line the fish takes while you ease off in a surge × (1 + d·drainPerD). */
  drainPerD: 0,
  /** Per-pattern weight on difficulty for the band and the snap / slack budgets. */
  patternMult: { steady: 1, darter: 1.1, diver: 0.9, leaper: 1, bulldog: 0.86, phantom: 0.85 } as Record<Pattern, number>,
  /**
   * Skill scaling (read by quality.ts#fightMods; balance.md §7.2.1). band × (1 + lv·bandPerLv + tier·bandPerTier),
   * rise × max(riseMin, 1 − lv·risePerLv), telegraph lead + lv·tellPerLv s, reel × (1 + tier·reelPerTier + lv·reelPerLv).
   */
  skill: { bandPerLv: 0.045, bandPerTier: 0.04, risePerLv: 0.03, riseMin: 0.5, tellPerLv: 0.012, reelPerTier: 0.07, reelPerLv: 0.01 },
};

/** Leap window (seconds) — the beat the fish hangs in the air. */
const LEAP_S = 0.5;
/** A press this many seconds before the leap still counts (anticipation). */
const LEAP_EARLY = 0.12;
/** Opening grace: no slack/strain accounting while the hook sets. */
const GRACE_S = 0.6;

export class TensionSim {
  readonly pattern: Pattern;
  readonly difficulty: number;
  readonly lo: number;
  readonly hi: number;
  private readonly spec: PatternSpec;
  private readonly rnd: () => number;
  private readonly mods: FightMods;
  private readonly slackBudget: number;
  private readonly snapBudget: number;
  private readonly reelBase: number;

  step = 0;
  phase: FishPhase = 'rest';
  private phaseLen = 1;
  private phaseLeftS = 1;
  private strengthV = 0.3;
  tension: number;
  progress = 0.18;
  stamina = 1;
  private strainS = 0;
  private slackS = 0;
  private drift = 0;
  holding = false;
  private lastPressStep = -9999;
  private leapPressed = false;
  perfect = true;
  leapResult = 0;
  leapStep = -1;
  outcome: Outcome | null = null;

  constructor(readonly params: FightParams) {
    this.pattern = patternOf(params.pattern);
    this.spec = SPECS[this.pattern];
    this.difficulty = clamp(params.difficulty || 1, 1, 100);
    this.rnd = prng(params.seed);
    this.mods = { ...NEUTRAL_MODS, ...(params.mods ?? {}) };
    const T = TUNING;
    // pattern weight: how hard a pattern's band and budgets feel at a given difficulty
    const d = Math.min(1.2, (this.difficulty / 100) * (T.patternMult[this.pattern] ?? 1));
    const width = clamp(T.bandBase - d * T.bandPerD, T.bandMin, 0.6) * this.mods.band;
    const mid = 0.5;
    this.lo = clamp(mid - width * 0.48, 0.06, 0.45);
    this.hi = clamp(mid + width * 0.52, 0.55, 0.9);
    this.tension = (this.lo + this.hi) / 2;
    this.slackBudget = clamp(T.slackBase - d * T.slackPerD, T.slackMin, 2) * this.mods.slack;
    this.snapBudget = clamp(T.snapBase - d * T.snapPerD, T.snapMin, 1.1) * this.mods.snap;
    this.reelBase = (0.24 - (this.difficulty / 100) * T.reelPerD) * this.spec.reel * this.mods.reel;
    this.startPhase('rest', true);
  }

  get done(): boolean { return this.outcome !== null; }

  private startPhase(p: FishPhase, first = false): void {
    const s = this.spec;
    const d = this.difficulty / 100;
    const tired = 1 - this.stamina;
    this.phase = p;
    let len: number;
    if (p === 'rest') {
      len = lerp(s.rest[0], s.rest[1], this.rnd()) * clamp(1 - d * 0.4, 0.55, 1) * this.mods.rest * (1 + tired * 0.5);
      if (first) len = Math.max(len, 1.1);
      // roll the next surge now so the telegraph can show its weight
      this.strengthV = clamp((lerp(s.strength[0], s.strength[1], this.rnd()) + d * 0.3) * this.mods.surge, 0.1, 1);
    } else if (p === 'tell') {
      len = Math.max(0.12, s.tell * clamp(1 - d * TUNING.tellPerD, TUNING.tellMin, 1) + this.mods.tell);
    } else if (p === 'surge') {
      len = lerp(s.surge[0], s.surge[1], this.rnd()) * (1 + d * 0.2) * (1 - tired * 0.35);
    } else {
      len = LEAP_S + this.mods.tell * 0.5;
      this.leapPressed = this.step - this.lastPressStep <= Math.round(LEAP_EARLY * SIM_HZ);
    }
    this.phaseLen = len;
    this.phaseLeftS = len;
  }

  private nextPhase(): void {
    if (this.phase === 'rest') this.startPhase('tell');
    else if (this.phase === 'tell') this.startPhase('surge');
    else if (this.phase === 'surge') this.startPhase(this.pattern === 'leaper' ? 'leap' : 'rest');
    else {
      // leap over: bowed or not
      if (this.leapPressed) {
        this.leapResult = 1;
        this.progress = Math.min(1, this.progress + 0.04);
        this.tension = (this.lo + this.hi) / 2;
      } else {
        this.leapResult = -1;
        this.progress = Math.max(0, this.progress - 0.13);
        this.slackS += this.slackBudget * 0.3;
        this.perfect = false;
      }
      this.leapStep = this.step;
      this.startPhase('rest');
    }
  }

  /** Advance one 1/60 s step with the button held or not. */
  tick(hold: boolean): void {
    if (this.outcome) return;
    const dt = SIM_DT;
    if (hold && !this.holding) {
      // every press jolts the line; frantic re-presses jolt it harder (mashing is punished, feathering takes care)
      const since = this.step - this.lastPressStep;
      if (this.phase !== 'leap') this.tension += since < SIM_HZ * 0.35 ? 0.09 : 0.035;
      this.lastPressStep = this.step;
      if (this.phase === 'leap') this.leapPressed = true;
    }
    this.holding = hold;
    const s = this.spec;
    const st = this.strengthV * (0.55 + 0.45 * this.stamina);
    const mid = (this.lo + this.hi) / 2 + 0.04;
    let target: number;
    let k: number;
    const rise = 2.4 * this.mods.rise;
    switch (this.phase) {
      case 'rest':
      case 'tell':
        if (hold) {
          if (this.pattern === 'diver') this.drift = Math.min(0.7, this.drift + dt * 0.26);
          target = mid + this.drift + (this.phase === 'tell' ? 0.05 : 0);
          k = rise;
        } else {
          this.drift = Math.max(0, this.drift - dt * 0.9);
          target = this.phase === 'tell' ? this.lo + (this.hi - this.lo) * 0.12 : 0;
          k = 1.5;
        }
        break;
      case 'surge':
        if (hold) { target = this.hi + 0.25 + st * 0.6; k = rise * s.spike * (1 + (this.difficulty / 100) * TUNING.spikePerD); }
        else { target = this.lo + (this.hi - this.lo) * (0.22 + 0.62 * st); k = 2.2 * s.spike; this.drift = Math.max(0, this.drift - dt * 0.9); }
        break;
      default: // leap: the fish is in the air, the line goes slack whatever you do
        target = 0.02; k = 3;
        break;
    }
    this.tension = clamp(this.tension + (target - this.tension) * Math.min(1, k * dt), 0, 1.15);

    const inBand = this.tension >= this.lo && this.tension <= this.hi;
    const graceOver = this.step >= GRACE_S * SIM_HZ;
    // progress
    const tiredBoost = 0.7 + 0.6 * (1 - this.stamina);
    const rate = this.reelBase * tiredBoost;
    if (this.phase === 'surge') {
      if (hold && inBand) this.progress += rate * 0.35 * dt;
      else if (!hold) this.progress -= (0.025 + st * 0.05) * (1 + (this.difficulty / 100) * TUNING.drainPerD) * dt;
    } else if (this.phase !== 'leap' && hold) {
      if (inBand) this.progress += rate * dt;
      else if (this.tension < this.lo) this.progress += rate * 0.45 * dt;
      else this.progress += rate * 0.2 * dt;
    }
    this.progress = clamp(this.progress, 0, 1);
    // stamina: working the fish inside the band tires it
    if (inBand && (hold || this.phase === 'surge')) {
      const drain = 0.045 * s.tire * (1 - this.difficulty * 0.004) * (this.phase === 'surge' ? 1.6 : 1);
      this.stamina = Math.max(0, this.stamina - drain * dt);
    }
    // strain / slack budgets
    if (graceOver && this.phase !== 'leap') {
      if (this.tension > this.hi) { this.strainS += dt * (this.tension >= 1 ? 2.2 : 1); this.perfect = false; }
      else this.strainS = Math.max(0, this.strainS - dt * TUNING.strainDecay * (1 - (this.difficulty / 100) * TUNING.strainKeepPerD));
      if (this.tension < this.lo) { this.slackS += dt; this.perfect = false; }
      else this.slackS = Math.max(0, this.slackS - dt * 1.4);
    }
    this.step++;
    if (this.progress >= 1) { this.outcome = 'caught'; return; }
    if (this.strainS >= this.snapBudget) { this.outcome = 'snap'; return; }
    if (this.slackS >= this.slackBudget) { this.outcome = 'slip'; return; }
    if (this.step >= MAX_STEPS) { this.outcome = 'slip'; return; }
    this.phaseLeftS -= dt;
    if (this.phaseLeftS <= 0) this.nextPhase();
  }

  view(out?: FightView): FightView {
    const v = out ?? ({} as FightView);
    v.step = this.step; v.phase = this.phase;
    v.phaseT = clamp(1 - this.phaseLeftS / Math.max(0.001, this.phaseLen), 0, 1);
    v.phaseLeft = Math.max(0, this.phaseLeftS);
    v.strength = this.strengthV; v.tension = this.tension; v.progress = this.progress; v.stamina = this.stamina;
    v.lo = this.lo; v.hi = this.hi;
    v.strain = clamp(this.strainS / this.snapBudget, 0, 1); v.slack = clamp(this.slackS / this.slackBudget, 0, 1);
    v.holding = this.holding; v.perfect = this.perfect; v.leapResult = this.leapResult; v.leapStep = this.leapStep;
    v.outcome = this.outcome;
    return v;
  }
}

export interface ReplayResult { outcome: Outcome | null; steps: number; perfect: boolean; progress: number }

/**
 * Re-run a fight from its hold toggles (step indices where the button changed state, starting released).
 * Stops at the outcome or after `steps` (an unfinished replay returns outcome null).
 */
export function replay(params: FightParams, toggles: readonly number[], steps: number): ReplayResult {
  const sim = new TensionSim(params);
  let hold = false;
  let i = 0;
  const limit = Math.min(MAX_STEPS, Math.max(0, Math.floor(steps)));
  while (!sim.done && sim.step < limit) {
    while (i < toggles.length && toggles[i] <= sim.step) { if (toggles[i] === sim.step) hold = !hold; i++; }
    sim.tick(hold);
  }
  return { outcome: sim.outcome, steps: sim.step, perfect: sim.perfect, progress: sim.progress };
}

/** Records hold toggles while a live fight runs (client side). */
export class InputLog {
  readonly toggles: number[] = [];
  private last = false;
  record(step: number, hold: boolean): void {
    if (hold !== this.last) { this.toggles.push(step); this.last = hold; }
  }
}
