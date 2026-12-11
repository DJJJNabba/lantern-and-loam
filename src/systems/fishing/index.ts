/**
 * System `fishing` — the tension line (GDD §8), bamboo fish traps, the almanac feed, koi/contest hooks.
 * See README.md. Authority logic: session.ts · live fight: tension.ts + local.ts · drawing: view.ts + hud.ts.
 */
import { defineSystem, type Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { ObjectDef } from '@/core/schema/world';
import type { SfxDef } from '@/core/schema/audio';
import type { PlayerId } from '@/core/types';
import { DIR_VEC, TILE } from '@/core/types';
import type { UseCtx } from '@/core/world';
import { declareStores, isActive, type LineResult, type LineState, type Records, type Stores } from './state';
import { FishingCore, waterAt } from './session';
import { LocalAngler, type FishingActions, type Timeline } from './local';
import { drawAngler, drawCastTarget, FLIGHT_S } from './view';
import { drawCastMeter, drawCatchCard, drawFightHud } from './hud';
import { trapBehavior, trapSpotOk, TRAP_TYPE } from './traps';
import { itemInfo, recordsOf, whereWhen } from './records';
import { installContest, type ContestHandle, type ContestOpts } from './contest';
import { attachFrom, installGear, registerRodScreen } from './rod-ui';
import { isBait, isRod, isTackle, readGear, rodSlotOf, rodTier, tackleSet } from './gear';
import { castTiles } from './quality';
import type { CatchContext, RolledCatch, Roller } from './tables';
import { anglerBot } from './bot';

export interface FishingApi {
  /**
   * (authority) Roll what would bite for a player at a water tile right now (koi ponds, scripted catches). Pure roll:
   * no bait used, nothing changes. opts: water override, noJunk, rng, any CatchContext field.
   */
  rollCatch(player: IPlayer, mapId: string, tx: number, ty: number, opts?: Partial<CatchContext> & { water?: string; rng?: Roller }): RolledCatch;
  /** (authority) Start a fishing contest; the handle reports scores and ends it. */
  startContest(opts?: ContestOpts): ContestHandle;
  /** Per-player almanac records (counts, best sizes in cm, first-catch day). */
  records(player: IPlayer | PlayerId): Readonly<Records> | null;
  /** Legendary fish already landed in this save. */
  legends(): Readonly<Record<string, { by: PlayerId; day: number }>>;
  /** "Rivers · Mistbloom · 06:00–09:00" for a fish id (almanac pages). */
  whereWhen(fishId: string): string | null;
  /** Is this player's line in the water (any phase but idle)? */
  isFishing(player: IPlayer | PlayerId): boolean;
  /** Water kind of a tile ('' when not water). */
  waterAt(mapId: string, tx: number, ty: number): string;
}

declare module '@/core/game' {
  interface SystemApis { fishing: FishingApi }
}

/** Per-game wiring for update/draw (references only; all gameplay state lives in stores). */
interface Internals {
  core: FishingCore;
  local: LocalAngler;
  react: (id: PlayerId, L: Readonly<LineState>, prev: Timeline | undefined) => void;
  juice: (dt: number) => void;
  plopped: Set<string>;
}
const wiring = new WeakMap<Game, Internals>();

const EXTRA_SFX: SfxDef[] = [
  {
    id: 'fishing.plop', gain: 0.7, vary: { pitch: 1.5 }, reverb: 0.12, tags: ['fishing'],
    layers: [
      { kind: 'osc', wave: 'sine', freq: 420, sweep: { to: 1100, time: 0.05 }, env: { a: 0.002, d: 0.07 }, gain: 0.45 },
      { kind: 'noise', color: 'pink', gain: 0.3, filter: { type: 'bandpass', freq: 1200, q: 1.2 }, env: { a: 0.002, d: 0.08 } },
    ],
  },
  {
    id: 'fishing.splash', gain: 0.8, vary: { pitch: 2, gain: 0.15 }, reverb: 0.15, tags: ['fishing'],
    layers: [
      { kind: 'noise', color: 'pink', gain: 0.7, filter: { type: 'bandpass', freq: 2200, to: 600, time: 0.25, q: 0.9 }, env: { a: 0.004, d: 0.28 } },
      { kind: 'osc', wave: 'sine', freq: 300, sweep: { to: 900, time: 0.04 }, env: { a: 0.002, d: 0.06 }, gain: 0.25 },
    ],
  },
  {
    id: 'fishing.snap', gain: 0.85, vary: { pitch: 1 }, reverb: 0.1, tags: ['fishing'],
    layers: [
      { kind: 'osc', wave: 'triangle', freq: 1800, sweep: { to: 300, time: 0.12 }, env: { a: 0.001, d: 0.14 }, gain: 0.35 },
      { kind: 'noise', color: 'white', gain: 0.35, filter: { type: 'highpass', freq: 3000 }, env: { a: 0.001, d: 0.05 } },
    ],
  },
  {
    id: 'fishing.catch', gain: 0.7, reverb: 0.25, tags: ['fishing'],
    sequence: { steps: [0, 4, 7, 12], interval: 0.07, decay: 0.9 },
    layers: [{ kind: 'osc', wave: 'triangle', freq: 'E5', env: { a: 0.003, d: 0.18 }, gain: 0.3 }],
  },
] as unknown as SfxDef[];

export default defineSystem<FishingApi>({
  id: 'fishing',
  deps: ['players'],
  init(game: Game) {
    const stores: Stores = declareStores(game);
    const core = new FishingCore(game, stores);

    // ---- content shims (requested from craftdata/audio in the report)
    try {
      const trap = game.content.objects.find(TRAP_TYPE);
      if (trap && !trap.tags?.includes('water') && !trap.tags?.includes('on_water')) {
        const warn = console.warn; console.warn = () => {};
        try { game.content.objects.define({ ...trap, tags: [...(trap.tags ?? []), 'water'] } as ObjectDef); } finally { console.warn = warn; }
      }
      const missing = EXTRA_SFX.filter((s) => !game.content.sfx.has(s.id));
      if (missing.length) game.content.sfx.define(missing);
    } catch (err) { game.debug.log('fishing', 'content shim failed', err); }

    // ---- actions
    const hook = game.net.action<{ seq: number }, { phase: string }>('fishing.hook', (ctx, a) => core.hook(ctx.player, Number(a?.seq)));
    const reel = game.net.action<{ seq: number }, void>('fishing.reel', (ctx, a) => core.reel(ctx.player, Number(a?.seq)));
    const finish = game.net.action<{ seq: number; toggles: number[]; steps: number }, LineResult | null>('fishing.finish', (ctx, a) => core.finish(ctx.player, a));
    const acts: FishingActions = { hook, reel, finish };
    const gear = installGear(game);
    const local = new LocalAngler(game, stores, acts);
    const startContest = installContest(game, stores);

    // ---- rod: cast (tool handler)
    game.world?.onTool('fishing_rod', (u: UseCtx) => core.cast(u), 10);
    // ---- bait / tackle used anywhere: put it on the rod (traps catch bait first: object behaviours run before tiles)
    game.world?.onItem((d) => isBait(d) || isTackle(d), (u) => {
      if (u.object && game.world.objectDef(u.object.type).behavior === 'fish_trap') return false;
      attachFrom(game, u.player, u.player.hotbar);
      return true;
    }, 5);
    // ---- fish trap placement: in water, beside the bank
    game.world?.onItem((d) => d.places === TRAP_TYPE, (u) => {
      if (trapSpotOk(game, u)) return false; // the built-in placer does the rest
      u.player.notify('Set the trap in water, right beside the bank.', { kind: 'info' });
      return true;
    }, 0);
    // ---- interact with a rod in hand on empty ground: the gear screen
    const sendRod = game.net.signal<{ player: PlayerId }>('fishing.rodScreen', (m) => {
      if (m.player !== game.net.localId) return;
      try { if (!game.ui.isOpen('fishing.rod')) void game.ui.open('fishing.rod'); } catch { /* no ui */ }
    });
    game.world?.onInteract((u) => {
      if (!u.item || !isRod(u.item) || u.object || u.entity) return false;
      if (u.map.warps.some((w) => w.kind === 'door' && u.tx >= w.area.x && u.tx < w.area.x + w.area.w && u.ty >= w.area.y && u.ty < w.area.y + w.area.h)) return false;
      if (isActive(stores.line.of(u.player).value)) return true;
      sendRod({ player: u.player.id }, { player: u.player.id });
      return true;
    }, -50);
    game.world?.behaviors.register(trapBehavior(game, stores, core.h));
    registerRodScreen(game, gear);

    // ---- almanac info lines + HUD
    game.events.on('game:ready', () => {
      try { if (game.systems.has('menu')) game.systems.get('menu').addItemInfo(itemInfo(game, stores)); } catch { /* optional */ }
    }, { once: true });
    try {
      game.ui?.hud.add({
        id: 'fishing', order: 35,
        visible: () => !!game.player,
        draw(f) {
          const now = game.now;
          try {
            const e = game.player.entity;
            const sw = (e?.local as { swing?: { charging?: boolean; kind?: string; charge?: number; item?: string | null; t: number } } | undefined)?.swing;
            if (sw?.charging && sw.kind === 'fishing_rod') {
              const max = game.content.items.find(sw.item ?? '')?.tool?.charge ?? 3;
              drawCastMeter(f, game, sw.charge ?? 0, max, sw.t);
            }
            drawFightHud(f, game, local, now);
            drawCatchCard(f, game, local, now);
          } catch (err) { game.debug.log('fishing', 'hud', err); }
        },
      });
    } catch { /* headless */ }

    // ---- debug
    game.debug.command('fish', 'fish bot [on|off] | bite | force <id> | freeze [on|off] | roll | cast [charge] | legends reset', (args) => {
      const [cmd, arg] = args;
      const me = game.player;
      switch (cmd) {
        case 'bot': local.botOn = arg !== 'off'; local.bot = local.botOn ? anglerBot({ reaction: 0.16 }) : null; return `bot ${local.botOn ? 'on' : 'off'}`;
        case 'freeze': local.frozen = arg !== 'off'; return `freeze ${local.frozen}`;
        case 'bite':
          if (!game.net.isAuthority) return 'authority only';
          stores.line.of(me).update((d) => { if (d.phase === 'wait') { d.t.biteAt = game.now; d.t.nibbles = []; } });
          return 'biting';
        case 'force': {
          if (!game.net.isAuthority || !arg) return 'usage: fish force <itemId>';
          const kind = game.content.fish.has(arg) ? 'fish' : 'junk';
          stores.line.of(me).update((d) => { if (d.phase === 'wait' || d.phase === 'bite') { d.catchId = arg; d.kind = kind; d.shadow = kind === 'fish' ? 3 : 1; } });
          return `next catch: ${arg}`;
        }
        case 'roll': {
          const L = stores.line.of(me).value;
          const w = L.phase !== 'idle' ? L.water : waterAt(game, game.world.current, me.target.tx, me.target.ty);
          return core.candidatesAt(me, me.mapId, w || 'pond').map((c) => `${c.fish.id}:${c.weight.toFixed(1)}`).join(' ');
        }
        case 'cast': {
          const e = me.entity;
          const v = DIR_VEC[e.facing];
          const tx = Math.floor(e.x / TILE) + v.x, ty = Math.floor((e.y - 1) / TILE) + v.y;
          void game.net.call('player.use', { tx, ty, charge: Number(arg ?? 2) || 0, facing: e.facing }).catch(() => {});
          return 'cast';
        }
        case 'state': {
          const L = stores.line.of(me).value;
          const v = local.fight?.view;
          return { phase: L.phase, seq: L.seq, catch: L.catchId, result: L.result, fight: v ? { phase: v.phase, tension: v.tension, progress: v.progress, stamina: v.stamina, outcome: v.outcome, phaseT: v.phaseT } : null };
        }
        case 'legends': if (arg === 'reset' && game.net.isAuthority) stores.world.update((d) => { d.legends = {}; }); return Object.keys(stores.world.value.legends).join(' ') || 'none';
        default: {
          const L = stores.line.of(me).value;
          return `${L.phase} seq ${L.seq} ${L.catchId} ${L.water}`;
        }
      }
    });

    // keep the local timeline + cosmetic reactions (all clients)
    const react = (id: PlayerId, L: Readonly<LineState>, prev: Timeline | undefined): void => {
      const fx = (game as Partial<Game>).fx, audio = (game as Partial<Game>).audio;
      const mine = id === game.net.localId;
      const onMap = game.world?.current?.id === L.map;
      if (!onMap) return;
      const o = { local: true, mapId: L.map };
      try {
        if (prev && L.nib !== prev.nib && L.phase === 'wait') {
          fx?.emit('ripple', L.bx, L.by + 2, { ...o, count: 1 });
          audio?.sfx('fish.nibble', { x: L.bx, y: L.by, mapId: L.map, local: true, vary: 0.08 });
          if (mine) game.input.vibrate(8);
        }
        if (L.phase !== prev?.phase) {
          switch (L.phase) {
            case 'bite':
              fx?.emit('splash', L.bx, L.by, { ...o, count: 10 });
              audio?.sfx('fish.bite', { x: L.bx, y: L.by, mapId: L.map, local: true });
              if (mine) {
                game.input.vibrate(60); fx?.shake(0.8, 0.12);
                // Bell Float: a bright little bell and a longer buzz (accessibility)
                const rod = game.player.inventory.get(rodSlotOf(game.player, game.content.items));
                if (tackleSet(game.content.items, readGear(rod))['tackle.bell']) { audio?.sfx('tool.bite', { local: true, pitch: 2.2, volume: 0.8 }); game.input.vibrate(160); }
              }
              break;
            case 'fight':
              fx?.emit('splash', L.bx, L.by, { ...o, count: 14 });
              audio?.sfx('fish.splash', { x: L.bx, y: L.by, mapId: L.map, local: true });
              if (mine) { game.input.vibrate(25); fx?.hitstop(40); }
              break;
            case 'landed': {
              const r = L.result;
              fx?.emit('splash', L.bx, L.by, { ...o, count: 12 });
              audio?.sfx(r?.legendary ? 'splash.large' : 'splash.medium', { x: L.bx, y: L.by, mapId: L.map, local: true });
              if (r?.outcome === 'caught') {
                audio?.sfx(r.legendary ? 'fish.catch.legendary' : r.isNew ? 'fish.catch.large' : 'fish.catch', { local: true });
                if (r.treasure?.length) audio?.sfx('fish.treasure', { local: true });
                const pe = game.players.get(id)?.entity;
                if (pe && (r.quality ?? 0) > 0) fx?.emit('sparkle', pe.x, pe.y - 30, { ...o, count: 6 + (r.quality ?? 0) * 4 });
                if (mine && r.legendary) { fx?.flash([1, 0.92, 0.7, 0.45], 0.5); fx?.shake(2, 0.4); }
              } else audio?.sfx('item.pickup', { local: true });
              break;
            }
            case 'reel':
              if (L.result?.outcome === 'snap') {
                audio?.sfx('fish.snap', { local: true });
                fx?.emit('splash', L.bx, L.by, { ...o, count: 8 });
                if (mine) { game.input.vibrate(90); fx?.shake(2.2, 0.25); }
              } else if (L.result?.outcome === 'slip' || L.result?.outcome === 'missed' || L.result?.outcome === 'early') {
                fx?.emit('ripple', L.bx, L.by, { ...o, count: 1 });
                audio?.sfx(L.result?.outcome === 'slip' ? 'fish.slack' : 'fish.escape', { x: L.bx, y: L.by, mapId: L.map, local: true, volume: 0.7 });
              }
              break;
            default: break;
          }
        }
      } catch { /* cosmetics are optional */ }
    };

    // per-frame fight juice for the local angler
    let reelClick = 0;
    let lastPhase = '';
    let lastLeap = -1;
    const plopped = new Set<string>();
    const fightJuice = (dt: number) => {
      const f = local.fight;
      const L = local.localLine();
      if (!f || !L || L.phase !== 'fight' || f.sent) { lastPhase = ''; return; }
      const v = f.view;
      const fx = (game as Partial<Game>).fx, audio = (game as Partial<Game>).audio;
      const o = { local: true, mapId: L.map };
      try {
        if (v.phase !== lastPhase) {
          if (v.phase === 'surge') { fx?.emit('splash', L.bx, L.by, { ...o, count: 6 }); game.input.vibrate(14); audio?.sfx('fish.splash', { local: true, volume: 0.45, pitch: 1.2 }); }
          if (v.phase === 'leap') { fx?.emit('splash', L.bx, L.by, { ...o, count: 12 }); audio?.sfx('splash.small', { local: true, pitch: 0.9 }); }
          lastPhase = v.phase;
        }
        if (v.leapStep !== lastLeap && v.leapStep >= 0) {
          lastLeap = v.leapStep;
          fx?.emit(v.leapResult > 0 ? 'sparkle' : 'splash', L.bx, L.by, { ...o, count: 8 });
          if (v.leapResult < 0) game.input.vibrate(30);
        }
        if (v.holding) {
          reelClick -= dt;
          if (reelClick <= 0) {
            reelClick = v.tension > v.hi ? 0.05 : 0.09;
            audio?.sfx('fish.reel', { local: true, pitch: 0.8 + v.tension * 0.6, volume: v.tension > v.hi ? 0.9 : 0.55 });
            if (v.strain > 0.5) audio?.sfx('fish.strain', { local: true, throttle: 320, volume: 0.4 + v.strain * 0.4 });
          }
        }
        if (v.strain > 0.5 && Math.random() < dt * 6) game.input.vibrate(6);
      } catch { /* optional */ }
    };

    wiring.set(game, { core, local, react, juice: fightJuice, plopped });
    return {
      rollCatch: (player, mapId, tx, ty, opts) => core.rollAt(player, mapId, tx, ty, opts),
      startContest: (opts) => startContest(opts),
      records: (p) => recordsOf(stores, p),
      legends: () => stores.world.value.legends,
      whereWhen: (id) => { const f = game.content.fish.find(id); return f ? whereWhen(f) : null; },
      isFishing: (p) => { try { return isActive(stores.line.of(p).value); } catch { return false; } },
      waterAt: (mapId, tx, ty) => waterAt(game, game.world.map(mapId), tx, ty),
    };
  },

  simulate(_dt, game) {
    wiring.get(game)?.core.step();
  },

  update(dt, game) {
    if (!game.world || !game.player) return;
    const W = wiring.get(game);
    if (!W) return;
    const local = W.local;
    local.track((id, L, prev) => W.react(id, L, prev));
    local.update(dt);
    W.juice(dt);
    // bobber landings (plop) — once per cast per client
    const now = game.now;
    for (const [id, tl] of local.lines) {
      if (tl.phase !== 'wait' && tl.phase !== 'bite') continue;
      const key = `${id}:${tl.seq}`;
      if (W.plopped.has(key) || now - tl.castAt < FLIGHT_S) continue;
      W.plopped.add(key);
      if (W.plopped.size > 64) W.plopped.delete(W.plopped.values().next().value as string);
      const p = game.players.get(id);
      if (!p) continue;
      let L;
      try { L = W.core.stores.line.of(p).value; } catch { continue; }
      if (game.world.current?.id !== L.map) continue;
      try {
        game.fx?.emit('splash', L.bx, L.by, { count: 7, local: true, mapId: L.map });
        game.fx?.emit('ripple', L.bx, L.by + 2, { count: 1, local: true, mapId: L.map });
        game.audio?.sfx('fish.plop', { x: L.bx, y: L.by, mapId: L.map, local: true });
      } catch { /* optional */ }
    }
  },

  draw(game) {
    if (!game.world || !game.renderer || !game.player) return;
    const W = wiring.get(game);
    if (!W) return;
    const local = W.local;
    const core = W.core;
    const map = game.world.current;
    const r = game.renderer;
    const now = game.now;
    for (const p of game.players.all()) {
      let L;
      try { L = core.stores.line.of(p).value; } catch { continue; }
      if (L.phase === 'idle' || L.map !== map.id) continue;
      const tl = local.timeline(p.id);
      const e = p.entity;
      if (!tl || !e || e.mapId !== map.id) continue;
      try { drawAngler(game, r, { e, L, tl, fight: p.id === game.net.localId ? local.fight : null, now }); } catch (err) { game.debug.log('fishing', 'draw', err); }
    }
    // cast preview while the local rod charges
    const e = game.player.entity;
    const sw = (e?.local as { swing?: { charging?: boolean; kind?: string; charge?: number; item?: string | null; dir?: string } } | undefined)?.swing;
    if (sw?.charging && sw.kind === 'fishing_rod') {
      const tier = rodTier(game.content.items.find(sw.item ?? ''));
      const dist = castTiles(sw.charge ?? 0, tier);
      const v = DIR_VEC[e.facing];
      const ftx = Math.floor(e.x / TILE), fty = Math.floor((e.y - 1) / TILE);
      let hit: { tx: number; ty: number } | null = null;
      for (let k = Math.floor(dist); k >= 1 && !hit; k--) if (waterAt(game, map, ftx + v.x * k, fty + v.y * k)) hit = { tx: ftx + v.x * k, ty: fty + v.y * k };
      const t = hit ?? { tx: ftx + v.x * Math.floor(dist), ty: fty + v.y * Math.floor(dist) };
      drawCastTarget(game, r, t.tx * TILE + TILE / 2, t.ty * TILE + TILE / 2, !!hit, now);
    }
  },
});
