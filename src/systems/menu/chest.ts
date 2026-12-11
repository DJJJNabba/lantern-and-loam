/**
 * The 'chest' object behaviour + container plumbing:
 *  - interact (authority) -> signal the acting player's client to open the chest screen;
 *  - lid frame 1 while anyone has it open (session store 'menu.viewers'), chest.open / close sfx on every client;
 *  - inventory resolver for refs to chest objects (players' `registerInventory`), size = props.slots (default 36);
 *  - items spill out as drops if the chest is ever removed with contents.
 * Any object whose state has `items` and def `props.slots` can be opened with `menu.openContainer(uid)`.
 */
import type { Game } from '@/core/game';
import type { IInventory } from '@/core/player';
import type { Json } from '@/core/types';
import { TILE } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import { Inventory, type Slots } from '@/kernel/inventory';
import { viewerKey, type MenuStores } from './state';

export const DEFAULT_CHEST_SLOTS = 36;

export interface OpenChestPayload { player: string; uid: number; map: string }

/** Size of a container object (props.slots, else its items array length, else 36). */
export function containerSize(game: Game, obj: WorldObject): number {
  let slots: Json | undefined;
  try { slots = game.world.objectDef(obj.type).props?.slots; } catch { slots = undefined; }
  if (typeof slots === 'number' && slots > 0) return Math.floor(slots);
  const cur = obj.state.items;
  return Array.isArray(cur) && cur.length ? cur.length : DEFAULT_CHEST_SLOTS;
}

/** IInventory over an object's `state.items` (writes through map.patchObject, so authority-only for mutation). */
export function containerInventory(game: Game, map: IMap, uid: number): IInventory | null {
  const obj = map.object(uid);
  if (!obj) return null;
  const size = containerSize(game, obj);
  return new Inventory({
    read: () => (map.object(uid)?.state.items as Slots | undefined) ?? [],
    write: (s) => map.patchObject(uid, { items: s as unknown as Json }),
  }, size, game.content?.items);
}

export function installChest(game: Game, stores: MenuStores, openLocal: (uid: number, mapId: string) => void): void {
  const sendOpen = game.net.signal<OpenChestPayload>('menu.openChest', (p) => {
    if (p.player === game.net.localId) openLocal(p.uid, p.map);
  });

  const w = (game as Partial<Game>).world;
  if (w && !w.behaviors.get('chest')) {
    w.behaviors.register({
      id: 'chest',
      onInteract(obj, ctx) {
        sendOpen({ player: ctx.player.id, uid: obj.uid, map: obj.mapId }, { player: ctx.player.id });
        return true;
      },
      prompt() { return 'Open'; },
      view(obj, def, g) {
        const open = (stores.viewers.value.open[viewerKey(obj.mapId, obj.uid)]?.length ?? 0) > 0;
        if (!open) return null;
        const sprite = def.sprite ?? `obj.${obj.type}`;
        try { if (g.sprites.frames(sprite).length < 2) return null; } catch { return null; }
        return { frame: 1 };
      },
      onRemove(obj, g) {
        const items = obj.state.items;
        if (!Array.isArray(items) || !g.systems.has('players')) return;
        const def = g.world.objectDef(obj.type);
        const [sw, sh] = def.size ?? [1, 1];
        const x = (obj.tx + sw / 2) * TILE, y = (obj.ty + sh) * TILE - 4;
        for (const s of items as Slots) if (s && s.qty > 0) g.systems.get('players').spawnDrop(obj.mapId, x, y, s, { scatter: true });
      },
    });
  }

  // lid sounds on every client (state follows the replicated viewers store)
  let prev = new Set<string>();
  stores.viewers.onChange((v) => {
    const now = new Set(Object.keys(v.open ?? {}));
    let cur: IMap | null = null;
    try { cur = game.world?.current ?? null; } catch { cur = null; }
    const play = (key: string, id: string) => {
      if (!cur) return;
      const [mapId, uidS] = [key.slice(0, key.lastIndexOf(':')), key.slice(key.lastIndexOf(':') + 1)];
      if (mapId !== cur.id) return;
      const obj = cur.object(Number(uidS));
      if (!obj) return;
      try { game.audio?.sfx(id, { x: obj.tx * TILE + 8, y: obj.ty * TILE + 8, mapId, local: true, vary: 0.05, volume: id === 'chest.open' ? 0.8 : 0.5 }); } catch { /* audio optional */ }
    };
    for (const k of now) if (!prev.has(k)) play(k, 'chest.open');
    for (const k of prev) if (!now.has(k)) play(k, 'chest.close');
    prev = now;
  });

  // a player who leaves can't hold a lid open
  game.events.onAuthority('player:leave', (e) => {
    const has = Object.values(stores.viewers.value.open).some((l) => l.includes(e.player));
    if (!has) return;
    stores.viewers.update((d) => {
      for (const k of Object.keys(d.open)) {
        const rest = d.open[k].filter((p) => p !== e.player);
        if (rest.length) d.open[k] = rest; else delete d.open[k];
      }
    });
  });
}

/** Register the chest inventory resolver with the players system (call from start/init when available). */
export function registerChestInventory(game: Game): void {
  if (!game.systems.has('players')) return;
  try {
    game.systems.get('players').registerInventory('chest', (ref, player, g) => {
      if (typeof ref !== 'number') return null;
      try { return containerInventory(g, g.world.map(player.mapId), ref); } catch { return null; }
    });
  } catch (e) { game.debug?.log('menu', 'registerInventory failed', e); }
}
