// E2 — combat: a blade three-hit combo through a pack of mosslings, then a dodge-step through the last one's leap.
import { defineShot, ease, lerp } from '../shot';
import type { Entity } from '@/core/world';
import { runtimeOf } from '@/systems/combat';
import { monOf, startWindup, telegraphOf } from '@/systems/combat/monster';

function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default defineShot({
  id: 'e2_combat',
  params: 'map=hollow_stair&time=1100&freeze=1&hud=0&marker=0&seed=11&give=iron_hewing_blade:1,hand_lantern:1',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'cave.earthy': 0.7 },
  async setup(t) {
    const g = t.game;
    const api = g.systems.get('depths');
    api.enter(g.player, 7);
    await t.until(() => g.world.current.id === 'depths:7');
    await t.wait(1.2);
    t.cmd('godmode on');
    t.cmd('killall');
    const map = g.world.current;
    const v = (g as unknown as { worldview?: { setHighlight(h: unknown): void } }).worldview;
    if (v) { v.setHighlight({ mapId: '-', tx: -99, ty: -99 }); v.setHighlight = () => {}; }
    // an open patch of floor (9x7 free tiles), nearest the map centre
    let best: [number, number] | null = null, bd = 1e9;
    for (let ty = 4; ty < map.height - 4; ty++) for (let tx = 5; tx < map.width - 5; tx++) {
      let ok = true;
      for (let y = -2; y <= 2 && ok; y++) for (let x = -3; x <= 4 && ok; x++) if (!map.isFree(tx + x, ty + y)) ok = false;
      const d = Math.hypot(tx - map.width / 2, ty - map.height / 2);
      if (ok && d < bd) { bd = d; best = [tx, ty]; }
    }
    let nf = 0; for (let ty = 0; ty < map.height; ty++) for (let tx = 0; tx < map.width; tx++) if (map.isFree(tx, ty)) nf++;
    if (!best) throw new Error('no open floor; free tiles ' + nf + ' ' + map.id + ' ' + map.width);
    const [tx, ty] = best;
    const p = g.player;
    const slot = p.inventory.slots.findIndex((s) => s?.id === 'iron_hewing_blade');
    await g.net.call('player.hotbar', { slot });
    const px = (tx - 2) * 16 + 8, py = ty * 16 + 12;
    g.world.teleport(p.entity, map.id, px, py, 'right');
    t.s.px = px; t.s.py = py;
    await t.wait(0.3);
    const rt = runtimeOf(g)!;
    const foes: [number, number][] = [[22, -4], [24, 10], [6, 58]];
    t.s.foes = foes.map(([dx, dy]) => rt.spawnMonster!(map.id, 'mossling', px + dx, py + dy, { awake: true })!.id);
    t.cam.hold(px + 24, py - 8);
    const c = map.entities.find((x) => x.id === (t.s.foes as number[])[2])!;
    g.world.patchEntity(c, { hp: 200, mhp: 200 });
    seedRandom(7);
  },
  preroll: 0.2,
  frame(t, i) {
    const g = t.game, map = g.world.current;
    const foe = (n: number) => map.entities.find((x) => x.id === (t.s.foes as number[])[n]) as Entity | undefined;
    // the camera leans after the player (the dodge carries it right)
    const pe = g.player.entity, px = t.s.px as number;
    t.s.cx = (t.s.cx as number ?? px + 22) + ((px + 22 + (pe.x - px) * 0.45) - (t.s.cx as number ?? px + 22)) * 0.08;
    t.cam.x = t.s.cx as number;
    // blade combo: impacts 7 frames after the press (the finisher 9) -> 18, 54, 90
    if (i === 11 || i === 47 || i === 81) t.press('use');
    if (i === 18 || i === 54 || i === 90) t.mark('blade_hit');
    // the pack: both survive the first cut, A falls to the second, B to the finisher
    if (i === 16) for (const n of [0, 1]) { const e = foe(n); if (e) g.world.patchEntity(e, { hp: 30 }); }
    if (i === 52) { const a = foe(0); if (a) g.world.patchEntity(a, { hp: 3 }); }
    if (i === 88) { const b = foe(1); if (b) g.world.patchEntity(b, { hp: 4 }); }
    // the last one circles in, held off its attack until the beat, then winds up exactly as its hop brain does
    const c = foe(2), rt = runtimeOf(g)!;
    const m = c ? monOf(rt, c) : null;
    if (m && i < 80) m.ai.cd = 9;
    if (m && i === 80) {
      const pe = g.player.entity;
      const d = Math.hypot(pe.x - c!.x, pe.y - c!.y), a = Math.atan2(pe.y - c!.y, pe.x - c!.x);
      const reach = Math.min(d, 34), lx = c!.x + Math.cos(a) * reach, ly = c!.y + Math.sin(a) * reach;
      startWindup(m, telegraphOf(m), { mk: 'circle', x: lx, y: ly - 3, r: 11 });
      m.ai.lock = { x: lx, y: ly, ang: a, d: reach };
      t.mark('telegraph');
    }
    // dodge-step right, out from under the leap
    if (i === 109) { t.move(1, 0); rt.client.wantDodge = true; t.mark('dodge'); }
    if (i === 110) t.move(0, 0);
  },
  look(t, i) {
    // a kick on every cut (bigger on the finisher), a quick push-in through the combo
    let kick = 0;
    for (const [f, k] of [[18, 0.03], [54, 0.035], [90, 0.055]] as const) if (i >= f) kick += k * Math.exp(-(i - f) / 6);
    const push = lerp(1.45, 1.62, ease.inOut(i / 100));
    // (zoom jumps read as motion blur in the post pass: the kick is a roll + light pulse; the game shakes the camera itself)
    return { zoom: push, roll: kick * 0.2 * (i >= 90 ? -1 : 1), drift: 1, exposure: 1.1 + kick * 2, bloom: 0.5 + kick * 5, vignette: 0.45 };
  },
});
