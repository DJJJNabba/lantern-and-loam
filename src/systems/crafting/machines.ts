/**
 * The `machine` and `compost` object behaviours: load (held item or a picker over the bag), timed work as a pure
 * function of the clock, collect, pick up. All state is JSON on the object (`map.patchObject`), so it replicates and
 * survives saves; the `ready` flag is set on the authority's 10-minute tick and drives the positional "done" chime.
 *
 * Object state keys (all optional; an empty state = idle):
 *   process   index into MachineDef.processes (-1 for producers)
 *   input     { id, qty, quality?, meta? }        what went in (returned when picked up mid-work)
 *   extras    [{ id, qty, quality? }]             extras consumed (returned with the input)
 *   startedAt / doneAt   absolute game minutes (dayIndex*1440 + minutes)
 *   output    { id, qty, quality?, meta? }        the product (elapsed-pick machines decide at collection)
 *   ready     true once doneAt passed (authority tick) -> chime + sparkle on every client
 *   stage     elapsed-pick machines: index of the process reached so far (-1 = none) -> chime per stage
 *   by        player id who loaded it
 */
import type { Game } from '@/core/game';
import type { IInventory, IPlayer } from '@/core/player';
import type { Ingredient } from '@/core/schema/common';
import type { MachineDef, ProcessDef } from '@/core/schema/farm';
import type { ObjectDef } from '@/core/schema/world';
import { TILE, type ItemStack, type Json, type PlayerId, type Quality } from '@/core/types';
import type { IMap, ObjectBehavior, ObjectView, UseCtx, WorldObject } from '@/core/world';
import { canMerge } from '@/kernel/inventory';
import { machineSfx } from '@/systems/soundscape/families';
import {
  absMinutes, acceptsItem, elapsedPick, formatLeft, ingredientLabel, itemName, machineVerb, nextStage, outputFor,
  selectProcess, stackPrice, type OutputStack,
} from './logic';

export interface Producer {
  item: string; minutes: number; radius?: number; flavorFromTag?: string; fallback?: string;
  seasons?: string[]; special?: Record<string, string>;
}

export interface StoredStack { id: string; qty: number; quality?: Quality; meta?: Record<string, Json> }
export interface MachineState {
  process?: number; input?: StoredStack; extras?: StoredStack[]; startedAt?: number; doneAt?: number;
  output?: StoredStack; ready?: boolean; stage?: number; by?: PlayerId;
}

export const now = (game: Game): number => absMinutes(game.clock.dayIndex, game.clock.minutes);
const st = (o: WorldObject): MachineState => o.state as unknown as MachineState;
const items = (game: Game) => game.content.items;
const CLEAR: Record<string, undefined> = { process: undefined, input: undefined, extras: undefined, startedAt: undefined, doneAt: undefined, output: undefined, ready: undefined, stage: undefined, by: undefined };

/** MachineDef of a placed object: content.machines (behaviour 'machine') or synthesised from compost props. */
export function machineDefOf(game: Game, obj: WorldObject | string): MachineDef | null {
  const type = typeof obj === 'string' ? obj : obj.type;
  const od = game.world?.objectDef(type);
  const md = game.content.machines.find(type);
  if (md) return md;
  if (od?.behavior === 'compost') {
    const p = od.props ?? {};
    const tag = typeof p.inputTag === 'string' ? p.inputTag : 'crop';
    return {
      id: type, name: od.name ?? 'Compost Bin',
      processes: [{
        input: { tag, qty: typeof p.inputQty === 'number' ? p.inputQty : 5 },
        output: { id: typeof p.output === 'string' ? p.output : 'loam_fertilizer', qty: typeof p.outputQty === 'number' ? p.outputQty : 2 },
        minutes: typeof p.minutes === 'number' ? p.minutes : 4320,
      }],
    };
  }
  if (od?.props?.producer) return { id: type, name: od.name ?? type, processes: [] };
  return null;
}

const producerOf = (od: ObjectDef): Producer | null => (od.props?.producer && typeof od.props.producer === 'object' ? od.props.producer as unknown as Producer : null);
const isElapsed = (od: ObjectDef): boolean => od.props?.pick === 'elapsed';

/** Machine anchor point (bottom-centre of the footprint) in world px. */
export function anchorOf(game: Game, o: WorldObject): { x: number; y: number } {
  const [w, h] = game.world.objectDef(o.type).size ?? [1, 1];
  return { x: (o.tx + w / 2) * TILE, y: (o.ty + h) * TILE - 2 };
}

