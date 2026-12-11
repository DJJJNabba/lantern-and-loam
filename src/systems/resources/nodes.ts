/**
 * Behaviour 'node': every NodeDef-backed object (rocks, boulders, logs, stumps, weeds, brambles, clay, reeds, bamboo
 * stands; Depths ore nodes reuse it). Data-driven: the NodeDef id is `ObjectDef.props.node` (else the object type).
 *
 * Rules: the held tool kind must equal `NodeDef.tool` (weeds-like nodes - sickle, hp <= 1, no tier - break to ANY tool
 * swing) and its tier must be >= `NodeDef.tier` (else a dull thunk + "needs a better tool"). Damage per swing =
 * ToolSpec.power (fallback tier + 1), x(1 + charge/2). Remaining hp lives in `obj.state.hp`. At 0 hp the node breaks:
 * drops scatter as item entities, `skill:xp` (NodeDef.xp) and `node:broken` are emitted.
 * Cosmetics follow state: hits bump `state.hit` / `state.hd`, a refused swing bumps `state.thunk`, a break sets
 * `state.broken` just before removal; `onStateChange` plays particles/sfx/squash on every client.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { NodeDef } from '@/core/schema/life';
import type { ObjectDef } from '@/core/schema/world';
import type { ToolKind } from '@/core/schema/item';
import { DIR_VEC, TILE, type Dir, type Json } from '@/core/types';
import type { IMap, ObjectBehavior, UseCtx, WorldObject } from '@/core/world';
import { local, objKey } from './local';
import { noteCleared } from './regrowth';
import { emit, giveXp, isFixedFor, isVeil, num, objectBase, pop, rollDrops, scatterDrops, sfx, shake, skillMod, toolDamage, veilOpen } from './util';

export type Material = 'rock' | 'wood' | 'brush';

/** Sickle sweep: tiles hit around the target by charge level (perpendicular arc first). */
const SWEEP: readonly number[] = [1, 1, 2, 2, 3];
/** Tool kinds that never break anything. */
const SOFT_TOOLS = new Set<ToolKind>(['watering_can', 'fishing_rod', 'net', 'lantern', 'pail', 'shears']);
const TOOL_NAME: Record<string, string> = { axe: 'axe', pickaxe: 'pickaxe', sickle: 'sickle' };
const TIER_NAME = ['worn', 'copper', 'iron', 'silver', 'moonsteel'];

export function nodeDefOf(game: Game, type: string): NodeDef | undefined {
  const def = game.world.objectDef(type);
  const id = typeof def.props?.node === 'string' ? def.props.node : type;
  return game.content.nodes.find(id);
}

export function materialOf(def: ObjectDef, nd?: Pick<NodeDef, 'tool'>): Material {
  const tags = def.tags ?? [];
  if (tags.includes('rock') || tags.includes('ore')) return 'rock';
  if (tags.includes('brush')) return 'brush';
  if (tags.includes('wood')) return 'wood';
  return nd?.tool === 'pickaxe' ? 'rock' : nd?.tool === 'sickle' ? 'brush' : 'wood';
}

/** Weeds-like: any tool swing clears it. */
export const breaksToAnyTool = (nd: NodeDef): boolean => nd.tool === 'sickle' && nd.hp <= 1 && !nd.tier;

const DIR_INDEX: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
const DIR_ANGLE = [Math.PI / 2, -Math.PI / 2, Math.PI, 0];

/** Can this tool hit this node? 'ok' | 'tier' (right kind, too weak) | 'kind' (wrong tool) | 'none' (not a tool). */
export function toolCheck(nd: NodeDef, tool: ToolKind | null, tier: number): 'ok' | 'tier' | 'kind' | 'none' {
  if (!tool) return 'none';
  if (tool === nd.tool) return tier >= (nd.tier ?? 0) ? 'ok' : 'tier';
  if (breaksToAnyTool(nd) && !SOFT_TOOLS.has(tool)) return 'ok';
  return 'kind';
}

