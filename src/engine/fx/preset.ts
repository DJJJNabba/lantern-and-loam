/**
 * Particle preset schema, validation and compilation. Presets are plain data (`definePreset(id, def)`).
 *
 * Model: particles live on the ground plane (x, y = world px, like entity feet) with a height `z` above it, so a clod
 * can arc up and land back on the ground where it was knocked to. `speed/angle/spread` move along the ground plane
 * (angle 0 = east, PI/2 = south / towards the viewer), `up` is the initial vertical (z) speed, `gravity` pulls z down.
 * The sprite is drawn at (x, y - z).
 */
import type { Season } from '@/core/types';

/** A number or a [min, max] range (uniform random). */
export type Range = number | readonly [number, number];

export type FxLayer = 'fx' | 'glow' | 'sorted' | 'overhead' | 'ground' | 'detail';

/** Built-in white shapes (tinted by `colors`). */
export type FxShape = 'px' | 'px2' | 'dot' | 'disc' | 'ball' | 'streak' | 'ring';

export interface PresetDef {
  /** Particles per emit (before quality thinning). Default 8. */
  count?: Range;
  /** Lifetime in seconds. Default [0.5, 0.9]. */
  life?: Range;
  /** Staggered start in seconds (each particle waits this long, invisible). Default 0. */
  delay?: Range;
  /** Sprite id(s), picked at random. Takes precedence over `shape`. */
  sprite?: string | readonly string[];
  /** White built-in shape, tinted by `colors`. Default 'px2' when no sprite. */
  shape?: FxShape;
  /** Frame selection: 'random' (fixed random frame, default), 'life' (frames play across the lifetime),
   *  'first', or a number = loop at that fps (random phase). */
  frames?: 'random' | 'life' | 'first' | number;
  /** Palette colour names. Shapes are tinted with one picked at random; sprites only when `tintSprites`. */
  colors?: readonly string[];
  /** Per-season colour lists (override `colors` in that season). */
  seasonColors?: Partial<Record<Season, readonly string[]>>;
  /** Apply the colour tint to sprites too (sprites drawn light/white). Default false. */
  tintSprites?: boolean;
  /** Render layer. 'glow' is additive and ignores darkness. Default 'fx'. */
  layer?: FxLayer;
  /** false = not darkened at night (emissive look). Default true (glow is always unlit). */
  lit?: boolean;

  // --- spawn
  /** Spawn disc radius on the ground plane (px). Default 0. */
  radius?: Range;
  /** Initial height z (px). Default 0. */
  height?: Range;
  /** Ground-plane speed px/s. Default [10, 30]. */
  speed?: Range;
  /** Ground-plane direction (radians, 0 = east, PI/2 = south) and full spread. Defaults 0 and 2*PI (all around). */
  angle?: number;
  spread?: number;
  /** Initial vertical speed px/s (positive = up). Default 0. */
  up?: Range;

  // --- motion
  /** Vertical acceleration px/s² (positive pulls down, negative floats up). Default 0. */
  gravity?: number;
  /** Exponential drag per second on all velocity (0 = none, 4 = stops fast). Default 0. */
  drag?: number;
  /** Ground height z for bouncing; null = no ground (smoke, motes). Default 0 if gravity > 0, else null. */
  floor?: Range | null;
  /** Vertical restitution on landing 0..1. Default 0.3. */
  bounce?: number;
  /** Ground-plane speed kept on each bounce 0..1. Default 0.5. */
  friction?: number;
  /** Die on first ground contact instead of bouncing/resting. Default false. */
  dieOnLand?: boolean;
  /** Preset spawned (1 particle, or `landCount`) where a particle first touches the ground. */
  land?: string;
  landCount?: Range;
  /** Side-to-side flutter amplitude px and frequency Hz (leaves, petals, feathers, snow). */
  wobble?: Range;
  wobbleFreq?: Range;

