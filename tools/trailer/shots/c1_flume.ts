// C1 - bamboo flume irrigation on the farm's middle step: the farmer opens the flume gate below the Ninth Spring on
// f36 and the water runs down the line, segment by segment, darkening the soil beside it; the camera rides the water
// down to a row of ripe crops.
//
// Staging note: the farming system floods a connected network in one step. For the picture we let the water front
// travel one segment every STEP frames (patching the same `flowing` state and watering the same tiles the flood fill
// would), with the system's recompute held back for the length of the run, then hand back to the system (identical
// end state). Everything else is the real game: the placed flume, flow frames, splash FX, wet soil, crops.
import { defineShot, ease, lerp } from '../shot';
import { TILE } from '@/core/types';
import { daysForStage } from '@/systems/farming';

const MAP = 'farm';
const STEP = 3;                       // frames per segment of water travel
const PLACE_F = 36;                   // the last segment lands here
const LINE: [number, number][] = [];
const run = (x0: number, y0: number, x1: number, y1: number): void => {
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
  for (let x = x0, y = y0; ; x += dx, y += dy) { LINE.push([x, y]); if (x === x1 && y === y1) break; }
};
run(23, 22, 29, 22); run(29, 23, 29, 24); run(30, 24, 34, 24); run(34, 25, 34, 26); run(35, 26, 44, 26);
const GATE = 2;                       // LINE[GATE] = the gate at (25,22); the farmer stands above it

/** crops beside each horizontal run: [x0, x1, y, crop, stage (-1 = ripe)] */
const ROWS: [number, number, number, string, number][] = [
  [26, 28, 21, 'cucumber', 2], [26, 28, 23, 'soybean', 2],
  [31, 33, 23, 'sesame', 3], [31, 33, 25, 'chili', 3],
  [36, 44, 25, 'corn', -1], [36, 44, 27, 'chili', -1],
];

interface S { farm: { dirty: Set<string> }; hold: boolean; placedAt: number; front: number; [k: string]: unknown }

export default defineShot({
  id: 'c1_flume',
  params: 'map=farm&spot=spring_basin&time=1030&season=summer&day=6&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'birds.summer': 0.6, stream: 0.55 },
  async setup(t) {
    const g = t.game;
    await t.until(() => g.world.current?.id === MAP);
    const map = g.world.map(MAP);
    const f = g.systems.get('farming');
    const s = t.s as S;
    // a clean work area on the middle step
    for (const o of map.objectsIn({ x: 22, y: 19, w: 26, h: 12 })) if (o.type !== 'farm.spring') map.removeObject(o);
    for (let y = 21; y <= 30; y++) for (let x = 22; x <= 46; x++) if (map.terrainAt(x, y) === 'mud') map.setTerrain(x, y, 'grass');
    LINE.forEach(([x, y], n) => map.placeObject(n === GATE ? 'farm.flume_gate' : 'farm.flume', x, y, n === GATE ? { open: false } : undefined));
    for (const [x0, x1, y, crop, k] of ROWS) {
      const def = g.content.crops.find(crop)!;
      for (let x = x0; x <= x1; x++) {
        f.till(MAP, x, y);
        const st = k < 0 ? def.stages.length : k;
        map.placeObject('crop', x, y, { crop, days: daysForStage(def, st) + (k < 0 ? 0 : (x % 2)) });
      }
    }
    t.cmd('farm dry');
    // the farmer, at the gate below the spring
    const p = g.player.entity;
    await g.net.call('player.hotbar', { slot: 11 });
    g.world.teleport(p, MAP, 25 * TILE + 8, 21 * TILE + TILE - 2, 'down');
    p.facing = 'down';
    // hold back the flood fill while the water front is travelling
    s.farm = (g as unknown as { __farm: { dirty: Set<string> } }).__farm;
    const orig = s.farm.dirty.add.bind(s.farm.dirty);
    s.farm.dirty.add = (id: string) => (s.hold && id === MAP ? s.farm.dirty : orig(id));
    s.placedAt = -1; s.front = -1;
    // clean picture: no aim outline on the gate
    const wv = (g as unknown as { worldview?: { setHighlight?(h: unknown): void } }).worldview;
    if (wv?.setHighlight) { wv.setHighlight({ mapId: '-', tx: -999, ty: -999 }); wv.setHighlight = () => undefined; }
    t.cam.hold(20.5 * TILE, 21.6 * TILE);
  },
  preroll: 0.6,
  frame(t, i) {
    const g = t.game;
    const s = t.s as S;
    const map = g.world.map(MAP);
    if (i === 0) s.hold = true;
    const [gx, gy] = LINE[GATE]!;
    if (i === PLACE_F) { void g.net.call('player.interact', { tx: gx, ty: gy, facing: 'down' }).catch((e) => console.error('PROBE', String(e))); t.mark('gate'); }
    if (i === PLACE_F + 4) t.cmd('pose cheer 900');
    if (s.placedAt < 0 && map.objectAt(gx, gy)?.state.open === true) s.placedAt = i - 1;
    // the travelling water front
    if (s.placedAt >= 0) {
      const want = Math.min(LINE.length - 1, GATE + Math.floor((i - s.placedAt) / STEP));
      if (s.front < 0) s.front = GATE;
      while (s.front < want) {
        s.front++;
        const [x, y] = LINE[s.front]!;
        const o = map.objectAt(x, y);
        if (o) map.patchObject(o, { flowing: true });
        for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
          if (g.systems.get('farming').water(MAP, x + dx!, y + dy!) && (x + y) % 2 === 0) g.fx.emit('sparkle', (x + dx!) * TILE + 8, (y + dy!) * TILE + 6, { count: 3 });
        }
        if (s.front === LINE.length - 1) { t.mark('arrive'); s.hold = false; g.systems.get('farming').recompute(MAP); }
      }
    }
    // camera: already moving right/down when we whip in; then rides the water front; settles on the ripe rows
    const k = i / t.frames;
    const fx = s.front >= 0 ? LINE[s.front]![0] : 25;
    const fy = s.front >= 0 ? LINE[s.front]![1] : 22;
    if (i < PLACE_F) {
      t.cam.x = lerp(20.5 * TILE, 26 * TILE, ease.out(i / PLACE_F));
      t.cam.y = lerp(21.6 * TILE, 22.6 * TILE, ease.out(i / PLACE_F));
    } else {
      const tx = Math.min(40, fx + 3.5) * TILE, ty = Math.min(26, fy + 1) * TILE;
      t.cam.x += (tx - t.cam.x) * 0.08;
      t.cam.y += (ty - t.cam.y) * 0.08;
    }
    void k;
  },
  look(t, i) {
    return { zoom: lerp(1.0, 1.12, ease.smooth(i / t.frames)), drift: 1, tilt: 0.35, tiltFocus: 0.55, rays: 0.25, raysX: 0.1, raysY: 0.0 };
  },
});
