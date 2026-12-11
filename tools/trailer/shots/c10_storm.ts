// C10 - storm night over the farm: heavy rain, gusting trees, puddle rings, the farmhouse windows glowing; two
// lightning strikes ON the beats (f36, f108) through the atmosphere's own strike (flash + delayed thunder). The
// storm's random strikes are held back for the take so only the scheduled ones land. Wide, slow push-in.
import { defineShot, ease, lerp } from '../shot';
import { TILE } from '@/core/types';
import { atmosphere } from '@/engine/atmosphere';
import { Director } from '@/engine/atmosphere/director';

const STRIKES = [36, 108];

function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default defineShot({
  id: 'c10_storm',
  params: 'map=farm&spot=start&time=2150&season=summer&day=14&weather=storm&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  worldScale: 6,
  ambience: { 'rain.heavy': 0.9, wind: 0.6 },
  async setup(t) {
    const g = t.game;
    seedRandom(21);
    await t.until(() => g.world.current?.id === 'farm');
    // only the scheduled strikes: keep the storm's own lightning timer from firing during the take
    const proto = Director.prototype as unknown as { lightning(dt: number, i: unknown): number; nextStrike: number };
    const orig = proto.lightning;
    proto.lightning = function (this: { nextStrike: number }, dt: number, i: unknown) { this.nextStrike = 99; return orig.call(this, dt, i); };
    t.cmd('weather storm now');
    // the farmer is indoors: park the body far off camera
    g.world.teleport(g.player.entity, 'farm', 90 * TILE, 80 * TILE, 'down');
    t.cam.hold(37 * TILE, 45.5 * TILE);
  },
  preroll: 3,
  frame(t, i) {
    if (STRIKES.includes(i)) { atmosphere.strike(1); t.mark(`strike${STRIKES.indexOf(i)}`); }
    t.cam.x = 37 * TILE;
    t.cam.y = 45.5 * TILE;
  },
  look(t, i) {
    return { zoom: lerp(1.0, 1.1, ease.linear(i / t.frames)), cy: 0.5, drift: 1, tilt: 0.35, tiltFocus: 0.5, bloom: 0.35, streak: 0.25, exposure: 1.12, shadows: [0.94, 0.99, 1.08] };
  },
});