/** (authority) Refused swing: thunk cosmetics on every client + a toast for that player (rate-limited). */
export function refuse(game: Game, map: IMap, obj: WorldObject, player: IPlayer, nd: Pick<NodeDef, 'tool' | 'tier' | 'name'>, why: 'tier' | 'kind'): void {
  map.patchObject(obj, { thunk: num(obj.state.thunk) + 1 });
  const l = local(game);
  const last = l.hint.get(player.id) ?? -99;
  if (game.now - last < 2.5) return;
  l.hint.set(player.id, game.now);
  const tool = TOOL_NAME[nd.tool] ?? nd.tool;
  if (why === 'tier') player.notify(`Your ${tool} just bounces off. It needs a ${TIER_NAME[nd.tier ?? 1] ?? 'better'} ${tool} or better.`, { kind: 'bad' });
  else player.notify(`That needs ${/^[aeiou]/.test(tool) ? 'an' : 'a'} ${tool}.`, { kind: 'info' });
}

/** (authority) A swing at a protected fixture or a spirit-path veil: thunk + a gentle toast, nothing breaks. */
export function refuseFixed(game: Game, map: IMap, obj: WorldObject, player: IPlayer, text: string): void {
  map.patchObject(obj, { thunk: num(obj.state.thunk) + 1 });
  const l = local(game);
  const last = l.hint.get(player.id) ?? -99;
  if (game.now - last < 2.5) return;
  l.hint.set(player.id, game.now);
  player.notify(text, { kind: 'info' });
}

export const VEIL_TEXT = 'The bramble is woven with mist. No blade parts it - perhaps the mist itself will.';
export const FIXED_TEXT = 'That belongs to the place. Best leave it be.';

/** (authority) Apply `dmg` to a node; breaks it at 0. Returns true if it broke. */
export function hitNode(game: Game, map: IMap, obj: WorldObject, nd: NodeDef, dmg: number, player: IPlayer, facing: Dir): boolean {
  const hp = num(obj.state.hp, nd.hp) - dmg;
  // Stonebreaker (delving.5b, `node.swings` = −1): rocks break one swing earlier.
  const fewer = materialOf(game.world.objectDef(obj.type), nd) === 'rock' ? -Math.min(0, Math.round(skillMod(game, player, 'node.swings', 0))) : 0;
  if (hp > 0 && !(fewer > 0 && dmg > 0 && hp <= dmg * fewer)) {
    map.patchObject(obj, { hp, hit: num(obj.state.hit) + 1, hd: DIR_INDEX[facing] ?? 0 });
    return false;
  }
  breakNode(game, map, obj, nd, player, facing);
  return true;
}

/** (authority) Break a node now: drops, xp, event, regrowth bookkeeping, removal. */
export function breakNode(game: Game, map: IMap, obj: WorldObject, nd: NodeDef, player: IPlayer, facing: Dir = 'down'): void {
  const def = game.world.objectDef(obj.type);
  const base = objectBase(obj, def);
  const stacks = rollDrops(game, nd.drops, game.rng, player);
  map.patchObject(obj, { broken: 1, hd: DIR_INDEX[facing] ?? 0, hp: 0 });
  const { tx, ty, type, mapId } = obj;
  map.removeObject(obj, player);
  const v = DIR_VEC[facing];
  scatterDrops(game, mapId, base.x, base.y - 4, stacks, player, { spread: (def.size?.[0] ?? 1) * 5, dir: Math.atan2(v.y, v.x) });
  if (nd.xp) giveXp(game, player, nd.xp.skill, nd.xp.amount, nd.id);
  game.events.emit('node:broken', { player: player.id, node: nd.id, mapId, tx, ty });
  noteCleared(game, map, type, tx, ty);
}

/** (authority) Sickle sweep around the target tile; returns true if anything was cut. */
export function sweep(game: Game, ctx: UseCtx): boolean {
  const lvl = Math.max(0, Math.min(SWEEP.length - 1, ctx.charge));
  const v = DIR_VEC[ctx.facing];
  const side = { x: -v.y, y: v.x };
  const reach = SWEEP[lvl];
  const tiles: [number, number][] = [];
  for (let f = 0; f <= (lvl >= 3 ? 1 : 0); f++) {
    for (let s = -reach; s <= reach; s++) tiles.push([ctx.tx + side.x * s + v.x * f, ctx.ty + side.y * s + v.y * f]);
  }
  const tier = ctx.item?.tool?.tier ?? 0;
  const dmg = toolDamage({ ...ctx, charge: 0 });
  let any = false;
  for (const [tx, ty] of tiles) {
    const o = ctx.map.objectAt(tx, ty);
    if (!o) continue;
    const def = game.world.objectDef(o.type);
    if (def.behavior !== 'node' || (def.size && (def.size[0] > 1 || def.size[1] > 1))) continue;
    const nd = nodeDefOf(game, o.type);
    if (!nd || nd.tool !== 'sickle') continue;
    if (isVeil(o) || isFixedFor(ctx.map, o, ctx.player)) {
      if (tx === ctx.tx && ty === ctx.ty) { refuseFixed(game, ctx.map, o, ctx.player, isVeil(o) ? VEIL_TEXT : FIXED_TEXT); any = true; }
      continue;
    }
    if (toolCheck(nd, 'sickle', tier) !== 'ok') { if (tx === ctx.tx && ty === ctx.ty) { refuse(game, ctx.map, o, ctx.player, nd, 'tier'); any = true; } continue; }
    hitNode(game, ctx.map, o, nd, dmg, ctx.player, ctx.facing);
    any = true;
  }
  return any;
}

