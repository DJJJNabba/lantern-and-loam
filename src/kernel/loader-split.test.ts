import { describe, expect, it } from 'vitest';
import { createTestGame } from './testing';
import { EARLY_REGISTRIES, EARLY_SYSTEMS, initSystems, loadContent, splitContent, splitSystems, type ModuleMap } from './loader';
import { defineSystem } from '@/core/game';

const mod = (v: unknown) => () => Promise.resolve({ default: v });

describe('two-phase boot split (fix-perf)', () => {
  it('keeps the title registries early and everything else late', () => {
    const mods: ModuleMap = {
      '/src/content/sfx/ui.ts': mod([]), '/src/content/objects/a.ts': mod([]), '/src/content/dialogue/posy.ts': mod([]),
      '/src/content/maps/farm.ts': mod([]), '/src/content/items/tea.ts': mod([]),
    };
    const s = splitContent(mods);
    expect(Object.keys(s.early).sort()).toEqual(['/src/content/objects/a.ts', '/src/content/sfx/ui.ts']);
    expect(Object.keys(s.late).sort()).toEqual(['/src/content/dialogue/posy.ts', '/src/content/items/tea.ts', '/src/content/maps/farm.ts']);
    expect(EARLY_REGISTRIES).toContain('music');
  });

  it('keeps the title and its dependencies early', () => {
    const mods: ModuleMap = Object.fromEntries(['title', 'menu', 'player-basics', 'npc', 'festivals'].map((d) => [`/src/systems/${d}/index.ts`, mod({})]));
    const s = splitSystems(mods);
    expect(Object.keys(s.early).map((p) => p.split('/')[3]).sort()).toEqual([...EARLY_SYSTEMS].sort());
    expect(Object.keys(s.late).map((p) => p.split('/')[3]).sort()).toEqual(['festivals', 'npc']);
  });

  it('defines content in path order whatever the load order, and reports progress', async () => {
    const t = await createTestGame({ start: false });
    const slow = () => new Promise((r) => setTimeout(() => r({ default: [{ id: 'x', v: 'b' }] }), 20));
    const seen: number[] = [];
    const r = await loadContent({ '/src/content/lore/b.ts': slow, '/src/content/lore/a.ts': mod([{ id: 'x', v: 'a' }]) },
      t.game.content, { report: () => {} } as never, (f) => seen.push(f));
    expect(r.files).toBe(2);
    expect((t.game.content.registry<{ id: string; v: string }>('lore').get('x')).v).toBe('b'); // b.ts defined last
    expect(seen[seen.length - 1]).toBe(1);
  });

  it('a late system depending on an early one initialises without a missing-dependency warning', async () => {
    const t = await createTestGame({ start: false });
    const warns: string[] = [];
    const early = defineSystem({ id: 'early-x', init: () => ({}) });
    const late = defineSystem({ id: 'late-y', deps: ['early-x'], init: () => ({}) });
    initSystems([early], t.game, t.kernel.systems, { report: () => {} } as never, (m) => warns.push(m));
    initSystems([late], t.game, t.kernel.systems, { report: () => {} } as never, (m) => warns.push(m));
    expect(warns.filter((w) => /early-x/.test(w))).toEqual([]);
    expect(t.game.systems.has('late-y')).toBe(true);
  });
});
