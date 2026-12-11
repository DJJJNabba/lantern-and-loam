/**
 * Entity drawing for the world view: default sprites (real character sheets `char.<id>` / `char.player.<playerId>`),
 * emote bubbles (`entity.local.emote`), co-op name tags (other players, UI space) and the local player's silhouette
 * when something tall hides them. Kinds with their own `draw` keep it; the extras are added around it.
 */
import type { Game } from '@/core/game';
import type { IRenderer, SpriteCmd } from '@/core/render';
import type { RGB } from '@/core/types';
import type { Entity } from '@/core/world';
import { layoutText, drawText } from '@/engine/ui/font';
import { characterStandIn } from './fallbacks';
import { animIndex } from './object-frames';

/** Emote bubble: `entity.local.emote = 'heart'` (sprite `ui.emote.heart`) or `{ id, until }` (`until` in game.now s). */
export type EmoteSlot = string | { id: string; until?: number } | null | undefined;

/** Silhouette tint/alpha drawn over occluders while the local player is hidden. */
export const SILHOUETTE_TINT: RGB = [0.42, 0.5, 0.78];
export const SILHOUETTE_ALPHA = 0.55;
/** Height of a character above its feet where bubbles / name tags sit (24x32 sheets). */
export const HEAD_DY = 33;

export interface ResolvedAnim { anim: string | null; flip: boolean; frame: number }

/** Sprite id for an entity: its own sheet if baked, else the real character sheet by kind/data, else a stand-in. */
export function entitySheet(e: Pick<Entity, 'sprite' | 'kind' | 'data' | 'local'>, has: (id: string) => boolean): string {
  const own = (e.local?.sheet as string | undefined) ?? e.sprite;
  if (own && has(own)) return own;
  const d = e.data ?? {};
  if (e.kind === 'player') {
    const owner = typeof d.owner === 'string' ? d.owner : '';
    if (owner && has(`char.player.${owner}`)) return `char.player.${owner}`;
    if (has('char.player')) return 'char.player';
  }
  const npc = typeof d.npc === 'string' ? d.npc : typeof d.id === 'string' ? d.id : '';
  if (e.kind === 'npc' && npc && has(`char.${npc}`)) return `char.${npc}`;
  return characterStandIn(own || '', e.kind, has) ?? own;
}

/** The emote id an entity shows right now (null = none). */
export function emoteOf(slot: EmoteSlot, now: number): string | null {
  if (!slot) return null;
  if (typeof slot === 'string') return slot;
  if (typeof slot.id !== 'string') return null;
  return slot.until === undefined || now < slot.until ? slot.id : null;
}

export class EntityPainter {
  private readonly animKey = new Map<string, ResolvedAnim>();
  private readonly tags = new Map<string, ReturnType<typeof layoutText> | null>();
  private readonly emoteIds = new Map<string, string>();
  private readonly cmd: SpriteCmd = { sprite: '', x: 0, y: 0 };

  constructor(private readonly game: Game) {}

  /** Bumped on atlas changes so per-entity sheet caches refresh. */
  private gen = 0;
  /** Drop caches (atlas changed). */
  reset(): void { this.animKey.clear(); this.gen++; }

  private has = (id: string): boolean => this.game.sprites.has(id);

  sheet(e: Entity): string {
    // cached on the entity's local scratch while its sprite / sheet override / atlas stay the same (no per-frame strings)
    const L = e.local, own = (L.sheet as string | undefined) ?? e.sprite;
    if (L.wvSheetSrc === own && L.wvSheetGen === this.gen && typeof L.wvSheet === 'string') return L.wvSheet;
    const s = entitySheet(e, this.has);
    if (!this.has(s)) this.game.sprites.frame(s); // record the missing id
    L.wvSheet = s; L.wvSheetSrc = own; L.wvSheetGen = this.gen;
    return s;
  }

  /** `anim` cached on the entity while sheet/anim/facing are unchanged. */
  entityAnim(e: Entity, sprite: string): ResolvedAnim {
    const L = e.local, a = e.anim || 'idle';
    if (L.wvAS === sprite && L.wvAA === a && L.wvAF === e.facing && L.wvAG === this.gen && L.wvA) return L.wvA as ResolvedAnim;
    const r = this.anim(sprite, a, e.facing);
    L.wvA = r; L.wvAS = sprite; L.wvAA = a; L.wvAF = e.facing; L.wvAG = this.gen;
    return r;
  }

  /** Resolve an entity's anim name against its sheet: `anim`, `anim.<dir>`, `anim_<dir>` (left mirrors right). */
  anim(sprite: string, anim: string, facing: string): ResolvedAnim {
    const key = `${sprite}|${anim}|${facing}`;
    let r = this.animKey.get(key);
    if (r) return r;
    const S = this.game.sprites;
    const tryA = (n: string): boolean => !!S.anim(sprite, n);
    r = { anim: null, flip: false, frame: 0 };
    for (const n of [`${anim}.${facing}`, `${anim}_${facing}`, anim]) if (tryA(n)) { r.anim = n; break; }
    if (!r.anim && facing === 'left') for (const n of [`${anim}.right`, `${anim}_right`]) if (tryA(n)) { r.anim = n; r.flip = true; break; }
    if (!r.anim) for (const n of [`idle.${facing}`, 'idle']) if (tryA(n)) { r.anim = n; break; }
    if (!r.anim) {
      const fac = S.frames(sprite)[0]?.meta?.facings as string[] | undefined;
      if (Array.isArray(fac)) r.frame = Math.max(0, fac.indexOf(facing));
    }
    this.animKey.set(key, r);
    return r;
  }

