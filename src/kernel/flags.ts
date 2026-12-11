/** IFlags + IWallet: tiny services over shared stores ('flags', 'wallet'). Events fire on every client. */
import type { IEventBus } from '@/core/events';
import type { IStateHub, Store, StorePath } from '@/core/net';
import type { IWallet } from '@/core/player';
import type { IFlags } from '@/core/services';

const isReplace = (paths: StorePath[]) => paths.some((p) => p.length === 0);

export interface FlagsState { set: Record<string, true> }

export class Flags implements IFlags {
  readonly store: Store<FlagsState>;
  constructor(hub: IStateHub, events: IEventBus) {
    this.store = hub.shared<FlagsState>('flags', () => ({ set: {} }));
    // Derived from replicated state so guests get 'flag:set' too. Whole-document replaces (load/join) are silent.
    this.store.onChange((v, paths) => {
      if (isReplace(paths)) return;
      for (const p of paths) {
        if (p[0] !== 'set' || typeof p[1] !== 'string') continue;
        events.emit('flag:set', { flag: p[1], value: !!v.set[p[1]] });
      }
    });
  }
  has(flag: string): boolean { return this.store.value.set[flag] === true; }
  set(flag: string, value = true): void {
    if (this.has(flag) === value) return;
    this.store.patch(['set', flag], value ? true : undefined);
  }
  all(): string[] { return Object.keys(this.store.value.set).sort(); }
}

export interface WalletState { money: number; earned: number }

export class Wallet implements IWallet {
  readonly store: Store<WalletState>;
  constructor(hub: IStateHub, private readonly events: IEventBus, private readonly isAuthority: () => boolean, startMoney = 500) {
    this.store = hub.shared<WalletState>('wallet', () => ({ money: startMoney, earned: 0 }));
    let last = this.store.value.money;
    this.store.onChange((v, paths) => {
      const prev = last;
      last = v.money;
      // The authority emits with a reason in add/spend; guests derive the event from replication.
      if (!this.isAuthority() && !isReplace(paths) && v.money !== prev) events.emit('money:change', { money: v.money, delta: v.money - prev });
    });
  }
  get money(): number { return this.store.value.money; }
  get earned(): number { return this.store.value.earned; }

  add(amount: number, reason?: string): void {
    amount = Math.round(amount);
    if (!amount) return;
    if (amount < 0) { this.take(-amount, reason); return; }
    const money = this.money + amount;
    this.store.update((d) => { d.money = money; d.earned += amount; });
    this.events.emit('money:change', { money, delta: amount, reason });
  }

  spend(amount: number, reason?: string): boolean {
    amount = Math.round(amount);
    if (amount < 0) return false;
    if (amount > this.money) return false;
    if (amount === 0) return true;
    this.take(amount, reason);
    return true;
  }

  /** Set the balance directly (debug). */
  set(money: number, reason = 'debug'): void {
    const next = Math.max(0, Math.round(money));
    const delta = next - this.money;
    if (!delta) return;
    this.store.patch(['money'], next);
    this.events.emit('money:change', { money: next, delta, reason });
  }

  private take(amount: number, reason?: string): void {
    const money = Math.max(0, this.money - amount);
    const delta = money - this.money;
    if (!delta) return;
    this.store.patch(['money'], money);
    this.events.emit('money:change', { money, delta, reason });
  }
}
