/** IEventBus implementation: priorities, once, authority-only handlers, sync + sequential async dispatch, error isolation. */
import type { GameEvents, IEventBus, ListenOpts } from '@/core/events';
import type { Unsub } from '@/core/types';

type AnyFn = (e: never) => void | Promise<void>;
interface Handler { fn: AnyFn; priority: number; authority: boolean; once: boolean; seq: number; dead: boolean }

export class EventBus implements IEventBus {
  private readonly handlers = new Map<string, Handler[]>();
  private seq = 0;

  /**
   * @param isAuthority evaluated at dispatch time (authority-only handlers are skipped on guests)
   * @param onError     receives handler errors (sync throws and async rejections); dispatch continues
   */
  constructor(
    private readonly isAuthority: () => boolean = () => true,
    private readonly onError: (type: string, err: unknown) => void = (t, e) => console.error(`[events] handler for "${t}" failed`, e),
  ) {}

  on<K extends keyof GameEvents>(type: K, fn: (e: GameEvents[K]) => void | Promise<void>, opts: ListenOpts = {}): Unsub {
    const h: Handler = { fn: fn as AnyFn, priority: opts.priority ?? 0, authority: !!opts.authority, once: !!opts.once, seq: this.seq++, dead: false };
    const list = this.handlers.get(type) ?? [];
    // Keep sorted: higher priority first, then registration order.
    let i = list.length;
    while (i > 0 && list[i - 1].priority < h.priority) i--;
    list.splice(i, 0, h);
    this.handlers.set(type, list);
    return () => this.remove(type, h);
  }

  onAuthority<K extends keyof GameEvents>(type: K, fn: (e: GameEvents[K]) => void | Promise<void>, priority = 0): Unsub {
    return this.on(type, fn, { authority: true, priority });
  }

  emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void {
    const list = this.handlers.get(type);
    if (!list || list.length === 0) return;
    const auth = this.isAuthority();
    for (const h of list.slice()) {
      if (h.dead || (h.authority && !auth)) continue;
      if (h.once) this.remove(type, h);
      try {
        const r = (h.fn as (e: GameEvents[K]) => unknown)(payload);
        if (r && typeof (r as Promise<void>).then === 'function') (r as Promise<void>).then(undefined, (err) => this.onError(type, err));
      } catch (err) { this.onError(type, err); }
    }
  }

  async emitAsync<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): Promise<void> {
    const list = this.handlers.get(type);
    if (!list || list.length === 0) return;
    const auth = this.isAuthority();
    for (const h of list.slice()) {
      if (h.dead || (h.authority && !auth)) continue;
      if (h.once) this.remove(type, h);
      try { await (h.fn as (e: GameEvents[K]) => unknown)(payload); }
      catch (err) { this.onError(type, err); }
    }
  }

  /** Live handlers over every event type (leak checks). */
  total(): number { let n = 0; for (const l of this.handlers.values()) n += l.length; return n; }
  /** Live handler counts per type (leak checks). */
  counts(): Record<string, number> { const o: Record<string, number> = {}; for (const [k, l] of this.handlers) if (l.length) o[k] = l.length; return o; }

  /** Number of live handlers for a type (diagnostics/tests). */
  count(type: keyof GameEvents): number { return this.handlers.get(type)?.length ?? 0; }

  private remove(type: string, h: Handler): void {
    h.dead = true;
    const list = this.handlers.get(type);
    if (!list) return;
    const i = list.indexOf(h);
    if (i >= 0) list.splice(i, 1);
  }
}
