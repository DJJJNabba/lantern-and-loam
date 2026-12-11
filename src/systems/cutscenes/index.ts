/**
 * System `cutscenes` — local theatre (ARCHITECTURE §3). Scenes are step lists run on the LOCAL client with actor
 * clones; their outcomes (give/flag/friendship/quest/mail/money/call) are queued and committed through ONE authority
 * action, `cutscenes.commit`, so skipping still applies them. Triggers (`when`) are checked on map enter, every
 * time tick and twice a second for zones. In co-op only the triggering player watches; the others see that player
 * idle with a "…" bubble (public per-player store `cutscenes.busy`). See README.md for the step vocabulary.
 */
import type { CutsceneDef, CutscenesApi } from '@/core/apis';
import { defineSystem, type Game } from '@/core/game';
import { ActionError, type ActionCtx } from '@/core/net';
import type { Json } from '@/core/types';
import { TILE } from '@/core/types';
import { DEV_SCENES } from './demo';
import { Run } from './runner';
import { HOLD_SKIP_SECONDS, Stage } from './stage';
import { STAGE_STEPS } from './steps';
import { autoHideOthers } from './staging';
import type { CommitArgs, Committer, Outcome, PlayOpts, SceneDef, StepHandler } from './types';

export type { SceneDef, Outcome, StepHandler, Target, CutsceneWhen } from './types';
export { Run } from './runner';
export { Stage } from './stage';

interface Seen { seen: Record<string, number> }
interface Busy { scene: string | null }

const SCREEN = 'cutscene.stage';

function rawInput(game: Game): { held: (a: string) => number; pointerDown: boolean } {
  // The UI consumes every action while a dialogue is open; hold-to-skip must still see the raw state.
  const inp = game.input as unknown as { st?: Map<string, { held: number; down: boolean }>; ptr?: { down: boolean } };
  return {
    held: (a) => Math.max(game.input.held(a as never), inp.st?.get(a)?.held ?? 0),
    pointerDown: !!(inp.ptr?.down ?? game.input.pointer.down),
  };
}

function applyOutcome(game: Game, ctx: ActionCtx, o: Outcome, committers: Map<string, Committer>): void {
  const g = game as Partial<Game>;
  switch (o.type) {
    case 'give': if (g.content?.items.has(o.item) || !g.content?.items.size) ctx.player.give(o.item, Math.max(1, o.qty ?? 1), { quality: o.quality, source: 'cutscene' }); return;
    case 'flag': game.flags.set(o.flag, o.value !== false); return;
    case 'money': if (o.amount > 0) game.wallet?.add(o.amount, 'cutscene'); else if (o.amount < 0) game.wallet?.spend(-o.amount, 'cutscene'); return;
    case 'friendship': if (game.systems.has('npc')) game.systems.get('npc').addFriendship(ctx.player, o.npc, o.points, 'cutscene'); return;
    case 'quest': if (game.systems.has('quests')) game.systems.get('quests').start(o.id); return;
    case 'mail': if (game.systems.has('quests')) game.systems.get('quests').sendMail(o.id, { now: !!o.now }); return;
    case 'call': {
      const fn = committers.get(o.id);
      if (!fn) { game.debug.log('cutscenes', `no committer "${o.id}"`); return; }
      fn(ctx, o.args);
      return;
    }
  }
}

export default defineSystem<CutscenesApi>({
  id: 'cutscenes',
  init(game) {
    const g = game as Partial<Game>;
    const scenes = new Map<string, SceneDef>();
    const handlers = new Map<string, StepHandler>(Object.entries(STAGE_STEPS));
    const committers = new Map<string, Committer>();
    const seenStore = game.state.perPlayer<Seen>('cutscenes', () => ({ seen: {} }));
    const busyStore = game.state.perPlayer<Busy>('cutscenes.busy', () => ({ scene: null }), { public: true, persist: false });

    // ---------------------------------------------------------------- authority actions
    const commit = game.net.action('cutscenes.commit', (ctx, a: CommitArgs) => {
      if (!a || typeof a.scene !== 'string' || !Array.isArray(a.ops)) throw new ActionError('bad commit', 'bad_args');
      if (a.ops.length > 64) throw new ActionError('too many outcomes', 'bad_args');
      for (const o of a.ops) {
        try { applyOutcome(game, ctx, o, committers); } catch (e) { game.debug.log('cutscenes', 'outcome failed', o, e); }
      }
      if (a.seen) seenStore.of(ctx.player).update((d) => { d.seen[a.scene] = game.clock.dayIndex; });
      return { ok: true };
    });
    const setBusy = game.net.action('cutscenes.busy', (ctx, a: { scene: string | null }) => {
      busyStore.of(ctx.player).update((d) => { d.scene = typeof a?.scene === 'string' ? a.scene.slice(0, 64) : null; });
    });

    // ---------------------------------------------------------------- local runtime (cosmetic, per game instance)
    let run: Run | null = null;
    let stage: Stage | null = null;
    let currentId: string | null = null;
    const queue: { def: SceneDef; opts: PlayOpts; resolve: () => void }[] = [];
    let hudWas: boolean | null = null;
    let checkTimer = 0;
    let pendingTrigger: { id: string; left: number } | null = null;

    const resolveDef = (idOrDef: string | CutsceneDef): SceneDef | undefined => {
      if (typeof idOrDef !== 'string') return idOrDef as SceneDef;
      return scenes.get(idOrDef) ?? (game.content.registry<SceneDef>('cutscenes').find(idOrDef));
    };

    const start = async (def: SceneDef, opts: PlayOpts): Promise<void> => {
      currentId = def.id;
      const host = {
        handlers,
        commit: async (ops: Outcome[], final: boolean) => {
          if (!ops.length && !(final && !opts.noSeen)) return;
          await commit({ scene: def.id, ops, seen: final && !opts.noSeen });
        },
        test: (c: import('@/core/schema/common').Condition) => { try { return game.conditions.test(c); } catch { return false; } },
        log: (...args: unknown[]) => game.debug.log('cutscenes', ...args),
      };
      const r = new Run(def.id, def.steps ?? [], host, opts.vars ?? {});
      const st = new Stage(game, r);
      st.skippable = def.skippable !== false;
      r.setStage(st);
      run = r; stage = st;
      // lock, hide HUD, bars in, busy for co-op
      try { g.player?.lock('cutscene'); } catch { /* optional */ }
      if (g.ui) { hudWas = g.ui.hud.visible; g.ui.hud.visible = false; try { g.ui.prompt(null); } catch { /* optional */ } if (!g.ui.isOpen(SCREEN)) void g.ui.open(SCREEN); }
      if (def.letterbox !== false) st.letterboxTarget = 1;
      if (autoHideOthers(def)) { st.hideNpcs = true; st.hideAllNpcs(); }
      void setBusy({ scene: def.id }).catch(() => {});
      // the opening must not eat the morning: solo clocks hold (clock.pause is a no-op in co-op)
      const hold = def.holdClock === true;
      if (hold) { try { game.clock.pause(`cutscene:${def.id}`); } catch { /* optional */ } }
      game.debug.log('cutscenes', `play ${def.id}`);
      try { await r.play(); } finally {
        if (hold) { try { game.clock.resume(`cutscene:${def.id}`); } catch { /* optional */ } }
        st.letterboxTarget = 0;
        st.dispose();
        try { g.player?.unlock('cutscene'); } catch { /* optional */ }
        if (g.ui) { if (hudWas !== null) g.ui.hud.visible = hudWas; hudWas = null; }
        void setBusy({ scene: null }).catch(() => {});
        run = null; currentId = null;
        // keep the stage alive one moment so the bars slide out, then close the screen
        const closing = st;
        stage = null;
        lastStage = closing;
        closeIn = 0.35;
      }
    };
    let lastStage: Stage | null = null;
    let closeIn = 0;

    const pump = (): void => {
      if (run || !queue.length) return;
      const next = queue.shift()!;
      void start(next.def, next.opts).then(next.resolve, next.resolve).then(pump);
    };

    const playWith = (idOrDef: string | CutsceneDef, opts: PlayOpts = {}): Promise<void> => {
      const def = resolveDef(idOrDef);
      if (!def) { game.debug.log('cutscenes', `unknown scene ${String(idOrDef)}`); return Promise.resolve(); }
      return new Promise<void>((resolve) => { queue.push({ def, opts, resolve }); pump(); });
    };

    // ---------------------------------------------------------------- triggers
    const seen = (id: string): boolean => {
      try { return seenStore.local.value.seen[id] !== undefined; } catch { return false; }
    };
    const qualifies = (d: SceneDef): boolean => {
      const w = d.when;
      if (!w) return false;
      if (w.once !== false && seen(d.id)) return false;
      const p = g.player;
      const mapId = g.world?.current?.id ?? p?.mapId;
      if (w.map && !(Array.isArray(w.map) ? w.map : [w.map]).includes(mapId ?? '')) return false;
      if (w.time) { const m = game.clock.minutes; if (m < w.time[0] || m >= w.time[1]) return false; }
      if (w.zone) {
        const e = p?.entity, map = g.world?.current;
        const z = map?.zone?.(w.zone) ?? map?.zones.find((zz) => zz.id === w.zone);
        if (!e || !z) return false;
        const tx = Math.floor(e.x / TILE), ty = Math.floor((e.y - 1) / TILE);
        if (tx < z.area.x || ty < z.area.y || tx >= z.area.x + z.area.w || ty >= z.area.y + z.area.h) return false;
      }
      if (w.cond) { try { if (!game.conditions.test(w.cond)) return false; } catch { return false; } }
      return true;
    };
    const allScenes = (): SceneDef[] => {
      const out = new Map<string, SceneDef>();
      for (const d of game.content.registry<SceneDef>('cutscenes').all()) out.set(d.id, d);
      for (const d of scenes.values()) out.set(d.id, d);
      return [...out.values()];
    };
    const check = (): void => {
      if (run || queue.length || pendingTrigger || !g.player) return;
      if (g.ui?.blocking) return;
      let best: SceneDef | null = null;
      for (const d of allScenes()) {
        if (!d.when || !qualifies(d)) continue;
        if (!best || (d.when.priority ?? 0) > (best.when!.priority ?? 0)) best = d;
      }
      if (best) pendingTrigger = { id: best.id, left: best.when!.delay ?? 0.4 };
    };

    game.events.on('map:enter', () => { checkTimer = 0; setTimeout(() => check(), 0); });
    game.events.on('time:tick', () => check());

    // ---------------------------------------------------------------- drawing
    game.ui?.register({
      id: SCREEN, modal: false, dim: false,
      onBack: () => true,
      draw: (f) => { (stage ?? lastStage)?.drawUi(f); },
    });
    g.world?.addDrawHook((map, r) => {
      stage?.drawWorld(map, r);
      // co-op: other players watching a scene get a "…" bubble
      const players = g.players?.all() ?? [];
      for (const p of players) {
        if (p.isLocal || p.mapId !== map.id) continue;
        let b: Readonly<Busy> | undefined;
        try { b = busyStore.of(p).value; } catch { b = undefined; }
        if (!b?.scene) continue;
        const e = p.entity;
        const bob = Math.sin((g.now ?? 0) * 3) * 1;
        const id = g.sprites?.has('ui.emote.dots') ? 'ui.emote.dots' : 'fx.cutscene.dots';
        r.sprite({ sprite: id, x: e.x + 17, y: e.y - 22 + bob, layer: 'overhead', lit: false, sortY: e.y + 999 }); // beside the head, clear of the name tag
      }
    }, 60);

    if (game.debug.enabled) for (const d of DEV_SCENES) scenes.set(d.id, d);
    game.debug.command('cutscene', 'cutscene <id> | list | skip | unsee <id> - play / list / skip scenes', (args) => {
      const [a, b] = args;
      if (!a || a === 'list') return allScenes().map((d) => `${d.id}${d.when ? ' [trigger]' : ''}${seen(d.id) ? ' (seen)' : ''}`).join('\n');
      if (a === 'skip') { run?.skip(); return 'skipped'; }
      if (a === 'unsee' && b) { seenStore.local.update((d) => { delete d.seen[b]; }); return `${b} unseen`; }
      void playWith(a, { noSeen: true });
      return `playing ${a}`;
    });

    const api: CutscenesApi = {
      register(def) { scenes.set(def.id, def as SceneDef); },
      play: (idOrDef) => playWith(idOrDef),
      playWith,
      get playing() { return run !== null; },
      get current() { return currentId; },
      defineStep(verb, h) { handlers.set(verb, h); },
      registerCommitter(id, fn) { committers.set(id, fn); },
      skip() { run?.skip(); },
      seen,
      get: (id) => resolveDef(id),
      check,
    };

    // per-frame driver (closure keeps the local runtime off module scope)
    (api as unknown as { _update: (dt: number) => void })._update = (dt: number) => {
      if (closeIn > 0) {
        closeIn -= dt;
        lastStage?.update(dt);
        if (closeIn <= 0) { lastStage = null; if (!run && g.ui?.isOpen(SCREEN)) g.ui.close(SCREEN); }
      }
      if (run && stage) {
        const raw = rawInput(game);
        const hold = Math.max(raw.held('interact'), raw.held('use'), 0);
        // touch: a held finger anywhere counts (tracked locally)
        stage.skipHold = stage.skippable ? (raw.pointerDown ? stage.skipHold + dt : hold) : 0;
        if (!raw.pointerDown && hold === 0) stage.skipHold = 0;
        stage.confirm = game.input.pressed('use') || game.input.pressed('interact') || game.input.pointer.pressed;
        if (stage.skippable && stage.skipHold >= HOLD_SKIP_SECONDS && !run.skipping) run.skip();
        run.tick(dt);
        stage.update(dt);
      } else if (pendingTrigger) {
        pendingTrigger.left -= dt;
        if (pendingTrigger.left <= 0) {
          const id = pendingTrigger.id; pendingTrigger = null;
          const d = resolveDef(id);
          if (d && qualifies(d) && !g.ui?.blocking) void playWith(d);
        }
      } else {
        checkTimer += dt;
        if (checkTimer >= 0.5) { checkTimer = 0; check(); }
      }
    };
    return api;
  },
  update(dt, game) {
    if (!game.systems.has('cutscenes')) return;
    const api = game.systems.get('cutscenes') as unknown as { _update?: (dt: number) => void };
    api._update?.(dt);
  },
});

/** Convenience for other systems: the API if the system is present. */
export function cutscenesOf(game: Game): CutscenesApi | null {
  return game.systems.has('cutscenes') ? game.systems.get('cutscenes') : null;
}

export type { Json };