/** Phase of a machine right now (pure function of state + clock): idle / working / done. */
export function phaseOf(game: Game, o: WorldObject): 'idle' | 'working' | 'done' {
  const s = st(o);
  if (s.startedAt === undefined || s.doneAt === undefined) return 'idle';
  return now(game) >= s.doneAt ? 'done' : 'working';
}

// ------------------------------------------------------------------------------------------------ inventory helpers

/** Total qty of the exact stack kind (id + quality + meta) in an inventory. */
function countLike(inv: IInventory, like: ItemStack): number {
  let n = 0;
  for (const s of inv.slots) if (s && canMerge(s, like)) n += s.qty;
  return n;
}
/** Remove qty of the exact stack kind, preferring `first` slot. */
function removeLike(inv: IInventory, like: ItemStack, qty: number, first?: number): void {
  let left = qty;
  const order = inv.slots.map((_, i) => i);
  if (first !== undefined) { order.splice(order.indexOf(first), 1); order.unshift(first); }
  for (const i of order) {
    if (left <= 0) break;
    const s = inv.get(i);
    if (!s || !canMerge(s, like)) continue;
    const q = Math.min(left, s.qty);
    inv.set(i, s.qty - q > 0 ? { ...s, qty: s.qty - q } : null);
    left -= q;
  }
}
const selectorOf = (ing: Ingredient): string => (ing.id ? ing.id : `tag:${ing.tag}`);
/** Remove an ingredient (lowest quality first), returning what was removed. */
function removeIngredient(game: Game, inv: IInventory, ing: Ingredient): StoredStack[] {
  const got: StoredStack[] = [];
  let left = ing.qty;
  const idx = inv.slots.map((s, i) => ({ s, i })).filter((x) => x.s && (ing.id ? x.s.id === ing.id : !!items(game).find(x.s.id)?.tags?.includes(ing.tag!)))
    .sort((a, b) => (a.s!.quality ?? 0) - (b.s!.quality ?? 0));
  for (const { s, i } of idx) {
    if (left <= 0) break;
    const q = Math.min(left, s!.qty);
    inv.set(i, s!.qty - q > 0 ? { ...s!, qty: s!.qty - q } : null);
    got.push({ id: s!.id, qty: q, ...(s!.quality ? { quality: s!.quality } : {}) });
    left -= q;
  }
  return got;
}

/** Skills modifier hook, `neutral` without the skills system. */
export function skillMod(game: Game, player: IPlayer | string | null | undefined, key: string, neutral: number): number {
  if (!player || !game.systems.has('skills')) return neutral;
  try { const v = game.systems.get('skills').modifier(player, key); return Number.isFinite(v) ? v : neutral; } catch { return neutral; }
}

/** ARCHITECTURE §12: may this player remove the object (map-built machines are fixtures)? */
export function canRemove(map: IMap, o: WorldObject, player: IPlayer): boolean {
  const m = map as IMap & { canPlayerRemove?(o: WorldObject, p?: IPlayer | null): boolean };
  try { return typeof m.canPlayerRemove === 'function' ? m.canPlayerRemove(o, player) : !(o.state.fixed || o.state.protected); } catch { return true; }
}

// ------------------------------------------------------------------------------------------------ core operations

export interface OpResult { ok: boolean; msg?: string }

/** What the player can put into the machine from the bag: one entry per distinct stack kind that selects a process. */
export function loadOptions(game: Game, o: WorldObject, inv: IInventory, player?: IPlayer): { slot: number; stack: ItemStack; process: number }[] {
  const def = machineDefOf(game, o);
  if (!def || !def.processes.length) return [];
  const od = game.world.objectDef(o.type);
  const seen: ItemStack[] = [];
  const out: { slot: number; stack: ItemStack; process: number }[] = [];
  inv.slots.forEach((s, slot) => {
    if (!s || seen.some((x) => canMerge(x, s))) return;
    if (!acceptsItem(def, items(game), s.id)) return;
    seen.push(s);
    const r = trySelect(game, def, od, inv, s, player);
    if (r.ok) out.push({ slot, stack: { ...s, qty: countLike(inv, s) }, process: r.index });
  });
  return out;
}

