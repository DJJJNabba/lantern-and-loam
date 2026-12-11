/**
 * System `guide` (owner: onboarding): teaching through the world.
 *  - just-in-time hints (data in src/content/guide, registry `guide`): one paper tag at a time, once per player,
 *    never during menus/cutscenes, with a quiet spell between them, gone when the player does the thing;
 *  - the where-next lantern towards the tracked task (through the warp graph), with the villager's portrait chip;
 *  - menu tabs "Map" (painted valley, fog of the unvisited, players, task pin, villagers' haunts) and "Guide"
 *    (Ottilie's Almanac Notes: topic pages + the hints met so far + a controls diagram for the input mode);
 *  - Settings rows: Hints on/off, Where-next lantern on/off, Show hints again.
 * State: per-player store `guide` { seen, visited } mutated only by actions (`ctx.player`). Everything else is local.
 */
import { defineSystem, type Game } from '@/core/game';
import type { GameEvents } from '@/core/events';
import type { Unsub } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { MAP_NODES } from '@/art/guide/layout';
import { guideTab } from './guide-tab';
import { hintHud, markerHud } from './hud';
import { mapTab, PlaceIndex } from './map-tab';
import { GuideRuntime, SETTING_HINTS, SETTING_MARKER } from './runtime';
import type { GuideApi, GuideState } from './types';

export type { GuideApi, GuideState, HintDef, GuidePageDef, GuideTargetDef, HintCond, Facts } from './types';
export { testCond, matchItem, matchText } from './cond';
export { HintEngine, DEFAULT_OPTS } from './engine';
export { nextHop, objectiveTarget, currentObjective } from './marker';

const RUNTIMES = new WeakMap<Game, GuideRuntime>();
/** The runtime of a game (tests, scenarios). */
export const guideRuntime = (game: Game): GuideRuntime | undefined => RUNTIMES.get(game);

const PLACES = new Set(MAP_NODES.map((n) => n.id));
const safe = <T>(fn: () => T, d: T): T => { try { return fn(); } catch { return d; } };

