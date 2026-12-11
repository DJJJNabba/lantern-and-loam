// B1 - dawn breaks over Ninth Step Farm: the wide vista, rose-gold light, ground mist, a slow lateral dolly.
import { Director } from '@/engine/atmosphere/director';
import { defineShot, ease, lerp, type Ctx } from '../shot';

const X0 = 505, Y0 = 585, DX = 0.42; // world px; dolly left -> right

/** Smooth game time (minutes after midnight) on a frozen clock. */
export function setClock(t: Ctx, m: number): void {
  const c = t.game.clock as unknown as { store: { value: { minutes: number }; patch(p: string[], v: number): void }; subTick: number };
  const base = Math.floor(m / 10) * 10;
  if (c.store.value.minutes !== base) c.store.patch(['minutes'], base);
  c.subTick = ((m - base) / 10) * 7.5;
}

/** Deterministic Math.random for the take (critters, particles, pitch variation): same picture every render. */
export function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * No interaction outline on the aimed crop/object (`marker=0` only hides the tile marker): pin the world view's
 * highlight to an empty off-map tile and ignore the controller's per-frame updates. Local view only.
 */
export function noHighlight(t: Ctx): void {
  const wv = (t.game as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
  if (!wv) return;
  wv.setHighlight({ mapId: '-', tx: -999, ty: -999 });
  wv.setHighlight = () => undefined;
}

/** Pick a spring day whose dawn has thick ground mist (the atmosphere's per-day hash). */
export function mistyDay(t: Ctx, from = 2): number {
  const seed = (t.game.world as unknown as { seed?: number }).seed ?? 0;
  let best = from, bestV = -1;
  for (let d = from; d <= 27; d++) {
    t.cmd(`day ${d}`);
    const v = Director.dawnMist(t.game.clock.dayIndex, seed);
    if (v > 0.9) return d;
    if (v > bestV) { bestV = v; best = d; }
  }
  t.cmd(`day ${best}`);
  return best;
}

export default defineShot({
  id: 'b1_dawn',
  params: 'map=farm&spot=start&time=0600&season=spring&day=2&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 4.8,
  worldScale: 4,
  ambience: { 'birds.spring': 0.8, stream: 0.4, 'wind.gentle': 0.25 },
  setup(t) {
    seedRandom(61);
    mistyDay(t);
    t.game.world.teleport(t.game.player.entity, 'farm', 92 * 16, 78 * 16, 'down');
    t.cam.hold(X0, Y0);
    setClock(t, 6 * 60 + 4);
  },
  preroll: 2,
  frame(t, i) {
    setClock(t, 6 * 60 + 4 + i * 0.02);
    t.cam.x = X0 + i * DX;
    t.cam.y = Y0 - i * 0.05;
  },
  look(t, i) {
    const k = ease.smooth(i / t.frames);
    return {
      zoom: lerp(1.03, 1.12, k), cx: 0.5, cy: 0.5, drift: 1,
      tilt: 0.6, tiltFocus: 0.55, tiltRange: 0.2,
      rays: 0.32, raysX: 0.98, raysY: -0.05,
      bloom: 0.3, streak: 0.12, vignette: 0.32, contrast: 1.12, saturation: 1.1,
      highlights: [1.07, 0.98, 0.93], shadows: [0.95, 0.97, 1.07],
    };
  },
});
