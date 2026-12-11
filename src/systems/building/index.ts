/**
 * building — Ilka's carpentry: the farm-building catalogue (a `Build` tab on the `carpentry` shop, or the standalone
 * Carpenter's ledger), site placement, construction sites with Ilka at work, finished buildings with dynamic doors
 * into `int.<template>:<bid>` instances, coop/barn/farmhouse upgrades, terrace wall repairs, the glasshouse.
 * See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import type { ObjectDef } from '@/core/schema/world';
import type { PlayerId } from '@/core/types';
import type { PlayerStore } from '@/core/net';
import type { IMap, UseCtx } from '@/core/world';
import type { ScheduleStop } from '@/core/schema/npc';
import { BuildingCore, type HomeInfo } from './core';
import { allBuildingDefs, siteIdOf, terraceDef } from './data';
import { installDoors, type BuildingHook, type TravelMsg } from './door';
import { finishJob, restoreGlasshouse } from './finish';
import { refundMaterials } from './materials';
import { PLACE_SCREEN, placeScreen, placementGhost, placing, startPlacement } from './place-ui';
import { BUILDING_SFX } from './sfx';
import { Rects, drawSite, sitesOn, siteWorkerAt, whiteTexel, workHours, type SiteSpec } from './site-draw';
import { checkSite } from './site';
import { catalogueScreen, catalogueTab } from './ui-catalogue';
import type { Beat, Job, Offer } from './types';

export type { HomeInfo, Job, Offer, BuildingHook };
export { checkSite } from './site';

export interface BuildingApi {
  /** Every farm building this system knows (placed by Ilka or adopted from a map), sorted by bid. */
  homes(): HomeInfo[];
  home(bid: string): HomeInfo | undefined;
  /** (authority) Instantiate a building's interior instance with the right exit params. */
  ensureInterior(bid: string): IMap | null;
  /** Ilka's current job. */
  job(): Job | null;
  /** Farmhouse tier 1..4. */
  tier(): number;
  /** Catalogue for a player (local player by default). */
  offers(): Offer[];
  /** Local: enter site placement for a catalogue key, or move an existing building. */
  place(key: string, bid?: string): Promise<void>;
  /** Local: open the catalogue (shop tab when shops exists, else the ledger). */
  openCatalogue(): void;
  /** Hooks on building tiles that are not the door (hatches, ponds). */
  addHook(h: BuildingHook): void;
  /** Veto moving/demolishing an occupied building (return a reason). */
  setOccupied(fn: (bid: string) => string | null): void;
  /** (authority) Place a finished building right away (debug, scenarios). */
  placeNow(id: string, map: string, tx: number, ty: number): string | null;
  /** (authority) Finish the current job now (debug, scenarios). */
  finishNow(): void;
  /** @internal */
  core: BuildingCore;
}

declare module '@/core/game' { interface SystemApis { building: BuildingApi } }

interface Local { core: BuildingCore; beat: boolean; tap: number; seenKeys: Set<string>; seen: PlayerStore<{ beats: Record<string, true> }> }
const locals = new WeakMap<Game, Local>();

/** Nearest named spot on a map to a tile (for Ilka's schedule override). */
function nearestSpot(map: IMap, tx: number, ty: number): string | null {
  let best: string | null = null, bd = Infinity;
  for (const s of map.spots) { const d = Math.abs(s.tx - tx) + Math.abs(s.ty - ty); if (d < bd) { bd = d; best = s.name; } }
  return best;
}

