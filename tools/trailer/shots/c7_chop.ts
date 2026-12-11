// C7 - felling an Ember Maple in Cedarhush in autumn light: three axe blows on the beats (f0, f36, f72: chips, shake,
// hitstop - all the resources system's own feel), the last one fells it; it tips away from the farmer and lands with
// a thud, a leaf burst and a small kick; the drops arc out. Real controller swings with the iron axe.
import { defineShot, ease, lerp } from '../shot';
import { TILE } from '@/core/types';

const MAP = 'cedarhush';
const TX = 63, TY = 52;          // the maple
const IMPACT = 8;                // frames from the Use press to the swing's impact (impact ~128 ms)
const HITS = [0, 36, 72];

function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default defineShot({
  id: 'c7_chop',
  params: 'map=cedarhush&time=1610&season=autumn&day=9&weather=clear&freeze=1&hud=0&marker=0&give=axe_iron:1',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'birds.autumn': 0.5, wind: 0.35 },
  async setup(t) {
    const g = t.game;
    seedRandom(9);
    await t.until(() => g.world.current?.id === MAP);
    const map = g.world.map(MAP);
    // open a little glade so the fall reads: the trees the maple would land in / that hide the farmer
    for (const o of map.objectsIn({ x: TX - 3, y: TY - 1, w: 10, h: 8 })) if (!(o.tx === TX && o.ty === TY)) map.removeObject(o);
    const tree = map.objectAt(TX, TY)!;
    map.patchObject(tree, { hp: 9999 });
    const e = g.player.entity;
    g.world.teleport(e, MAP, (TX - 1) * TILE + 8, TY * TILE + 14, 'right');
    const slot = g.player.inventory.slots.findIndex((s) => s?.id === 'axe_iron');
    await g.net.call('player.hotbar', { slot });
    const wv = (g as unknown as { worldview?: { setHighlight?(h: unknown): void } }).worldview;
    if (wv?.setHighlight) { wv.setHighlight({ mapId: '-', tx: -999, ty: -999 }); wv.setHighlight = () => undefined; }
    t.cam.hold((TX + 1.2) * TILE, (TY - 1.2) * TILE);
  },
  preroll: 0.6,
  frame(t, i) {
    const g = t.game;
    const map = g.world.map(MAP);
    const tree = map.objectAt(TX, TY);
    if (i === 0) {
      // the first blow's wind-up happens just before the cut: simulate it unfilmed so the impact lands on f0
      t.hold('use', true); t.advance(1 / 60); t.hold('use', false); t.advance((IMPACT - 2) / 60);
    }
    if (i === HITS[1]! - IMPACT || i === HITS[2]! - IMPACT) t.press('use');
    if (i === 2 && tree && t.s.dmg === undefined) {
      // after the first real blow: leave exactly two more for the felling
      const dmg = 9999 - Number(tree.state.hp);
      t.s.dmg = dmg;
      if (dmg > 0) map.patchObject(tree, { hp: Math.max(1, Math.round(dmg * 1.5)) });
    }
    if (HITS.includes(i)) t.mark(`hit${HITS.indexOf(i)}`);
    if (!t.s.felled && tree?.state.stump) { t.s.felled = i; t.mark(`felled@${i}`); }
    t.cam.x = lerp((TX + 1.0) * TILE, (TX + 1.8) * TILE, ease.smooth(i / t.frames));
    t.cam.y = (TY - 1.2) * TILE;
  },
  look(t, i) {
    return { zoom: lerp(1.1, 1.2, ease.smooth(i / t.frames)), drift: 1, rays: 0.55, raysX: 0.9, raysY: 0.0, bloom: 0.35, tilt: 0.35, tiltFocus: 0.55 };
  },
});