  // --- look over life (keys spread evenly over the lifetime, linear in between)
  /** Alpha curve. Default [1, 1, 0]. */
  alpha?: readonly number[];
  /** Scale curve. Default [1]. */
  scale?: readonly number[];
  /** Base size multiplier. Default 1. */
  size?: Range;
  /** Initial rotation (radians) and spin (rad/s). Defaults 0. */
  rot?: Range;
  spin?: Range;
  /** Random horizontal flip. Default true. */
  flip?: boolean;
  /** Rotate to face the screen-space velocity (sparks, streaks). Default false. */
  align?: boolean;
  /** Spin stops when resting on the ground. Default true. */
  restStill?: boolean;

  // --- extras
  /** One short light flash at the emit point (e.g. sparks, crits). */
  light?: { radius: number; color: readonly [number, number, number]; intensity?: number; seconds?: number };
  /** Base count multiplier at low quality (default 0.6); 1 = never thin (gameplay-relevant cues). */
  thin?: number;
  /** Other preset ids emitted at the same point with the same opts (minus count/sprite/color), e.g. clods + dust. */
  with?: string | readonly string[];
}

/** Compiled, allocation-free form used by the particle system. */
export interface CompiledPreset {
  id: string;
  index: number;
  count: [number, number];
  life: [number, number];
  delay: [number, number];
  sprites: string[];
  frames: 'random' | 'life' | 'first' | number;
  colors: string[];
  seasonColors: Partial<Record<Season, string[]>>;
  tintSprites: boolean;
  layer: FxLayer;
  lit: boolean;
  radius: [number, number];
  height: [number, number];
  speed: [number, number];
  angle: number;
  spread: number;
  up: [number, number];
  gravity: number;
  drag: number;
  floor: [number, number] | null;
  bounce: number;
  friction: number;
  dieOnLand: boolean;
  land: string | null;
  landCount: [number, number];
  wobble: [number, number];
  wobbleFreq: [number, number];
  alpha: Float32Array;
  scale: Float32Array;
  size: [number, number];
  rot: [number, number];
  spin: [number, number];
  flip: boolean;
  align: boolean;
  restStill: boolean;
  light: { radius: number; color: [number, number, number]; intensity: number; seconds: number } | null;
  thin: number;
  with: string[];
}

export const SHAPE_SPRITE: Readonly<Record<FxShape, string>> = {
  px: 'fx.shape.px', px2: 'fx.shape.px2', dot: 'fx.shape.dot', disc: 'fx.shape.disc', ball: 'fx.shape.ball',
  streak: 'fx.shape.streak', ring: 'fx.shape.ring',
};

const LAYERS: readonly FxLayer[] = ['fx', 'glow', 'sorted', 'overhead', 'ground', 'detail'];
const FRAME_MODES = ['random', 'life', 'first'];
const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

type Kind = 'range' | 'number' | 'bool' | 'string' | 'strings' | 'curve' | 'special';
const FIELDS: Record<keyof PresetDef, Kind> = {
  count: 'range', life: 'range', delay: 'range', sprite: 'special', shape: 'special', frames: 'special',
  colors: 'strings', seasonColors: 'special', tintSprites: 'bool', layer: 'special', lit: 'bool',
  radius: 'range', height: 'range', speed: 'range', angle: 'number', spread: 'number', up: 'range',
  gravity: 'number', drag: 'number', floor: 'special', bounce: 'number', friction: 'number', dieOnLand: 'bool',
  land: 'string', landCount: 'range', wobble: 'range', wobbleFreq: 'range',
  alpha: 'curve', scale: 'curve', size: 'range', rot: 'range', spin: 'range', flip: 'bool', align: 'bool',
  restStill: 'bool', light: 'special', thin: 'number', with: 'special',
};

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
function isRange(v: unknown): boolean {
  if (isNum(v)) return true;
  return Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1]) && v[0] <= v[1];
}
const isStrings = (v: unknown): boolean => Array.isArray(v) && v.length > 0 && v.every((s) => typeof s === 'string' && s.length > 0);