// ---------------------------------------------------------------------------------------------- cosmetics

const HIT_SFX: Record<Material, string> = { rock: 'tool.pick', wood: 'tool.axe', brush: 'tool.sickle' };
const HIT_FX: Record<Material, string> = { rock: 'stone', wood: 'woodchips', brush: 'leaves' };
const BREAK_SFX: Record<Material, string> = { rock: 'tool.pick.break', wood: 'res.crack', brush: 'res.rustle' };

/** Local hit/break/thunk reaction (every client, from replicated state). */
export function nodeStateFx(game: Game, obj: WorldObject, prev: Readonly<Record<string, Json>>): void {
  if (!game.fx && !game.audio) return;
  const def = game.world.objectDef(obj.type);
  const nd = nodeDefOf(game, obj.type);
  const mat = materialOf(def, nd);
  const { x, y } = objectBase(obj, def);
  const big = (def.size?.[0] ?? 1) > 1 || (nd?.hp ?? 1) >= 6;
  const hd = num(obj.state.hd);
  const away = DIR_ANGLE[hd] ?? 0;
  const key = objKey(obj.mapId, obj.uid);
  const L = { local: true, mapId: obj.mapId };
  const midY = y - Math.min(12, 4 + (big ? 8 : 2));
  if (obj.state.broken && !prev.broken) {
    const n = big ? 2 : 1;
    for (let i = 0; i < n; i++) emit(game, HIT_FX[mat], x, midY, { ...L, count: big ? 18 : 10, angle: away, spread: Math.PI * 1.6, speed: 1.3 });
    emit(game, mat === 'brush' ? 'leaves' : 'dust', x, y - 2, { ...L, count: big ? 12 : 6 });
    if (mat === 'wood') emit(game, 'sawdust', x, midY, { ...L, count: 8 });
    if (mat === 'rock' && big) emit(game, 'grit', x, y - 6, { ...L, count: 12 });
    sfx(game, mat === 'brush' && /weed|brush|reed/.test(obj.type) ? 'weeds.cut' : BREAK_SFX[mat], { x, y, mapId: obj.mapId, vary: 0.06, local: true });
    if (mat === 'rock' || mat === 'wood') sfx(game, HIT_SFX[mat], { x, y, mapId: obj.mapId, pitch: 0.8, volume: 0.7, local: true });
    if (big) { shake(game, obj.mapId, 2.2, 0.2); try { if (game.world.current?.id === obj.mapId) game.fx?.hitstop(55); } catch { /* optional */ } }
    // small rock / branch: the final blow of a heavy tool still lands (qa-feel: was no freeze, no kick)
    else if (mat !== 'brush') { shake(game, obj.mapId, 0.7, 0.08); try { if (game.world.current?.id === obj.mapId) game.fx?.hitstop(30); } catch { /* optional */ } }
    return;
  }
  if (num(obj.state.hit) !== num(prev.hit)) {
    const max = nd?.hp ?? 1;
    const frac = Math.max(0, Math.min(1, num(obj.state.hp, max) / max));
    pop(game, key, big ? 0.7 : 1, 0.22);
    emit(game, HIT_FX[mat], x, midY, { ...L, count: big ? 8 : 5, angle: away, spread: 1.4 });
    if (mat === 'rock') emit(game, 'grit', x, y - 4, { ...L, count: 4 });
    sfx(game, /vein|seam_coal/.test(obj.type) ? 'tool.pick.ore' : /gem|seam_mistglass|seam_ember/.test(obj.type) ? 'tool.pick.gem' : mat === 'rock' ? `tool.pick.${1 + (num(obj.state.hit) % 3)}` : HIT_SFX[mat], { x, y, mapId: obj.mapId, pitch: 1 + (1 - frac) * 0.22, vary: 0.05, local: true });
    if (big) { shake(game, obj.mapId, 1, 0.1); try { if (game.world.current?.id === obj.mapId) game.fx?.hitstop(35); } catch { /* optional */ } }
    return;
  }
  if (num(obj.state.thunk) !== num(prev.thunk)) {
    pop(game, key, 0.35, 0.15);
    emit(game, 'dust', x, y - 4, { ...L, count: 3 });
    sfx(game, 'res.dull', { x, y, mapId: obj.mapId, vary: 0.05, local: true });
  }
}