function trySelect(game: Game, def: MachineDef, od: ObjectDef, inv: IInventory, stack: ItemStack, player?: IPlayer) {
  const offer = { id: stack.id, quality: stack.quality, meta: stack.meta, qty: countLike(inv, stack) };
  return selectProcess(def, offer, items(game), {
    pick: isElapsed(od) ? 'elapsed' : undefined,
    has: (ing) => inv.count(selectorOf(ing)) >= ing.qty,
    when: (p: ProcessDef) => game.conditions.test(p.when, player),
  });
}

/** (authority) Load the machine from `slot` of the player's inventory. */
export function loadMachine(game: Game, map: IMap, o: WorldObject, player: IPlayer, slot: number): OpResult {
  const def = machineDefOf(game, o);
  const od = game.world.objectDef(o.type);
  if (!def) return { ok: false };
  if (producerOf(od)) return { ok: false, msg: `${def.name} needs no tending.` };
  if (phaseOf(game, o) !== 'idle') return { ok: false, msg: `The ${def.name} is busy.` };
  const inv = player.inventory;
  const stack = inv.get(slot);
  if (!stack) return { ok: false };
  const r = trySelect(game, def, od, inv, stack, player);
  const nm = itemName(items(game), stack);
  if (!r.ok) {
    switch (r.reason) {
      case 'qty': return { ok: false, msg: `The ${def.name} needs ${ingredientLabel(items(game), r.need!)}.` };
      case 'extra': return { ok: false, msg: `You also need ${ingredientLabel(items(game), r.need!)}.` };
      case 'fuel': return { ok: false, msg: `The ${def.name} needs ${ingredientLabel(items(game), r.need!)} to burn.` };
      case 'when': return { ok: false, msg: `That won't work in the ${def.name} right now.` };
      default: return { ok: false, msg: `The ${def.name} won't take ${nm}.` };
    }
  }
  const p = r.process;
  const like: ItemStack = { id: stack.id, qty: 1, ...(stack.quality ? { quality: stack.quality } : {}), ...(stack.meta ? { meta: stack.meta } : {}) };
  removeLike(inv, like, p.input.qty, slot);
  const extras: StoredStack[] = [];
  for (const e of p.extra ?? []) extras.push(...removeIngredient(game, inv, e));
  // Skills hooks: Smelter (furnace ×0.5, every Nth bar free of coal), Teacraft 2 (withering ×0.9).
  const smelter = (od.tags ?? []).includes('smelter') || def.id === 'machine.furnace';
  const smelts = smelter ? (typeof o.state.smelts === 'number' ? o.state.smelts : 0) + 1 : 0;
  const every = smelter ? Math.floor(skillMod(game, player, 'furnace.coal_free_every', 0)) : 0;
  if (def.fuel && !(every > 0 && smelts % every === 0)) removeIngredient(game, inv, def.fuel);
  let minutes = p.minutes;
  if (smelter) minutes *= skillMod(game, player, 'furnace.speed', 1);
  if (def.id === 'machine.withering_rack' || o.type.endsWith('withering_rack')) minutes *= skillMod(game, player, 'wither.speed', 1);
  minutes = Math.max(10, Math.round(minutes));
  const t = now(game);
  const input: StoredStack = { ...like, qty: p.input.qty };
  const state: MachineState = { process: r.index, input, startedAt: t, doneAt: t + minutes, by: player.id };
  if (smelter) (state as unknown as Record<string, Json>).smelts = smelts;
  if (extras.length) state.extras = extras;
  if (isElapsed(od)) state.stage = -1;
  else state.output = outputFor(p, input);
  map.patchObject(o, state as unknown as Record<string, Json>);
  const a = anchorOf(game, o);
  game.audio?.sfx(machineSfx(o.type, 'start'), { x: a.x, y: a.y, mapId: map.id, vary: 0.08 });
  game.fx?.emit('dust', a.x, a.y, { mapId: map.id, count: 3 });
  return { ok: true };
}

/** Output an elapsed-pick machine would give right now (null = return the input). */
function elapsedOutput(game: Game, def: MachineDef, s: MachineState): OutputStack | null {
  if (!s.input || s.startedAt === undefined) return null;
  const i = elapsedPick(def, s.input.id, items(game), now(game) - s.startedAt);
  return i < 0 ? null : outputFor(def.processes[i], s.input);
}