export default defineSystem<BuildingApi>({
  id: 'building',
  deps: ['world-basics', 'shops', 'npc', 'players'],
  init(game: Game) {
    const core = new BuildingCore(game);
    const seen = game.state.perPlayer<{ beats: Record<string, true> }>('building.seen', () => ({ beats: {} }));
    const L: Local = { core, beat: false, tap: 0, seenKeys: new Set(), seen };
    locals.set(game, L);
    const hooks: BuildingHook[] = [];

    // ---------------------------------------------------------------- content: sounds + site objects
    const sfxReg = game.content?.sfx;
    if (sfxReg) { const fresh = BUILDING_SFX.filter((d) => !sfxReg.has(d.id)); if (fresh.length) sfxReg.define(fresh); }
    const sites: ObjectDef[] = [];
    for (const def of allBuildingDefs(game)) {
      const id = siteIdOf(def.id);
      if (game.content.objects.has(id)) continue;
      sites.push({ id, name: `${def.name} (under construction)`, size: def.size, solid: true, layer: 'object', shadow: 'none',
        behavior: 'construction_site', props: { building: def.id }, prompt: 'Inspect', tags: ['building', 'site'] });
    }
    if (sites.length) game.content.objects.define(sites);

    // ---------------------------------------------------------------- actions (authority; ctx.player)
    game.net.action('building.order', (ctx, a: { key: string; map?: string; tx?: number; ty?: number }) => {
      const r = core.order(ctx.player, a);
      const job = core.s.job;
      ctx.player.notify(`Ilka will start tomorrow morning on your ${job ? core.jobName(job) : 'order'}.`, { icon: 'ui.icon.hammer', kind: 'good' });
      return r;
    });
    game.net.action('building.move', (ctx, a: { bid: string; tx: number; ty: number }) => { core.move(ctx.player, a); return { ok: true }; });
    game.net.action('building.demolish', (ctx, a: { bid: string }) => {
      const r = core.demolish(ctx.player, a);
      refundMaterials(ctx.player, r.refund.map((i) => ({ id: i.id, qty: i.qty * 2 })), 0.5);
      return { ok: true };
    });
    game.net.action('building.seen', (ctx, a: { key: string }) => {
      if (typeof a?.key !== 'string') return { ok: false };
      seen.of(ctx.player).update((d) => { d.beats[a.key] = true; });
      return { ok: true };
    });
    const sendTravel = game.net.signal<TravelMsg>('building.travel', (m) => {
      if (m.player !== game.net.localId || !(game as Partial<Game>).world) return;
      void game.world.travel(m.map, { spot: m.spot, tx: m.tx, ty: m.ty, facing: m.facing }, { transition: 'door' }).catch(() => {});
    });
    const openLedger = game.net.signal<{ player: PlayerId }>('building.ledger', (m) => {
      if (m.player === game.net.localId && (game as Partial<Game>).ui) void game.ui.open('building.catalogue');
    });

    // ---------------------------------------------------------------- world: site behaviour, doors, draw hooks
    const w = (game as Partial<Game>).world;
    if (w) {
      w.behaviors.register({
        id: 'construction_site',
        view: () => ({ hidden: true }),
        prompt: () => 'Inspect',
        onInteract(o, ctx) {
          const ready = typeof o.state.ready === 'number' ? o.state.ready : game.clock.dayIndex + 1;
          const left = ready - game.clock.dayIndex;
          ctx.player.notify(left <= 1 ? 'Ilka: "Last few boards. It\'ll be standing by morning."' : `Ilka: "${left} more mornings. Don't lean on the frame."`, { icon: 'ui.icon.hammer' });
          return true;
        },
      });
      if (!installDoors(game, core, hooks, sendTravel)) game.debug.log('building', 'no building behaviour to wrap - dynamic doors disabled');
      // carpenter counter fallback (no shops system): the ledger
      w.onInteract((ctx: UseCtx) => {
        if (game.systems.has('shops')) return false;
        const o = ctx.map.objectAt(ctx.tx, ctx.ty);
        const zone = ctx.map.zonesAt(ctx.tx, ctx.ty).some((z) => z.id === 'shop.carpentry');
        if (!(o && o.state.shop === 'carpentry') && !zone) return false;
        openLedger({ player: ctx.player.id }, { player: ctx.player.id });
        return true;
      }, 6);
      const cache = new WeakMap<IMap, { v: number; job: unknown; day: number; sites: SiteSpec[] }>();
      w.addDrawHook((map, r) => {
        const f = whiteTexel(game.sprites);
        if (!f) return;
        let c = cache.get(map);
        const v = map.version ?? 0;
        if (!c || c.v !== v || c.job !== core.s.job || c.day !== game.clock.dayIndex) { c = { v, job: core.s.job, day: game.clock.dayIndex, sites: sitesOn(game, core, map) }; cache.set(map, c); }
        if (!c.sites.length) return;
        const R = new Rects(r, f);
        const work = workHours(game);
        for (const s of c.sites) drawSite(game, r, R, s, work && !ilkaNear(game, map.id, siteWorkerAt(s)));
      }, 5);
      w.addDrawHook(placementGhost(game), 40);
    }

    // ---------------------------------------------------------------- UI
    const ui = (game as Partial<Game>).ui;
    if (ui) {
      ui.register(placeScreen(game, core));
      ui.register(catalogueScreen(game, core));
    }
    if (game.systems.has('shops')) {
      try { game.systems.get('shops').registerService('carpentry', catalogueTab(game, core) as never); } catch (e) { game.debug.log('building', 'service tab failed', e); }
      // The ORDER BOOK: while Ilka is away building on a farm, the counter stays usable in shop hours (honour box +
      // the Build tab), instead of "nobody is minding the counter".
      try {
        game.systems.get('shops').registerOverride((def, g) => {
          if (def.id !== 'carpentry' || !core.s.job) return null;
          const [open, close] = def.hours ?? [540, 1020];
          const m = g.clock.minutes;
          if ((def.closed ?? []).includes(g.clock.dayOfWeek) || m < open || m >= close) return null;
          return { open: true, greet: ['A note on the order book: "Out building. Write down what you need and leave the coin in the box. — Ilka"'] };
        });
      } catch (e) { game.debug.log('building', 'order book override failed', e); }
    }

    // ---------------------------------------------------------------- day cycle (authority)
    game.events.onAuthority('day:end', () => {
      const job = core.s.job;
      if (!job || game.clock.dayIndex + 1 < job.ready) return;
      const done = finishJob(core);
      if (done) for (const p of game.players?.all() ?? []) p.notify(done.text, { icon: 'ui.icon.hammer', kind: 'good' });
    }, 5);
    game.events.onAuthority('day:start', () => {
      core.pruneBeats();
      checkGlasshouse();
      const job = core.s.job;
      if (job && game.systems.has('npc') && (game as Partial<Game>).world && game.world.hasMap(job.map)) {
        try {
          const ilka = game.content.npcs.find('ilka');
          const spot = nearestSpot(game.world.map(job.map), job.tx, job.ty + 2);
          if (ilka && spot) {
            const stops: ScheduleStop[] = [{ time: 8 * 60 + 30, map: job.map, spot, doing: 'hammer' }, { time: 17 * 60, map: ilka.home.map, spot: ilka.home.spot }];
            game.systems.get('npc').overrideSchedule('ilka', stops);
          }
        } catch (e) { game.debug.log('building', 'ilka override failed', e); }
      }
    }, -5);
    const checkGlasshouse = () => {
      if (!(game.flags.has('rite.loam') || game.flags.has('lantern.loam'))) return;
      if (restoreGlasshouse(core)) for (const p of game.players?.all() ?? []) p.notify('The old glasshouse stands whole again.', { icon: 'ui.icon.lantern', kind: 'good' });
    };
    game.events.onAuthority('flag:set', (e) => { if ((e.flag === 'rite.loam' || e.flag === 'lantern.loam') && e.value) checkGlasshouse(); });
    game.events.on('map:loaded', (e) => {
      if (!game.net.isAuthority || !(game as Partial<Game>).world) return;
      try { core.adopt(game.world.map(e.mapId)); if (e.mapId === 'farm') checkGlasshouse(); } catch (err) { game.debug.log('building', 'adopt failed', err); }
    });

    // ---------------------------------------------------------------- debug
    game.debug.command('build', 'build [list|order <id> <tx> <ty>|place <id> <tx> <ty>|finish|terrace <n>|ui|homes]', (args) => {
      const [cmd, id, x, y] = args;
      const map = (game as Partial<Game>).world ? game.world.current.id : 'farm';
      if (!cmd || cmd === 'list') return core.offers(game.player).map((o) => `${o.key}${o.locked ? ' (locked)' : ''}`).join(' ');
      if (cmd === 'homes') return core.homes().map((h) => `${h.bid}:${h.id}@${h.map} ${h.tx},${h.ty}`).join(' | ') || 'none';
      if (cmd === 'ui') { api.openCatalogue(); return 'opened'; }
      if (cmd === 'place' && id) return api.placeNow(id, map, Number(x), Number(y)) ?? 'blocked';
      if (cmd === 'order' && id) { void game.net.call('building.order', { key: id, map, tx: Number(x), ty: Number(y) }).then(() => {}, (e) => game.debug.log('building', String(e))); return 'ordering'; }
      if (cmd === 'finish') { api.finishNow(); return 'finished'; }
      if (cmd === 'terrace' && id) { const t = terraceDef(Number(id)); if (!t) return 'no such terrace'; core.store.update((d) => { d.job = { kind: 'terrace', target: `terrace.${id}`, map: 'farm', tx: t.stairsX, ty: t.wallBase, start: game.clock.dayIndex, ready: game.clock.dayIndex, by: game.player.id }; }); api.finishNow(); return 'restored'; }
      return 'usage: build list|homes|ui|place <id> <tx> <ty>|order <id> <tx> <ty>|finish|terrace <n>';
    });

    const api: BuildingApi = {
      homes: () => core.homes(),
      home: (bid) => core.home(bid),
      ensureInterior: (bid) => core.ensureInterior(bid),
      job: () => core.s.job,
      tier: () => core.tier(),
      offers: () => core.offers(game.player),
      place: (key, bid) => startPlacement(game, core, { key, bid }),
      openCatalogue: () => {
        if (game.systems.has('shops')) { void game.systems.get('shops').openAt('carpentry', undefined, { tab: 'Build' }); return; }
        if ((game as Partial<Game>).ui) void game.ui.open('building.catalogue');
      },
      addHook: (h) => { hooks.push(h); },
      setOccupied: (fn) => { core.occupied = fn; },
      placeNow: (id, map, tx, ty) => core.placeBuilding(id, map, tx, ty),
      finishNow: () => {
        const done = finishJob(core);
        if (done) for (const p of game.players?.all() ?? []) p.notify(done.text, { icon: 'ui.icon.hammer', kind: 'good' });
      },
      core,
    };
    return api;
  },

  start(game) {
    const L = locals.get(game);
    if (!L || !game.net.isAuthority || !(game as Partial<Game>).world) return;
    for (const m of game.world.loaded()) { try { L.core.adopt(m); } catch { /* ignore */ } }
  },

  update(dt, game) {
    const L = locals.get(game);
    if (!L || !(game as Partial<Game>).world) return;
    let e;
    try { e = game.player?.entity; } catch { e = undefined; }
    if (!e) return;
    // celebration beats for the local player
    if (!L.beat && !placing(game) && !(game as Partial<Game>).ui?.blocking) {
      const mine = L.seen.local.value.beats;
      const b = L.core.s.beats.find((x) => x.map === e!.mapId && !mine[x.key] && !L.seenKeys.has(x.key));
      if (b) void playBeat(game, L, b);
    }
    // Ilka's hammer taps and sawdust at sites (local cosmetics)
    L.tap -= dt;
    if (L.tap <= 0) {
      L.tap = 0.55 + Math.random() * 0.5;
      if (!workHours(game)) return;
      const map = game.world.current;
      for (const s of sitesOn(game, L.core, map)) {
        const p = siteWorkerAt(s);
        if (Math.hypot(p.x - e.x, p.y - e.y) > 16 * 16 || ilkaNear(game, map.id, p)) continue;
        try { game.audio.sfx('build.hammer', { x: p.x + 8, y: p.y - 8, mapId: map.id, local: true }); } catch { /* no audio */ }
        try { game.fx.emit(Math.random() < 0.5 ? 'sawdust' : 'dust', p.x + 9, p.y - 6, { count: 3, mapId: map.id, local: true }); } catch { /* no fx */ }
      }
    }
  },
});

