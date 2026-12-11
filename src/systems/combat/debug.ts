/** Debug console commands: `monster <id> [n]` (and `spawn <monsterId> [n]`), `boss <id> [echo]`, `godmode`, `foes`. */
import type { Game } from '@/core/game';
import { BOSS_SCRIPTS } from '@/content/monsters/depths_bosses';
import { spawnMonster } from './mobs';
import { monstersOn, type Runtime } from './runtime';

function near(game: Game, n: number, i: number, r = 44): { x: number; y: number; mapId: string } {
  const e = game.player.entity;
  const a = -Math.PI / 2 + (n > 1 ? (i / n) * Math.PI * 2 : 0);
  return { x: e.x + Math.cos(a) * (r + (n > 1 ? 6 * i : 0)), y: e.y + Math.sin(a) * (r + (n > 1 ? 6 * i : 0)), mapId: e.mapId };
}

export function spawnCommand(rt: Runtime, args: string[]): string {
  const game = rt.game;
  const [id, cnt, ...rest] = args;
  if (!id) return `usage: monster <monsterId> [n] [awake]  ids: ${game.content.monsters.ids().join(', ')}`;
  if (!game.net.isAuthority) return 'monsters can only be spawned by the host';
  if (!game.content.monsters.find(id)) return `unknown monster "${id}"`;
  const n = Math.min(30, Math.max(1, Number(cnt) || 1));
  const ids: number[] = [];
  for (let i = 0; i < n; i++) {
    const p = near(game, n, i);
    const e = spawnMonster(rt, p.mapId, id, p.x, p.y, { awake: rest.includes('awake') });
    if (e) ids.push(e.id);
  }
  return `spawned ${ids.length} ${id}: #${ids.join(', #')}`;
}

export function registerCommands(rt: Runtime): void {
  const game = rt.game;
  const d = game.debug;
  d.command('monster', 'monster <monsterId> [n] [awake] - spawn monsters around the player (combat; authority)', (a) => spawnCommand(rt, a));
  d.command('boss', 'boss <bossId> [echo] - spawn a Depths guardian 72 px above the player (combat)', ([id, echo]) => {
    if (!game.net.isAuthority) return 'host only';
    const ids = game.content.monsters.all().filter((m) => m.boss).map((m) => m.id);
    if (!id || !ids.includes(id)) return `usage: boss <id>  ids: ${ids.join(', ')}`;
    const e = game.player.entity;
    const m = spawnMonster(rt, e.mapId, id, e.x, e.y - 72, { echo: echo === 'echo' ? true : echo === 'fresh' ? false : undefined });
    return m ? `boss ${id} #${m.id}${m.data.echo ? ' (echo)' : ''} - script ${BOSS_SCRIPTS[id]?.id ?? '?'}` : 'failed';
  });
  d.command('godmode', 'godmode [on|off] - the local player takes no damage (combat; authority)', ([v]) => {
    if (!game.net.isAuthority) return 'host only';
    const pid = game.net.localId;
    const on = v === 'on' ? true : v === 'off' ? false : !rt.session.value.god?.[pid];
    rt.session.update((s) => { if (on) s.god[pid] = true; else delete s.god[pid]; });
    return `godmode ${on ? 'on' : 'off'}`;
  });
  d.command('foes', 'foes - list monsters on the current map with state and hp (combat)', () => {
    const list = monstersOn(game, game.world.current.id);
    return list.length ? list.map((e) => `#${e.id} ${e.data.m} ${e.data.st} ${e.data.hp}/${e.data.mhp} @${Math.round(e.x)},${Math.round(e.y)}`).join('\n') : 'no monsters here';
  });
  d.command('killall', 'killall - remove every monster on the current map (combat; authority)', () => {
    if (!game.net.isAuthority) return 'host only';
    const list = monstersOn(game, game.world.current.id);
    for (const e of list) game.world.despawn(e);
    return `removed ${list.length}`;
  });
}

interface DebugWithList { list?(): { name: string; help: string; fn: (a: string[]) => unknown }[] }

/** Wrap the devtools `spawn <kind>` command so `spawn <monsterId> [n]` works too (called at session start). */
export function wrapSpawn(rt: Runtime): void {
  const d = rt.game.debug as unknown as DebugWithList & Game['debug'];
  const prev = d.list?.().find((c) => c.name === 'spawn');
  if (prev && (prev.fn as { combat?: boolean }).combat) return;
  const fn = (a: string[]) => {
    if (a[0] && rt.game.content.monsters.find(a[0])) return spawnCommand(rt, a);
    return prev ? prev.fn(a) : spawnCommand(rt, a);
  };
  (fn as { combat?: boolean }).combat = true;
  d.command('spawn', `${prev ? prev.help : 'spawn <monsterId> [n]'} | spawn <monsterId> [n] (combat)`, fn);
}
