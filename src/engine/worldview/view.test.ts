/** WorldView end-to-end over the software renderer with tiny synthetic art (no DOM). */
import { describe, expect, it } from 'vitest';
import type { BakedSprite, IndexedImage, SpriteSource } from '@/core/art';
import type { Game, Mutable } from '@/core/game';
import type { MapDef } from '@/core/schema/world';
import { palette } from '@/art/palette';
import { DEFAULT_ATMOSPHERE } from '@/kernel/loop';
import { makeWorldTestGame } from '@/engine/world/testing';
import { WorldView } from './view';
import { LazySprites } from './soft/lazy-store';
import { SoftRenderer } from './soft/soft-renderer';

const img = (w: number, h: number, v: number): IndexedImage => ({ w, h, idx: new Uint8Array(w * h).fill(v) });
const src = (b: BakedSprite): SpriteSource => ({ id: b.id, bake: () => b });
const sheet = (id: string, n: number, w = 16, h = 16, extra: Partial<BakedSprite> = {}): SpriteSource =>
  src({ id, w, h, anchor: extra.anchor ?? [0, 0], frames: Array.from({ length: n }, (_, i) => img(w, h, 3 + (i % 5))), ...extra });

const MAP: MapDef = {
  id: 't.view', name: 'T', kind: 'outdoor', width: 8, height: 6,
  build(m) {
    m.fill('grass');
    m.rect('water', 4, 0, 4, 6);
    m.rect('wall_plaster', 0, 0, 3, 2);
    m.object('lamp', 1, 3);
    m.object('scroll', 1, 2);
    m.object('scroll', 0, 1);   // on the wall's lower face row itself
  },
};

function setup(night: boolean, before?: (g: Game) => void): { view: WorldView; soft: SoftRenderer; store: LazySprites; game: Game } {
  const sources = new Map<string, SpriteSource>();
  for (const s of [
    sheet('terrain.grass', 16, 16, 16, { meta: { autotile: 'dual', variants: 1 } }),
    sheet('terrain.water', 64, 16, 16, { meta: { autotile: 'dual', variants: 4, water: true } }),
    sheet('obj.lamp', 2, 16, 24, { anchor: [8, 24], meta: { light: { radius: 40, color: [1, 0.7, 0.4] } } }),
    sheet('obj.scroll', 1, 16, 16, { anchor: [8, 16] }),
    sheet('char.hero', 4, 24, 32, { anchor: [12, 31], anims: { 'walk.down': { frames: [0, 1, 2, 3], fps: 10 } } }),
  ]) sources.set(s.id, s);
  const { game, world } = makeWorldTestGame({
    sample: false, maps: [MAP],
    objects: [{ id: 'lamp', light: { radius: 40, color: [1, 0.7, 0.4] } }, { id: 'scroll', tags: ['wall'] }],
  });
  const store = new LazySprites(sources, palette);
  const g = game as Mutable<Game>;
  g.sprites = store;
  const map = world.map('t.view');
  const rect = { x: 0, y: 0, w: 128, h: 96 };
  const soft = new SoftRenderer(store, rect);
  g.renderer = soft;
  const view = new WorldView(game);
  view.mapOverride = map; view.drawRect = rect;
  view.atmosphereOverride = { ...DEFAULT_ATMOSPHERE, ambient: night ? [0.3, 0.28, 0.6] : [1, 1, 1] };
  before?.(game);
  soft.begin({ x: 0, y: 0 }, view.atmosphereOverride);
  view.draw();
  return { view, soft, store, game };
}

