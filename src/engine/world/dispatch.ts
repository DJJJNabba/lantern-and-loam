/** Interaction dispatch: entity -> object behaviour -> tile handlers (by priority). First handler returning true wins. */
import type { Unsub } from '@/core/types';
import type { ItemDef, ToolKind } from '@/core/schema/item';
import type { EntityKind, ObjectBehavior, UseCtx, UseHandler } from '@/core/world';
import { isProtectedError } from './protect';

interface Entry { handler: UseHandler; priority: number; seq: number; match?: (def: ItemDef) => boolean }

export class Dispatcher {
  private seq = 0;
  private readonly tools = new Map<ToolKind, Entry[]>();
  private readonly items: Entry[] = [];
  private readonly interacts: Entry[] = [];

  constructor(
    private readonly kinds: (id: string) => EntityKind | undefined,
    private readonly behaviorOf: (type: string) => ObjectBehavior | undefined,
    private readonly log: (...a: unknown[]) => void,
  ) {}

  private add(list: Entry[], e: Omit<Entry, 'seq'>): Unsub {
    const entry: Entry = { ...e, seq: this.seq++ };
    list.push(entry);
    list.sort((a, b) => b.priority - a.priority || a.seq - b.seq);
    return () => { const i = list.indexOf(entry); if (i >= 0) list.splice(i, 1); };
  }
  onTool(kind: ToolKind, handler: UseHandler, priority = 0): Unsub {
    let l = this.tools.get(kind);
    if (!l) this.tools.set(kind, (l = []));
    return this.add(l, { handler, priority });
  }
  onItem(match: (def: ItemDef) => boolean, handler: UseHandler, priority = 0): Unsub { return this.add(this.items, { handler, priority, match }); }
  onInteract(handler: UseHandler, priority = 0): Unsub { return this.add(this.interacts, { handler, priority }); }

  private safe(fn: () => boolean | void, what: string): boolean {
    try { return fn() === true; } catch (err) { if (!isProtectedError(err)) this.log('world', `dispatch ${what} threw`, err); throw err; }
  }

  use(ctx: UseCtx): boolean {
    if (ctx.entity) {
      const k = this.kinds(ctx.entity.kind);
      if (k?.onUse && this.safe(() => k.onUse!(ctx.entity!, ctx), `entity ${ctx.entity.kind}.onUse`)) return true;
    }
    if (ctx.object) {
      const b = this.behaviorOf(ctx.object.type);
      if (b?.onUse && this.safe(() => b.onUse!(ctx.object!, ctx), `behavior ${b.id}.onUse`)) return true;
    }
    const list = ctx.tool ? this.tools.get(ctx.tool) ?? [] : ctx.item ? this.items.filter((e) => e.match!(ctx.item!)) : [];
    for (const e of [...list]) if (this.safe(() => e.handler(ctx), 'use handler')) return true;
    return false;
  }

  interact(ctx: UseCtx): boolean {
    if (ctx.entity) {
      const k = this.kinds(ctx.entity.kind);
      if (k?.onInteract && this.safe(() => k.onInteract!(ctx.entity!, ctx), `entity ${ctx.entity.kind}.onInteract`)) return true;
    }
    if (ctx.object) {
      const b = this.behaviorOf(ctx.object.type);
      if (b?.onInteract && this.safe(() => b.onInteract!(ctx.object!, ctx), `behavior ${b.id}.onInteract`)) return true;
    }
    for (const e of [...this.interacts]) if (this.safe(() => e.handler(ctx), 'interact handler')) return true;
    return false;
  }
}
