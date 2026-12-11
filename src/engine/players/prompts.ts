/**
 * The PROMPT system: one source of truth for "what happens if I press interact / use here".
 * Every frame the controller asks `compute()` for the local player's aim tile. Interaction sources, best first:
 *   entity kinds (`EntityKind.prompt`, priority 30) > registered sources (`registerPrompt`, default 25)
 *   > object behaviours (`ObjectBehavior.prompt`, else `ObjectDef.prompt`, else 'Check' / 'Pick up', 20) > doors (15).
 * The best interaction is shown with `game.ui.prompt` (the UI picks the key / pad / tap glyph) and exposed as
 * `players.currentPrompt`; the touch Interact button labels itself with it. `useVerb` is what the held item would do
 * on the tile ('Water', 'Plant' ...) plus whether it can act there at all (`ok`, drives the marker + Use button).
 */
import type { Game } from '@/core/game';
import type { ItemDef, ToolKind } from '@/core/schema/item';
import type { ObjectDef } from '@/core/schema/world';
import { TILE, type ItemStack, type TilePos, type Unsub } from '@/core/types';
import type { Entity, IMap, WorldObject } from '@/core/world';
import type { Player } from './player';
import type { PlayersService } from './service';

export interface PromptQuery {
  game: Game;
  player: Player;
  map: IMap;
  tx: number;
  ty: number;
  /** The interactable entity on / near the tile, if any. */
  entity: Entity | null;
  /** The object the tile reaches (wall pieces from the floor below), if any. */
  object: WorldObject | null;
  def: ObjectDef | null;
  held: ItemStack | null;
  item: ItemDef | null;
  tool: ToolKind | null;
}

export interface Prompt {
  /** Verb shown to the player: 'Talk', 'Open', 'Harvest'. */
  text: string;
  /** Which button does it: 'interact' (default) or 'use'. */
  action: 'interact' | 'use';
  priority: number;
  /** World anchor of the bubble (px). */
  x: number;
  y: number;
  tx: number;
  ty: number;
  source: 'entity' | 'object' | 'door' | 'registry';
  entity?: number;
  object?: number;
}

export type PromptResult = string | (Partial<Prompt> & { text: string }) | null | undefined;
export type PromptSource = (q: PromptQuery) => PromptResult;
/** Return true/false to decide whether the held item can act on the tile; null/undefined = no opinion. */
export type UseCheck = (q: PromptQuery) => boolean | null | undefined;

export interface UseVerb { text: string; ok: boolean }

const TOOL_VERBS: Record<string, string> = {
  hoe: 'Till', watering_can: 'Water', axe: 'Chop', pickaxe: 'Break', sickle: 'Cut', fishing_rod: 'Cast', weapon: 'Swing',
};

export class PromptRegistry {
  private readonly sources: { fn: PromptSource; priority: number }[] = [];
  private readonly checks: UseCheck[] = [];
  /** Best interaction for the local player this frame (null = nothing to interact with). */
  current: Prompt | null = null;
  /** What the held item would do on the aim tile this frame. */
  use: UseVerb | null = null;
  private shownText: string | null = null;
  private shownX = NaN;
  private shownY = NaN;

  constructor(private readonly svc: PlayersService) {}

  /** Add a prompt source (shop counter zones, quest deliveries, soil info ...). Higher priority wins. */
  register(fn: PromptSource, priority = 25): Unsub {
    const rec = { fn, priority };
    this.sources.push(rec);
    this.sources.sort((a, b) => b.priority - a.priority);
    return () => { const i = this.sources.indexOf(rec); if (i >= 0) this.sources.splice(i, 1); };
  }

  /** Add a can-the-held-item-act-here check (first definite answer wins, before the built-in heuristics). */
  registerUseCheck(fn: UseCheck): Unsub {
    this.checks.push(fn);
    return () => { const i = this.checks.indexOf(fn); if (i >= 0) this.checks.splice(i, 1); };
  }

  /**
   * Does a registered use-check claim the held item on this tile (a machine that loads it, a villager who takes it)?
   * First definite answer wins, like `useVerb`. The controller skips the "Eat?" question when this is true.
   */
  claims(q: PromptQuery): boolean {
    if (!q.held) return false;
    for (const c of this.checks) {
      let r: boolean | null | undefined;
      try { r = c(q); } catch { r = null; }
      if (r === true || r === false) return r;
    }
    return false;
  }