export default defineSystem<GuideApi>({
  id: 'guide',
  deps: ['players', 'menu'],
  init(game) {
    const store = game.state.perPlayer<GuideState>('guide', () => ({ seen: {}, visited: {} }), { version: 1 });
    const rt = new GuideRuntime(game, store);
    RUNTIMES.set(game, rt);
    const places = new PlaceIndex(game);

    // ---------------------------------------------------------------- actions (authority, ctx.player)
    const seenAction = game.net.action('guide.seen', (ctx, a: { id: string }) => {
      const id = String(a?.id ?? '');
      if (!/^hint\.[a-z0-9_.]{1,60}$/.test(id)) return false;
      const s = store.of(ctx.player);
      if (s.value.seen[id] !== undefined) return false;
      s.patch(['seen', id], safe(() => ctx.game.clock.dayIndex, 0));
      return true;
    });
    const visitAction = game.net.action('guide.visit', (ctx, a: { map: string }) => {
      const map = String(a?.map ?? '');
      if (!PLACES.has(map)) return false;
      if (ctx.player.mapId && places.outdoor(ctx.player.mapId) !== map) return false; // only where you stand
      const s = store.of(ctx.player);
      if (s.value.visited[map]) return false;
      s.patch(['visited', map], true);
      return true;
    });
    const resetAction = game.net.action('guide.reset', (ctx) => { store.of(ctx.player).patch(['seen'], {}); return true; });
    rt.markSeen = (id) => { void seenAction({ id }).catch(() => { /* offline guest: try again next session */ }); };

    // ---------------------------------------------------------------- local event counting (hint triggers)
    let subs: Unsub[] = [];
    const listen = (): void => {
      for (const u of subs) u();
      subs = rt.watchedEvents().map((name) => game.events.on(name as keyof GameEvents, () => { rt.events.set(name, (rt.events.get(name) ?? 0) + 1); }));
      const lv = watchLevels();
      if (lv) subs.push(lv);
    };
    game.events.on('flag:set', () => rt.invalidateRoutes());
    // the quests fanfare (banner + reward cards, ~4.4 s) owns the middle of the screen: let it breathe
    game.events.on('quest:completed', () => { rt.holdUntil = Math.max(rt.holdUntil, game.now + 4.8); });
    // the level-up banner likewise (fix-polish): follow the replicated skills store so it holds on guests too
    let fanSeq = -1;
    const watchLevels = (): Unsub | null => {
      if (!game.systems.has('skills')) return null;
      try {
        const sk = game.state.perPlayer<{ fan?: { seq: number } }>('skills', () => ({}));
        fanSeq = sk.local.value.fan?.seq ?? 0;
        return sk.onChange((pid, v) => {
          if (pid !== game.net.localId) return;
          const seq = v.fan?.seq ?? 0;
          if (seq > fanSeq) rt.holdUntil = Math.max(rt.holdUntil, game.now + 5);
          fanSeq = seq;
        });
      } catch { return null; }
    };
    game.events.on('day:start', () => rt.invalidateRoutes());

    // ---------------------------------------------------------------- visits (fog of the map)
    let visitTry = '';
    const visitHere = (): void => {
      const here = safe(() => places.outdoor(game.player.entity.mapId), null);
      if (!here || rt.visited(here) || visitTry === here) return;
      visitTry = here;
      void visitAction({ map: here }).catch(() => { visitTry = ''; });
    };
    game.events.on('map:enter', () => { visitTry = ''; visitHere(); });

    // ---------------------------------------------------------------- HUD + menu
    if ((game as Partial<Game>).ui) {
      game.ui.hud.add(markerHud(rt));
      game.ui.hud.add(hintHud(rt));
    }
    const gtab = guideTab(rt);
    if (game.systems.has('menu')) {
      try {
        const menu = game.systems.get('menu');
        menu.registerTab(mapTab(rt, places));
        menu.registerTab(gtab);
        menu.addSettings((f: UiFrame, x: number, y: number, w: number) => settingsRows(game, rt, f, x, y, w, () => void resetAction({}).then(() => rt.pending.clear())));
      } catch (e) { game.debug.log('guide', 'menu registration failed', e); }
    }

    // ---------------------------------------------------------------- debug
    game.debug.command('hint', 'hint <id> | hint list | hint reset | hint off|on - just-in-time hints', ([a]) => {
      if (!a || a === 'list') return rt.hints().map((h) => `${rt.isSeen(h.id) ? '✓' : '·'} ${h.id}`).join('\n');
      if (a === 'reset') { void resetAction({}).then(() => rt.pending.clear()); return 'hints reset'; }
      if (a === 'off' || a === 'on') { game.settings.set(SETTING_HINTS, a === 'on'); return `hints ${a}`; }
      const id = a.startsWith('hint.') ? a : `hint.${a}`;
      const def = rt.hints().find((h) => h.id === id);
      if (!def || !rt.facts) return `unknown hint ${id}`;
      rt.engine.end('dismissed'); rt.engine.active = null;
      rt.engine.force(def, rt.facts);
      return `showing ${id}`;
    });

    const api: GuideApi = {
      hintsOn: () => rt.hintsOn(),
      setHintsOn: (on) => game.settings.set(SETTING_HINTS, on),
      markerOn: () => rt.markerOn(),
      setMarkerOn: (on) => game.settings.set(SETTING_MARKER, on),
      active: () => rt.engine.active?.def ?? null,
      dismiss: () => rt.dismiss(),
      seen: () => rt.seenIds(),
      nudge: (id) => rt.nudge(id),
      reset: async () => { await resetAction({}); rt.pending.clear(); },
      openGuide: (page) => { gtab.show(page); if (game.systems.has('menu')) game.systems.get('menu').open('guide'); },
      openMap: () => { if (game.systems.has('menu')) game.systems.get('menu').open('map'); },
      hints: () => rt.hints(),
      pages: () => rt.pages(),
      targets: () => rt.targets(),
      goal: () => rt.goals.goal(),
    };
    rt.hooks = { listen, visitHere };
    return api;
  },

  start(game) {
    const rt = RUNTIMES.get(game);
    if (!rt) return;
    rt.start();
    rt.hooks.listen();
    rt.hooks.visitHere();
  },

  update(dt, game) {
    RUNTIMES.get(game)?.update(dt);
  },
});

function settingsRows(game: Game, rt: GuideRuntime, f: UiFrame, x: number, y: number, w: number, reset: () => void): number {
  const y0 = y;
  y += 4;
  f.text('{b}Guide{/b}', x, y + 2, { color: 'vermilion.1' });
  const c = game.ui.color('paper.1');
  f.draw.rect(x, y + 13, w, 1, [c[0], c[1], c[2], 0.8]);
  y += 17;
  const h = f.touch ? 18 : 14;
  const row = (id: string, label: string, key: string, note: string): void => {
    const v = safe(() => game.settings.get<boolean>(key, true), true) !== false;
    const nv = f.checkbox(id, { x, y, w: Math.min(w, f.measure(label).w + 22), h }, label, v);
    if (nv !== v) { game.settings.set(key, nv); safe(() => game.audio.sfx(nv ? 'ui.toggle.on' : 'ui.toggle.off', { local: true }), undefined); if (!nv && key === SETTING_HINTS) rt.dismiss(); }
    f.text(`{c:ink.1}${note}{/c}`, x + Math.min(w, f.measure(label).w + 26), y + Math.floor(h / 2) - 3, { font: 'small' });
    y += h + 3;
  };
  row('guide.hints', 'Hints', SETTING_HINTS, 'small tips as you play');
  row('guide.marker', 'Where-next lantern', SETTING_MARKER, 'points to your task');
  const bh = f.touch ? 20 : 16;
  if (f.button('guide.reset', { x, y, w: 120, h: bh }, 'Show hints again', { tip: 'Hints you have seen will appear again when they fit' })) {
    reset();
    game.ui.toast('Hints will show again.', { icon: 'ui.icon.info', kind: 'info' });
  }
  y += bh + 4;
  return y - y0;
}
