// E6a — the Ember Roots: glowing cracks in basalt, an ember beetle, one fast blade cut on the half-beat.
import { defineShot, ease, lerp } from '../shot';
import type { Entity, WorldObject } from '@/core/world';
import { runtimeOf } from '@/systems/combat';

function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default defineShot({
  id: 'e6_embers',
  params: 'map=hollow_stair&time=1100&freeze=1&hud=0&marker=0&seed=11&give=seamcutter:1,hand_lantern:1&flags=rite.stone',
  seconds: 1.2,
  worldScale: 8,
  ambience: { 'cave.ember': 0.8 },
  async setup(t) {
    const g = t.game;
    const api = g.systems.get('depths');
    api.enter(g.player, 43);
    await t.until(() => g.world.current.id === 'depths:43');
    await t.wait(1.2);
    t.cmd('godmode on');
    t.cmd('killall');
    const map = g.world.current;
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    // an ember crack with open floor around it: the fight happens on its lip
    const cracks = map.objectsOf('depths.ember_crack');
    let spot: [number, number] | null = null, bd = 1e9;
    for (const c of cracks) for (let y = c.ty - 2; y <= c.ty + 3; y++) for (let x = c.tx - 4; x <= c.tx + 3; x++) {
      if (!(map.isFree(x, y) && map.isFree(x + 1, y) && map.isFree(x + 2, y) && map.isFree(x + 1, y - 1))) continue;
      const d = Math.hypot(x + 1 - c.tx - 0.5, y - c.ty - 1);
      if (d < bd && d >= 1.2) { bd = d; spot = [x + 1, y]; }
    }
    const [tx, ty] = spot!;
    const p = g.player;
    const slot = p.inventory.slots.findIndex((s) => s?.id === 'seamcutter');
    await g.net.call('player.hotbar', { slot });
    const px = (tx - 1) * 16 + 8, py = ty * 16 + 12;
    g.world.teleport(p.entity, map.id, px, py, 'right');
    t.s.px = px; t.s.py = py;
    const rt = runtimeOf(g)!;
    const e = rt.spawnMonster!(map.id, 'ember_beetle', px + 24, py + 1, { awake: true }) as Entity;
    t.s.foe = e.id;
    // not the floor's last monster (a last kill can drop the stairs right there): the stairs are already found
    api.revealStairs(map.id);
    rt.spawnMonster!(map.id, 'ember_beetle', px - 300, py - 200, { awake: false });
    t.cam.hold(px + 18, py - 8);
    seedRandom(3);
  },
  preroll: 0.3,
  frame(t, i) {
    if (i === 11) t.press('use');
    // the cut finishes it: a beetle already worn down
    if (i === 16) { const e = t.game.world.current.entities.find((x) => x.id === t.s.foe); if (e) t.game.world.patchEntity(e, { hp: 12 }); }
    if (i === 18) t.mark('blade_hit');
  },
  look(t, i) {
    const hit = i >= 18 ? Math.exp(-(i - 18) / 6) : 0;
    return { zoom: lerp(1.45, 1.55, ease.smooth(i / t.frames)), drift: 1, exposure: 1.1 + 0.1 * hit, bloom: 0.55 + 0.4 * hit, streak: 0.3 + 0.3 * hit, roll: 0.004 * hit, vignette: 0.45 };
  },
});