/** (authority) Collect a finished (or, for elapsed-pick machines, any in-progress) machine. */
export function collectMachine(game: Game, map: IMap, o: WorldObject, player: IPlayer, opts: { early?: boolean } = {}): OpResult {
  const def = machineDefOf(game, o);
  const od = game.world.objectDef(o.type);
  const s = st(o);
  if (!def || s.startedAt === undefined) return { ok: false };
  const phase = phaseOf(game, o);
  const elapsed = isElapsed(od);
  if (phase !== 'done' && !(elapsed && opts.early)) return { ok: false };
  let out: OutputStack | null = s.output ?? null;
  if (elapsed) out = elapsedOutput(game, def, s);
  const prod = producerOf(od);
  if (prod && !out) out = producerOutput(game, map, o, prod);
  const a = anchorOf(game, o);
  if (!out) {
    // Taken out before the first stage: the input comes back untouched.
    if (s.input) player.give(s.input.id, s.input.qty, { quality: s.input.quality, meta: s.input.meta, source: 'machine' });
    map.patchObject(o, CLEAR);
    player.notify(`Not oxidised yet - the ${itemName(items(game), s.input ?? { id: '?' })} comes back as it went in.`);
    return { ok: true };
  }
  // Teacraft 9: a finished tea has a `tea.quality_bump` chance to rise one quality tier.
  const outDef = items(game).find(out.id);
  if (outDef?.category === 'tea' && !outDef.tags?.includes('tea_leaf') && outDef.quality !== false && (out.quality ?? 0) < 3) {
    const bump = skillMod(game, player, 'tea.quality_bump', 0);
    if (bump > 0 && game.rng.next() < bump) out = { ...out, quality: Math.min(3, (out.quality ?? 0) + 1) as Quality };
  }
  player.give(out.id, out.qty, { quality: out.quality, meta: out.meta, source: 'machine' });
  map.patchObject(o, CLEAR);
  game.fx?.itemFly(out.id, a.x, a.y - 14, player.id, { mapId: map.id });
  if (out.quality) game.fx?.emit('sparkle', a.x, a.y - 10, { mapId: map.id });
  game.fx?.pop?.(`obj:${map.id}:${o.uid}`, 0.8);
  game.audio?.sfx('harvest.pop', { x: a.x, y: a.y, mapId: map.id, vary: 0.06 });
  const name = itemName(items(game), out);
  const recipe = o.type;
  game.events.emit('item:crafted', { player: player.id, item: out.id, qty: out.qty, recipe, kind: 'machine' });
  const tea = (od.tags ?? []).includes('tea_machine');
  const xp = Math.max(1, Math.round(stackPrice(items(game), out) * out.qty / (tea ? 25 : 40)));
  game.events.emit('skill:xp', { player: player.id, skill: tea ? 'teacraft' : 'farming', amount: Math.min(xp, 40), source: 'machine' });
  player.notify(`${name}${out.qty > 1 ? ` ×${out.qty}` : ''}`, { kind: 'item', icon: `item.${out.id}` });
  if (prod) startProducer(game, map, map.object(o.uid) ?? o, prod);
  return { ok: true };
}

/** (authority) Removal of a machine: give back the input (mid-work) or the product (done) to `by`, else drop it. */
export function refundOnRemove(game: Game, o: WorldObject, by?: IPlayer): void {
  const s = st(o);
  if (s.startedAt === undefined) return;
  const def = machineDefOf(game, o);
  const od = game.world.objectDef(o.type);
  const back: StoredStack[] = [];
  if (phaseOf(game, o) === 'done' || (isElapsed(od) && def && elapsedOutput(game, def, s))) {
    const out = isElapsed(od) && def ? elapsedOutput(game, def, s) : s.output ?? null;
    if (out) back.push(out);
  } else {
    if (s.input) back.push(s.input);
    back.push(...(s.extras ?? []));
  }
  const a = anchorOf(game, o);
  for (const b of back) {
    if (by) by.give(b.id, b.qty, { quality: b.quality, meta: b.meta, source: 'machine' });
    else if (game.systems.has('players')) game.systems.get('players').spawnDrop(o.mapId, a.x, a.y, b as ItemStack);
  }
}

// ------------------------------------------------------------------------------------------------ producers (bee hive)

function inSeason(game: Game, prod: Producer): boolean {
  return !prod.seasons?.length || prod.seasons.includes(game.clock.season);
}

