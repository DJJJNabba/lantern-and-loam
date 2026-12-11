/**
 * Atmosphere provider (order 80): the sky, the weather and the mood.
 *  - every client: composes the AtmosphereState each frame (kernel atmosphere source), draws weather/ambient
 *    particles, directs ambience + music;
 *  - authority: picks tomorrow's weather, remembers yesterday's, registers conditions + the `weather` command.
 * Public helpers (no game.systems needed): `import { atmosphere } from '@/engine/atmosphere'`.
 */
import { defineProvider, type Game } from '@/core/game';
import type { AtmosphereState } from '@/core/render';
import type { Rect } from '@/core/types';
import type { IMap } from '@/core/world';
import { kernelOf } from '@/kernel';
import { Director, readInput, type DirectorInput } from './director';
import { Particles, type ParticleCtx } from './particles';
import { SoundDirector, waterNear, type SoundCtx } from './sound';
import { installWeatherAuthority } from './weather-authority';

const MAX_LAMPS = 8;

class AtmosphereRuntime {
  readonly director = new Director();
  readonly particles = new Particles();
  readonly sound = new SoundDirector();
  input: DirectorInput | undefined;
  session = false;
  lampSource: ((view: Rect, out: number[]) => void) | null = null;
  private lamps: number[] = [];
  private lampFlat = new Float32Array(MAX_LAMPS * 2);
  private lampCount = 0;
  private lampTimer = 0;
  private water = 0;
  private waterTimer = 0;
  private readonly view: Rect = { x: 0, y: 0, w: 480, h: 270 };
  private pctx: ParticleCtx | null = null;

  constructor(readonly game: Game) {}

  frame(dt: number): AtmosphereState {
    const g = this.game;
    this.input = readInput(g, this.input);
    return this.director.update(dt, this.input);
  }

  private map(): IMap | undefined {
    try { return (this.game as Partial<Game>).world?.current; } catch { return undefined; }
  }

  private viewRect(): Rect {
    const g = this.game as Partial<Game>;
    const v = this.view;
    try {
      const b = g.camera?.bounds;
      if (b && b.w > 0) { v.x = b.x; v.y = b.y; v.w = b.w; v.h = b.h; return v; }
    } catch { /* no camera */ }
    const r = g.renderer, cx = safe(() => g.camera?.x, 0), cy = safe(() => g.camera?.y, 0);
    v.w = r?.view?.w ?? 480; v.h = r?.view?.h ?? 270; v.x = cx - v.w / 2; v.y = cy - v.h / 2;
    return v;
  }

  private density(): number {
    const g = this.game as Partial<Game>;
    let d = 1;
    try { if (g.input?.isTouch) d *= 0.6; } catch { /* */ }
    try { const q = g.renderer?.quality; if (q && (!q.bloom || !q.fog)) d *= 0.6; } catch { /* */ }
    try { d *= Number(this.game.settings.get('atmosphere.particles', 1)); } catch { /* */ }
    return Number.isFinite(d) ? Math.max(0, Math.min(1, d)) : 1;
  }

