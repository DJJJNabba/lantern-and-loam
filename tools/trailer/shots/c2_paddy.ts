// C2 - Reed's Commons at midday: mirror-flat flooded paddies, rice at every stage swaying, ducks paddling in the duck
// ponds, a heron lifting off; the farmer wades a fresh paddy and sets seedlings on the beats.
import { defineShot, ease, lerp } from '../shot';
import { TILE } from '@/core/types';
import { daysForStage } from '@/systems/farming';
import { Critters, newCritter, type Critter } from '@/systems/living/critters';

const MAP = 'paddies';
const BEATS = [0, 36, 72, 108];
const HERON_X = 36.95 * TILE;

/** deterministic Math.random for the cosmetic systems (ducks, herons, particles) */
function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default defineShot({
  id: 'c2_paddy',
  params: 'map=paddies&spot=duck_pond&time=1200&season=summer&day=8&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  worldScale: 6,
  ambience: { 'birds.summer': 0.5, frogs: 0.45, stream: 0.3 },
  async setup(t) {
    const g = t.game;
    seedRandom(7);
    await t.until(() => g.world.current?.id === MAP);
    const map = g.world.map(MAP);
    const def = g.content.crops.find('rice')!;
    const last = def.stages.length;
    // rice: the east paddies at every stage; the near paddy half planted (the farmer is working its bottom rows)
    const plant = (x0: number, x1: number, y0: number, y1: number, stage: (x: number, y: number) => number): void => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        if (map.terrainAt(x, y) !== 'paddy' || map.objectAt(x, y)) continue;
        map.placeObject('crop', x, y, { crop: 'rice', days: daysForStage(def, Math.max(0, Math.min(last, stage(x, y)))) });
      }
    };
    plant(28, 37, 27, 30, (x, y) => (y <= 28 ? last : last - 1 - ((x + y) % 2)));
    plant(28, 29, 31, 33, (x, y) => (x + y) % 2);
    plant(40, 49, 27, 33, () => last);
    plant(28, 37, 16, 24, (x, y) => 2 + ((x * 7 + y * 3) % 2));
    plant(40, 49, 16, 24, () => last - 1);
    // the duck house of the commons (a coop beside the ponds) and its ducks, out paddling
    const b = g.systems.get('building');
    if (!b.homes().some((h) => h.map === MAP)) { b.placeNow('coop', MAP, 12, 32); b.finishNow(); }
    g.wallet.add(20000, 'debug');
    const home = b.homes().find((h) => h.map === MAP)?.bid;
    for (const name of ['Plum', 'Bean', 'Admiral', 'Dumpling']) { try { await g.net.call('ranch.buy', { species: 'duck', name, home }); } catch (e) { console.error('PROBE buy', String(e)); } }
    t.cmd('ranch grow 8'); t.cmd('ranch feed'); t.cmd('ranch hatch'); t.cmd('ranch out');
    // the farmer in the bottom rows with a bundle of seedlings
    const p = g.player.entity;
    g.player.give('rice_seeds', 20, { silent: true });
    const slot = g.player.inventory.slots.findIndex((it) => it?.id === 'rice_seeds');
    if (slot >= 12) await g.net.call('player.moveItem', { from: slot, to: 1 });
    await g.net.call('player.hotbar', { slot: slot >= 12 ? 1 : slot });
    g.world.teleport(p, MAP, 30 * TILE + 8, 32 * TILE + 14, 'right');
    // the wildlife system's live critter list (local cosmetics), so the heron can be staged where the farmer will startle it
    const orig = Critters.prototype.update;
    Critters.prototype.update = function (this: Critters, dt, m) { t.s.critters = this; return orig.call(this, dt, m); };
    const wv = (g as unknown as { worldview?: { setHighlight?(h: unknown): void } }).worldview;
    if (wv?.setHighlight) { wv.setHighlight({ mapId: '-', tx: -999, ty: -999 }); wv.setHighlight = () => undefined; }
    t.s.x = 34;
    t.cam.hold(37 * TILE, 30 * TILE);
  },
  preroll: 8,
  frame(t, i) {
    const g = t.game;
    const e = g.player.entity;
    if (i === 0) {
      const list = (t.s.critters as Critters | undefined)?.list;
      if (list) {
        const h: Critter = newCritter('heron', HERON_X, 31.85 * TILE, 'stand');
        h.facing = 1; h.next = 99;
        list.push(h);
      } else console.error('PROBE no critters');
    }
    const b = BEATS.indexOf(i);
    if (b >= 0) {
      const tx = Math.floor(e.x / TILE) + 1;
      void g.net.call('player.use', { tx, ty: 32, facing: 'right' }).catch((err) => console.error('PROBE use', String(err)));
      t.mark(`plant${b}`);
    }
    // wade one tile right between plantings
    const inBeat = i % 36;
    t.move(inBeat >= 8 && inBeat < 24 ? 1 : 0, 0);
    t.cam.x = lerp(35.4 * TILE, 37.2 * TILE, ease.linear(i / t.frames));
    t.cam.y = 30.4 * TILE;
  },
  look(t, i) {
    return { zoom: lerp(1.06, 1.14, ease.smooth(i / t.frames)), drift: 1, tilt: 0.55, tiltFocus: 0.62, tiltRange: 0.2, bloom: 0.35 };
  },
});