/** Is the real Ilka (npc entity) standing near a point on this map? */
function ilkaNear(game: Game, mapId: string, p: { x: number; y: number }): boolean {
  if (!game.systems.has('npc')) return false;
  try {
    const e = game.systems.get('npc').entity('ilka');
    return !!e && e.mapId === mapId && Math.hypot(e.x - p.x, e.y - p.y) < 4 * 16;
  } catch { return false; }
}

/** Local theatre: pan the camera to a finished job, sparkle, chime, toast, then mark it seen. */
async function playBeat(game: Game, L: Local, b: Beat): Promise<void> {
  L.beat = true;
  L.seenKeys.add(b.key);
  const p = game.player;
  try { p.lock('building.beat'); } catch { /* ok */ }
  try {
    await new Promise<void>((r) => setTimeout(r, 600));
    const to = b.to ?? { x: b.x, y: b.y };
    if (b.to) await game.camera.panTo(b.x, b.y, 0.6);
    try { game.audio.sfx(b.kind === 'terrace' ? 'build.stone' : 'build.done', { local: true }); } catch { /* no audio */ }
    await game.camera.panTo(to.x, to.y, b.to ? 1.8 : 0.9);
    try { game.fx.emit('sparkle', to.x, to.y, { count: 18, mapId: b.map, local: true }); game.fx.emit('dust', b.x, b.y, { count: 10, mapId: b.map, local: true }); } catch { /* no fx */ }
    try { game.audio.sfx('build.done', { local: true }); } catch { /* no audio */ }
    try { game.ui.toast(b.text, { icon: 'ui.icon.hammer', kind: 'good', ms: 3500 }); } catch { /* no ui */ }
    await new Promise<void>((r) => setTimeout(r, 1300));
  } catch (e) { game.debug.log('building', 'beat failed', e); }
  try { game.camera.follow(null); } catch { /* ok */ }
  try { p.unlock('building.beat'); } catch { /* ok */ }
  void game.net.call('building.seen', { key: b.key }).catch(() => {});
  L.beat = false;
}

export { PLACE_SCREEN };
