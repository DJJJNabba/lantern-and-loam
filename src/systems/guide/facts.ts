/**
 * Builds the `Facts` snapshot of the LOCAL player from replicated state (every client, a few times a second).
 * Lazy: aim/near/has/soil queries are computed on first use per snapshot and cached.
 */
import type { Game } from '@/core/game';
import type { ItemDef } from '@/core/schema/item';
import { TILE } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import { matchItem } from './cond';
import type { Facts, ItemInfo } from './types';

/** Things the predicates and the facts need that live outside the snapshot (session bookkeeping, other stores). */
export interface FactsEnv {
  game: Game;
  /** Seconds since the session began. */
  played(): number;
  events: Map<string, number>;
  isSeen(id: string): boolean;
  custom(id: string, f: Facts): boolean;
  /** Local fishing phase, or null. */
  fishingPhase(): string | null;
}

const infoCache = new WeakMap<ItemDef, ItemInfo>();
export function itemInfo(def: ItemDef | undefined | null): ItemInfo | null {
  if (!def) return null;
  let i = infoCache.get(def);
  if (!i) {
    i = {
      id: def.id, category: def.category, tags: def.tags ?? [], tool: def.tool?.kind ?? (def.weapon ? 'weapon' : null),
      tier: def.tool?.tier ?? 0, plants: !!def.plants, places: def.places ?? null, edible: !!def.edible,
    };
    infoCache.set(def, i);
  }
  return i;
}

const safe = <T>(fn: () => T, d: T): T => { try { return fn(); } catch { return d; } };

/** One tile-distance-annotated thing around the player. */
interface NearThing { keys: string[]; d: number }

