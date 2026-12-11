/**
 * System `skills` — the six per-player skills (crafting.md §9): xp from every 'skill:xp' event (alias mining→delving),
 * levels from the SkillDef curves, level-up fanfare, perk choices at 5 and 10, level/perk/buff effects (the modifier
 * registry, stat bonuses, sale perks via `day`, event-driven perks), the Skills tab, the 'skill' condition resolver.
 * See README.md for the hook call sites other systems should use.
 */
import type { SkillsApi } from '@/core/apis';
import { defineSystem, type Game } from '@/core/game';
import { ActionError } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { SkillDef } from '@/core/schema';
import type { PlayerId, Unsub } from '@/core/types';
import { CONTRIBUTORS, MODIFIER_KEYS, combine, saleMultiplier, statBonus, type Contributor, type SkillQuery } from './effects';
import {
  canonSkill, cleanXp, levelForXp, parsePending, pendingKey, perkLevels, perkOptions, progressOf, recipesAt, SKILL_ORDER,
  type SkillProgress,
} from './logic';
import { drawGlow, registerPerkEvents } from './perks-events';
import { registerLevelUpUi } from './ui-levelup';
import { registerSkillsTab } from './ui-tab';

export * from './logic';
export { MODIFIER_KEYS, SALE_PERKS, toolSkill } from './effects';

/** Per-player store `skills` (public: co-op players can see each other's levels). */
export interface SkillsState {
  /** Total xp per canonical skill id. */
  xp: Record<string, number>;
  /** Perk ids chosen ('farming.5a'). */
  perks: string[];
  /** Perk choices waiting: 'farming:5'. */
  pending: string[];
  /** Last level-up (drives the local fanfare): seq increments per level gained. */
  fan: { seq: number; skill: string; level: number; recipes: string[] };
}

declare module '@/core/apis' {
  interface SkillsApi {
    /** Level + progress towards the next one. */
    progress(player: IPlayer | PlayerId, skill: string): SkillProgress;
    /** Level plus the matching buff/gear stat (farming, foraging, fishing, teacraft, `mining` for delving). Use for
     *  level-based NUMBERS (quality, energy); never for recipes/perks/gates (BUFF CATALOGUE §7). */
    effectiveLevel(player: IPlayer | PlayerId, skill: string): number;
    perks(player: IPlayer | PlayerId): readonly string[];
    /** Perk choices waiting for this player. */
    pendingPerks(player: IPlayer | PlayerId): { skill: string; level: number }[];
    /** (local) Choose a perk (action `skills.choosePerk`). */
    choosePerk(skill: string, perk: string): Promise<{ ok: boolean }>;
    /** Number modifier by key (see MODIFIER_KEYS / README): neutral 1 for multipliers, 0 for additive keys. */
    modifier(player: IPlayer | PlayerId, key: string): number;
    /** Add a contributor to a modifier key (festival xp boost, gear effects ...). */
    addModifier(key: string, fn: (player: IPlayer) => number | undefined): Unsub;
    /** Permanent stat bonus from levels/perks for `IPlayer.stat(key)` (maxHealth, defense). */
    statBonus(player: IPlayer | PlayerId, key: string): number;
    /** (authority) Grant xp directly (same as emitting 'skill:xp'). */
    grant(player: IPlayer | PlayerId, skill: string, amount: number, source?: string): void;
    /** Sale perks of a seller for one item (Tiller, Herder, Crocksmith, Angler, Tea Master) - the crate applies them
     *  through `day.addValueModifier`; shops call this for what a player sells at a counter. 1 = none. */
    saleMultiplier(player: IPlayer | PlayerId, def: import('@/core/schema').ItemDef): number;
    /** Skill defs in display order. */
    defs(): SkillDef[];
    /** (local) Open the menu on the Skills tab (or the perk chooser if one is pending). */
    open(): void;
  }
}

const pidOf = (p: IPlayer | PlayerId): PlayerId => (typeof p === 'string' ? p : p.id);
const EMPTY: SkillsState = { xp: {}, perks: [], pending: [], fan: { seq: 0, skill: '', level: 0, recipes: [] } };
const started = new WeakMap<Game, { tab: boolean; day: boolean }>();
const internals = new WeakMap<Game, { api: SkillsApi; ui: ReturnType<typeof registerLevelUpUi> | null }>();

declare module '@/core/events' {
  interface GameEvents {
    /** A player reached a new level (authority; also derivable from the replicated `skills` store). */
    'skill:level': { player: PlayerId; skill: string; level: number; from: number };
    /** A player chose a perk (authority). */
    'skill:perk': { player: PlayerId; skill: string; perk: string };
  }
}