/** (authority) Start a producer cycle if in season (no input). */
export function startProducer(game: Game, map: IMap, o: WorldObject, prod: Producer): void {
  if (!inSeason(game, prod)) return;
  const t = now(game);
  map.patchObject(o, { ...CLEAR, process: -1, startedAt: t, doneAt: t + Math.max(10, prod.minutes) });
}

interface Grown { crop: string; produce?: string; tx: number; ty: number }

/** Fully-grown crops / trees near a tile, from any of the representations a farming system may use. */
export function grownPlantsNear(game: Game, map: IMap, cx: number, cy: number, radius: number): Grown[] {
  const out: Grown[] = [];
  const crops = game.content.crops;
  const consider = (crop: string | undefined, tx: number, ty: number, v: Record<string, Json> | undefined) => {
    if (!crop || Math.hypot(tx - cx, ty - cy) > radius) return;
    const cd = crops.find(crop);
    const stage = typeof v?.stage === 'number' ? v.stage : undefined;
    const days = typeof v?.days === 'number' ? v.days : undefined;
    let ripe = v?.ripe === true || v?.grown === true || v?.mature === true
      || (!!cd && stage !== undefined && stage >= cd.stages.length)
      || (!!cd && days !== undefined && days >= cd.stages.reduce((a, b) => a + b, 0) && v?.dead !== true);
    // The farming system knows best (picked regrowers, dormant bushes ...).
    if (game.systems.has('farming')) {
      try {
        const info = (game.systems.get('farming') as unknown as { cropAt?(m: string, x: number, y: number): { ripe: boolean } | null }).cropAt?.(map.id, tx, ty);
        if (info) ripe = info.ripe;
      } catch { /* fall back to the state heuristics */ }
    }
    if (!ripe && cd) return;
    out.push({ crop, produce: cd?.produce, tx, ty });
  };
  const area = { x: cx - radius, y: cy - radius, w: radius * 2 + 1, h: radius * 2 + 1 };
  for (const ob of map.objectsIn(area)) {
    const od = game.world.objectDef(ob.type);
    const s = ob.state as Record<string, Json>;
    if (od.behavior === 'crop' || ob.type.startsWith('crop.')) consider(typeof s.crop === 'string' ? s.crop : ob.type.replace(/^crop\./, ''), ob.tx, ob.ty, s);
    else if (od.behavior === 'tree' || ob.type.startsWith('tree.')) {
      const id = typeof s.tree === 'string' ? s.tree : ob.type.replace(/^tree\./, '');
      if (Math.hypot(ob.tx - cx, ob.ty - cy) <= radius) out.push({ crop: id, tx: ob.tx, ty: ob.ty });
    }
  }
  for (const layer of ['crop', 'soil']) {
    try {
      for (const t of map.tiles<Record<string, Json>>(layer)) {
        const v = t.value;
        if (!v || typeof v !== 'object') continue;
        const inner = (typeof v.crop === 'object' && v.crop !== null ? v.crop : v) as Record<string, Json>;
        const id = typeof v.crop === 'string' ? v.crop : typeof inner.id === 'string' ? inner.id : undefined;
        consider(id, t.tx, t.ty, inner);
      }
    } catch { /* layer unsupported */ }
  }
  return out.sort((a, b) => Math.hypot(a.tx - cx, a.ty - cy) - Math.hypot(b.tx - cx, b.ty - cy));
}

/** Honey: nearest grown flower → `{item, meta.of}`; else a `special` crop/tree within range; else the fallback. */
export function producerOutput(game: Game, map: IMap, o: WorldObject, prod: Producer): OutputStack {
  const near = grownPlantsNear(game, map, o.tx, o.ty, prod.radius ?? 5);
  const tag = prod.flavorFromTag;
  if (tag) {
    for (const g of near) {
      const pid = g.produce ?? g.crop;
      if (items(game).find(pid)?.tags?.includes(tag) || game.content.crops.find(g.crop)?.tags?.includes(tag)) return { id: prod.item, qty: 1, meta: { of: pid } };
    }
  }
  for (const g of near) { const sp = prod.special?.[g.crop]; if (sp) return { id: sp, qty: 1 }; }
  return { id: prod.fallback ?? prod.item, qty: 1 };
}

// ------------------------------------------------------------------------------------------------ authority tick

