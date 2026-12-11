// C6 - four seasons over one locked-off vista of Ninth Step Farm. Each season holds ~0.9 s; in the 18 frames before
// each beat (f72, f144, f216) the renderer's own seasonal palette cross-fade (seasonRow -> seasonRowNext, seasonMix)
// is driven 0 -> 1 while the clock eases to the next hour, then the real season switches ON the beat (the seasonal
// sprite variants - leafless trees, snow caps - swap there). Spring petals, summer butterflies, autumn leaves, winter
// snow at dusk with lit windows come from the atmosphere's own particles/weather. Slow push-in 1.0 -> 1.12.
import { defineShot, ease, lerp } from '../shot';
import { TILE } from '@/core/types';
import type { Season } from '@/core/types';
import { atmosphere } from '@/engine/atmosphere';

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const CUT = [72, 144, 216];
const FADE = 18;
const HOURS = [10 * 60 + 30, 13 * 60, 16 * 60 + 15, 18 * 60 + 25];   // the clock for each season
const WEATHER = ['clear', 'clear', 'clear', 'snow'];

function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default defineShot({
  id: 'c6_seasons',
  params: 'map=farm&spot=start&time=1030&season=spring&day=12&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 4.8,
  worldScale: 4,
  ambience: { 'birds.spring': 0.4, wind: 0.35, stream: 0.25 },
  async setup(t) {
    const g = t.game;
    seedRandom(3);
    await t.until(() => g.world.current?.id === 'farm');
    // a few more seasonal trees around the house so every season reads in the vista
    const map = g.world.map('farm');
    for (const [tree, x, y] of [['mistblossom', 27, 52], ['plum', 45, 51], ['maple', 50, 45], ['mistblossom', 54, 53], ['plum', 30, 58], ['maple', 47, 57]] as const) {
      for (const o of map.objectsIn({ x: x - 1, y: y - 1, w: 3, h: 2 })) if (!o.type.startsWith('build') && !o.type.startsWith('tree')) map.removeObject(o);
      const o = map.placeObject(`tree.${tree}`, x, y);
      if (!o) console.error('PROBE tree failed', tree, x, y);
    }
    const me = g.player.entity;
    g.world.teleport(me, 'farm', 37 * TILE + 8, 49 * TILE + 12, 'down');   // on the yard path below the house
    t.cmd('weather clear now');
    t.cam.hold(38 * TILE, 46 * TILE);
    t.s.k = 0;
  },
  preroll: 2,
  frame(t, i) {
    const g = t.game;
    let k = 0; while (k < CUT.length && i >= CUT[k]!) k++;   // current season index
    const next = CUT[k];
    if (next !== undefined && i >= next - FADE) {
      const u = (i - (next - FADE) + 1) / FADE;
      atmosphere.override({ seasonRow: `season.${SEASONS[k]}`, seasonRowNext: `season.${SEASONS[k + 1]}`, seasonMix: ease.inOut(u) });
      g.clock.set({ minutes: Math.round(lerp(HOURS[k]!, HOURS[k + 1]!, ease.inOut(u))) });
    }
    if (t.s.k !== k) {
      t.s.k = k;
      atmosphere.override(null);
      g.clock.set({ season: SEASONS[k], minutes: HOURS[k] });
      t.cmd(`weather ${WEATHER[k]} now`);
      t.mark(SEASONS[k]!);
    }
    t.cam.x = 38 * TILE;
    t.cam.y = 46 * TILE;
  },
  look(t, i) {
    return { zoom: lerp(1.0, 1.12, ease.linear(i / t.frames)), cx: 0.52, cy: 0.46, drift: 1, tilt: 0.45, tiltFocus: 0.5, tiltRange: 0.25, bloom: i >= 216 ? 0.12 : 0.35 };
  },
});
