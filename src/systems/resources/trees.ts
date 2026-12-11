/**
 * Behaviour 'tree': wild trees, fruit trees and bamboo (TreeDef in src/content/trees), plus the tappers that sit on them.
 *
 * State (`obj.state`, JSON): { tree, stage, days, hp?, fruit?, age?, tapped?, tapDays?, tapReady?, shaken?, stump?,
 * stumpDay?, planted? } and cosmetic counters { hit, hd, shook, fell, fd, pick }. Builder objects may start with `{}`:
 * the tree id then comes from `ObjectDef.props.tree` and the stage defaults to mature.
 * Frames (src/art/flora/README.md): `tree.<id>` frame = stage (mature = stages.length); fruit trees bearing n fruit use
 * frame mature + n (5..7). Felled trees leave `tree.<id>.stump`; the falling trunk is a local animation (fall.ts).
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { TreeDef } from '@/core/schema/farm';
import type { NodeDef } from '@/core/schema/life';
import type { ObjectDef } from '@/core/schema/world';
import { TILE, type Json, type Quality } from '@/core/types';
import type { IMap, ObjectBehavior, ObjectView, UseCtx, WorldObject } from '@/core/world';
import { after, local, objKey } from './local';
import { hitNode, refuse, refuseFixed } from './nodes';
import { startFall, startShake, treeHiddenNow } from './fall';
import { emit, giveXp, isFixedFor, num, objectBase, pop, rollDrops, scatterDrops, sfx, shake, skillMod, str, toolDamage } from './util';
import { critterFromTree } from './critters';

export const TREE_BEHAVIOR = 'tree';

export function treeDefOf(game: Game, obj: WorldObject): TreeDef | undefined {
  const id = str(obj.state.tree) || str(game.world.objectDef(obj.type).props?.tree);
  return id ? game.content.trees.find(id) : undefined;
}
export const matureStage = (td: TreeDef): number => td.stages.length;
export function stageOf(obj: WorldObject, td: TreeDef): number {
  return Math.max(0, Math.min(matureStage(td), Math.floor(num(obj.state.stage, matureStage(td)))));
}
export const isMature = (obj: WorldObject, td: TreeDef): boolean => !obj.state.stump && stageOf(obj, td) >= matureStage(td);
export const isTree = (game: Game, obj: WorldObject | undefined): obj is WorldObject =>
  !!obj && game.world.objectDef(obj.type).behavior === TREE_BEHAVIOR;

/** Chop hit points at a stage: mature = TreeDef.hp, young = half, sapling = 2, sprouts = 1. */
export function stageHp(td: TreeDef, stage: number): number {
  const m = matureStage(td);
  if (stage >= m) return td.hp;
  if (stage === m - 1) return Math.max(2, Math.ceil(td.hp / 2));
  return stage >= 2 ? 2 : 1;
}

/** The node rules of the stump a felled tree leaves (any axe; hardwood trees give a little hardwood). */
export function stumpNode(td: TreeDef): NodeDef {
  const hard = td.drops.some((d) => d.item === 'hardwood');
  return {
    id: `tree.${td.id}.stump`, name: `${td.name} Stump`, tool: 'axe', hp: Math.max(2, Math.ceil(td.hp / 3)),
    xp: { skill: 'foraging', amount: 3 },
    drops: [{ item: td.kind === 'bamboo' ? 'bamboo' : 'wood', qty: [1, 3] }, ...(hard ? [{ item: 'hardwood', chance: 0.5 }] : [])],
  };
}

/** Fruit quality by years of bearing: fine after a season, superb after a year, radiant after two. */
export function fruitQuality(age: number): Quality {
  return age >= 224 ? 3 : age >= 112 ? 2 : age >= 28 ? 1 : 0;
}

const dirSign = (game: Game, obj: WorldObject, p: IPlayer): 1 | -1 => {
  const cx = (obj.tx + 0.5) * TILE;
  const px = p.entity?.x ?? cx;
  if (Math.abs(px - cx) < 3) return p.facing === 'left' ? -1 : 1;
  return px < cx ? 1 : -1;
};