/** Validate a preset definition. Returns human-readable problems (empty = valid). Unknown keys are problems too. */
export function validatePreset(id: string, def: unknown): string[] {
  const errs: string[] = [];
  if (typeof id !== 'string' || !id) errs.push('preset id must be a non-empty string');
  if (!def || typeof def !== 'object' || Array.isArray(def)) return [...errs, `${id}: preset must be an object`];
  const d = def as Record<string, unknown>;
  for (const [k, v] of Object.entries(d)) {
    const kind = FIELDS[k as keyof PresetDef];
    if (v === undefined) continue;
    const bad = (why: string) => errs.push(`${id}.${k}: ${why}`);
    switch (kind) {
      case undefined: bad('unknown field'); break;
      case 'range': if (!isRange(v)) bad('expected a number or [min, max] with min <= max'); break;
      case 'number': if (!isNum(v)) bad('expected a finite number'); break;
      case 'bool': if (typeof v !== 'boolean') bad('expected a boolean'); break;
      case 'string': if (typeof v !== 'string' || !v) bad('expected a non-empty string'); break;
      case 'strings': if (!isStrings(v)) bad('expected a non-empty array of strings'); break;
      case 'curve':
        if (!Array.isArray(v) || v.length === 0 || !v.every(isNum)) bad('expected a non-empty array of numbers');
        break;
      case 'special':
        if (k === 'sprite' && !(typeof v === 'string' && v) && !isStrings(v)) bad('expected a sprite id or array of ids');
        if (k === 'shape' && !(typeof v === 'string' && v in SHAPE_SPRITE)) bad(`expected one of ${Object.keys(SHAPE_SPRITE).join(', ')}`);
        if (k === 'frames' && !(FRAME_MODES.includes(v as string) || (isNum(v) && v > 0))) bad("expected 'random' | 'life' | 'first' | fps > 0");
        if (k === 'layer' && !LAYERS.includes(v as FxLayer)) bad(`expected one of ${LAYERS.join(', ')}`);
        if (k === 'floor' && v !== null && !isRange(v)) bad('expected null, a number or [min, max]');
        if (k === 'seasonColors') {
          if (typeof v !== 'object' || v === null || Array.isArray(v)) bad('expected { season: string[] }');
          else for (const [s, list] of Object.entries(v)) {
            if (!SEASONS.includes(s as Season)) bad(`unknown season '${s}'`);
            else if (!isStrings(list)) bad(`${s}: expected a non-empty array of strings`);
          }
        }
        if (k === 'with' && !(typeof v === 'string' && v) && !isStrings(v)) bad('expected a preset id or array of ids');
        if (k === 'with' && (v === id || (Array.isArray(v) && v.includes(id)))) bad('a preset cannot include itself');
        if (k === 'light') {
          const l = v as Record<string, unknown>;
          if (!l || typeof l !== 'object' || !isNum(l.radius) || !(Array.isArray(l.color) && l.color.length === 3 && l.color.every(isNum)))
            bad('expected { radius, color: [r,g,b], intensity?, seconds? }');
        }
        break;
    }
  }
  if (isNum(d.bounce) && (d.bounce < 0 || d.bounce > 1)) errs.push(`${id}.bounce: must be within 0..1`);
  if (isNum(d.friction) && (d.friction < 0 || d.friction > 1)) errs.push(`${id}.friction: must be within 0..1`);
  if (isRange(d.life) && (isNum(d.life) ? d.life : (d.life as number[])[0]) <= 0) errs.push(`${id}.life: must be > 0`);
  return errs;
}

const rg = (v: unknown, dflt: [number, number]): [number, number] => {
  if (isNum(v)) return [v, v];
  if (Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1])) return [Math.min(v[0], v[1]), Math.max(v[0], v[1])];
  return dflt;
};
const num = (v: unknown, dflt: number): number => (isNum(v) ? v : dflt);
const bool = (v: unknown, dflt: boolean): boolean => (typeof v === 'boolean' ? v : dflt);
const curve = (v: unknown, dflt: number[]): Float32Array =>
  Float32Array.from(Array.isArray(v) && v.length && v.every(isNum) ? (v as number[]) : dflt);

