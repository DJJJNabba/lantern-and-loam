/**
 * Players provider (order 90): installs `game.players` / `game.player`, the 'player' + 'drop' entity kinds, the
 * built-in item handlers (place / eat), the 'bed' behaviour, the player.* actions, the aim marker / charge preview /
 * footprint draw hooks, the gamepad radial + touch drag ghost HUD, cheers on big moments, look baking and the local
 * controller (`update`). Lifecycle (newGame/start/simulate) is driven by src/systems/player-basics.
 */
import { defineProvider, type Game, type Mutable } from '@/core/game';
import { registerActions, type PlayerActions } from './actions';
import { Controller } from './controller';
import { registerItemHandlers } from './items';
import { dropKind, playerKind } from './kinds';
import { drawAreaPreview, drawTileMarker } from './marker';
import { PlayersService } from './service';

export interface PlayersBundle { service: PlayersService; actions: PlayerActions; controller: Controller }

const bundles = new WeakMap<object, PlayersBundle>();

/** The player service bundle installed on a game (undefined before the provider ran). */
export function playersOf(game: Game): PlayersBundle | undefined { return bundles.get(game); }

/** Create and install the player service on a game (used by the provider and by tests). */
export function installPlayers(game: Mutable<Game>): PlayersBundle {
  const have = bundles.get(game);
  if (have) return have;
  const service = new PlayersService(game);
  const actions = registerActions(service);
  const controller = new Controller(service, actions);
  const bundle: PlayersBundle = { service, actions, controller };
  bundles.set(game, bundle);

  game.players = service;
  Object.defineProperty(game, 'player', { get: () => service.local, configurable: true, enumerable: true });

  const world = (game as Partial<Game>).world;
  if (world) {
    world.entityKinds.register(playerKind(service));
    world.entityKinds.register(dropKind(service));
    registerItemHandlers(service);
    world.addDrawHook((map, r) => {
      controller.footprints.draw(map, r);
      const e = service.worldEntityOf(service.localId());
      if (!e || e.mapId !== map.id) return;
      if (game.debug?.params?.marker === '0') return;   // ?marker=0: no target marker (clean cinematic capture)
      const pulse = 0.5 + 0.5 * Math.sin((game.now ?? 0) * 4);
      if (controller.chargePreview) drawAreaPreview(game, r, controller.chargePreview, pulse);
      else if (controller.markerVisible && controller.target) drawTileMarker(game, r, controller.target, pulse, controller.marker);
    }, 5);
  }
  installHud(game, controller);
  installCheers(game, service);
  // Without the player-basics system the session still gets avatars.
  game.events.on('game:ready', () => { if (!service.ready) service.start(); }, { priority: 100 });
  registerCommands(game, bundle);
  return bundle;
}

/** Gamepad radial quick-select + the item ghost while dragging from the hotbar onto the world (touch). */
function installHud(game: Game, c: Controller): void {
  const ui = (game as Partial<Game>).ui;
  if (!ui?.hud) return;
  try {
    ui.hud.add({
      id: 'players.radial', order: 60,
      visible: () => c.radial.open,
      draw(f) { c.radial.draw(f, game, game.player.hotbar); },
    });
    ui.hud.add({
      id: 'players.drag', order: 61,
      visible: () => !!c.dragging,
      draw(f) {
        const d = c.dragging;
        if (!d) return;
        const u = game.renderer.worldToUi(d.world.x, d.world.y);
        const st = { id: d.item, qty: 1 };
        f.item(st, Math.round(u.x - 8), Math.round(u.y - 26), { alpha: 0.9, qty: false });
        f.draw.rect(Math.round(u.x) - 1, Math.round(u.y) - 1, 3, 3, ui.color('amber.3'));
      },
    });
  } catch (e) { game.debug?.log('players', 'hud failed', e); }
}

/** Big moments: the player(s) involved cheer (authority sets a short pose; every client sees it). */
function installCheers(game: Game, svc: PlayersService): void {
  const cheer = (pid: string | null | undefined) => {
    if (!pid || !svc.known(pid)) return;
    const p = svc.get(pid);
    if (!p || p.asleep || svc.poseOf(pid)) return;
    svc.setPose(p, { anim: 'cheer', ms: 1300, emote: 'happy' });
  };
  game.events.onAuthority('fish:caught', (e) => { if (e.legendary || e.quality >= 3) cheer(e.player); });
  game.events.onAuthority('rite:relit', () => { for (const p of svc.all()) cheer(p.id); });
  game.events.onAuthority('floor:reached', (e) => { if (e.floor % 10 === 0) cheer(e.player); });
  game.events.onAuthority('npc:hearts', (e) => { if (e.hearts > 0 && e.hearts % 2 === 0) cheer(e.player); });
  game.events.onAuthority('building:built', () => { for (const p of svc.all()) cheer(p.id); });
}

function registerCommands(game: Game, b: PlayersBundle): void {
  const d = game.debug;
  if (!d?.command) return;
  d.command('energy', 'energy <n> - set the local player energy', ([v]) => {
    const p = b.service.local;
    if (v === undefined) return `${p.energy}/${p.maxEnergy}`;
    p.store.patch(['energy'], Math.max(0, Math.min(p.maxEnergy, Number(v) || 0)));
    return p.energy;
  });
  d.command('sleep', 'sleep - go to sleep where you stand', () => { void b.actions.sleep({}).catch(() => {}); return 'sleeping'; });
  d.command('pose', 'pose <anim|off> [ms] - pose the local player (sit, cheer, sleep, hold ...)', ([a, ms]) => {
    if (!a || a === 'off') { b.service.setPose(b.service.local, null); return 'pose cleared'; }
    b.service.setPose(b.service.local, { anim: a, ...(ms ? { ms: Number(ms) } : {}) });
    return `pose ${a}`;
  });
  d.command('player', 'player - local player summary', () => {
    const p = b.service.local;
    const e = p.entity;
    return { id: p.id, map: p.mapId, x: Math.round(e.x), y: Math.round(e.y), facing: e.facing, energy: p.energy, health: p.health,
      hotbar: p.hotbar, held: p.held, target: p.target, asleep: p.asleep, pose: p.pose, sprite: p.sprite, portrait: p.portrait,
      prompt: b.service.prompts.current?.text ?? null, use: b.service.prompts.use };
  });
}

export default defineProvider({
  id: 'players',
  order: 90,
  create(game) { installPlayers(game); },
  update(dt, game) {
    const b = bundles.get(game);
    if (!b) return;
    b.service.looks.update();
    b.controller.update(dt);
    trackFootprints(game, b);
  },
});

function trackFootprints(game: Game, b: PlayersBundle): void {
  if (!b.service.ready) return;
  let map;
  try { map = game.world?.current; } catch { map = undefined; }
  if (!map) return;
  for (const e of map.entities) if (e.kind === 'player') b.controller.footprints.track(e, map);
}
