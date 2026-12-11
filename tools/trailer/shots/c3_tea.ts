// C3 - tea in the mist: the upper-step tea rows at a golden-rose dawn with thin mist. Close and low: the farmer, large
// in the lower-right third, walks the path between two rows picking the bright spring flush of the row below him on
// the beats (leaf burst, leaves popping to the bag), the bushes rustling as he brushes past; rows and mistblossoms
// recede behind him. Low sun rays rake across the rows from the left.
import { defineShot, ease, lerp } from '../shot';
import { TILE } from '@/core/types';
import { atmosphere } from '@/engine/atmosphere';

const MAP = 'farm';
const ROW = 14;            // the bush row the farmer picks, standing on the path above it (facing down)
const X0 = 55;             // first bush picked; then one tile left per beat
const BEATS = [0, 36, 72, 108];
// the spring cultivars whose ripe frames carry a bright flush, in a hand-set rhythm (p = just picked)
const RHYTHM = ['tea_kettlewick', 'tea_cloud_needle', 'tea_kettlewick', 'tea_silvertip', 'tea_kettlewick', 'p', 'tea_cloud_needle', 'tea_kettlewick', 'tea_kettlewick', 'tea_silvertip', 'p', 'tea_cloud_needle'];

function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default defineShot({
  id: 'c3_tea',
  params: 'map=farm&spot=tea.old.2&time=0700&season=spring&day=10&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'birds.spring': 0.6, wind: 0.15 },
  async setup(t) {
    const g = t.game;
    seedRandom(11);
    await t.until(() => g.world.current?.id === MAP);
    const map = g.world.map(MAP);
    // The old rows are decor stand-ins mixed with brambles ("decor until crop objects exist"): replant them as real,
    // ripe spring tea bushes so the farmer can pick them.
    const decor = map.decor as unknown as { sprite: string; x: number; y: number }[];
    for (const d of decor) {
      const tx = Math.floor(d.x / TILE), ty = Math.floor((d.y - 1) / TILE);
      if (tx >= 34 && tx <= 70 && ty >= 3 && ty <= 17 && (d.sprite === 'crop.tea_broadleaf' || d.sprite.startsWith('obj.node') || d.sprite.includes('bramble'))) { d.x = -9999; d.y = -9999; }
    }
    for (const o of map.objectsIn({ x: 34, y: 3, w: 36, h: 15 })) if (!o.type.startsWith('tree') && !o.type.includes('bench')) map.removeObject(o);
    let k = 0;
    for (const y of [5, 8, 11, ROW]) {
      for (let x = 38; x <= 66; x++) {
        if (map.objectAt(x, y)) continue;
        const r = RHYTHM[(x * 7 + y * 3 + k++) % RHYTHM.length]!;
        const picked = r === 'p' && !(y === ROW && x <= X0 && x > X0 - 4);   // the farmer's four are ripe
        map.placeObject('crop', x, y, picked ? { crop: 'tea_kettlewick', days: 28, picked: true, regrow: 3 } : { crop: r === 'p' ? 'tea_kettlewick' : r, days: 28 });
      }
    }
    // mistblossoms standing among the rows behind him
    for (const [x, y] of [[44, 7], [61, 4], [36, 10]] as const) map.placeObject('tree.mistblossom', x, y);
    // the once-per-save "First harvest!" celebration, out of the way off camera
    const p = g.player.entity;
    await g.net.call('player.hotbar', { slot: 11 });
    g.world.teleport(p, MAP, 66 * TILE + 8, 6 * TILE + 12, 'up');
    await g.net.call('player.interact', { tx: 66, ty: 5, facing: 'up' }).catch(() => undefined);
    await t.wait(3);
    g.world.teleport(p, MAP, X0 * TILE + 8, (ROW - 1) * TILE + 12, 'down');
    atmosphere.override({ fogDensity: 0.24 });
    const wv = (g as unknown as { worldview?: { setHighlight?(h: unknown): void } }).worldview;
    if (wv?.setHighlight) { wv.setHighlight({ mapId: '-', tx: -999, ty: -999 }); wv.setHighlight = () => undefined; }
    t.cam.hold((X0 - 4.0) * TILE, (ROW - 3.6) * TILE);
  },
  preroll: 1,
  frame(t, i) {
    const g = t.game;
    const e = g.player.entity;
    const b = BEATS.indexOf(i);
    if (b >= 0) {
      void g.net.call('player.interact', { tx: X0 - b, ty: ROW, facing: 'down' }).catch((err) => console.error('PROBE pick', String(err)));
      t.mark(`pluck${b}`);
    }
    // walk one tile left between picks, brushing the bushes on both sides; then face the next bush
    const inBeat = i % 36;
    t.move(inBeat >= 12 && inBeat < 28 ? -1 : 0, 0);
    if (inBeat === 30) e.facing = 'down';
    if (inBeat === 18 || inBeat === 24) {
      const tx = Math.floor(e.x / TILE);
      for (const ty of [ROW - 3, ROW]) g.fx.pop?.(`crop:${tx},${ty}`, 0.35);
      if (inBeat === 18) g.fx.emit('leaves', e.x, (ROW - 2.6) * TILE, { count: 2, z: 6 });
    }
    // dolly with the farmer, keeping him in the lower-right third
    t.cam.x = e.x - 4.0 * TILE;
    t.cam.y = (ROW - 3.6) * TILE;
  },
  look(t, i) {
    return {
      zoom: lerp(1.15, 1.3, ease.smooth(i / t.frames)), cx: 0.5, cy: 0.5, drift: 1,
      tilt: 0.45, tiltFocus: 0.68, tiltRange: 0.2,
      rays: 0.85, raysX: -0.05, raysY: 0.15, bloom: 0.3, bloomThreshold: 0.82,
      saturation: 1.15, contrast: 1.1, highlights: [1.07, 1.0, 0.92], shadows: [0.97, 0.98, 1.05], vignette: 0.3,
    };
  },
});