export function nodeBehavior(game: Game): ObjectBehavior {
  return {
    id: 'node',
    onUse(obj, ctx) {
      const nd = nodeDefOf(game, obj.type);
      if (!nd) return false;
      const tier = ctx.item?.tool?.tier ?? 0;
      const check = toolCheck(nd, ctx.tool, tier);
      if (check === 'none') return false;
      if (check === 'kind') {
        if (ctx.tool && TOOL_NAME[ctx.tool]) { refuse(game, ctx.map, obj, ctx.player, nd, 'kind'); return true; }
        return false;
      }
      if (isVeil(obj)) { refuseFixed(game, ctx.map, obj, ctx.player, VEIL_TEXT); return true; }
      if (isFixedFor(ctx.map, obj, ctx.player)) { refuseFixed(game, ctx.map, obj, ctx.player, FIXED_TEXT); return true; }
      if (check === 'tier') { refuse(game, ctx.map, obj, ctx.player, nd, 'tier'); return true; }
      if (ctx.tool === 'sickle') return sweep(game, { ...ctx, object: obj }) || true;
      hitNode(game, ctx.map, obj, nd, toolDamage(ctx), ctx.player, ctx.facing);
      return true;
    },
    // Spirit-path veils: impassable, except on mist days when they are walk-through wisps (ARCHITECTURE §12).
    solid(obj, def) {
      if (isVeil(obj)) return !veilOpen(game);
      return def.solid !== false;
    },
    view(obj) {
      if (isVeil(obj) && veilOpen(game)) {
        return { scaleY: 0.55, light: { radius: 28, color: [0.75, 0.85, 1], intensity: 0.45, flicker: 0.2, dy: -6 } };
      }
      const s = game.fx?.popScale?.(objKey(obj.mapId, obj.uid));
      const cracked = crackedFrame(game, obj);
      if (cracked === null && (!s || (s.sx === 1 && s.sy === 1))) return null;
      return { ...(cracked !== null ? { frame: cracked } : {}), ...(s && (s.sx !== 1 || s.sy !== 1) ? { scaleX: s.sx, scaleY: s.sy } : {}) };
    },
    prompt: () => null,
    onStateChange(obj, prev) { nodeStateFx(game, obj, prev); },
  };
}

/** Same position hash the world view uses to pick an object's variant frame (engine/worldview autotile `hash2`). */
function variantHash(x: number, y: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/** A damaged node whose sheet has a cracked set (`meta.cracked` = frame offset): the cracked twin of its variant. */
export function crackedFrame(game: Game, obj: WorldObject): number | null {
  if (obj.state.hp === undefined) return null;
  const nd = nodeDefOf(game, obj.type);
  if (!nd || num(obj.state.hp, nd.hp) >= nd.hp) return null;
  const def = game.world.objectDef(obj.type);
  let meta: Record<string, unknown> | undefined;
  try { const id = def.sprite ?? `obj.${obj.type}`; meta = game.sprites?.has(id) ? game.sprites.frame(id, 0).meta as Record<string, unknown> | undefined : undefined; } catch { meta = undefined; }
  const off = typeof meta?.cracked === 'number' ? meta.cracked : null;
  if (off === null) return null;
  const n = def.variants && def.variants > 1 ? def.variants : 1;
  return (n > 1 ? variantHash(obj.tx, obj.ty, 11) % n : 0) + off;
}

/** Centre of the tile in px (helpers for tests / critters). */
export const tileCentre = (tx: number, ty: number): { x: number; y: number } => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });
