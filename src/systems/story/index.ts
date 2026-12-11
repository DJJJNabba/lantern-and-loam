/**
 * System `story` (owner: scenes-c) — the glue that makes the main line playable end to end.
 *
 *  - State machine (authority): listens to standard events and keeps the staging flags (logic.ts `STORY_FLAGS`):
 *    the first relit lantern (`story.first_light.<rite>`), terrace milestones (Posy's letters), the post-game
 *    (`story.postgame` from the finale, or the morning after the Moon burns), the epilogue day's schedules.
 *  - Scenes: the defs live in src/content/cutscenes/story (registry `cutscenes`, read by the cutscenes system); this
 *    system adds their verbs (steps.ts), conditions (`story.auto`, `story.near`, `story.moon_ready`, `story.moon_eve`),
 *    the committer `story.finale_done`, Ottilie's letter beats (played after an `ottilie_*` letter is read) and the
 *    overlay (voice-over letters, epilogue card, paper-scroll credits).
 *  - Post-game: the Wardens keep watch beside their lanterns at night; the "Lanterns Kept" almanac page (LoreDef).
 * Scenes trigger by themselves only in real sessions (title flow / saves / co-op) or with `?story=1` (README).
 */
import type { RitesApi } from '@/core/apis';
import { defineSystem, type Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { LoreDef, MailDef } from '@/core/schema/story';
import { TILE, type Json } from '@/core/types';
import { ACCENT, NINE } from '@/content/cutscenes/story/_lib';
import { phaseOf, stairYear, STORY_FLAGS, type StoryPhase } from './logic';
import { registerOverlay } from './overlay';
import { registerSteps } from './steps';

export { phaseOf, STORY_FLAGS, stairYear } from './logic';
export type { StoryPhase } from './logic';

export interface StoryApi {
  /** Do story scenes trigger by themselves in this session? */
  readonly auto: boolean;
  /** Force automatic scenes on/off for this session (tests, scenarios); null = default rule. */
  setAuto(on: boolean | null): void;
  /** Where the main line stands. */
  phase(): StoryPhase;
  /** Lanterns 1-8 relit. */
  litCount(): number;
  /** (local) Play a story scene now (records it as seen). */
  play(id: string): Promise<void>;
}

declare module '@/core/game' {
  interface SystemApis { story: StoryApi }
}

const SEASONS = ['Mistbloom', 'Highsun', 'Lanternfall', 'Stillsnow'];
/** Clock minute of the first controllable moment of a new game (06:10). */
export const OPENING_MINUTES = 6 * 60 + 10;
/** The co-op guest's welcome beat (scene id; played on join, once per player). */
export const WELCOME_ID = 'story.welcome';
const LANTERN_NAME: Record<string, string> = {
  loam: 'Lantern of Loam', leaf: 'Lantern of Leaf', stream: 'Lantern of Stream', grove: 'Lantern of Grove', hearth: 'Lantern of Hearth',
  stone: 'Lantern of Stone', herd: 'Lantern of Herd', craft: 'Lantern of Craft', moon: 'Lantern of Moon',
};

const TERRACE_MAIL: MailDef[] = [
  {
    id: 'story.terrace.2', from: 'Posy', subject: 'Your middle step',
    body: 'Saw the new wall on your middle step from my porch, straight as a ruler.\n\nTilly\'s walls leaned like old men at a gate and she was proud of every one of them. Yours will lean too, in sixty years. That\'s how you\'ll know they held.\n\n- Posy',
  },
  {
    id: 'story.terrace.3', from: 'Posy', subject: 'All three steps',
    body: 'Ilka says the top wall\'s done. That\'s the whole farm stood up again, all three steps. I walked up to look and had to sit on the new wall a while. Only for the view.\n\n- Posy\n\nP.S. The Lark\'s Ribbon up there will want the light now. Clear round it.',
  },
];

function riteOfLantern(o: { type: string; state: Record<string, Json> }): string | null {
  const s = o.state ?? {};
  if (typeof s.rite === 'string') return s.rite;
  if (typeof s.lantern === 'string') return s.lantern;
  const m = /lantern_([a-z]+)$/.exec(o.type);
  return m ? m[1] : null;
}

export default defineSystem<StoryApi>({
  id: 'story',
  deps: ['cutscenes', 'rites', 'quests'],
  init(game) {
    const g = game as Partial<Game>;
    const rites = (): RitesApi | null => (game.systems.has('rites') ? game.systems.get('rites') : null);
    const lit = (id: string): boolean => game.flags.has(`rite.${id}`) || !!rites()?.lit(id);
    const litCount = (): number => NINE.filter((n) => n.rite !== 'moon' && lit(n.rite)).length;

    // ---------------------------------------------------------------- when may scenes start by themselves
    let kind: string | null = null;
    let force: boolean | null = null;
    const auto = (): boolean => {
      if (force !== null) return force;
      const p = game.debug.params ?? {};
      if (p.story === '1') return true;
      if (p.story === '0') return false;
      return !!g.ui && kind !== null && kind !== 'throwaway';
    };
    game.events.on('session:start', (e) => {
      kind = e.kind;
      // a co-op guest's first steps on someone else's farm: a ≤ 5 s welcome beat, once per player
      if (e.kind === 'join' && auto() && game.systems.has('cutscenes')) setTimeout(() => playWelcome(), 900);
    });
    const playWelcome = (): void => {
      const cs = game.systems.get('cutscenes');
      if (!cs || cs.seen(WELCOME_ID) || game.net.mode !== 'guest') return;
      const sess = (game.state as unknown as { get?(id: string): { value: { farm?: string } } | undefined }).get?.('session')?.value;
      const farm = sess?.farm ? `${sess.farm.replace(/\s+farm$/i, '')} Farm` : 'the farm';
      const host = game.net.peers.find((p) => p.id === 'host')?.name ?? game.net.peers[0]?.name ?? 'your host';
      void cs.playWith({
        id: WELCOME_ID,
        steps: [
          { do: 'actor', id: 'me', player: true },
          { do: 'together', steps: [
            { do: 'card', title: `Welcome to ${farm}`, text: `${host} is expecting you. Everything here is shared, except your bag.`, icon: 'ui.icon.players', s: 2.6 },
            [{ do: 'wait', s: 0.8 }, { do: 'emote', actor: 'me', emote: 'happy', s: 1.4, wait: true }],
          ] },
        ],
      } as never).catch(() => {});
    };

    // ---------------------------------------------------------------- conditions (local player unless given)
    const cond = game.conditions;
    cond.register('story.auto', () => auto());
    // the host's arrival is the host's: a co-op guest gets the short welcome beat instead (story.welcome)
    cond.register('story.not_guest', () => game.net.mode !== 'guest');
    cond.register('story.near', (args, player: IPlayer) => {
      const a = (args && typeof args === 'object' && !Array.isArray(args) ? args : {}) as { spot?: string; r?: number };
      const e = player?.entity;
      if (!e || !a.spot || !g.world) return false;
      let sp: { tx: number; ty: number } | undefined;
      try { sp = g.world.map(player.mapId).spot(a.spot); } catch { sp = undefined; }
      if (!sp) return false;
      return Math.hypot(e.x / TILE - (sp.tx + 0.5), e.y / TILE - (sp.ty + 1)) <= (a.r ?? 4);
    });
    const moonReady = (): boolean => {
      const r = rites();
      return !!r && litCount() >= 8 && !lit('moon') && r.complete('moon');
    };
    cond.register('story.moon_ready', () => moonReady());
    cond.register('story.moon_eve', (_a, player: IPlayer) => {
      const r = rites();
      const d = r?.def('moon');
      if (!r || !d || litCount() < 8 || lit('moon')) return false;
      const st = r.state('moon');
      const others = d.offerings.filter((o) => o.id !== 'the_kindling').every((o) => !!st?.sets[o.id]?.done);
      const kindling = !!st?.sets.the_kindling?.done || (player?.inventory?.count('firstflame') ?? 0) > 0;
      return others && kindling;
    });

    // ---------------------------------------------------------------- scenes: verbs, committer, overlay
    if (game.systems.has('cutscenes')) {
      const cs = game.systems.get('cutscenes');
      registerSteps(game, cs);
      // end of the arrival: the first controllable moment is 06:10 (never earlier; the solo clock was held) with
      // full energy, whatever happened while the scene ran
      cs.registerCommitter('story.opening', (ctx) => {
        const c = game.clock;
        if (c.dayIndex === 0 && c.minutes < OPENING_MINUTES) { try { c.set({ minutes: OPENING_MINUTES }); } catch (e) { game.debug.log('story', 'opening clock', e); } }
        try { ctx.player.restore(ctx.player.maxEnergy, ctx.player.maxHealth); } catch { /* fallback players */ }
      });
      cs.registerCommitter('story.finale_done', (ctx) => {
        game.flags.set('story.postgame', true);
        game.flags.set('story.credits', true);
        defineLanternsKept();
        if (game.systems.has('almanac')) {
          for (const p of game.players?.all() ?? [ctx.player]) { try { game.systems.get('almanac').discover(p, 'lore', 'lanterns_kept'); } catch { /* optional */ } }
        }
        // the long night ends: free play resumes the next morning
        void Promise.resolve().then(() => game.clock.endDay()).catch((e) => game.debug.log('story', 'endDay failed', e));
      });
    }
    registerOverlay(game);

    // ---------------------------------------------------------------- runtime content (only when nobody defined it)
    for (const m of TERRACE_MAIL) if (!game.content.mail.has(m.id)) game.content.mail.define(m);
    const defineLanternsKept = (): void => {
      const r = rites();
      const lines = NINE.map((n) => {
        const d = (r as unknown as { state?: (id: string) => { litDay?: number } | undefined })?.state?.(n.rite)?.litDay;
        const when = d === undefined ? (lit(n.rite) ? 'kept' : 'dark') : `lit ${SEASONS[Math.floor((d % 112) / 28)]} ${(d % 28) + 1}, ${stairYear(d)}`;
        return `${LANTERN_NAME[n.rite]} - ${n.name} - ${when}`;
      });
      const moonDay = (r as unknown as { state?: (id: string) => { litDay?: number } | undefined })?.state?.('moon')?.litDay;
      const lore: LoreDef = {
        id: 'lanterns_kept', title: 'Lanterns Kept', kind: 'almanac', author: 'Written in the back of the farm almanac',
        text: [`The nine, in the order of the Song${moonDay !== undefined ? `, kept again in ${stairYear(moonDay)} of the Stair` : ''}:`, '', ...lines, '',
          'Kept by the farmer of the Ninth Step, and by everyone who climbed behind.', 'The lowest step keeps the highest light.'].join('\n'),
        found: 'The last pages of the farmhouse almanac, after the Moon Lantern burns.',
      };
      const cur = game.content.lore.find(lore.id) as LoreDef | undefined;
      if (cur) Object.assign(cur, lore); // refresh in place (the registry warns on re-definition)
      else game.content.lore.define(lore);
    };
    defineLanternsKept();

    // ---------------------------------------------------------------- the state machine (authority)
    game.events.onAuthority('rite:relit', (e) => {
      if (e.rite === 'moon' || e.rite.startsWith('dev_')) { defineLanternsKept(); return; }
      if (!NINE.some((n) => game.flags.has(`story.first_light.${n.rite}`))) game.flags.set(`story.first_light.${e.rite}`, true);
    });
    game.events.onAuthority('flag:set', (e) => {
      const m = /^farm\.terrace\.(\d+)$/.exec(e.flag);
      if (m && e.value && game.systems.has('quests') && game.content.mail.has(`story.terrace.${m[1]}`)) {
        try { game.systems.get('quests').sendMail(`story.terrace.${m[1]}`); } catch { /* optional */ }
      }
    });
    game.events.onAuthority('day:start', () => {
      // the Moon burnt but the finale never committed (left mid-scene, lit by a partner): the valley goes on anyway
      if (game.flags.has('rite.moon') && !game.flags.has('story.postgame')) game.flags.set('story.postgame', true);
      // the epilogue day: Posy keeps the Ring, the reeve the square
      if (game.flags.has('story.postgame') && game.systems.has('quests') && game.systems.has('npc') && game.systems.get('quests').state('light_kept') === 'active') {
        const npc = game.systems.get('npc') as unknown as { overrideSchedule?: (id: string, stops: unknown[] | null) => void };
        const home = (id: string) => game.content.npcs.find(id)?.home;
        const plan = (id: string, spot: string, facing: string) => {
          const h = home(id);
          const stops = [{ time: 420, map: 'kettlewick', spot, facing }, ...(h ? [{ time: 1260, map: h.map, spot: h.spot, doing: 'sleep' }] : [])];
          try { npc.overrideSchedule?.(id, stops); } catch (err) { game.debug.log('story', 'override failed', err); }
        };
        plan('posy', 'ninefold_ring', 'up');
        plan('oriel', 'square.center', 'left');
      }
    });

    // ---------------------------------------------------------------- Ottilie's letters (local beats)
    // The `mail.read` action emits `mail:read` on the AUTHORITY only, so a co-op guest reading the letter never saw it:
    // the reader's own client also reacts to its replicated per-player `mail` store (every letter newly marked read).
    // Both paths funnel through queueLetter, which plays each beat once.
    let pendingLetter: string | null = null;
    const queued = new Set<string>();
    const queueLetter = (mail: string): void => {
      if (!auto() || !mail.startsWith('ottilie_') || !game.systems.has('cutscenes')) return;
      const id = `story.letter.${mail}`;
      const cs = game.systems.get('cutscenes');
      if (queued.has(id) || !cs.get(id) || cs.seen(id)) return;
      queued.add(id);
      pendingLetter = id;
    };
    game.events.on('mail:read', (e) => { if (e.player === g.player?.id) queueLetter(e.mail); });
    type Box = { inbox: { key: string; id: string; read?: boolean }[] };
    const box = game.state.perPlayer<Box>('mail', () => ({ inbox: [] }));
    const readKeys = new Set<string>();
    let primed = false;
    const syncRead = (): void => {
      let inbox: readonly { key: string; id: string; read?: boolean }[] = [];
      try { inbox = box.local.value.inbox ?? []; } catch { return; }
      for (const m of inbox) {
        if (!m.read || readKeys.has(m.key)) continue;
        readKeys.add(m.key);
        if (primed && !game.net.isAuthority) queueLetter(m.id); // the authority already heard the event
      }
      primed = true;
    };
    box.onChange((pid) => { if (pid === game.net.localId) syncRead(); });
    game.events.on('session:start', () => { readKeys.clear(); queued.clear(); primed = false; pendingLetter = null; syncRead(); });

    // ---------------------------------------------------------------- post-game: Wardens keep watch at night
    if (g.world) {
      game.world.addDrawHook((map, r) => {
        if (!game.flags.has('story.postgame')) return;
        const h = game.clock.hour;
        if (!(h >= 20 || h < 5)) return;
        if (game.systems.has('cutscenes') && game.systems.get('cutscenes').playing) return;
        const t = g.now ?? 0;
        for (const o of map.objectsOf('rite_lantern')) {
          const rite = riteOfLantern(o);
          const n = NINE.find((x) => x.rite === rite);
          if (!n || !lit(n.rite) || !g.sprites?.has(`warden.${n.key}`)) continue;
          const def = game.world.objectDef(o.type);
          const [fw, fh] = def.size ?? [1, 1];
          const x = (o.tx + fw / 2) * TILE + (n.key === 'hush' ? 70 : 46), y = (o.ty + fh) * TILE + 8;
          const breathe = 0.85 + 0.15 * Math.sin(t * 0.9 + o.tx);
          r.sprite({ sprite: `warden.${n.key}`, x, y, alpha: 0.38 * breathe, flipX: true, lit: false, shadow: 'none', sortY: y, z: Math.sin(t * 0.7) * 1.2 });
          r.light({ x, y: y - 26, radius: 64, color: ACCENT[n.rite], intensity: 0.35 * breathe });
        }
      }, 54);
    }

    // ---------------------------------------------------------------- debug
    game.debug.command('story', 'story [phase|flags|auto on|off|play <id>] - main story state', (args) => {
      const [a, b] = args;
      if (a === 'auto') { force = b === 'on' ? true : b === 'off' ? false : null; return `auto ${auto()}`; }
      if (a === 'play' && b) { void api.play(b); return `playing ${b}`; }
      if (a === 'flags') return Object.keys(STORY_FLAGS).map((f) => `${f}: ${f.includes('<') ? '' : game.flags.has(f)}`).join('\n');
      const p = api.phase();
      return `Act ${p.act} - ${p.name}: ${p.next} (lit ${litCount()}/8, auto ${auto()})`;
    });

    const api: StoryApi = {
      get auto() { return auto(); },
      setAuto(on) { force = on; },
      phase: () => phaseOf((f) => game.flags.has(f), (id) => (game.systems.has('quests') ? game.systems.get('quests').state(id) === 'done' : false)),
      litCount,
      play: (id) => (game.systems.has('cutscenes') ? game.systems.get('cutscenes').play(id) : Promise.resolve()),
    };
    (api as unknown as { _update: () => void })._update = () => {
      if (!pendingLetter || !game.systems.has('cutscenes')) return;
      const cs = game.systems.get('cutscenes');
      if (cs.playing || g.ui?.blocking) return;
      const id = pendingLetter; pendingLetter = null;
      void cs.play(id);
    };
    return api;
  },
  update(_dt, game) {
    if (!game.systems.has('story')) return;
    (game.systems.get('story') as unknown as { _update?: () => void })._update?.();
  },
});