export default defineSystem<SkillsApi>({
  id: 'skills',
  init(game) {
    const store = game.state.perPlayer<SkillsState>('skills', () => ({ xp: {}, perks: [], pending: [], fan: { seq: 0, skill: '', level: 0, recipes: [] } }), { version: 1, public: true });
    const extra = new Map<string, ((p: IPlayer) => number | undefined)[]>();
    const builtins = new Map<string, Contributor[]>();
    for (const [k, fn] of CONTRIBUTORS) { const a = builtins.get(k) ?? []; a.push(fn); builtins.set(k, a); }

    const defs = (): SkillDef[] => {
      const all = game.content.skills.all();
      const order = (d: SkillDef) => { const i = (SKILL_ORDER as readonly string[]).indexOf(d.id); return i < 0 ? 99 : i; };
      return [...all].sort((a, b) => order(a) - order(b));
    };
    const defOf = (skill: string): SkillDef | undefined => game.content.skills.find(canonSkill(skill));
    const stateOf = (p: IPlayer | PlayerId): Readonly<SkillsState> => {
      try { return store.of(pidOf(p)).value ?? EMPTY; } catch { return EMPTY; }
    };
    const xpOf = (p: IPlayer | PlayerId, skill: string): number => stateOf(p).xp[canonSkill(skill)] ?? 0;
    const levelOf = (p: IPlayer | PlayerId, skill: string): number => {
      const d = defOf(skill);
      return d ? levelForXp(xpOf(p, skill), d.xp) : 0;
    };
    const hasPerk = (p: IPlayer | PlayerId, perk: string): boolean => stateOf(p).perks.includes(perk);
    const playerOf = (p: IPlayer | PlayerId): IPlayer | undefined => (typeof p === 'string' ? game.players?.get(p) : p);
    const statOf = (p: IPlayer | PlayerId, key: string): number => {
      const pl = playerOf(p);
      if (!pl) return 0;
      try { return pl.stat(key) || 0; } catch { return 0; }
    };
    const buffKey = (skill: string): string => (canonSkill(skill) === 'delving' ? 'mining' : canonSkill(skill));
    const effective = (p: IPlayer | PlayerId, skill: string): number => {
      let b = statOf(p, buffKey(skill));
      if (canonSkill(skill) === 'delving') b += statOf(p, 'delving');
      return Math.max(0, levelOf(p, skill) + b);
    };
    const query = (p: IPlayer | PlayerId): SkillQuery => ({
      level: (s) => levelOf(p, s), eff: (s) => effective(p, s), perk: (id) => hasPerk(p, id), stat: (k) => statOf(p, k),
    });
    const modifier = (p: IPlayer | PlayerId, key: string): number => {
      const vals: number[] = [];
      const q = query(p);
      for (const fn of builtins.get(key) ?? []) { try { const v = fn(q); if (v !== undefined) vals.push(v); } catch { /* bad contributor */ } }
      const pl = playerOf(p);
      if (pl) for (const fn of extra.get(key) ?? []) { try { const v = fn(pl); if (v !== undefined) vals.push(v); } catch { /* */ } }
      return combine(key, vals);
    };

    // ---------------------------------------------------------------- xp (authority)
    const grant = (p: IPlayer | PlayerId, skillIn: string, amountIn: number, source?: string): void => {
      if (!game.net.isAuthority) return;
      const skill = canonSkill(String(skillIn ?? ''));
      const def = defOf(skill);
      const raw = cleanXp(amountIn);
      if (!def || raw <= 0) return;
      const pid = pidOf(p);
      let s;
      try { s = store.of(pid); } catch { return; }
      const amount = Math.max(1, Math.round(raw * Math.max(0, modifier(pid, `xp.${skill}`))));
      const before = s.value.xp[skill] ?? 0;
      const fromLvl = levelForXp(before, def.xp);
      const toLvl = levelForXp(before + amount, def.xp);
      const learned: string[] = [];
      s.update((d) => {
        d.xp[skill] = before + amount;
        for (let l = fromLvl + 1; l <= toLvl; l++) {
          if (perkLevels(def).includes(l) && !d.pending.includes(pendingKey(skill, l)) && !perkOptions(def, l).some((o) => d.perks.includes(o.perk))) d.pending.push(pendingKey(skill, l));
          learned.push(...recipesAt(def, l));
        }
        if (toLvl > fromLvl) d.fan = { seq: (d.fan?.seq ?? 0) + 1, skill, level: toLvl, recipes: learned.slice(0, 12) };
      });
      if (toLvl <= fromLvl) return;
      game.debug.log('skills', `${pid} ${skill} ${fromLvl} -> ${toLvl} (${source ?? ''})`);
      if (game.systems.has('crafting') && learned.length) {
        // Quietly: ONE summary toast per level-up instead of one per recipe (the banner lists them too).
        const c = game.systems.get('crafting');
        let fresh: string[] = [];
        try {
          if (typeof c.learnQuiet === 'function') fresh = c.learnQuiet(pid, learned);
          else for (const r of learned) { try { c.learn(pid, r); } catch { /* unknown recipe */ } }
        } catch { /* unknown recipe */ }
        if (fresh.length) {
          const name = (id: string) => { const r = game.content.recipes.find(id); return r ? (game.content.items.find(r.output.id)?.name ?? id) : id; };
          const text = fresh.length === 1 ? `New recipe learned: ${name(fresh[0]!)}!`
            : `${fresh.length} new recipes: ${fresh.slice(0, 3).map(name).join(', ')}${fresh.length > 3 ? ` and ${fresh.length - 3} more` : ''}.`;
          try { playerOf(pid)?.notify(text, { kind: 'good', icon: `item.${game.content.recipes.find(fresh[0]!)?.output.id ?? ''}` }); } catch { /* */ }
        }
      }
      // sparkle burst on the player (authority positional fx are mirrored to everyone on that map)
      const pl = playerOf(pid);
      try {
        const e = pl?.entity;
        if (e) {
          game.fx?.emit('sparkle', e.x, e.y - 14, { mapId: e.mapId, count: 18, spread: Math.PI * 2, speed: 40 });
          game.audio?.sfx('level.up', { x: e.x, y: e.y, mapId: e.mapId, volume: 0.5 });
        }
      } catch { /* fx optional */ }
      game.events.emit('skill:level', { player: pid, skill, level: toLvl, from: fromLvl });
    };

    game.events.onAuthority('skill:xp', (e) => { grant(e.player, e.skill, e.amount, e.source); }, 100);

    const choose = game.net.action('skills.choosePerk', (ctx, a: { skill: string; perk: string }) => {
      const skill = canonSkill(String(a?.skill ?? ''));
      const def = defOf(skill);
      if (!def) throw new ActionError('No such skill.', 'bad_args');
      const s = store.of(ctx.player.id);
      const key = s.value.pending.find((k) => { const p = parsePending(k); return p?.skill === skill && perkOptions(def, p.level).some((o) => o.perk === a.perk); });
      if (!key) throw new ActionError('That path is not open to you yet.', 'refused');
      s.update((d) => {
        d.pending = d.pending.filter((k) => k !== key);
        if (!d.perks.includes(a.perk)) d.perks.push(a.perk);
      });
      game.events.emit('skill:perk', { player: ctx.player.id, skill, perk: a.perk });
      return { ok: true };
    });

    // ---------------------------------------------------------------- conditions, effects
    game.conditions.resolver('skill', (p, skill) => levelOf(p, skill));
    const api: SkillsApi = {
      level: levelOf,
      xp: xpOf,
      hasPerk,
      progress: (p, skill) => { const d = defOf(skill); return progressOf(xpOf(p, skill), d?.xp ?? []); },
      effectiveLevel: effective,
      perks: (p) => stateOf(p).perks,
      pendingPerks: (p) => stateOf(p).pending.map(parsePending).filter((x): x is { skill: string; level: number } => !!x),
      choosePerk: (skill, perk) => choose({ skill, perk }),
      modifier,
      addModifier: (key, fn) => {
        const a = extra.get(key) ?? [];
        a.push(fn); extra.set(key, a);
        return () => { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
      },
      statBonus: (p, key) => statBonus({ level: (s) => levelOf(p, s), eff: (s) => levelOf(p, s), perk: (id) => hasPerk(p, id), stat: () => 0 }, key),
      grant,
      saleMultiplier: (p, def) => saleMultiplier((id) => hasPerk(p, id), def),
      defs,
      open: () => { ui?.open(); },
    };
    registerPerkEvents(game, api);
    const ui = game.ui ? registerLevelUpUi(game, api, store) : null;
    internals.set(game, { api, ui });

    game.debug.command('xp', 'xp <skill> <amount> [player] - grant skill xp', (args) => {
      const [skill, n, who] = args;
      grant(who ?? game.net.localId, skill ?? 'farming', Number(n ?? 100), 'debug');
      return `${canonSkill(skill ?? 'farming')} → level ${levelOf(who ?? game.net.localId, skill ?? 'farming')}`;
    });
    game.debug.command('skills', 'skills - levels, xp and perks of the local player', () =>
      defs().map((d) => `${d.id} L${levelOf(game.net.localId, d.id)} (${xpOf(game.net.localId, d.id)}xp)`).join(', ') +
      ` | perks: ${stateOf(game.net.localId).perks.join(', ') || '-'} | pending: ${stateOf(game.net.localId).pending.join(', ') || '-'}`);
    void MODIFIER_KEYS;
    return api;
  },

  start(game) {
    const st = started.get(game) ?? { tab: false, day: false };
    started.set(game, st);
    const it = internals.get(game);
    if (!it) return;
    if (!st.day && game.systems.has('day')) {
      try {
        const day = game.systems.get('day') as unknown as { addValueModifier?(fn: (s: unknown, def: import('@/core/schema').ItemDef, by: PlayerId | null) => number): Unsub };
        day.addValueModifier?.((_s, def, by) => (by ? saleMultiplier((id) => it.api.hasPerk(by, id), def) : 1));
        st.day = true;
      } catch (e) { game.debug.log('skills', 'day value modifier failed', e); }
    }
    if (!st.tab && game.systems.has('menu')) {
      try { registerSkillsTab(game, it.api); st.tab = true; } catch (e) { game.debug.log('skills', 'menu tab failed', e); }
    }
    it.ui?.reset();
  },

  update(_dt, game) { internals.get(game)?.ui?.tick(); },
  draw(game) { const it = internals.get(game); if (it) drawGlow(game, it.api); },
});