// ------------------------------------------------------------------------------------------------ chopping

/** (authority) An axe swing at a tree. */
export function chopTree(game: Game, obj: WorldObject, td: TreeDef, ctx: UseCtx): boolean {
  const map = ctx.map;
  const p = ctx.player;
  // village / landmark trees (state.fixed / protected) are not for felling (ARCHITECTURE §12)
  if (isFixedFor(map, obj, p)) { refuseFixed(game, map, obj, p, 'This tree is looked after by the village. Find timber in the woods.'); return true; }
  if (obj.state.stump) {
    const nd = stumpNode(td);
    if ((ctx.item?.tool?.tier ?? 0) < (nd.tier ?? 0)) { refuse(game, map, obj, p, nd, 'tier'); return true; }
    hitNode(game, map, obj, nd, toolDamage(ctx), p, ctx.facing);
    return true;
  }
  // a tapper comes off first (with any finished product)
  const tapped = str(obj.state.tapped);
  if (tapped) { removeTapper(game, map, obj, td, p); return true; }

  const stage = stageOf(obj, td);
  const fd = dirSign(game, obj, p);
  const hp = num(obj.state.hp, stageHp(td, stage)) - toolDamage(ctx);
  const { x, y } = objectBase(obj);
  if (hp > 0) { map.patchObject(obj, { hp, hit: num(obj.state.hit) + 1, hd: fd }); return true; }

  const m = matureStage(td);
  if (stage < m) {
    // saplings and young trees: snap off (a little wood), no fall, nothing left behind
    const stacks = stage >= 2 ? rollDrops(game, td.drops.filter((d) => d.item === 'wood' || d.item === 'bamboo'), game.rng, p, stage === m - 1 ? 0.35 : 0.12) : [];
    if (stage === 0 && td.kind === 'wild' && td.sapling) stacks.push({ id: td.sapling, qty: 1 });
    map.patchObject(obj, { snapped: 1, hd: fd });
    map.removeObject(obj, p);
    scatterDrops(game, map.id, x, y - 4, stacks, p);
    giveXp(game, p, 'foraging', stage >= 2 ? 2 : 1, `tree.${td.id}`);
    return true;
  }

  // felled!
  const stacks = rollDrops(game, td.drops, game.rng, p);
  const fell = num(obj.state.fell) + 1;
  const mapId = map.id;
  if (td.kind === 'bamboo') {
    map.patchObject(obj, { fell, fd, hp: undefined });
    map.removeObject(obj, p);
  } else {
    map.patchObject(obj, {
      fell, fd, stump: true, stumpDay: game.clock.dayIndex, hp: undefined, fruit: undefined, shaken: undefined,
      tapped: undefined, tapDays: undefined, tapReady: undefined, tapN: undefined, tapBy: undefined,
    });
  }
  game.events.emit('tree:felled', { player: p.id, tree: td.id, mapId });
  giveXp(game, p, 'foraging', Math.max(4, Math.round(td.hp * 0.8)), `tree.${td.id}`);
  // the drops land where the canopy hits the ground
  after(game, 0.85, () => scatterDrops(game, mapId, x + fd * 30, y - 2, stacks, p, { spread: 16, dir: fd > 0 ? 0 : Math.PI }));
  return true;
}

// ------------------------------------------------------------------------------------------------ interact

function removeTapper(game: Game, map: IMap, obj: WorldObject, td: TreeDef, p: IPlayer): void {
  const tapped = str(obj.state.tapped);
  const item = game.world.objectDef(tapped).item;
  const { x, y } = objectBase(obj);
  const stacks = [] as { id: string; qty: number }[];
  if (item) stacks.push({ id: item, qty: 1 });
  if (obj.state.tapReady && td.tap) stacks.push({ id: td.tap.item, qty: Math.max(1, num(obj.state.tapN, 1)) });
  map.patchObject(obj, { tapped: undefined, tapDays: undefined, tapReady: undefined, tapN: undefined, tapBy: undefined, hit: num(obj.state.hit) + 1, hd: 0 });
  scatterDrops(game, map.id, x, y - 6, stacks, p);
}