  /** Build the query for a tile (also used by touch taps to decide interact vs use). */
  query(player: Player, map: IMap, t: TilePos): PromptQuery {
    const game = this.svc.game;
    const held = player.held;
    const item = held ? game.content?.items?.find(held.id) ?? null : null;
    const tool = item?.tool?.kind ?? (item?.weapon ? 'weapon' : null);
    let object: WorldObject | null = null;
    let def: ObjectDef | null = null;
    try {
      const m = map as IMap & { targetObjectAt?(tx: number, ty: number): WorldObject | undefined };
      object = (m.targetObjectAt ? m.targetObjectAt(t.tx, t.ty) : m.objectAt(t.tx, t.ty)) ?? null;
      def = object ? game.world.objectDef(object.type) : null;
    } catch { object = null; def = null; }
    return { game, player, map, tx: t.tx, ty: t.ty, entity: this.entityAt(player, map, t), object, def, held, item, tool };
  }

  /** The best interaction on a tile, or null. */
  interaction(q: PromptQuery): Prompt | null {
    const game = q.game;
    let best: Prompt | null = null;
    const offer = (p: Prompt): void => { if (!best || p.priority > best.priority) best = p; };
    // entity
    if (q.entity) {
      const k = game.world.entityKinds.get(q.entity.kind);
      let text: string | null = null;
      try { text = k?.prompt ? k.prompt(q.entity, game, q.player) : k?.onInteract ? 'Talk' : null; } catch { text = null; }
      if (text) offer({ text, action: 'interact', priority: 30, x: q.entity.x, y: q.entity.y - 30, tx: q.tx, ty: q.ty, source: 'entity', entity: q.entity.id });
    }
    // registry
    for (const s of this.sources) {
      if (best && s.priority <= (best as Prompt).priority) break;
      let r: PromptResult;
      try { r = s.fn(q); } catch (e) { this.svc.log('prompt source failed', e); r = null; }
      if (!r) continue;
      const o = typeof r === 'string' ? { text: r } : r;
      if (!o.text) continue;
      const a = this.anchor(q);
      offer({ action: 'interact', x: a.x, y: a.y, tx: q.tx, ty: q.ty, source: 'registry', ...o, priority: o.priority ?? s.priority });
      break;
    }
    // object
    if (q.object && q.def && (!best || (best as Prompt).priority < 20)) {
      const text = this.objectVerb(q);
      if (text) { const a = this.anchor(q); offer({ text, action: 'interact', priority: 20, x: a.x, y: a.y, tx: q.tx, ty: q.ty, source: 'object', object: q.object.uid }); }
    }
    // door warps
    if (!best && q.map.warps.some((w) => w.kind === 'door' && inArea(w.area, q.tx, q.ty))) {
      offer({ text: 'Enter', action: 'interact', priority: 15, x: q.tx * TILE + TILE / 2, y: q.ty * TILE - 2, tx: q.tx, ty: q.ty, source: 'door' });
    }
    return best;
  }

  /** What the held item does on the tile and whether it can act there. null = empty hands. */
  useVerb(q: PromptQuery): UseVerb | null {
    const item = q.item;
    if (!q.held || !item) return null;
    let text = q.tool ? TOOL_VERBS[q.tool] ?? 'Use' : item.plants ? 'Plant' : item.places ? 'Place' : item.edible ? (item.edible.drink ? 'Drink' : 'Eat') : 'Use';
    if (q.tool === 'watering_can' && safe(() => q.map.isWater(q.tx, q.ty))) text = 'Fill';
    for (const c of this.checks) {
      let r: boolean | null | undefined;
      try { r = c(q); } catch { r = null; }
      if (r === true || r === false) return { text, ok: r };
    }
    return { text, ok: canActHeuristic(q) };
  }

  /** Recompute + publish for the local player (controller, every frame). */
  update(player: Player, map: IMap, t: TilePos | null, show: boolean): void {
    if (!t) { this.current = null; this.use = null; this.publish(null); return; }
    const q = this.query(player, map, t);
    this.current = this.interaction(q);
    this.use = this.useVerb(q);
    this.publish(show ? this.current : null);
  }

  /**
   * Push the bubble to the UI every frame (cheap: it only stores text + anchor). Re-asserting each frame keeps it right
   * even when another system briefly drives `ui.prompt` itself; a system that sets it later in the frame still wins.
   */
  private publish(p: Prompt | null): void {
    const ui = (this.svc.game as Partial<Game>).ui;
    if (!ui) return;
    const text = p?.text ?? null;
    if (text === null && this.shownText === null) return; // nothing of ours to hide
    this.shownText = text; this.shownX = p?.x ?? NaN; this.shownY = p?.y ?? NaN;
    try { ui.prompt(text, p?.x, p?.y); } catch { /* ui optional */ }
  }