/** (authority) Mark finished machines ready / advance elapsed-pick stages / start idle producers. */
export function tickMachine(game: Game, o: WorldObject): void {
  const map = game.world.map(o.mapId);
  const od = game.world.objectDef(o.type);
  const s = st(o);
  const prod = producerOf(od);
  if (prod && s.startedAt === undefined) { startProducer(game, map, o, prod); return; }
  if (s.startedAt === undefined || s.doneAt === undefined) return;
  const t = now(game);
  if (isElapsed(od) && s.input) {
    const def = machineDefOf(game, o);
    const stage = def ? elapsedPick(def, s.input.id, items(game), t - s.startedAt) : -1;
    if (stage !== (s.stage ?? -1)) map.patchObject(o, { stage, ...(t >= s.doneAt ? { ready: true } : {}) });
    else if (t >= s.doneAt && !s.ready) map.patchObject(o, { ready: true });
    return;
  }
  if (t >= s.doneAt && !s.ready) {
    const patch: Record<string, Json> = { ready: true };
    if (prod && !s.output) patch.output = producerOutput(game, map, o, prod) as unknown as Json;
    map.patchObject(o, patch);
  }
}

// ------------------------------------------------------------------------------------------------ behaviour

export interface MachineHooks {
  /** Ask a (possibly remote) player to choose among bag stacks. */
  openPicker(player: IPlayer, map: string, uid: number, options: { slot: number; stack: ItemStack }[]): void;
}

const PICKUP_TOOLS = new Set(['axe', 'pickaxe']);

