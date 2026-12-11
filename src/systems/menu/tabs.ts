/** Tab registry of the menu book: ordered by `order`, then registration order; re-registering an id replaces it. */
import type { MenuTab } from '@/core/apis';

export class TabRegistry {
  private readonly tabs: { tab: MenuTab; seq: number }[] = [];
  private seq = 0;
  private sorted: MenuTab[] | null = null;

  register(tab: MenuTab): void {
    if (!tab || typeof tab.id !== 'string' || typeof tab.draw !== 'function') throw new Error('[menu] registerTab: a tab needs an id and draw()');
    const i = this.tabs.findIndex((t) => t.tab.id === tab.id);
    const entry = { tab, seq: i >= 0 ? this.tabs[i].seq : this.seq++ };
    if (i >= 0) this.tabs[i] = entry; else this.tabs.push(entry);
    this.sorted = null;
  }

  /** Tabs in display order. */
  list(): readonly MenuTab[] {
    if (!this.sorted) {
      this.sorted = [...this.tabs].sort((a, b) => (a.tab.order ?? 0) - (b.tab.order ?? 0) || a.seq - b.seq).map((t) => t.tab);
    }
    return this.sorted;
  }

  get(id: string): MenuTab | undefined { return this.tabs.find((t) => t.tab.id === id)?.tab; }

  /** Index of a tab id in display order, or -1. */
  indexOf(id: string | null | undefined): number { return id ? this.list().findIndex((t) => t.id === id) : -1; }

  /** Safe badge read (a throwing badge counts 0). */
  badge(tab: MenuTab): number {
    if (!tab.badge) return 0;
    try { const n = Number(tab.badge()); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; } catch { return 0; }
  }
}
