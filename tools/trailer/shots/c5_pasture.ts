// C5 - animals at golden hour: shaggy cattle grazing, goats (one hopping on a rock), hens pecking in a fenced meadow in
// front of the barn; the farmer pets a goat on f72 (hearts, happy hop). Long shadows, rays from the low sun.
import { defineShot, ease, lerp } from '../shot';
import { TILE } from '@/core/types';
import type { Entity } from '@/core/world';

function seedRandom(seed: number): void {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
type Ai = { mode: string; t: number; path: unknown[]; stuck: number; lx: number; ly: number };
const hold = (e: Entity, mode: string, t: number): void => { e.local.ai = { mode, t, path: [], stuck: 0, lx: e.x, ly: e.y } as Ai; };
const put = (e: Entity, tx: number, ty: number, facing: 'left' | 'right'): void => { e.x = tx * TILE + 8; e.y = ty * TILE + 13; e.facing = facing; };

const PET_F = 72;

export default defineShot({
  id: 'c5_pasture',
  params: 'map=farm&spot=start&time=1720&season=summer&day=9&weather=clear&freeze=1&hud=0&marker=0',
  seconds: 2.4,
  worldScale: 8,
  ambience: { 'birds.summer': 0.45, wind: 0.25 },
  async setup(t) {
    const g = t.game;
    seedRandom(5);
    await t.until(() => g.world.current?.id === 'farm');
    const map = g.world.map('farm');
    const b = g.systems.get('building');
    let barn = b.homes().find((h) => h.id === 'barn')?.bid ?? null;
    let coop = b.homes().find((h) => h.id === 'coop')?.bid ?? null;
    if (!barn) barn = b.placeNow('barn', 'farm', 65, 51);
    if (!coop) coop = b.placeNow('coop', 'farm', 59, 42);
    b.finishNow();
    // tidy the meadow and fence it
    for (const o of map.objectsIn({ x: 57, y: 56, w: 22, h: 9 })) map.removeObject(o);
    for (let x = 58; x <= 77; x++) map.placeObject('fence.wood', x, 63);
    for (let y = 57; y <= 62; y++) { map.placeObject('fence.wood', 58, y); map.placeObject('fence.wood', 77, y); }
    map.placeObject('node.boulder', 71, 59);
    g.wallet.add(50000, 'debug');
    for (const [sp, name, home] of [['shaggy_cow', 'Hazel', barn], ['shaggy_cow', 'Dumpling', barn], ['goat', 'Juniper', barn], ['goat', 'Pebble', barn], ['goat', 'Tansy', barn], ['hen', 'Clover', coop], ['hen', 'Biscuit', coop], ['hen', 'Pip', coop]] as const) {
      try { await g.net.call('ranch.buy', { species: sp, name, home }); } catch (e) { console.error('PROBE buy', sp, String(e)); }
    }
    t.cmd('ranch grow 8'); t.cmd('ranch love 640'); t.cmd('ranch feed'); t.cmd('ranch hatch'); t.cmd('ranch out');
    const me = g.player.entity;
    await g.net.call('player.hotbar', { slot: 11 });
    g.world.teleport(me, 'farm', 62 * TILE + 8, 59 * TILE + 13, 'right');
    const wv = (g as unknown as { worldview?: { setHighlight?(h: unknown): void } }).worldview;
    if (wv?.setHighlight) { wv.setHighlight({ mapId: '-', tx: -999, ty: -999 }); wv.setHighlight = () => undefined; }
    t.cam.hold(66 * TILE, 57 * TILE);
  },
  preroll: 4,
  frame(t, i) {
    const g = t.game;
    const map = g.world.current;
    const animals = map.entities.filter((e) => e.kind === 'animal');
    const by = (sp: string, n: number): Entity | undefined => animals.filter((e) => e.data.sp === sp).sort((a, c) => String(a.data.aid).localeCompare(String(c.data.aid)))[n];
    if (i === 0) {
      // blocking: everyone on their mark, doing what they do
      const me = g.player.entity;
      const gA = by('goat', 0), gB = by('goat', 1), gC = by('goat', 2);
      const cA = by('shaggy_cow', 0), cB = by('shaggy_cow', 1);
      const hA = by('hen', 0), hB = by('hen', 1), hC = by('hen', 2);
      if (gA) { put(gA, 63, 59, 'left'); hold(gA, 'eat', 1.6); }
      if (gB) { put(gB, 72.6, 59.7, 'left'); hold(gB, 'idle', 99); (gB as unknown as { animTime: number }).animTime = 3.4 - 0.6; }   // by the boulder: its idle hop lands on f36
      if (gC) { put(gC, 74, 61, 'left'); hold(gC, 'idle', 0.8); }
      if (cA) { put(cA, 67, 57, 'right'); hold(cA, 'eat', 5); }
      if (cB) { put(cB, 69, 61, 'left'); hold(cB, 'walk', 0); }
      if (hA) { put(hA, 61, 61, 'right'); hold(hA, 'eat', 1.2); }
      if (hB) { put(hB, 65, 62, 'left'); hold(hB, 'idle', 0.4); }
      if (hC) { put(hC, 60, 57, 'right'); hold(hC, 'eat', 2); }
      t.s.goat = gA?.id;
      me.facing = 'right';
    }
    if (i === PET_F) {
      const gA = animals.find((e) => e.id === t.s.goat);
      if (gA) {
        void g.net.call('player.interact', { tx: Math.floor(gA.x / TILE), ty: Math.floor((gA.y - 1) / TILE), facing: 'right' }).catch((e) => console.error('PROBE pet', String(e)));
        t.mark('pet');
      }
    }
    t.cam.x = lerp(65.4 * TILE, 66.6 * TILE, ease.smooth(i / t.frames));
    t.cam.y = 57.6 * TILE;
  },
  look(t, i) {
    return { zoom: lerp(1.04, 1.12, ease.smooth(i / t.frames)), drift: 1, rays: 0.65, raysX: 0.02, raysY: 0.02, bloom: 0.4, tilt: 0.3, tiltFocus: 0.6, highlights: [1.07, 1.0, 0.9], tint: [1.04, 1.0, 0.93] };
  },
});
