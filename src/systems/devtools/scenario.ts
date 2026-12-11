/**
 * Scenario runner: `?scenario=<id>` loads tools/scenario/<id>.ts (default export `{ id, params?, run(game, h) }`),
 * applies its params (URL params win), runs it, then sets `window.__scenarioDone = true` (or `__scenarioError`).
 */
import type { Game } from '@/core/game';
import type { Scenario, ScenarioHelpers } from '../../../tools/scenario/_lib';

const MODULES = import.meta.glob('/tools/scenario/*.ts') as Record<string, () => Promise<{ default?: Scenario }>>;

interface ScenarioWindow { __scenarioDone?: boolean; __scenarioError?: string; __scenario?: string }

export function scenarioIds(): string[] {
  return Object.keys(MODULES).map((p) => /\/([^/]+)\.ts$/.exec(p)?.[1] ?? '').filter((id) => id && !id.startsWith('_')).sort();
}

export async function loadScenario(id: string): Promise<Scenario> {
  const path = Object.keys(MODULES).find((p) => p.endsWith(`/${id}.ts`));
  if (!path || id.startsWith('_')) throw new Error(`unknown scenario "${id}" (have: ${scenarioIds().join(', ') || 'none'})`);
  const mod = await MODULES[path]();
  const s = mod.default;
  if (!s || typeof s.run !== 'function') throw new Error(`tools/scenario/${id}.ts must default-export defineScenario({ id, run })`);
  return s;
}

export function helpers(game: Game): ScenarioHelpers {
  const g = game as Partial<Game>;
  return {
    cmd: (line) => game.debug.run(line),
    wait: (s) => new Promise((r) => setTimeout(r, s * 1000)),
    pickMap: (ids) => ids.find((id) => g.world?.hasMap(id) ?? game.content.maps.has(id)),
    travel: async (map, spot) => { if (g.world) await g.world.travel(map, spot ? { spot } : {}, { transition: 'none' }); },
    hud: (v) => { if (g.ui) g.ui.hud.visible = v; },
    log: (...a) => game.debug.log('scenario', ...a),
  };
}

/** Apply scenario params that the URL did not already set. */
async function applyParams(game: Game, params: Record<string, string>, h: ScenarioHelpers): Promise<void> {
  const url = game.debug.params;
  const p = Object.fromEntries(Object.entries(params).filter(([k]) => !(k in url)));
  const g = game as Partial<Game>;
  if (p.map || p.spot || p.tx !== undefined) {
    const map = p.map ?? url.map ?? g.world?.current?.id;
    if (map && g.world) {
      const to = p.tx !== undefined ? { tx: Number(p.tx), ty: Number(p.ty ?? 0) } : p.spot ? { spot: p.spot } : {};
      await g.world.travel(map, to, { transition: 'none' });
    }
  }
  for (const k of ['season', 'year', 'day', 'time'] as const) if (p[k]) h.cmd(`${k} ${p[k]}`);
  if (p.weather) h.cmd(`weather ${p.weather}`);
  if (p.freeze === '1') h.cmd('freeze 1');
  if (p.money) h.cmd(`money ${p.money}`);
  if (p.flags) for (const f of p.flags.split(',')) if (f.trim()) h.cmd(`flag ${f.trim()} 1`);
  if (p.give) for (const part of p.give.split(',')) { const [id, q] = part.split(':'); if (id) h.cmd(`give ${id} ${q ?? 1}`); }
  if (p.hud === '0') h.hud(false);
  if (p.cmd) h.cmd(p.cmd);
}

export async function runScenario(game: Game, id: string): Promise<void> {
  const w = window as unknown as ScenarioWindow;
  w.__scenario = id; w.__scenarioDone = false; w.__scenarioError = undefined;
  try {
    const s = await loadScenario(id);
    const h = helpers(game);
    await applyParams(game, s.params ?? {}, h);
    await s.run(game, h);
    game.debug.log('scenario', `${id} done`);
  } catch (e) {
    w.__scenarioError = (e as Error).message;
    game.debug.log('scenario', `${id} failed: ${(e as Error).message}`);
    console.error(`[devtools] scenario ${id} failed`, e);
  } finally {
    w.__scenarioDone = true;
  }
}
