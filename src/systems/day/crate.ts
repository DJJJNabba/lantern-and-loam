/**
 * The `shipping` object behaviour (yard.shipping_crate) and its cosmetics: lid pop, the item arcing in, the coin tick.
 * Cosmetics react to the crate's replicated state (`seq`, `last`, `lastValue`, `fx`, `fy`), so every client sees them.
 */
import type { Game } from '@/core/game';
import type { ItemStack } from '@/core/types';
import type { ObjectBehavior, WorldObject } from '@/core/world';
import type { DayCore } from './core';
import { fmt } from './value';

interface Arc { uid: number; item: string; x0: number; y0: number; x1: number; y1: number; t: number; value: number; mapId: string }

/** Local cosmetic timers (never gameplay state). */
export class CrateFx {
  private readonly lidAt = new Map<number, number>();
  private readonly arcs: Arc[] = [];
  /** uid of the crate whose screen is open locally (lid held open). */
  openUid: number | null = null;

  constructor(private readonly game: Game) {}

  lidFrame(uid: number): number {
    if (this.openUid === uid) return 2;
    const at = this.lidAt.get(uid);
    if (at === undefined) return 0;
    const t = this.game.now - at;
    if (t < 0.08) return 1;
    if (t < 0.7) return 2;
    if (t < 0.8) return 1;
    return 0;
  }

  onShipped(obj: WorldObject, game: Game): void {
    const s = obj.state;
    const def = game.world.objectDef(obj.type);
    const [fw] = def.size ?? [1, 1];
    const x1 = obj.tx * 16 + (fw * 16) / 2, y1 = obj.ty * 16 + 10;
    const x0 = Number(s.fx) || x1 - 12, y0 = Number(s.fy) || y1 + 14;
    this.lidAt.set(obj.uid, game.now);
    if (typeof s.last === 'string') this.arcs.push({ uid: obj.uid, item: s.last, x0, y0: y0 - 14, x1, y1, t: 0, value: Number(s.lastValue) || 0, mapId: obj.mapId });
    if (this.arcs.length > 12) this.arcs.shift();
    try { game.audio?.sfx('day.crate', { x: x1, y: y1, mapId: obj.mapId, local: true }); } catch { /* optional */ }
    try { game.fx?.pop?.(`obj:${obj.uid}`, 0.5, 0.25); } catch { /* optional */ }
  }

  update(dt: number): void {
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const a = this.arcs[i];
      a.t += dt;
      if (a.t >= ARC_TIME) {
        this.arcs.splice(i, 1);
        const fx = this.game.fx;
        try {
          fx?.emit('coins', a.x1, a.y1 - 4, { count: 4, mapId: a.mapId, local: true });
          if (a.value > 0) fx?.text(`+${fmt(a.value)}`, a.x1, a.y1 - 18, { color: [1, 0.86, 0.38, 1], icon: 'ui.icon.coin', mapId: a.mapId, local: true });
          fx?.pop?.(`obj:${a.uid}`, 0.8, 0.22);
          this.game.audio?.sfx('ui.coin', { volume: 0.4, local: true });
        } catch { /* optional */ }
      }
    }
  }

  draw(): void {
    const r = this.game.renderer, w = (this.game as Partial<Game>).world;
    if (!r || !w || !this.arcs.length) return;
    const cur = w.current?.id;
    for (const a of this.arcs) {
      if (a.mapId !== cur) continue;
      const k = Math.min(1, a.t / ARC_TIME);
      const x = a.x0 + (a.x1 - a.x0) * k;
      const y = a.y0 + (a.y1 - a.y0) * k;
      const z = Math.sin(k * Math.PI) * 18 + (1 - k) * 6;
      const s = 1 - k * 0.35;
      const def = this.game.content.items.find(a.item);
      r.sprite({ sprite: def?.sprite ?? `item.${a.item}`, x, y, z, layer: 'overhead', scaleX: s, scaleY: s, shadow: 'blob', sortY: y + 40 });
    }
  }
}
const ARC_TIME = 0.42;

export function shippingBehavior(core: DayCore, crateFx: CrateFx, openCrate: (player: string, uid: number) => void): ObjectBehavior {
  return {
    id: 'shipping',
    onInteract(obj, ctx) {
      // interact always opens the crate screen (use with a held item drops it straight in)
      openCrate(ctx.player.id, obj.uid);
      return true;
    },
    onUse(obj, ctx) {
      if (!ctx.stack) { openCrate(ctx.player.id, obj.uid); return true; }
      if (ctx.tool) return false;
      if (!core.canShip(ctx.stack as ItemStack)) {
        ctx.player.notify(ctx.item && ctx.item.price > 0 ? 'The crate will not take that.' : 'Nobody would buy that.', { kind: 'bad' });
        return true;
      }
      core.shipFromSlot(ctx.player, ctx.player.hotbar, undefined, obj.uid);
      return true;
    },
    view(obj) {
      const def = core.game.world.objectDef(obj.type);
      const pop = core.game.fx?.popScale?.(`obj:${obj.uid}`) ?? { sx: 1, sy: 1 };
      return { sprite: def.sprite ?? `obj.${obj.type}`, frame: crateFx.lidFrame(obj.uid), scaleX: pop.sx, scaleY: pop.sy };
    },
    prompt(_obj, _def, _game, player) {
      const held = player.held;
      if (held && core.canShip(held)) return `Ship (${fmt(core.valueFor(held, player.id))})`;
      return 'Open crate';
    },
    onStateChange(obj, prev, game) {
      if (obj.state.seq !== prev.seq && obj.state.last) crateFx.onShipped(obj, game);
    },
  };
}