function giveFly(game: Game, p: IPlayer, mapId: string, item: string, qty: number, x: number, y: number, quality?: Quality): void {
  p.give(item, qty, { ...(quality ? { quality } : {}), source: 'tree' });
  try { game.fx?.itemFly(item, x, y, p.id, { mapId }); } catch { /* fx optional */ }
}

/** (authority) Interact on a tree: collect tap product, pick fruit, or shake. */
export function interactTree(game: Game, obj: WorldObject, td: TreeDef, ctx: UseCtx): boolean {
  if (obj.state.stump) return false;
  const map = ctx.map, p = ctx.player;
  const { x, y } = objectBase(obj);
  const today = game.clock.dayIndex;
  if (obj.state.tapReady && td.tap) {
    giveFly(game, p, map.id, td.tap.item, Math.max(1, num(obj.state.tapN, 1)), x, y - 12);
    map.patchObject(obj, { tapReady: undefined, tapN: undefined, tapDays: 0, pick: num(obj.state.pick) + 1 });
    sfx(game, 'machine.done', { x, y, mapId: map.id });
    return true;
  }
  const fruit = num(obj.state.fruit);
  if (fruit > 0 && td.fruit) {
    const q = fruitQuality(num(obj.state.age));
    giveFly(game, p, map.id, td.fruit.item, fruit, x, y - 28, q);
    map.patchObject(obj, { fruit: 0, pick: num(obj.state.pick) + 1 });
    game.events.emit('crop:harvested', { player: p.id, crop: td.id, item: td.fruit.item, qty: fruit, quality: q, mapId: map.id, tx: obj.tx, ty: obj.ty });
    giveXp(game, p, 'foraging', 3 * fruit, `tree.${td.id}`);
    return true;
  }
  const stage = stageOf(obj, td);
  if (stage < 2) return false;
  const first = num(obj.state.shaken, -1) !== today && stage >= matureStage(td);
  map.patchObject(obj, { shook: num(obj.state.shook) + 1, ...(first ? { shaken: today } : {}) });
  if (first) {
    const stacks = rollDrops(game, td.shake, game.rng, p);
    if (stacks.length) after(game, 0.3, () => scatterDrops(game, map.id, x, y + 2, stacks, p, { spread: 12 }));
    if (game.rng.chance(0.1)) critterFromTree(game, map, x, y);
  }
  return true;
}

/** (authority) Put a tapper item on a tree. Returns a refusal reason or null when placed. */
export function tapTree(game: Game, obj: WorldObject | undefined, tapperObj: string, p: IPlayer): string | null {
  if (!obj || !isTree(game, obj)) return 'Tappers go on mature trees.';
  const td = treeDefOf(game, obj);
  if (!td || !isMature(obj, td)) return 'This tree is too young to tap.';
  if (!td.tap) return `A ${td.name.toLowerCase()} has no sap worth tapping.`;
  if (obj.state.tapped) return 'This tree is already tapped.';
  game.world.map(obj.mapId).patchObject(obj, { tapped: tapperObj, tapBy: p.id, tapDays: 0, tapReady: undefined, hit: num(obj.state.hit) + 1, hd: 0 });
  p.consumeHeld(1);
  const { x, y } = objectBase(obj);
  sfx(game, 'res.tap', { x, y, mapId: obj.mapId });
  return null;
}

/** Days a tapper needs on this tree (TreeDef.tap.days x tapper props.speed x the tapper's `tapper.speed`, at least 1). */
export function tapDays(game: Game, td: TreeDef, tapper: string, by?: string | null): number {
  const speed = num(game.world.objectDef(tapper).props?.speed, 1) * skillMod(game, by, 'tapper.speed', 1);
  return Math.max(1, Math.round((td.tap?.days ?? 1) * speed));
}