  /** Forget what was shown (session end) so the next frame re-publishes. */
  reset(): void { this.current = null; this.use = null; this.shownText = null; this.shownX = NaN; this.shownY = NaN; }

  // ---------------------------------------------------------------- helpers
  private entityAt(self: Player, map: IMap, t: TilePos): Entity | null {
    const game = this.svc.game;
    const me = this.svc.worldEntityOf(self.id);
    const cx = t.tx * TILE + TILE / 2, cy = t.ty * TILE + TILE / 2;
    let best: Entity | null = null, bd = Infinity;
    try {
      for (const e of game.world.entitiesNear(map.id, cx, cy + 4, 14)) {
        if (e === me || e.kind === 'drop') continue;
        const k = game.world.entityKinds.get(e.kind);
        if (!k?.onInteract && !k?.prompt) continue;
        const d = Math.hypot(e.x - cx, e.y - 4 - cy);
        if (d < bd) { bd = d; best = e; }
      }
    } catch { /* no world */ }
    return best;
  }

  private objectVerb(q: PromptQuery): string | null {
    const game = q.game, obj = q.object!, def = q.def!;
    const b = def.behavior ? game.world.behaviors.get(def.behavior) : undefined;
    try {
      if (b?.prompt) return b.prompt(obj, def, game, q.player);
    } catch { return null; }
    if (def.prompt) return def.prompt;
    if (b?.onInteract) return 'Check';
    if (def.remove === 'hand' && def.item && removable(q.map, obj, q.player)) return 'Pick up';
    return null;
  }

  private anchor(q: PromptQuery): { x: number; y: number } {
    if (q.object && q.def) {
      const [w, h] = q.def.size ?? [1, 1];
      const bottom = (q.object.ty + h) * TILE;
      let fh = h * TILE;
      try {
        const sp = (q.game as Partial<Game>).sprites;
        const id = q.def.sprite ?? `obj.${q.object.type}`;
        if (sp?.has(id)) fh = Math.max(fh, sp.frame(id, 0).h);
      } catch { /* default */ }
      return { x: (q.object.tx + w / 2) * TILE, y: bottom - Math.min(fh, 48) - 1 };
    }
    return { x: q.tx * TILE + TILE / 2, y: q.ty * TILE - 1 };
  }
}

/** §12: may this player remove the object? (`map.canPlayerRemove` when the world has it, else `state.fixed`). */
export function removable(map: IMap, obj: WorldObject, player: Player): boolean {
  const m = map as IMap & { canPlayerRemove?(o: WorldObject, p?: Player | null): boolean };
  try { if (m.canPlayerRemove) return m.canPlayerRemove(obj, player); } catch { return false; }
  return !obj.state.fixed && !obj.state.protected;
}

/** Built-in guess of whether the held item does something on the tile (marker colour, Use button). */
export function canActHeuristic(q: PromptQuery): boolean {
  const { map, tx, ty, item, def, object } = q;
  if (!item) return false;
  if (!map.inBounds(tx, ty)) return false;
  const soil = safe(() => map.getTile('soil', tx, ty) !== undefined) ?? false;
  const water = safe(() => map.isWater(tx, ty)) ?? false;
  const beh = def?.behavior ?? '';
  switch (q.tool) {
    case 'hoe': {
      if (object) return def?.remove === 'hoe' as string || beh === 'forage';
      const td = safe(() => map.terrainDef?.(tx, ty));
      return !!td?.tillable || soil || !!safe(() => map.getTile('dig', tx, ty));
    }
    case 'watering_can': return water || soil || beh === 'crop' || !!object && /trough|pot|planter/.test(object.type);
    case 'axe': return !!object && (def?.remove === 'axe' || beh === 'tree' || beh === 'node' && /stump|log|branch|wood/.test(object.type));
    case 'pickaxe': return (!!object && (def?.remove === 'pickaxe' || beh === 'node')) || (!object && soil);
    case 'sickle': return !!object && (def?.remove === 'sickle' || beh === 'crop' || beh === 'forage' || /grass|weed|fiber/.test(object.type));
    case 'fishing_rod':
    case 'weapon': return true;
    default: break;
  }
  if (q.tool) return !!object;
  if (item.plants) return soil && !object;
  if (item.places) return safe(() => map.canPlace(item.places!, tx, ty)) ?? false;
  if (item.edible) return true;
  return !!object || !!q.entity;
}

function inArea(a: { x: number; y: number; w: number; h: number }, tx: number, ty: number): boolean {
  return tx >= a.x && tx < a.x + a.w && ty >= a.y && ty < a.y + a.h;
}

function safe<T>(fn: () => T): T | undefined { try { return fn(); } catch { return undefined; } }
