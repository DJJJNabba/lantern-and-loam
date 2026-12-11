/**
 * Per-frame cosmetics for the LOCAL view (every client): lamp ignite juice, chimney smoke / steam, arrival polish
 * (facing away from the door, a footstep on landing, the area-name title card).
 */
import type { Game } from '@/core/game';
import type { SpriteMeta } from '@/core/art';
import { TILE } from '@/core/types';
import type { IMap } from '@/core/world';
import type { Runtime } from './runtime';
import { isLit } from './light';
import { smokes } from './building';
import { anchorOf, fx, sfx } from './util';
import { TITLE_HOLD, TITLE_IN, TITLE_OUT } from './screens';

const IGNITE_RADIUS = 12 * TILE;

/** Detect lamps that just came on near the local player: flare + soft ignite sfx + embers (local only). */
export function updateLights(rt: Runtime, map: IMap): void {
  const game = rt.game;
  let px = NaN, py = NaN;
  try { const e = game.player?.entity; if (e && e.mapId === map.id) { px = e.x; py = e.y; } } catch { /* no player */ }
  let sounds = 0;
  for (const o of rt.objects(map, 'light')) {
    const def = game.world.objectDef(o.type);
    const on = isLit(rt, o, def);
    const k = rt.key(o);
    const prev = rt.litSeen.get(k);
    rt.litSeen.set(k, on);
    if (prev && !on && sounds < 1) { const a0 = anchorOf(o, def); if (Math.hypot(a0.x - px, a0.y - py) < IGNITE_RADIUS) { sounds++; sfx(game, ['lantern.out'], { x: a0.x, y: a0.y - 8, mapId: map.id, local: true, volume: 0.4 }); } }
    if (prev === undefined || prev === on || !on) continue;
    rt.litAt.set(k, game.now);
    const a = anchorOf(o, def);
    if (!(Math.hypot(a.x - px, a.y - py) < IGNITE_RADIUS)) continue;
    const dy = def.light?.dy ?? -14;
    fx(game, 'ember', a.x + (def.light?.dx ?? 0), a.y + dy * 0.6, { count: 5, mapId: map.id, local: true, scale: 0.7 });
    if (sounds++ < 1) sfx(game, [/fire|campfire|brazier|hearth/.test(o.type) ? 'campfire.light' : 'lantern.ignite', 'lantern.light'], { x: a.x, y: a.y - 8, mapId: map.id, local: true, volume: 0.45, vary: 0.12, throttle: 140 });
  }
}

/** Chimney smoke (`meta.smoke`) and steam (`meta.steam`) puffs for buildings on the current map. */
export function updateSmoke(rt: Runtime, map: IMap, dt: number): void {
  const game = rt.game;
  const sprites = (game as Partial<Game>).sprites;
  if (!sprites) return;
  let bounds;
  try { bounds = game.camera?.bounds; } catch { bounds = undefined; }
  for (const o of rt.objects(map, 'building')) {
    const def = game.world.objectDef(o.type);
    const a = anchorOf(o, def);
    if (bounds && (a.x < bounds.x - 96 || a.x > bounds.x + bounds.w + 96 || a.y < bounds.y - 32 || a.y > bounds.y + bounds.h + 160)) continue;
    let meta: SpriteMeta | undefined;
    try { meta = sprites.frame(rt.spriteOf(def), 0).meta; } catch { meta = undefined; }
    const smoke = Array.isArray(meta?.smoke) ? (meta!.smoke as unknown[]) : [];
    const steam = meta?.steam;
    if (!smoke.length && !steam) continue;
    const k = rt.key(o);
    let t = (rt.smokeT.get(k) ?? Math.random() * 0.8) - dt;
    if (t <= 0) {
      t = 0.55 + Math.random() * 0.5;
      if (smoke.length && smokes(rt, o, def)) {
        for (const s of smoke) {
          if (!Array.isArray(s)) continue;
          fx(game, 'smoke', a.x + Number(s[0]), a.y + Number(s[1]), { count: 1, mapId: map.id, local: true, z: 0, scale: 0.8 });
        }
      }
      if (steam) {
        const pts = Array.isArray(steam) && Array.isArray(steam[0]) ? (steam as unknown[][]) : Array.isArray(steam) ? [steam as unknown[]] : [[0, -24]];
        for (const s of pts) fx(game, 'steam', a.x + Number(s[0] ?? 0), a.y + Number(s[1] ?? -24), { count: 1, mapId: map.id, local: true });
      }
    }
    rt.smokeT.set(k, t);
  }
}

/** Title card clock. */
export function updateTitle(rt: Runtime, dt: number): void {
  if (!rt.title) return;
  rt.title.t += dt;
  if (rt.title.t > TITLE_IN + TITLE_HOLD + TITLE_OUT) rt.title = null;
}

/** (local) The local player arrived on a map. */
export function onArrive(rt: Runtime, mapId: string, from: string | null): void {
  const game = rt.game;
  let map: IMap;
  try { map = game.world.map(mapId); } catch { return; }
  const e = (() => { try { return game.player?.entity; } catch { return undefined; } })();
  if (e && e.mapId === mapId) {
    const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE);
    // stepping out of a door: face away from it
    const onDoor = map.warps.some((w) => w.kind === 'door' && tx >= w.area.x && tx < w.area.x + w.area.w && ty >= w.area.y && ty < w.area.y + w.area.h);
    const fromIndoor = from ? (() => { try { return game.world.map(from).def.kind !== 'outdoor'; } catch { return false; } })() : false;
    if (onDoor && fromIndoor) e.facing = 'down';
    // footstep continuity: land with a step on the new ground
    let fs: string | undefined;
    try { fs = map.terrainDef?.(tx, ty)?.footstep; } catch { fs = undefined; }
    if (fs && from) sfx(game, [`step.${fs}`], { x: e.x, y: e.y, mapId, local: true, volume: 0.5, vary: 0.1 });
  }
  // area title card: named outdoor maps, once per visit (not when stepping back out of a house)
  const def = map.def;
  if (def.kind === 'outdoor' && def.name) {
    const fromMap = from ? (() => { try { return game.world.map(from); } catch { return undefined; } })() : undefined;
    // stepping back out of one of this map's own interiors is not a new visit
    const backOut = !!fromMap && fromMap.def.kind !== 'outdoor' && (rt.lastOutdoor === mapId || fromMap.warps.some((w) => w.to.map === mapId));
    if (!backOut && from !== mapId) rt.title = { text: def.name, sub: subtitle(game), t: 0 };
    rt.lastOutdoor = mapId;
  }
}

// Poetic season names (GDD §3.1: shown in UI; code ids stay spring|summer|autumn|winter)
const SEASON_NAME: Record<string, string> = { spring: 'Mistbloom', summer: 'Highsun', autumn: 'Lanternfall', winter: 'Stillsnow' };
function subtitle(game: Game): string {
  try { return `${SEASON_NAME[game.clock.season] ?? ''} ${game.clock.day}`.trim(); } catch { return ''; }
}