/** Products a tapper may hold before it stops (Tapper perk: 3), from whoever set it. */
export function tapStore(game: Game, by?: string | null): number {
  return Math.max(1, Math.floor(skillMod(game, by, 'tapper.store', 1)));
}

// ------------------------------------------------------------------------------------------------ cosmetics

function treeStateFx(game: Game, obj: WorldObject, prev: Readonly<Record<string, Json>>): void {
  const td = treeDefOf(game, obj);
  if (!td) return;
  const { x, y } = objectBase(obj);
  const L = { local: true, mapId: obj.mapId };
  const S = { x, y, mapId: obj.mapId, local: true };
  const spriteId = td.sprite ?? `tree.${td.id}`;
  const fr = game.sprites?.has(spriteId) ? game.sprites.frame(spriteId, stageOf(obj, td)) : null;
  const canopy = Math.max(12, Math.round((fr?.h ?? 48) * 0.62));
  const key = objKey(obj.mapId, obj.uid);
  if (num(obj.state.fell) !== num(prev.fell)) {
    const fd = num(obj.state.fd, 1) >= 0 ? 1 : -1;
    const prevStage = Math.max(0, Math.min(matureStage(td), Math.floor(num(prev.stage, matureStage(td)))));
    const fruitN = num(prev.fruit);
    startFall(game, obj, td, prevStage, fruitN, fd as 1 | -1);
    emit(game, 'woodchips', x, y - 8, { ...L, count: 14, angle: fd > 0 ? Math.PI : 0, spread: 1.6, z: 6 });
    emit(game, 'leaves', x, y, { ...L, count: 14, z: canopy });
    sfx(game, td.kind === 'bamboo' ? 'res.crack' : 'tool.axe.final', S);
    try { if (game.world.current?.id === obj.mapId) game.fx?.hitstop(60); } catch { /* optional */ }
    shake(game, obj.mapId, 1.5, 0.12);
    return;
  }
  if (obj.state.snapped && !prev.snapped) {
    emit(game, 'leaves', x, y - 4, { ...L, count: 10, z: 8 });
    emit(game, 'woodchips', x, y - 4, { ...L, count: 6 });
    sfx(game, 'res.crack', { ...S, pitch: 1.3 });
    return;
  }
  if (num(obj.state.hit) !== num(prev.hit)) {
    const fd = num(obj.state.hd, 0);
    const stage = stageOf(obj, td);
    if (obj.state.stump || stage < 2) { pop(game, key, 0.8, 0.2); emit(game, 'woodchips', x, y - 6, { ...L, count: 6 }); sfx(game, 'tool.axe.soft', { ...S, pitch: 1.1 }); return; }
    const max = stageHp(td, stage);
    const frac = Math.max(0, Math.min(1, num(obj.state.hp, max) / max));
    startShake(game, obj, fd || 1, 0.075, 0.42);
    emit(game, 'woodchips', x + (fd ? -fd * 4 : 0), y - 9, { ...L, count: 7, angle: fd > 0 ? Math.PI : fd < 0 ? 0 : -Math.PI / 2, spread: 1.4, z: 4 });
    emit(game, 'leaves', x, y, { ...L, count: 5, z: canopy });
    sfx(game, `tool.axe.${1 + (num(obj.state.hit) % 3)}`, { ...S, pitch: 0.95 + (1 - frac) * 0.25, vary: 0.04 });
    if (frac < 0.34) sfx(game, 'tree.creak', { ...S, volume: 0.55 });
    try { if (game.world.current?.id === obj.mapId) game.fx?.hitstop(40); } catch { /* optional */ }
    shake(game, obj.mapId, 0.8, 0.08);
    return;
  }
  if (num(obj.state.shook) !== num(prev.shook)) {
    startShake(game, obj, 0, 0.05, 0.55);
    const petals = td.id === 'mistblossom' && game.clock.season === 'spring';
    emit(game, petals ? 'petals' : 'leaves', x, y, { ...L, count: 12, z: canopy, spread: Math.PI * 2 });
    sfx(game, 'tree.shake', S);
    return;
  }
  if (num(obj.state.pick) !== num(prev.pick)) {
    pop(game, key, 0.5, 0.2);
    emit(game, 'leaves', x, y, { ...L, count: 6, z: canopy });
    sfx(game, 'harvest.pop', S);
  }
}

