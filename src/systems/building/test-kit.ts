/**
 * Test helpers shared by the building and ranching tests (never imported by shipped code): loads the real content
 * (terrains, objects, items, buildings, animals, farm maps) and builds a headless game with world + players.
 */
import { content } from '@/core/content';
import type { Game, GameSystem } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import type { MapDef, ObjectDef, TerrainDef } from '@/core/schema/world';
import type { AnimalDef, BuildingDef } from '@/core/schema/farm';
import { TILE, type Dir } from '@/core/types';
import { createTestGame, type TestGame } from '@/kernel/testing';
import worldProvider from '@/engine/world/provider';
import playersProvider from '@/engine/players/provider';
import playerBasics from '@/systems/player-basics';
import worldBasics from '@/systems/world-basics';
import type { Player } from '@/engine/players/player';

type Mods<T> = Record<string, { default?: T | T[] }>;
const flat = <T>(mods: Mods<T>): T[] => Object.values(mods).flatMap((m) => (Array.isArray(m.default) ? m.default : m.default ? [m.default] : []));

let loaded = false;
let items: ItemDef[] = [];

export function loadContent(): ItemDef[] {
  if (loaded) return items;
  loaded = true;
  const warn = console.warn; console.warn = () => {};
  try {
    content.terrains.define(flat(import.meta.glob('/src/content/terrains/*.ts', { eager: true }) as Mods<TerrainDef>));
    content.objects.define(flat(import.meta.glob('/src/content/objects/*.ts', { eager: true }) as Mods<ObjectDef>));
    content.buildings.define(flat(import.meta.glob('/src/content/buildings/*.ts', { eager: true }) as Mods<BuildingDef>));
    content.animals.define(flat(import.meta.glob('/src/content/animals/*.ts', { eager: true }) as Mods<AnimalDef>));
    items = flat(import.meta.glob('/src/content/items/*.ts', { eager: true }) as Mods<ItemDef>);
    const maps = import.meta.glob(['/src/content/maps/farm.ts', '/src/content/maps/int_farmhouse.ts', '/src/content/maps/int_farm_buildings.ts', '/src/content/maps/dev_ranch.ts'], { eager: true }) as Mods<MapDef>;
    content.maps.define(flat(maps));
  } finally { console.warn = warn; }
  return items;
}

export interface Ctx { t: TestGame; g: Game; me: Player }

export async function setup(systems: GameSystem[], opts: { seed?: number } = {}): Promise<Ctx> {
  const its = loadContent();
  const t = await createTestGame({ providers: [worldProvider, playersProvider], systems: [playerBasics, worldBasics, ...systems], items: its, seed: opts.seed ?? 7 });
  const g = t.game;
  const me = g.player as unknown as Player;
  return { t, g, me };
}

/** Teleport a player so that it faces (tx, ty) from the tile below (or the given side). */
export function stand(g: Game, p: Player, mapId: string, tx: number, ty: number, facing: Dir = 'up'): void {
  const off = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[facing];
  g.world.teleport(p.entity, mapId, (tx + off[0]!) * TILE + 8, (ty + off[1]!) * TILE + 14, facing);
  p.entity.facing = facing;
}

export function hold(p: Player, id: string, qty = 1): void {
  p.inventory.set(0, { id, qty });
  (p as unknown as { setHotbar(n: number): void }).setHotbar(0);
}

export async function act(t: TestGame, p: Player, kind: 'use' | 'interact', mapId: string, tx: number, ty: number, facing: Dir = 'up'): Promise<boolean> {
  stand(t.game, p, mapId, tx, ty, facing);
  const args = { tx, ty, facing };
  const id = kind === 'use' ? 'player.use' : 'player.interact';
  const r = p.isLocal ? await t.game.net.call<{ handled: boolean }>(id, args) : await t.actAs<{ handled: boolean }>(p.id, id, args);
  return r.handled;
}
