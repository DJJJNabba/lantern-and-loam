/**
 * Behaviour `sign`: signposts, carved stones, bookshelves and other readable things, and player-placed signs.
 *  - Text: `state.lore` / `props.lore` (LoreDef id: title + author + text; emits 'lore:found' once per player),
 *    else `state.text` / `props.text` (rich text), else a short generic line.
 *  - Writable signs (`props.writable`, default for yard signs): the reading screen has a text field (native input on
 *    touch) -> action `wb.sign.write`; using a held non-tool item on the sign shows its icon on the board.
 *  - `props.frameFromState: '<key>'` draws `frame = state[key]` (waystones).
 */
import type { Game } from '@/core/game';
import type { LoreDef } from '@/core/schema/story';
import type { ObjectDef } from '@/core/schema/world';
import type { PlayerStore } from '@/core/net';
import type { ObjectBehavior, ObjectView, WorldObject } from '@/core/world';
import type { Runtime } from './runtime';
import { toolPickup } from './pickup';
import { anchorOf, nameOf, pop, sfx } from './util';

export const SIGN_MAX = 120;

export interface SignText { title: string; text: string; author?: string; lore?: string }

export function isWritable(def: ObjectDef): boolean {
  const w = def.props?.writable;
  if (typeof w === 'boolean') return w;
  return !!def.tags?.includes('yard') && def.behavior === 'sign';
}

export function loreIdOf(o: WorldObject, def: ObjectDef): string | null {
  const l = o.state.lore ?? def.props?.lore;
  return typeof l === 'string' && l ? l : null;
}

const GENERIC: Record<string, string> = {
  signpost: 'The painted arrows have faded to a pale suggestion of directions.',
  marker_nine: 'Nine shallow dots are cut into the stone in a ring. Moss fills most of them.',
  waystone: 'An old waystone. A ring of dots is carved around its crown.',
  ruin_wall: 'Rows of carved marks, too worn to make out by touch alone.',
};

/** What a sign shows (all clients). */
export function signText(game: Game, o: WorldObject, def: ObjectDef): SignText {
  const lore = loreIdOf(o, def);
  if (lore) {
    let L: LoreDef | undefined;
    try { L = game.content.lore.find?.(lore) ?? undefined; } catch { L = undefined; }
    if (L) return { title: fontSafe(L.title), text: fontSafe(L.text), ...(L.author ? { author: fontSafe(L.author) } : {}), lore };
  }
  const t = typeof o.state.text === 'string' ? o.state.text : typeof def.props?.text === 'string' ? def.props.text : '';
  const key = def.id.split('.').pop() ?? '';
  return { title: nameOf(def), text: t || (isWritable(def) ? '' : GENERIC[key] ?? 'The words have worn away.') };
}

/** Swap characters the pixel fonts lack for close equivalents (guillemets -> quotes). */
export function fontSafe(s: string): string {
  return s.replace(/[«»]/g, '"').replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
}

/** Player-written text: no markup braces, no control characters, trimmed and capped. */
export function sanitizeSign(s: unknown): string {
  if (typeof s !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return s.replace(/[{}\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, SIGN_MAX);
}

export interface WbPlayerState { lore: Record<string, true> }

export function signBehavior(rt: Runtime, store: PlayerStore<WbPlayerState>): ObjectBehavior {
  const game = rt.game;
  return {
    id: 'sign',
    view(o, def): ObjectView | null {
      const key = def.props?.frameFromState;
      const v: ObjectView = {};
      if (typeof key === 'string') {
        const n = o.state[key];
        const max = Math.max(0, rt.frameCount(def) - 1);
        v.frame = typeof n === 'number' ? Math.max(0, Math.min(max, Math.floor(n))) : 0;
      }
      const icon = o.state.icon;
      if (typeof icon === 'string' && icon) {
        const item = game.content?.items?.find(icon);
        const sprite = item?.sprite ?? `item.${icon}`;
        // centre the icon on the board (`props.iconDy` = board centre above the anchor, default 14 px)
        const cy = typeof def.props?.iconDy === 'number' ? def.props.iconDy : -14;
        let dx = 0, dy = cy;
        try {
          const f = (game as Partial<Game>).sprites?.frame(sprite, 0);
          if (f) { dx = Math.round(f.ax - f.w / 2); dy = Math.round(cy + f.ay - f.h / 2); }
        } catch { /* no sprites */ }
        v.extras = [{ sprite, dx, dy }];
      }
      const s = (game as Partial<Game>).fx?.popScale?.(`obj:${o.uid}`);
      if (s && (s.sx !== 1 || s.sy !== 1)) { v.scaleX = s.sx; v.scaleY = s.sy; }
      return v;
    },
    prompt(_o, def) { return def.prompt ?? 'Read'; },
    onInteract(o, ctx) {
      const def = game.world.objectDef(o.type);
      const lore = loreIdOf(o, def);
      if (lore) {
        const st = store.of(ctx.player);
        if (!st.value.lore?.[lore]) {
          st.update((d) => { (d.lore ??= {})[lore] = true; });
          game.events.emit('lore:found', { player: ctx.player.id, lore });
        }
      }
      rt.sendUi({ kind: 'sign', player: ctx.player.id, map: ctx.map.id, uid: o.uid }, { player: ctx.player.id });
      return true;
    },
    onUse(o, ctx) {
      if (ctx.tool) return toolPickup(o, ctx);
      const def = game.world.objectDef(o.type);
      if (!isWritable(def) || !ctx.item) return false;
      ctx.map.patchObject(o, { icon: ctx.item.id });
      return true;
    },
    onStateChange(o, prev) {
      if (o.state.icon === prev.icon && o.state.text === prev.text) return;
      const def = game.world.objectDef(o.type);
      const a = anchorOf(o, def);
      pop(game, `obj:${o.uid}`, 0.4);
      sfx(game, ['ui.page', 'item.place'], { x: a.x, y: a.y - 8, mapId: o.mapId, volume: 0.5, local: true });
    },
  };
}