export function treeBehavior(game: Game): ObjectBehavior {
  return {
    id: TREE_BEHAVIOR,
    onUse(obj, ctx) {
      const td = treeDefOf(game, obj);
      if (!td) return false;
      if (ctx.tool === 'axe') return chopTree(game, obj, td, ctx);
      if (ctx.tool === 'pickaxe' || ctx.tool === 'sickle') {
        const stage = stageOf(obj, td);
        if (stage < 2 && !obj.state.stump) return chopTree(game, obj, td, { ...ctx, item: ctx.item });
        refuse(game, ctx.map, obj, ctx.player, { tool: 'axe', name: td.name }, 'kind');
        return true;
      }
      if (ctx.tool === 'hoe' && !obj.state.stump && stageOf(obj, td) < 2) return chopTree(game, obj, td, ctx);
      return false;
    },
    onInteract(obj, ctx) {
      const td = treeDefOf(game, obj);
      return td ? interactTree(game, obj, td, ctx) : false;
    },
    solid(obj) {
      if (obj.state.stump) return true;
      const td = treeDefOf(game, obj);
      return !td || stageOf(obj, td) >= 2;
    },
    view(obj, def) { return treeView(game, obj, def); },
    prompt(obj) {
      const td = treeDefOf(game, obj);
      if (!td || obj.state.stump) return null;
      if (obj.state.tapReady) return 'Collect';
      if (num(obj.state.fruit) > 0) return 'Pick';
      return stageOf(obj, td) >= matureStage(td) ? 'Shake' : null;
    },
    onStateChange(obj, prev) { treeStateFx(game, obj, prev); },
  };
}

/** Frame of the tree's own sheet (stage, or bearing frames for fruit). */
export function treeFrame(game: Game, td: TreeDef, stage: number, fruit: number): number {
  const m = matureStage(td);
  if (stage >= m && fruit > 0) {
    const sprite = td.sprite ?? `tree.${td.id}`;
    const n = game.sprites?.frames(sprite).length ?? 0;
    if (n >= m + 4) return m + Math.min(3, fruit);
  }
  return stage;
}

export function treeView(game: Game, obj: WorldObject, _def: ObjectDef): ObjectView | null {
  const td = treeDefOf(game, obj);
  if (!td) return null;
  const s = game.fx?.popScale?.(objKey(obj.mapId, obj.uid));
  const scale = s && (s.sx !== 1 || s.sy !== 1) ? { scaleX: s.sx, scaleY: s.sy } : {};
  if (obj.state.stump) {
    const id = `tree.${td.id}.stump`;
    return { sprite: game.sprites?.has(id) ? id : 'obj.node.stump', frame: 0, ...scale };
  }
  if (treeHiddenNow(game, obj)) return { hidden: true };
  const stage = stageOf(obj, td);
  const v: ObjectView = { sprite: td.sprite ?? `tree.${td.id}`, frame: treeFrame(game, td, stage, num(obj.state.fruit)), ...scale };
  const tapped = str(obj.state.tapped);
  if (tapped) v.extras = [{ sprite: `obj.${tapped}`, frame: obj.state.tapReady ? 1 : 0, dx: 0, dy: 0 }];
  return v;
}

/** Local tree-shake state used by view()/draw (exported for fall.ts). */
export const shakeOf = (game: Game, obj: WorldObject) => local(game).shakes.get(objKey(obj.mapId, obj.uid));