export function makeMachineBehavior(id: 'machine' | 'compost', hooks: MachineHooks): ObjectBehavior {
  const interact = (o: WorldObject, ctx: UseCtx, viaUse: boolean): boolean => {
    const { game, player, map } = ctx;
    const od = game.world.objectDef(o.type);
    const def = machineDefOf(game, o);
    if (!def) return false;
    const phase = phaseOf(game, o);
    // Tools: pick the machine up (input / product comes back via onRemove).
    if (viaUse && ctx.tool && PICKUP_TOOLS.has(ctx.tool)) {
      const item = od.item;
      if (!item) return false;
      if (player.inventory.room({ id: item, qty: 1 }) < 1) { player.notify('Your bag is full.', { kind: 'bad' }); return true; }
      if (!canRemove(map, o, player)) { player.notify('That is fixed in place.', { kind: 'bad' }); return true; }
      const a = anchorOf(game, o);
      map.removeObject(o, player);
      player.give(item, 1, { source: 'pickup' });
      game.audio?.sfx('item.pickup', { x: a.x, y: a.y, mapId: map.id });
      return true;
    }
    if (viaUse && ctx.tool) return false;
    if (phase === 'done' || (isElapsed(od) && phase === 'working')) {
      collectMachine(game, map, o, player, { early: true });
      // Reload straight away with the held item if it fits (collect-and-refill).
      const fresh = map.object(o.uid);
      if (fresh && ctx.stack && !producerOf(od) && acceptsItem(def, game.content.items, ctx.stack.id)) loadMachine(game, map, fresh, player, player.hotbar);
      return true;
    }
    if (phase === 'working') {
      const s = st(o);
      player.notify(`${machineVerb(o.type)}... ${formatLeft((s.doneAt ?? 0) - now(game))}`);
      return true;
    }
    if (producerOf(od)) {
      player.notify(inSeason(game, producerOf(od)!) ? 'The bees are settling in.' : 'The bees are resting until spring.');
      return true;
    }
    // Idle: the held item first.
    if (ctx.stack && acceptsItem(def, game.content.items, ctx.stack.id)) {
      const r = loadMachine(game, map, o, player, player.hotbar);
      if (!r.ok && r.msg) player.notify(r.msg, { kind: 'bad' });
      return true;
    }
    if (viaUse) {
      if (ctx.stack) { player.notify(`The ${def.name} won't take ${itemName(game.content.items, ctx.stack)}.`); return true; }
      return false;
    }
    // Interact with something else in hand / empty hands: offer what the bag holds.
    const opts = loadOptions(game, o, player.inventory, player);
    if (opts.length === 1) { loadMachine(game, map, o, player, opts[0].slot); return true; }
    if (opts.length > 1) { hooks.openPicker(player, map.id, o.uid, opts); return true; }
    if (ctx.stack) { player.notify(`The ${def.name} won't take ${itemName(game.content.items, ctx.stack)}.`); return true; }
    return false; // empty hands + nothing to load: let the player pick it up by hand
  };

  return {
    id,
    ticks: true,
    onPlace(o, game) {
      const prod = producerOf(game.world.objectDef(o.type));
      if (prod) startProducer(game, game.world.map(o.mapId), o, prod);
    },
    onTick(o, game) { tickMachine(game, o); },
    onInteract: (o, ctx) => interact(o, ctx, false),
    onUse: (o, ctx) => interact(o, ctx, true),
    onRemove(o, game, by) { refundOnRemove(game, o, by); },
    view(o, def, game): ObjectView {
      const phase = phaseOf(game, o);
      const s = st(o);
      const pop = game.fx?.popScale?.(`obj:${o.mapId}:${o.uid}`);
      const v: ObjectView = { anim: phase };
      if (pop && (pop.sx !== 1 || pop.sy !== 1)) { v.scaleX = pop.sx; v.scaleY = pop.sy; }
      // Product bubble: done machines show their item; an oxidation basket shows the stage you'd collect now.
      let show: string | null = null;
      if (phase === 'done' && s.output) show = s.output.id;
      if (isElapsed(def) && s.input && phase !== 'idle') {
        const md = machineDefOf(game, o);
        const out = md ? elapsedOutput(game, md, s) : null;
        show = out ? out.id : s.input.id;
        if (phase === 'working') v.anim = 'working';
      }
      if (show) {
        // Icon floats just above the machine's top edge, centred (sprite anchors are honoured via ax/ay).
        const fr = game.sprites?.frame?.(def.sprite ?? `obj.${o.type}`, 0);
        const h = fr?.h ?? 20;
        const icon = game.content.items.find(show)?.sprite ?? `item.${show}`;
        const ic = game.sprites?.frame?.(icon, 0);
        const iw = ic?.w ?? 16, ih = ic?.h ?? 16;
        v.extras = [{ sprite: icon, dx: -Math.floor(iw / 2) + (ic?.ax ?? 0), dy: -h - ih + 6 + (ic?.ay ?? 0), layer: 'overhead', bob: true }];
      }
      return v;
    },
    prompt(o, def, game, player) {
      const md = machineDefOf(game, o);
      if (!md) return null;
      const s = st(o);
      const phase = phaseOf(game, o);
      const its = game.content.items;
      if (isElapsed(def) && s.input && s.startedAt !== undefined && phase !== 'idle') {
        const el = now(game) - s.startedAt;
        const out = elapsedOutput(game, md, s);
        const nx = nextStage(md, s.input.id, its, el);
        const stageName = out ? itemName(its, out) : 'Not oxidised';
        if (!nx) return `Collect ${stageName}`;
        return `${stageName} - ${formatLeft(nx.at - el).replace(' left', '')} to ${itemName(its, { id: md.processes[nx.index].output.id })}`;
      }
      if (phase === 'done') {
        const out = s.output ?? null;
        return out ? `Collect ${itemName(its, out)}` : 'Collect';
      }
      if (phase === 'working') return `${machineVerb(o.type)}... ${formatLeft((s.doneAt ?? 0) - now(game))}`;
      if (producerOf(def)) return inSeason(game, producerOf(def)!) ? 'Bees settling in' : 'Resting for winter';
      const held = player.held;
      if (held && acceptsItem(md, its, held.id)) return `Add ${itemName(its, held)}`;
      return def.prompt ?? 'Use';
    },
    onStateChange(o, prev, game) {
      const s = st(o);
      const p = prev as unknown as MachineState;
      const a = anchorOf(game, o);
      const becameReady = s.ready && !p.ready;
      const newStage = s.stage !== undefined && p.stage !== undefined && (s.stage ?? -1) > (p.stage ?? -1);
      if (becameReady || newStage) {
        game.audio?.sfx(machineSfx(o.type, 'done'), { x: a.x, y: a.y, mapId: o.mapId, local: true, pitch: newStage && !becameReady ? 1.12 : 1, volume: 0.7 });
        game.fx?.emit('sparkle', a.x, a.y - 12, { mapId: o.mapId, local: true, count: 4 });
      }
      if (s.startedAt !== undefined && p.startedAt === undefined) game.fx?.pop?.(`obj:${o.mapId}:${o.uid}`, 0.5);
    },
  };
}