  private collectLamps(view: Rect): void {
    const out = this.lamps; out.length = 0;
    const map = this.map();
    const cx = view.x + view.w / 2, cy = view.y + view.h / 2;
    const inView = (x: number, y: number) => x > view.x - 16 && x < view.x + view.w + 16 && y > view.y - 16 && y < view.y + view.h + 16;
    if (map) {
      for (const l of map.lights ?? []) {
        const x = l.tx * 16 + 8 + (l.light.dx ?? 0), y = l.ty * 16 + 8 + (l.light.dy ?? 0);
        if (inView(x, y)) out.push(x, y);
      }
      try {
        const world = (this.game as Partial<Game>).world;
        const objs = map.objectsIn({ x: Math.floor(view.x / 16) - 1, y: Math.floor(view.y / 16) - 1, w: Math.ceil(view.w / 16) + 2, h: Math.ceil(view.h / 16) + 2 });
        for (const o of objs) {
          const def = world?.objectDef(o.type);
          const l = def?.light;
          if (!l) continue;
          const [w, h] = def.size ?? [1, 1];
          out.push(o.tx * 16 + w * 8 + (l.dx ?? 0), (o.ty + h) * 16 + (l.dy ?? -16));
        }
      } catch { /* world optional */ }
    }
    try { this.lampSource?.(view, out); } catch { /* external source */ }
    // nearest to the view centre first
    const n = out.length / 2;
    const idx = Array.from({ length: n }, (_, k) => k).sort((a, b) => Math.hypot(out[a * 2] - cx, out[a * 2 + 1] - cy) - Math.hypot(out[b * 2] - cx, out[b * 2 + 1] - cy));
    this.lampCount = Math.min(MAX_LAMPS, n);
    for (let k = 0; k < this.lampCount; k++) { this.lampFlat[k * 2] = out[idx[k] * 2]; this.lampFlat[k * 2 + 1] = out[idx[k] * 2 + 1]; }
  }

  particleCtx(dt: number): ParticleCtx {
    const d = this.director, s = d.state, i = this.input!;
    const view = this.viewRect();
    this.lampTimer -= dt;
    if (this.lampTimer <= 0) { this.lampTimer = 0.5; this.collectLamps(view); }
    const map = this.map();
    const c = this.pctx ??= {
      view, weights: d.weights, wind: 0, gust: 0, hour: 12, season: 'spring', dayPos: 0, darkness: 0, fog: 0, groundMist: 0, sky: true,
      density: 1, lamps: this.lampFlat, lampCount: 0,
    };
    c.view = view; c.wind = s.wind; c.gust = s.gust; c.hour = i.hour; c.season = i.season; c.dayPos = i.dayPos;
    c.darkness = d.darkness; c.fog = s.indoor ? 0 : s.fogDensity; c.groundMist = d.groundMist; c.sky = i.sky && i.kind === 'outdoor';
    c.density = this.density(); c.lampCount = this.lampCount;
    c.isWater = map ? (x, y) => { try { return map.isWater(Math.floor(x / 16), Math.floor(y / 16)); } catch { return false; } } : undefined;
    return c;
  }

  soundCtx(dt: number): SoundCtx {
    const i = this.input!, map = this.map(), def = map?.def;
    this.waterTimer -= dt;
    if (this.waterTimer <= 0) {
      this.waterTimer = 1;
      const g = this.game as Partial<Game>;
      let x = 0, y = 0;
      try { const e = g.player?.entity; if (e) { x = e.x; y = e.y; } else if (g.camera) { x = g.camera.x; y = g.camera.y; } } catch { /* */ }
      this.water = i.sky ? waterNear(map, x, y) : 0;
    }
    let zoneAmb: Record<string, number> | undefined;
    try {
      const cam = (this.game as Partial<Game>).camera;
      if (map && cam) for (const z of map.zonesAt(Math.floor(cam.x / 16), Math.floor(cam.y / 16))) {
        const a = z.props?.ambience;
        if (a && typeof a === 'object' && !Array.isArray(a)) for (const [k, v] of Object.entries(a)) if (typeof v === 'number') (zoneAmb ??= {})[k] = v;
      }
    } catch { /* */ }
    return {
      hour: i.hour, season: i.season, weights: this.director.weights, kind: i.kind, sky: i.sky, mapMusic: def?.music, mapAmbience: def?.ambience,
      zoneAmbience: zoneAmb, water: this.water, darkness: this.director.darkness,
    };
  }
}

const safe = <T>(fn: () => T | undefined, d: T): T => { try { return fn() ?? d; } catch { return d; } };

let runtime: AtmosphereRuntime | null = null;

/** Public helpers. They act on the most recently created atmosphere provider (one per page). */
export const atmosphere = {
  /** 0 (bright day) .. 1 (night / dark interior): lights with `on: 'dark'` should be on above 0.5. */
  get darkness(): number { return runtime?.director.darkness ?? 0; },
  /** The AtmosphereState handed to the renderer this frame. */
  get state(): AtmosphereState | null { return runtime?.director.state ?? null; },
  /** Weather the visuals are blending towards. */
  get weather() { return runtime?.director.weather ?? 'clear'; },
  /** Partial override merged over the composed state every frame (cutscenes, dev); null clears it. */
  override(partial: Partial<AtmosphereState> | null): void { if (runtime) runtime.director.overrideState = partial; },
  /** Skip the weather blend (show the current weather fully on the next frame). */
  snap(): void { runtime?.director.snap(); },
  /** Lightning now (cosmetic, local). */
  strike(near = 1): void { runtime?.director.strike(near); },
  /** Extra lamp positions for moths, e.g. from the world view: push x, y (world px) for lit lamps inside `view`. */
  setLampSource(fn: ((view: Rect, out: number[]) => void) | null): void { if (runtime) runtime.lampSource = fn; },
  /** Live particle counts (debug). */
  get particles(): Readonly<Record<string, number>> { return runtime?.particles.counts ?? {}; },
};

export default defineProvider({
  id: 'atmosphere',
  order: 80,
  create(game) {
    const rt = runtime = new AtmosphereRuntime(game);
    const d = rt.director;
    d.onThunder = (volume) => { try { (game as Partial<Game>).audio?.sfx('weather.thunder', { volume, local: true }); } catch { /* */ } };
    let last = -1;
    kernelOf(game)?.setAtmosphereSource(() => {
      // The loop asks once per frame; derive dt from game.now so this also works before update() runs.
      const now = game.now ?? 0;
      const dt = last < 0 ? 0 : Math.max(0, Math.min(0.25, now - last));
      last = now;
      return rt.frame(dt);
    });
    installWeatherAuthority(game, { snap: () => d.snap(), morningMist: () => d.groundMist > 0.12 && (rt.input?.hour ?? 12) < 10 });
    game.events.on('game:ready', () => {
      rt.session = true;
      rt.sound.reset();
      d.snap(4);
      rt.particles.clear();
    });
    game.events.on('map:enter', () => { rt.particles.clear(); rt.sound.reset(); });
    game.debug.command('atmo', 'atmo [snap | strike | off | set key:value,...] - atmosphere director controls', ([cmd, arg]) => {
      if (cmd === 'snap') { d.snap(); return 'snapped'; }
      if (cmd === 'strike') { d.strike(); return 'strike'; }
      if (cmd === 'off') { d.overrideState = null; return 'override cleared'; }
      if (cmd === 'set' && arg) {
        const o: Record<string, number> = {};
        for (const kv of arg.split(',')) { const [k, v] = kv.split(':'); if (k && Number.isFinite(Number(v))) o[k] = Number(v); }
        d.overrideState = { ...(d.overrideState ?? {}), ...o } as Partial<AtmosphereState>;
        return d.overrideState;
      }
      return { weather: d.weather, darkness: +d.darkness.toFixed(2), weights: d.weights, particles: rt.particles.counts };
    });
    (globalThis as { __atmosphere?: typeof atmosphere }).__atmosphere = atmosphere;
  },
  update(dt, game) {
    const rt = runtime;
    if (!rt || !rt.input || rt.game !== game) return;
    if (rt.session) rt.sound.update(dt, game, rt.soundCtx(dt));
  },
  draw(game) {
    const rt = runtime;
    if (!rt || !rt.input || rt.game !== game) return;
    const r = (game as Partial<Game>).renderer;
    if (!r) return;
    const dt = Math.min(0.1, game.dt || 1 / 60);
    const c = rt.particleCtx(dt);
    rt.particles.update(dt, c);
    rt.particles.draw(r, c);
  },
});