/** Compile a (possibly partially invalid) definition: invalid fields fall back to defaults. Never throws. */
export function compilePreset(id: string, index: number, def: Record<string, unknown>): CompiledPreset {
  const d = def ?? {};
  const sprites = typeof d.sprite === 'string' && d.sprite ? [d.sprite] : isStrings(d.sprite) ? [...(d.sprite as string[])] : [];
  const shape = typeof d.shape === 'string' && d.shape in SHAPE_SPRITE ? (d.shape as FxShape) : 'px2';
  if (!sprites.length) sprites.push(SHAPE_SPRITE[shape]);
  const isShape = !(typeof d.sprite === 'string' || isStrings(d.sprite));
  const gravity = num(d.gravity, 0);
  const seasonColors: Partial<Record<Season, string[]>> = {};
  if (d.seasonColors && typeof d.seasonColors === 'object') {
    for (const s of SEASONS) {
      const l = (d.seasonColors as Record<string, unknown>)[s];
      if (isStrings(l)) seasonColors[s] = [...(l as string[])];
    }
  }
  const layer = LAYERS.includes(d.layer as FxLayer) ? (d.layer as FxLayer) : 'fx';
  const frames = FRAME_MODES.includes(d.frames as string) || (isNum(d.frames) && d.frames > 0) ? (d.frames as CompiledPreset['frames']) : 'random';
  const l = d.light as Record<string, unknown> | undefined;
  const light = l && isNum(l.radius) && Array.isArray(l.color) && l.color.length === 3 && l.color.every(isNum)
    ? { radius: l.radius, color: [l.color[0], l.color[1], l.color[2]] as [number, number, number], intensity: num(l.intensity, 1), seconds: num(l.seconds, 0.15) }
    : null;
  return {
    id, index,
    count: rg(d.count, [8, 8]),
    life: rg(d.life, [0.5, 0.9]).map((v) => Math.max(0.01, v)) as [number, number],
    delay: rg(d.delay, [0, 0]),
    sprites,
    frames,
    colors: isStrings(d.colors) ? [...(d.colors as string[])] : [],
    seasonColors,
    tintSprites: isShape || bool(d.tintSprites, false),
    layer,
    lit: layer === 'glow' ? false : bool(d.lit, true),
    radius: rg(d.radius, [0, 0]),
    height: rg(d.height, [0, 0]),
    speed: rg(d.speed, [10, 30]),
    angle: num(d.angle, 0),
    spread: num(d.spread, Math.PI * 2),
    up: rg(d.up, [0, 0]),
    gravity,
    drag: Math.max(0, num(d.drag, 0)),
    floor: d.floor === null ? null : d.floor !== undefined && isRange(d.floor) ? rg(d.floor, [0, 0]) : gravity > 0 ? [0, 0] : null,
    bounce: Math.min(1, Math.max(0, num(d.bounce, 0.3))),
    friction: Math.min(1, Math.max(0, num(d.friction, 0.5))),
    dieOnLand: bool(d.dieOnLand, false),
    land: typeof d.land === 'string' && d.land ? d.land : null,
    landCount: rg(d.landCount, [1, 1]),
    wobble: rg(d.wobble, [0, 0]),
    wobbleFreq: rg(d.wobbleFreq, [1, 1]),
    alpha: curve(d.alpha, [1, 1, 0]),
    scale: curve(d.scale, [1]),
    size: rg(d.size, [1, 1]),
    rot: rg(d.rot, [0, 0]),
    spin: rg(d.spin, [0, 0]),
    flip: bool(d.flip, true),
    align: bool(d.align, false),
    restStill: bool(d.restStill, true),
    light,
    thin: Math.min(1, Math.max(0, num(d.thin, 0.6))),
    with: (typeof d.with === 'string' && d.with ? [d.with] : isStrings(d.with) ? [...(d.with as string[])] : []).filter((w) => w !== id),
  };
}

/** Sample a curve (keys spread evenly over 0..1, linear in between). */
export function sampleCurve(c: Float32Array, t: number): number {
  const n = c.length;
  if (n === 1 || !(t > 0)) return c[0];
  if (t >= 1) return c[n - 1];
  const f = t * (n - 1), i = f | 0;
  return c[i] + (c[i + 1] - c[i]) * (f - i);
}
