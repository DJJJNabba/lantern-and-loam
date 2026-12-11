/** Debug console commands of the npc system: `npc`, `npc <id>`, `npc tp`, `npc hearts`, `npc devday`, `npc talk|gift`, `social`. */
import type { Game } from '@/core/game';
import { DEV_VILLAGE_SCHEDULES } from '@/content/maps/dev_village';
import type { Villagers } from './agents';
import type { Bonds } from './bonds';
import { bondsOf } from './friendship';
import type { Talk } from './talk';
import { OFFSTAGE, PTS_PER_BOND } from './types';

const hhmm = (m: number): string => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;

export function registerDebug(game: Game, v: Villagers, bonds: Bonds, talk: Talk, override: (id: string, stops: typeof DEV_VILLAGE_SCHEDULES[string] | null, sticky: boolean) => void, openSocial: () => void): void {
  const info = (id: string): string => {
    const a = v.agent(id);
    if (!a) return `${id}: unknown villager`;
    const cur = a.stops[a.stop];
    const next = a.stops[a.stop + 1];
    const where = a.map === OFFSTAGE ? 'away (offstage)' : `${a.map} ${a.tx},${a.ty}${a.arrived ? '' : ' (walking)'}`;
    const ent = v.entityOf(id);
    return [
      `${id} [${a.plan}] at ${where}`,
      `  doing: ${a.arrived ? a.doing ?? 'idle' : 'walking'}${cur ? ` @ ${cur.map}/${cur.spot} since ${hhmm(cur.time)}` : ' (home)'}`,
      `  next: ${next ? `${hhmm(next.time)} ${next.map}/${next.spot} ${next.doing ?? ''}` : '-'}`,
      `  entity: ${ent ? `#${ent.id} ${ent.anim}.${ent.facing}` : 'none'}${v.isHeld(id) ? ' (held)' : ''}`,
      `  route: ${v.describe(id)}`,
      `  you: ${bondsOf(bonds.get(game.player, id)?.pts ?? 0)} bonds, ${bonds.status(game.player, id)}`,
    ].join('\n');
  };
  game.debug.command('npc', 'npc [id] | npc tp <id> <map> <spot> | npc hearts <id> <n> | npc devday [off] | npc talk <id> [quiet] | npc gift <id> <item> [quiet] | npc say <id> <index|intro|again|text>', (args) => {
    const [a0, a1, a2, a3] = args;
    if (!a0) {
      return game.content.npcs.all().map((d) => {
        const a = v.agent(d.id);
        return `${d.id.padEnd(9)} ${a ? (a.map === OFFSTAGE ? 'away' : `${a.map} ${a.tx},${a.ty} ${a.arrived ? a.doing ?? '' : '→'}`) : '-'}`;
      }).join('\n');
    }
    if (a0 === 'tp') {
      if (!a1 || !a2) return 'usage: npc tp <id> <map> <spot>';
      const t = v.resolve(a2, a3 ?? 'default');
      if (!t) return `no spot ${a3} on ${a2}`;
      v.teleport(a1, t.map, t.tx, t.ty, t.facing);
      return info(a1);
    }
    if (a0 === 'hearts') {
      if (!a1 || a2 === undefined) return 'usage: npc hearts <id> <n>';
      const want = Math.max(0, Math.min(10, Number(a2))) * PTS_PER_BOND;
      const cur = bonds.get(game.player, a1)?.pts ?? 0;
      bonds.edit(game.player, a1, (f) => { f.met = true; });
      bonds.add(game.player, a1, want - cur, 'debug');
      return `${a1}: ${bonds.hearts(game.player, a1)} bonds`;
    }
    if (a0 === 'devday') {
      for (const [id, stops] of Object.entries(DEV_VILLAGE_SCHEDULES)) override(id, a1 === 'off' ? null : stops, true);
      return a1 === 'off' ? 'dev schedules cleared' : `dev schedules on for ${Object.keys(DEV_VILLAGE_SCHEDULES).join(', ')}`;
    }
    if (a0 === 'say') {
      if (!a1) return 'usage: npc say <id> <index|intro|again|text...>';
      return talk.preview(a1, args.slice(2).join(' ') || '0');
    }
    const quiet = args.includes('quiet');
    if (a0 === 'talk') {
      if (!a1) return 'usage: npc talk <id> [quiet]';
      talk.quiet = quiet;
      try { const p = talk.talk(game.player, a1, false); if (quiet) v.setTalking(a1, null); return p ? p.pages.join(' / ') : 'busy'; } finally { talk.quiet = false; }
    }
    if (a0 === 'gift') {
      if (!a1 || !a2) return 'usage: npc gift <id> <item>';
      if (!game.content.items.has(a2)) return `unknown item ${a2}`;
      game.player.give(a2, 1, { silent: true });
      talk.quiet = quiet;
      try {
        const p = talk.gift(game.player, a1, { id: a2 });
        if (quiet) v.setTalking(a1, null);
        return p ? `${p.taste ?? p.kind}: ${p.pages.join(' / ')}` : 'busy';
      } finally { talk.quiet = false; }
    }
    return info(a0);
  });
  game.debug.command('social', 'social - open the Social page', () => { openSocial(); return 'ok'; });
}
