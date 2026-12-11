/** Debug commands added by the dev tools (on top of the kernel's time/give/warp/...). */
import type { Game } from '@/core/game';
import type { Json } from '@/core/types';
import type { Completer } from './console';
import { showSprite } from './panels';
import { runScenario, scenarioIds } from './scenario';

export const SHOT_TIMES = ['0630', '1000', '1300', '1730', '1930', '2100', '2330'];
const KINDS = ['npc', 'animal', 'monster', 'critter', 'drop'];

export interface CommandHooks { togglePerf(): boolean; toggleOverlay(): boolean }

/** Parse `key=value` words into JSON data (numbers/booleans coerced). */
function kv(words: string[]): Record<string, Json> {
  const out: Record<string, Json> = {};
  for (const w of words) {
    const i = w.indexOf('='); if (i <= 0) continue;
    const v = w.slice(i + 1);
    out[w.slice(0, i)] = v === 'true' ? true : v === 'false' ? false : v !== '' && Number.isFinite(Number(v)) ? Number(v) : v;
  }
  return out;
}

export function registerCommands(game: Game, hooks: CommandHooks): Record<string, Completer> {
  const g = game as Partial<Game>;
  const d = game.debug;
  const world = () => { if (!g.world) throw new Error('no world service'); return g.world; };
  const local = () => { const p = g.player; if (!p?.entity) throw new Error('no local player'); return p; };

  d.command('spawn', 'spawn <entityKind> [n] [key=value ...] - spawn entities next to the player (authority)', ([kind, ...rest]) => {
    if (!kind) return `usage: spawn <kind> [n] [key=value]  kinds: ${KINDS.join(', ')} (+ any registered)`;
    const w = world(); const p = local();
    if (!w.entityKinds.get(kind)) return `unknown entity kind "${kind}" (registered by systems; common: ${KINDS.join(', ')})`;
    const n = Math.min(50, Math.max(1, Number(rest[0]) || 1));
    const data = kv(rest);
    const ids: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2; const r = 20 + 6 * i;
      ids.push(w.spawn({ kind, mapId: p.entity.mapId, x: p.entity.x + Math.cos(a) * r, y: p.entity.y + Math.sin(a) * r, data }).id);
    }
    return `spawned ${n} ${kind}: #${ids.join(', #')}`;
  });

  d.command('place', 'place <objectId> [tx ty] [key=value ...] - place an object at the player target (authority)', ([id, ...rest]) => {
    if (!id) return 'usage: place <objectId> [tx ty]';
    const w = world(); const p = local();
    const map = w.map(p.entity.mapId);
    const hasXY = rest.length >= 2 && Number.isFinite(Number(rest[0])) && Number.isFinite(Number(rest[1]));
    const tx = hasXY ? Number(rest[0]) : p.target.tx; const ty = hasXY ? Number(rest[1]) : p.target.ty;
    const known = game.content.objects.has(id);
    if (!map.canPlace(id, tx, ty)) return `cannot place ${id} at ${tx},${ty} (blocked or unbuildable)`;
    const o = map.placeObject(id, tx, ty, kv(rest));
    return o ? `placed ${id} #${o.uid} at ${tx},${ty}${known ? '' : ' (unknown object id: placeholder!)'}` : `placeObject refused ${id} at ${tx},${ty}`;
  });

  d.command('tp', 'tp <map> [spot | tx ty] - travel the local player', ([map, a, b]) => {
    const w = world();
    if (!map) return `on ${w.current?.id}`;
    if (!w.hasMap(map)) return `unknown map "${map}" (try: maps)`;
    if (a && b === undefined && !Number.isFinite(Number(a))) {
      const m = w.map(map);
      if (!m.spot(a)) return `no spot "${a}" on ${map}; spots: ${m.spots.map((s) => s.name).join(', ')}`;
    }
    const to = b !== undefined ? { tx: Number(a), ty: Number(b) } : a ? { spot: a } : {};
    return w.travel(map, to, { transition: 'none' }).then(() => `on ${map}`);
  });

  d.command('maps', 'maps - list map ids ([L] loaded, [T] template)', () => {
    const loaded = new Set(g.world?.loaded().map((m) => m.id.split(':')[0]) ?? []);
    return game.content.maps.all().map((m) => `${loaded.has(m.id) ? '[L]' : '   '}${m.template ? '[T]' : '   '} ${m.id}  ${m.name} (${m.width}×${m.height}, ${m.kind})`);
  });

  d.command('spots', 'spots [map] - list named spots of a map (default: current)', ([id]) => {
    const w = world(); const m = id ? w.map(id) : w.current;
    if (!m) return 'no map';
    return [`${m.id}: ${m.spots.length} spots, ${m.warps.length} warps`, ...m.spots.map((s) => `  ${s.name.padEnd(28)} ${s.tx},${s.ty}${s.facing ? ` ${s.facing}` : ''}`),
      ...m.warps.map((wp) => `  warp ${wp.kind} ${wp.area.x},${wp.area.y} ${wp.area.w}×${wp.area.h} → ${wp.to.map}${wp.to.spot ? `@${wp.to.spot}` : ''}`)];
  });

  d.command('items', 'items [filter] - list item ids matching id/name/category', ([f]) => {
    const q = (f ?? '').toLowerCase();
    const list = game.content.items.all().filter((i) => !q || i.id.includes(q) || i.name.toLowerCase().includes(q) || i.category === q);
    return [...list.slice(0, 60).map((i) => `${i.id.padEnd(28)} ${i.name.padEnd(24)} ${i.category.padEnd(14)} ${i.price}g`), `${list.length} item${list.length === 1 ? '' : 's'}${list.length > 60 ? ' (first 60)' : ''}`];
  });

  d.command('sprite', 'sprite <id> - show a sprite and its frames in a floating panel', ([id]) => (id ? showSprite(game, id) : 'usage: sprite <id>'));

  d.command('missing', 'missing - sprite/sfx ids requested so far that do not exist', () => {
    const sprites = [...new Set([...(g.sprites?.missing() ?? []), ...(g.renderer?.missing?.() ?? [])])].sort();
    const audio = ((g.audio as unknown as { missing?(): string[] } | undefined)?.missing?.() ?? []).sort();
    return [`sprites (${sprites.length}): ${sprites.join(', ') || '-'}`, `audio (${audio.length}): ${audio.join(', ') || '-'}`];
  });

  d.command('perf', 'perf - toggle the frame-time graph', () => (hooks.togglePerf() ? 'perf graph on' : 'perf graph off'));
  d.command('overlay', 'overlay - toggle the F3 overlay', () => (hooks.toggleOverlay() ? 'overlay on' : 'overlay off'));

  let shot = -1;
  d.command('shots', `shots [hhmm] - cycle the time of day for screenshots (${SHOT_TIMES.join(' ')})`, ([t]) => {
    if (t) return d.run(`time ${t}`);
    shot = (shot + 1) % SHOT_TIMES.length;
    d.run('freeze 1');
    return `${d.run(`time ${SHOT_TIMES[shot]}`)} (${shot + 1}/${SHOT_TIMES.length}, clock frozen)`;
  });

  d.command('scenario', 'scenario <id> - run a tools/scenario/<id>.ts scenario now; no args lists them', ([id]) => {
    if (!id) return scenarioIds().join(', ') || 'no scenarios';
    return runScenario(game, id).then(() => {
      const w = window as unknown as { __scenarioError?: string };
      return w.__scenarioError ? `scenario ${id} failed: ${w.__scenarioError}` : `scenario ${id} done`;
    });
  });

  // ---- argument completion
  const maps = () => game.content.maps.ids();
  const items = () => game.content.items.ids();
  const objects = () => game.content.objects.ids();
  const sprites = () => (g.sprites ? [...g.sprites.atlas.sprites.keys()] : []);
  return {
    tp: (_w, i, words) => (i === 0 ? maps() : i === 1 ? spotsOf(words[1]) : []),
    warp: (_w, i) => (i === 0 ? maps() : []),
    spots: (_w, i) => (i === 0 ? maps() : []),
    give: (_w, i) => (i === 0 ? items() : []),
    items: () => [...new Set(game.content.items.all().map((x) => x.category))],
    place: (_w, i) => (i === 0 ? objects() : []),
    sprite: (_w, i) => (i === 0 ? sprites() : []),
    spawn: (_w, i) => (i === 0 ? KINDS : []),
    scenario: (_w, i) => (i === 0 ? scenarioIds() : []),
    season: () => ['spring', 'summer', 'autumn', 'winter'],
    weather: () => ['clear', 'cloudy', 'mist', 'rain', 'storm', 'snow', 'wind'],
    shots: () => SHOT_TIMES,
    help: () => [],
  };

  function spotsOf(map: string): string[] {
    try { return g.world?.hasMap(map) ? g.world.map(map).spots.map((s) => s.name) : []; } catch { return []; }
  }
}