  /** Frame index of a resolved anim at time t. */
  frameOf(sprite: string, a: ResolvedAnim, t: number): number {
    if (!a.anim) return a.frame;
    const d = this.game.sprites.anim(sprite, a.anim);
    return d ? animIndex(d.frames, d.fps, d.loop, t) : a.frame;
  }

  /**
   * Default body draw (no kind.draw): sheet + anim on the visual clock, blob shadow, `local.z` lift, outline.
   * `lag` = seconds of hitstop to subtract from the anim clock.
   */
  body(r: IRenderer, e: Entity, outline: SpriteCmd['outline'], lag: number): void {
    const sprite = this.sheet(e);
    const a = this.entityAnim(e, sprite);
    const c = this.cmd;
    c.sprite = sprite; c.frame = this.frameOf(sprite, a, Math.max(0, e.animTime - lag));
    c.x = e.x; c.y = e.y; c.layer = 'sorted'; c.sortY = e.y; c.flipX = a.flip; c.shadow = 'blob';
    c.alpha = 1; c.tint = undefined; c.lit = undefined; c.outline = outline;
    const z = e.local.z;
    c.z = typeof z === 'number' ? z : 0;
    r.sprite(c);
  }

  /** Faint silhouette of an entity drawn above everything (the local player hidden behind a building or tree). */
  silhouette(r: IRenderer, e: Entity, lag: number): void {
    const sprite = this.sheet(e);
    if (!this.has(sprite)) return;
    const a = this.entityAnim(e, sprite);
    const c = this.cmd;
    c.sprite = sprite; c.frame = this.frameOf(sprite, a, Math.max(0, e.animTime - lag));
    c.x = e.x; c.y = e.y; c.layer = 'overhead'; c.sortY = 1e9; c.flipX = a.flip; c.shadow = 'none';
    c.alpha = SILHOUETTE_ALPHA; c.tint = SILHOUETTE_TINT; c.lit = false; c.outline = null;
    const z = e.local.z;
    c.z = typeof z === 'number' ? z : 0;
    r.sprite(c);
  }

  /** Silhouette of an explicit body frame (bodies drawn through `worldview.drawCharacter`). */
  silhouetteOf(r: IRenderer, e: Entity, sprite: string, frame: number, flip: boolean, z: number): void {
    if (!this.has(sprite)) return;
    const c = this.cmd;
    c.sprite = sprite; c.frame = frame; c.x = e.x; c.y = e.y; c.layer = 'overhead'; c.sortY = 1e9; c.flipX = flip; c.shadow = 'none';
    c.alpha = SILHOUETTE_ALPHA; c.tint = SILHOUETTE_TINT; c.lit = false; c.outline = null; c.z = z;
    r.sprite(c);
  }

  /** Emote bubble above the head (world space, overhead, unlit so it reads at night). Returns true if drawn. */
  emote(r: IRenderer, e: Entity, now: number): boolean {
    const id = emoteOf(e.local.emote as EmoteSlot, now);
    if (!id) return false;
    let sprite = this.emoteIds.get(id);
    if (sprite === undefined) { sprite = id.startsWith('ui.') ? id : `ui.emote.${id}`; this.emoteIds.set(id, sprite); }
    if (!this.has(sprite)) return false;
    const c = this.cmd;
    const z = typeof e.local.z === 'number' ? e.local.z : 0;
    c.sprite = sprite; c.frame = 0; c.x = Math.round(e.x); c.y = Math.round(e.y - HEAD_DY - z + Math.sin(now * 4) * 1.2);
    c.layer = 'overhead'; c.sortY = e.y + 1e6; c.flipX = false; c.shadow = 'none'; c.alpha = 1; c.tint = undefined;
    c.lit = false; c.outline = null; c.z = 0;
    r.sprite(c);
    return true;
  }

  /** Small name tag in UI space above another player's head. */
  nameTag(r: IRenderer, e: Entity, name: string, raise: number): void {
    if (!name) return;
    let lay = this.tags.get(name);
    if (lay === undefined) {
      try { lay = layoutText(name, { font: 'small', align: 'center' }); } catch { lay = null; }
      this.tags.set(name, lay);
    }
    if (!lay) return;
    let p: { x: number; y: number };
    try { p = r.worldToUi(e.x, e.y - HEAD_DY - raise); } catch { return; }
    const x = Math.round(p.x - lay.w / 2), y = Math.round(p.y - lay.h - 1);
    try {
      r.ui.rect(x - 2, y - 1, lay.w + 4, lay.h + 2, [0.08, 0.07, 0.12, 0.55]);
      drawText(r.ui, lay, x, y, { color: 'paper.4', alpha: 0.95 });
    } catch { /* no font */ }
  }

  /** Name of the player owning a player entity, or '' (players service optional). */
  playerName(e: Entity): string {
    const owner = typeof e.data.owner === 'string' ? e.data.owner : '';
    if (!owner) return '';
    try { return this.game.players?.get(owner)?.name ?? ''; } catch { return ''; }
  }

  /** The local player's id (or ''). */
  localId(): string {
    try { return this.game.player?.id ?? ''; } catch { return ''; }
  }
}