describe('WorldView over the software renderer', () => {
  it('registers edge-only water sprites and draws shore frames on the ground layer', () => {
    const { soft, store } = setup(false);
    expect(store.has('wv.edge.terrain.water')).toBe(true);
    const edges = soft.items.filter((i) => i.c.sprite === 'wv.edge.terrain.water');
    expect(edges.length).toBeGreaterThan(0);
    expect(edges.every((i) => i.c.layer === 'ground' && (i.c.frame ?? 0) % 16 !== 15)).toBe(true);
  });
  it('lamps show their lit frame and cast a light only at night', () => {
    const day = setup(false), night = setup(true);
    const lampOf = (s: SoftRenderer) => s.items.find((i) => i.c.sprite === 'obj.lamp')!;
    expect(lampOf(day.soft).c.frame).toBe(0);
    expect(lampOf(night.soft).c.frame).toBe(1);
    expect(day.soft.lights.length).toBe(0);
    expect(night.soft.lights.length).toBeGreaterThan(0);
  });
  it('wall pieces placed on the floor row under a wall hang one tile up', () => {
    const { soft } = setup(false);
    const s = soft.items.find((i) => i.c.sprite === 'obj.scroll')!;
    expect(s.c.y).toBe(3 * 16 - 16); // footprint bottom (3*16) lifted by one tile
  });
  it('renders an image', () => {
    const { soft } = setup(true);
    const px = soft.render({ ambient: [0.3, 0.28, 0.6], seasonRow: '', windowGlow: 0, lights: true });
    expect(px.length).toBe(128 * 96 * 4);
  });
  it('the visual clock joins the fx hitstop (time scale 0) and never runs backwards', () => {
    const { view } = setup(false);
    view.setFx({ timeScale: 0 });
    const c0 = view.clock;
    view.update(0.1);
    expect(view.clock).toBe(c0);
    view.setFx({ timeScale: 1 });
    view.update(0.1);
    expect(view.clock).toBeCloseTo(c0 + 0.1);
  });
  it('wall pieces on the wall face row draw at their own tile (no lift)', () => {
    const { soft } = setup(false);
    const ys = soft.items.filter((i) => i.c.sprite === 'obj.scroll').map((i) => i.c.y).sort((a, b) => a - b);
    expect(ys).toEqual([32, 32]);   // (0,1) on the wall + (1,2) lifted from the floor row: same face row
  });
  it('hidden entities draw nothing (body, kind draw, bubble) on this client', () => {
    let kindDraws = 0;
    const { soft } = setup(false, (g) => {
      g.world.entityKinds.register({ id: 'ghost', draw: () => { kindDraws++; } });
      const a = g.world.spawn({ kind: 'npc', mapId: 't.view', x: 40, y: 60, sprite: 'char.hero' });
      const b = g.world.spawn({ kind: 'ghost', mapId: 't.view', x: 50, y: 60 });
      const c = g.world.spawn({ kind: 'npc', mapId: 't.view', x: 60, y: 60, sprite: 'char.hero' });
      a.local.hidden = true; b.local.hidden = true; a.local.emote = 'love';
      void c;
    });
    expect(soft.items.filter((i) => i.c.sprite === 'char.hero').length).toBe(1);
    expect(kindDraws).toBe(0);
  });
  it('drawCharacter: hitstop freezes the anim, the target gets the outline, hidden skips', () => {
    const { view, soft, game } = setup(false);
    const e = game.world.spawn({ kind: 'npc', mapId: 't.view', x: 40, y: 60, sprite: 'char.hero', anim: 'walk' });
    e.animTime = 0.15;
    view.setHighlight({ entity: e });
    soft.begin({ x: 0, y: 0 }, view.atmosphereOverride!);
    view.draw();
    soft.items.length = 0;
    expect(view.drawCharacter(e, { anim: 'walk.down' })).toBe(true);
    const f0 = soft.items[0]!.c;
    expect(f0.frame).toBe(1);
    expect(f0.outline).toBeTruthy();
    // hitstop: visual time stops; the entity's own clock keeps running but its frame does not advance
    view.setFx({ timeScale: 0 });
    view.update(0.1);   // the world's animate advances e.animTime by 0.1
    soft.items.length = 0;
    view.drawCharacter(e, { anim: 'walk.down' });
    expect(soft.items[0]!.c.frame).toBe(1);
    e.local.hidden = true;
    expect(view.drawCharacter(e)).toBe(false);
  });
});
