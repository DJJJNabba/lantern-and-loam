// E4 — the Mistglass Seams: a run left to right through a dark crystal rift, the warm hand lantern against cold
// glinting mistglass; gloom wisps drift and fade from the light; on the beat the player dodge-steps through a wisp's burst.
import { defineShot, ease, lerp } from '../shot';
import type { Entity } from '@/core/world';
import { atmosphere } from '@/engine/atmosphere';
import { runtimeOf } from '@/systems/combat';
import { monOf, startWindup, telegraphOf } from '@/systems/combat/monster';

function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default defineShot({
  id: 'e4_seams',
  params: 'map=hollow_stair&time=1100&freeze=1&hud=0&marker=0&seed=11&give=hand_lantern:1,green_tea:1&flags=rite.stone',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'cave.crystal': 0.8 },
  async setup(t) {
    const g = t.game;
    // the run, geared for the Seams: Mistglass Visor (mistsight halves the fog), Leveret-Fur Boots and a cup of green tea
    const p = g.player;
    g.state.perPlayer<{ gear: Record<string, unknown> }>('player', () => ({ gear: {} })).of(p.id).update((d) => {
      d.gear = { ...d.gear, hat: { id: 'hat_mistglass_visor', qty: 1 }, boots: { id: 'boots_leveret', qty: 1 } };
    });
    for (const b of g.content.items.find('green_tea')?.edible?.buffs ?? []) p.addBuff(b, 'food:green_tea');
    // the grade of a dark seam: the fog thinned further and the ambient pushed down to deep indigo
    const real = atmosphere.override.bind(atmosphere);
    atmosphere.override = (s) => {
      if (!s) { real(s); return; }
      const a = (s.ambient ?? [0.4, 0.4, 0.45]) as [number, number, number];
      real({ ...s, fogDensity: (s.fogDensity ?? 0) * 0.3, ambient: [a[0] * 0.55, a[1] * 0.55, a[2] * 0.78] });
    };
    const api = g.systems.get('depths');
    api.enter(p, 32);
    await t.until(() => g.world.current.id === 'depths:32');
    await t.wait(1.2);
    t.cmd('godmode on');
    t.cmd('killall');
    const map = g.world.current;
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    // drifting fog banks out of this stretch of the rift
    for (const o of map.objectsOf('depths.mist_bank')) map.removeObject(o);
    const slot = p.inventory.slots.findIndex((s) => s?.id === 'hand_lantern');
    await g.net.call('player.hotbar', { slot });
    // the long east-west rift of this floor (42 free tiles on row 32)
    const x0 = 10 * 16 + 8, y0 = 32 * 16 + 12;
    t.s.x0 = x0; t.s.y0 = y0;
    g.world.teleport(p.entity, map.id, x0, y0, 'right');
    const rt = runtimeOf(g)!;
    // the lunging wisp waits where the runner will be on the beat; two more drift in the dark ahead
    const w = [[118, -4], [70, -46], [230, 40]].map(([dx, dy]) => rt.spawnMonster!(map.id, 'gloom_wisp', x0 + dx, y0 + dy, { awake: true }) as Entity);
    t.s.w = w.map((e) => e.id);
    t.cam.hold(Math.max(250, x0 + 70), y0 - 4);
    seedRandom(9);
  },
  preroll: 0.25,
  frame(t, i) {
    const g = t.game, e = g.player.entity, rt = runtimeOf(g)!;
    t.move(1, 0);
    const wisp = g.world.current.entities.find((x) => x.id === (t.s.w as number[])[0]);
    const m = wisp ? monOf(rt, wisp) : null;
    if (m && i < 37) { m.ai.cd = 9; m.ai.t = 0; }
    // its burst: the haunt brain's own wind-up, timed so the strike lands on f72 where the runner is
    if (m && i === 37) { startWindup(m, telegraphOf(m), { mk: 'circle', x: wisp!.x, y: wisp!.y - 8, r: 16 }); t.mark('wisp_telegraph'); }
    if (i === 66) { rt.client.wantDodge = true; t.mark('dodge_through'); }
    if (i === 72) t.mark('wisp_strike');
    // the camera runs slightly ahead of the player (player on the left third)
    t.cam.x = Math.max(250, lerp(t.cam.x, e.x + 70, 0.12));
    t.cam.y = (t.s.y0 as number) - 4;
  },
  look(t, i) {
    const d = i >= 66 ? Math.exp(-(i - 66) / 8) : 0;
    return {
      zoom: lerp(1.28, 1.36, ease.smooth(i / t.frames)), cy: 0.52, drift: 1,
      exposure: 1.0, contrast: 1.22, saturation: 1.25, shadows: [0.86, 0.88, 1.14], highlights: [1.14, 1.0, 0.84],
      bloom: 0.42 + 0.2 * d, bloomThreshold: 0.72, streak: 0.75, ca: 0.0014, vignette: 0.55,
    };
  },
});
