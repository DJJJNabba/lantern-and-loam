/**
 * Integration harness (owner: glue): a headless game with the REAL content, the world + players (+ atmosphere)
 * providers and every gameplay system, loaded exactly like boot.ts does (same discovery rules, same globs).
 *
 *   const h = await createIntegrationGame({ seed: 7 });
 *   h.travel('farm', 'start'); h.hold('hoe_worn'); await h.use(tx, ty);
 *
 * Systems that throw at import/init are reported in `h.t.errors` and skipped (other agents are mid-edit), so tests
 * should assert on the systems they need with `h.need('farming', ...)`.
 */
import { allContent } from '@/core/content';
import type { Game, GameSystem, Provider } from '@/core/game';
import { TILE, type Dir } from '@/core/types';
import { createTestGame, type TestGame } from '@/kernel/testing';
import { loadContent, loadSystems } from '@/kernel/loader';
import type { Player } from '@/engine/players';

const CONTENT = import.meta.glob('/src/content/*/**/*.ts');
const SYSTEMS = import.meta.glob('/src/systems/*/index.ts');
const PROVIDERS = import.meta.glob(['/src/engine/world/provider.ts', '/src/engine/players/provider.ts', '/src/engine/atmosphere/provider.ts']);

/** Systems never loaded headless (DOM-only dev tooling). */
const SKIP_SYSTEMS = ['/src/systems/devtools/index.ts'];

let contentLoaded: Promise<void> | null = null;
/** Load every content module once per test file into the global registries. */
export function loadAllContent(): Promise<void> {
  contentLoaded ??= (async () => {
    const warn = console.warn; console.warn = () => {};
    try {
      const errs: unknown[] = [];
      await loadContent(CONTENT, allContent, { report: (w: string, e: unknown) => { errs.push([w, e]); } } as never);
    } finally { console.warn = warn; }
  })();
  return contentLoaded;
}

export interface Harness {
  t: TestGame;
  g: Game;
  me: Player;
  /** Loaded system ids. */
  systems: string[];
  /** Throws a readable error when a system is missing (failed to load). */
  need(...ids: string[]): void;
  travel(map: string, spot?: string, tx?: number, ty?: number): void;
  /** Stand the player on a tile facing a direction. */
  stand(tx: number, ty: number, facing?: Dir): void;
  /** Select a hotbar stack of this item if there is one, else put a new stack in slot 11 and select it. */
  hold(id: string, qty?: number, quality?: number): void;
  /** Select an empty hand (hotbar slot 10 cleared). */
  emptyHands(): void;
  use(tx: number, ty: number, charge?: number): Promise<unknown>;
  interact(tx: number, ty: number): Promise<unknown>;
  call<R = unknown>(action: string, args?: unknown): Promise<R>;
  /** Run real seconds through the loop at clock speed 1 (polls, timers, walking). */
  secs(s: number): void;
  /** Run game minutes through the real loop (fast clock). */
  minutes(m: number, speed?: number): void;
  /** Full night pipeline (sleep). */
  night(): Promise<void>;
  count(id: string): number;
  map(id?: string): ReturnType<Game['world']['map']>;
  /** Errors reported so far that are not from skipped systems' imports. */
  errors(): string[];
}

export async function createIntegrationGame(o: { seed?: number; params?: Record<string, string>; skip?: string[] } = {}): Promise<Harness> {
  await loadAllContent();
  const t = await createTestGame({ start: false, seed: o.seed ?? 7, params: o.params ?? {} });
  const g = t.game;
  const k = t.kernel;
  // providers (sorted by order like loadProviders)
  const provs: Provider[] = [];
  for (const path of Object.keys(PROVIDERS)) {
    try { provs.push(((await PROVIDERS[path]!()) as { default: Provider }).default); } catch (e) { k.report(path, e, 'load'); }
  }
  provs.sort((a, b) => a.order - b.order);
  for (const p of provs) {
    try { await p.create(g as never); k.providers.push(p); } catch (e) { k.report(`provider:${p.id}`, e, 'load'); }
  }
  const skip = new Set([...SKIP_SYSTEMS, ...(o.skip ?? []).map((s) => `/src/systems/${s}/index.ts`)]);
  const mods = Object.fromEntries(Object.entries(SYSTEMS).filter(([p]) => !skip.has(p)));
  const warn = console.warn; console.warn = () => {};
  try { await loadSystems(mods, g, k.systems, k.errors, () => {}); } finally { console.warn = warn; }
  await k.save.newGame({ name: 'Ada', farm: 'Ninth Step', seed: o.seed ?? 7 }, false);
  await t.flush();
  const me = () => g.player as Player;
  const h: Harness = {
    t, g, get me() { return me(); },
    systems: k.systems.ids(),
    need(...ids) {
      const miss = ids.filter((id) => !g.systems.has(id as never));
      if (miss.length) throw new Error(`systems missing: ${miss.join(', ')} — load errors:\n${h.errors().join('\n')}`);
    },
    travel(map, spot, tx, ty) {
      const m = g.world.map(map);
      let x = (tx ?? 0) * TILE + 8, y = (ty ?? 0) * TILE + 14;
      if (spot) {
        const s = m.spot(spot);
        if (!s) throw new Error(`no spot ${map}/${spot}`);
        x = s.tx * TILE + 8; y = s.ty * TILE + 14;
      }
      g.world.teleport(me().entity, map, x, y, 'down');
    },
    stand(tx, ty, facing = 'down') { g.world.teleport(me().entity, me().entity.mapId, tx * TILE + 8, ty * TILE + 14, facing); },
    hold(id, qty = 1, quality) {
      const inv = me().inventory;
      for (let i = 0; i < 12; i++) { const s = inv.get(i); if (s?.id === id && (quality === undefined || s.quality === quality)) { me().setHotbar(i); return; } }
      inv.set(11, { id, qty, ...(quality ? { quality } : {}) } as never); me().setHotbar(11);
    },
    emptyHands() { me().inventory.set(10, null); me().setHotbar(10); },
    use: (tx, ty, charge = 0) => g.net.call('player.use', { tx, ty, charge }),
    interact: (tx, ty) => g.net.call('player.interact', { tx, ty }),
    call: (a, args) => g.net.call(a, args ?? {}) as never,
    secs(s) { t.run(s); },
    minutes(m, speed = 10) { g.clock.speed = speed; t.run(Math.max(0.6, (m * 0.75) / speed)); g.clock.speed = 1; },
    async night() { await t.endDay(); await t.flush(); },
    count: (id) => me().inventory.count(id),
    map: (id) => g.world.map(id ?? me().entity.mapId),
    errors: () => t.errors.map((e) => `[${e.kind}] ${e.path}: ${e.message}`.slice(0, 400)),
  };
  return h;
}

export type { GameSystem };