export function buildFacts(env: FactsEnv): Facts {
  const game = env.game;
  const p = game.player;
  const mapId = safe(() => p.mapId || p.entity.mapId, '');
  const map: IMap | null = safe(() => (mapId ? game.world.map(mapId) : game.world.current), null);
  const kind = (map?.def.kind ?? 'outdoor') as Facts['mapKind'];
  const items = game.content.items;
  const ptx = safe(() => Math.floor(p.entity.x / TILE), 0), pty = safe(() => Math.floor((p.entity.y - 1) / TILE), 0);
  const playersApi = game.systems.has('players') ? safe(() => game.systems.get('players'), null) : null;
  const farming = game.systems.has('farming') ? safe(() => game.systems.get('farming'), null) : null;
  const quests = game.systems.has('quests') ? safe(() => game.systems.get('quests'), null) : null;

  // ---- lazy caches
  let near: NearThing[] | null = null;
  const aimKeys = new Map<string, boolean>();
  const hasCache = new Map<string, boolean>();
  let soilCache: Record<string, boolean> | null = null;

  const objKeys = (o: WorldObject): string[] => {
    const def = safe(() => game.world.objectDef(o.type), null);
    const keys = [o.type];
    if (def?.behavior) keys.push(`behavior:${def.behavior}`);
    if (def?.behavior === 'crop' && farming) {
      const ci = safe(() => farming.cropAt(o.mapId, o.tx, o.ty), null);
      if (ci?.ripe) keys.push('ripe');
      keys.push('crop');
    }
    return keys;
  };

  const gatherNear = (): NearThing[] => {
    const out: NearThing[] = [];
    if (!map) return out;
    const R = 6;
    for (const o of safe(() => map.objectsIn({ x: ptx - R, y: pty - R, w: R * 2 + 1, h: R * 2 + 1 }), [] as WorldObject[])) {
      const def = safe(() => game.world.objectDef(o.type), null);
      const [w, h] = def?.size ?? [1, 1];
      const dx = ptx < o.tx ? o.tx - ptx : ptx > o.tx + w - 1 ? ptx - (o.tx + w - 1) : 0;
      const dy = pty < o.ty ? o.ty - pty : pty > o.ty + h - 1 ? pty - (o.ty + h - 1) : 0;
      out.push({ keys: objKeys(o), d: Math.max(dx, dy) });
    }
    const me = safe(() => p.entity, null);
    for (const e of safe(() => game.world.entitiesNear(map.id, me!.x, me!.y, R * TILE), [])) {
      if (e === me) continue;
      out.push({ keys: [e.kind], d: Math.round(Math.hypot(e.x - me!.x, e.y - me!.y) / TILE) });
    }
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      if (safe(() => map.isWater(ptx + x, pty + y), false)) out.push({ keys: ['water'], d: Math.max(Math.abs(x), Math.abs(y)) });
    }
    return out;
  };

  const facts: Facts = {
    mode: safe(() => game.input.mode, 'kbm'),
    coop: safe(() => game.net.peers.length > 0, false),
    played: env.played(),
    map: mapId,
    mapKind: kind,
    held: itemInfo(safe(() => (p.held ? items.find(p.held.id) : undefined), undefined)),
    use: playersApi ? safe(() => playersApi.currentUse, null) : null,
    prompt: playersApi ? safe(() => playersApi.currentPrompt?.text ?? null, null) : null,
    energy: safe(() => (p.maxEnergy > 0 ? p.energy / p.maxEnergy : 1), 1),
    health: safe(() => (p.maxHealth > 0 ? p.health / p.maxHealth : 1), 1),
    minutes: safe(() => game.clock.minutes, 600),
    weather: safe(() => game.clock.weather, 'clear'),
    season: safe(() => game.clock.season, 'spring'),
    dayIndex: safe(() => game.clock.dayIndex, 0),
    fishing: env.fishingPhase(),
    aim(key) {
      let v = aimKeys.get(key);
      if (v !== undefined) return v;
      v = false;
      const t = safe(() => p.target, null);
      if (map && t) {
        const o = safe(() => (map.targetObjectAt ? map.targetObjectAt(t.tx, t.ty) : map.objectAt(t.tx, t.ty)), undefined);
        if (o && objKeys(o).includes(key)) v = true;
        else if (key === 'tillable') v = !o && !!safe(() => map.terrainDef?.(t.tx, t.ty)?.tillable, false) && !map.getTile('soil', t.tx, t.ty);
        else if (key === 'soil') v = map.getTile('soil', t.tx, t.ty) !== undefined;
        else if (key === 'dry_soil') { const s = map.getTile<{ watered?: boolean }>('soil', t.tx, t.ty); v = !!s && !s.watered; }
        else if (key === 'water') v = safe(() => map.isWater(t.tx, t.ty), false);
        else if (key === 'npc' || key === 'animal') v = safe(() => game.world.entitiesNear(map.id, t.tx * TILE + 8, t.ty * TILE + 12, 12, key).length > 0, false);
      }
      aimKeys.set(key, v);
      return v;
    },
    near(key, radius) {
      near ??= gatherNear();
      for (const n of near) if (n.d <= radius && n.keys.includes(key)) return true;
      if (key === 'player') return safe(() => game.players.all().some((o) => o.id !== p.id && o.mapId === mapId && Math.hypot(o.entity.x - p.entity.x, o.entity.y - p.entity.y) <= radius * TILE), false);
      return false;
    },
    has(sel) {
      let v = hasCache.get(sel);
      if (v !== undefined) return v;
      v = false;
      const inv = safe(() => p.inventory, null);
      if (inv) {
        for (const s of inv.slots) {
          if (!s) continue;
          if (sel === s.id || matchItem(sel, itemInfo(items.find(s.id)))) { v = true; break; }
        }
      }
      hasCache.set(sel, v);
      return v;
    },
    flag: (f) => safe(() => game.flags.has(f), false),
    quest: (id) => (quests ? safe(() => quests.state(id), 'not_started') : 'not_started'),
    events: (name) => env.events.get(name) ?? 0,
    seen: (id) => env.isSeen(id),
    soil(k) {
      soilCache ??= soilFacts(game, map, farming);
      return !!soilCache[k];
    },
    custom: (id) => env.custom(id, facts),
  };
  return facts;
}

/** What the soil of the current map looks like (capped scan). */
function soilFacts(game: Game, map: IMap | null, farming: { cropAt(m: string, x: number, y: number): { ripe: boolean; needsWater: boolean; watered: boolean; dead: boolean } | null } | null): Record<string, boolean> {
  const out: Record<string, boolean> = { tilled: false, dry: false, empty: false, planted: false, ripe: false, drySown: false };
  if (!map) return out;
  let n = 0;
  try {
    for (const t of map.tiles<{ tilled?: boolean; watered?: boolean }>('soil')) {
      if (++n > 600) break;
      out.tilled = true;
      const obj = map.objectAt(t.tx, t.ty);
      const crop = obj && safe(() => game.world.objectDef(obj.type).behavior === 'crop', false);
      if (!t.value?.watered) out.dry = true;
      if (!obj) out.empty = true;
      if (crop) {
        out.planted = true;
        const ci = farming ? safe(() => farming.cropAt(map.id, t.tx, t.ty), null) : null;
        if (ci?.ripe) out.ripe = true;
        if (!t.value?.watered && (ci ? ci.needsWater && !ci.watered && !ci.dead && !ci.ripe : true)) out.drySown = true;
      }
    }
    // ripe tea bushes / crops on untilled ground count too
    if (!out.ripe && farming) {
      for (const o of map.objectsOf('crop')) { if (++n > 900) break; if (safe(() => farming.cropAt(map.id, o.tx, o.ty)?.ripe, false)) { out.ripe = true; break; } }
    }
  } catch { /* map without layers */ }
  return out;
}
