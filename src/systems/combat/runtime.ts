/**
 * Per-game runtime of the combat system: stores, signals, authority sim clock and shared helpers.
 * Created once in `init` (a closure value, never module state) and handed to every part of the system.
 */
import type { Game } from '@/core/game';
import type { IPlayer } from '@/core/player';
import type { PlayerStore, Store } from '@/core/net';
import type { ItemStack, Json, PlayerId } from '@/core/types';
import type { Entity } from '@/core/world';
import type { PlayerDownInfo } from './types';

/** Replicated per-player statuses (public, session only): drive local feel (no dodge, blind overlay …). */
export interface StatusState { slow: number; blind: boolean; drowsy: boolean; burn: boolean }
/** Saved per-player combat data. */
export interface CombatSave { emberDay: number }
/** Session-only shared data. */
export interface SessionState {
  god: Record<string, boolean>;
  floors: Record<string, { budget: number; spawned: number; killed: number; respawns: number; cleared: boolean; floor: number; biome: string }>;
}

/** Authority-only transient state of a player, kept in `player.entity.local.cbt` (never replicated or saved). */
export interface PlayerScratch {
  iUntil: number;
  lastHurt: number;
  /** Sim time before which a new swing is refused (speed gate). */
  lastSwing: number;
  dodgeAt: number;
  dodgeIUntil: number;
  counter: boolean;
  regenAcc: number;
  status: { slow: number; slowV: number; burn: number; burnAcc: number; blind: number; drowsy: number };
}

/** One-signal cosmetic channel from the authority to the clients of a map. */
export type FxMsg =
  | { k: 'swing'; pid: PlayerId; fam: string; ang: number; combo: number; charge: number; item: string | null }
  | { k: 'hurt'; pid: PlayerId; dmg: number; kx: number; ky: number; inv: number; crit?: boolean }
  | { k: 'pull'; pid: PlayerId; x: number; y: number }
  | { k: 'hitfx'; pid: PlayerId; n: number; crit: boolean; kill: boolean; fam: string }
  | { k: 'intro'; eid: number; id: string; name: string; x: number; y: number; echo: boolean }
  | { k: 'phase'; eid: number; name: string }
  | { k: 'victory'; eid: number; id: string; name: string; x: number; y: number; echo: boolean; calm: boolean }
  | { k: 'dim'; s: number }
  | { k: 'ember'; pid: PlayerId; x: number; y: number };

export interface Runtime {
  game: Game;
  /** Authority simulation seconds since the session started (advances in simulate). */
  time: number;
  status: PlayerStore<StatusState>;
  save: PlayerStore<CombatSave>;
  session: Store<SessionState>;
  sendFx: (msg: FxMsg, to?: { map?: string; player?: PlayerId; except?: PlayerId }) => void;
  downHandlers: Set<(info: PlayerDownInfo) => void>;
  autoPopulate: boolean;
  /** Maps waiting for automatic population: mapId -> sim time when they were loaded. */
  pendingMaps: Map<string, number>;
  /** Local listeners for FxMsg (client side). */
  onFx: Set<(msg: FxMsg) => void>;
  client: ClientState;
  /** Installed by hits.ts: damage a monster from thorns (no crit, no knockback). */
  thorns?: (monster: Entity, dmg: number, by: IPlayer) => void;
  /** Installed by monster.ts: push a monster (unit direction, px). */
  knock?: (monster: Entity, dx: number, dy: number, px: number) => void;
  /** Every monster strike (tests: the telegraph precedes damage). Only recorded when the array exists. */
  strikes?: StrikeRecord[];
  /** dt of the monster step being simulated (edge detection of timed sub-events). */
  dtLast: number;
  /** Installed by hits.ts: boss defeat (flag, chest, rewards, victory beat). */
  victory?: (m: import('./monster').Mon, killer: IPlayer | null, credited: string[]) => void;
  /** Seconds accumulated towards a gentle respawn, per floor map. */
  respawnT: Record<string, number>;
  /** Installed by mobs.ts. */
  spawnMonster?: (mapId: string, id: string, x: number, y: number, opts?: { echo?: boolean; awake?: boolean; data?: Record<string, Json> }) => Entity | null;
}

/** A swing being drawn (local or remote), kept in `entity.local.cswing` of the swinging avatar. */
export interface DrawSwing {
  item: string | null;
  fam: string;
  t: number;
  impact: number;
  dur: number;
  combo: number;
  ang: number;
  charge: number;
  charging: boolean;
}

/** Client-only cosmetic state (HUD banners, camera beats, local dodge/knockback). Never gameplay state. */
export interface ClientState {
  /** Draw option: faint rim light on monsters in dark biomes (default on). */
  rim?: boolean;
  combo: number;
  lastEnd: number;
  ctrlSwing: object | null;
  cs: (DrawSwing & { sent: boolean; chargeT: number; own: boolean; tool: boolean }) | null;
  dodge: { t: number; dx: number; dy: number; dist: number; dur: number; dustT: number } | null;
  dodgeCd: number;
  wantDodge: boolean;
  tapDir: string | null;
  lastDir: string | null;
  lastRelease: number;
  kb: { vx: number; vy: number; t: number } | null;
  pull: { x: number; y: number; t: number; sx: number; sy: number } | null;
  predictedAt: number;
  banner: { title: string; sub: string; t: number; life: number } | null;
  letterbox: number;
  letterboxUntil: number;
  dim: number;
  dimUntil: number;
  slowUntil: number;
  heartbeat: number;
  hurtFlash: number;
  cameraBack: number;
  /** Real seconds (unaffected by hit-stop / slow-mo), advanced by the local update. */
  realNow: number;
}

export interface StrikeRecord { t: number; monster: string; windup: number; state: string }

export function scratchOf(p: IPlayer): PlayerScratch {
  const L = p.entity.local as { cbt?: PlayerScratch };
  return (L.cbt ??= {
    iUntil: 0, lastHurt: -99, lastSwing: -99, dodgeAt: -99, dodgeIUntil: 0, counter: false, regenAcc: 0,
    status: { slow: 0, slowV: 1, burn: 0, burnAcc: 0, blind: 0, drowsy: 0 },
  });
}

/** Players standing on a map who can be fought (awake, health above 0). */
export function fightersOn(game: Game, mapId: string): IPlayer[] {
  const out: IPlayer[] = [];
  for (const p of game.players.all()) {
    if (p.mapId !== mapId && p.entity?.mapId !== mapId) continue;
    if (!p.entity || p.asleep || p.health <= 0) continue;
    if (p.entity.id < 0) continue; // fallback players without an avatar
    out.push(p);
  }
  return out;
}

interface PlayerStateLike { gear?: Record<string, ItemStack | null> }

/** Effect ids from worn gear and the held item, with their values (glow radius …). */
export function effectsOf(game: Game, p: IPlayer): Map<string, number> {
  const out = new Map<string, number>();
  const items = game.content?.items;
  if (!items) return out;
  let gear: Record<string, ItemStack | null> | undefined;
  try {
    const store = game.state.perPlayer<PlayerStateLike>('player', () => ({ gear: {} }));
    gear = store.of(p.id).value.gear;
  } catch { gear = undefined; }
  for (const g of Object.values(gear ?? {})) {
    if (!g) continue;
    const def = items.find(g.id);
    const eff = def?.gear?.effect;
    if (eff) out.set(eff, def?.effect?.value ?? out.get(eff) ?? 0);
  }
  const held = p.held ? items.find(p.held.id) : undefined;
  if (held?.effect?.id === 'glow') out.set('glow', Math.max(out.get('glow') ?? 0, held.effect.value ?? 56));
  else if (held?.id === 'hand_lantern') out.set('glow', Math.max(out.get('glow') ?? 0, 80));
  if (out.has('glow') && !out.get('glow')) out.set('glow', 56);
  return out;
}

/** skills.modifier(player, key) (hook table), `neutral` without the skills system. */
export function skillMod(game: Game, p: IPlayer, key: string, neutral: number): number {
  if (!game.systems.has('skills')) return neutral;
  try { const v = game.systems.get('skills').modifier(p, key); return Number.isFinite(v) ? v : neutral; } catch { return neutral; }
}

export function combatLevelOf(game: Game, p: IPlayer): number {
  try { return game.systems.has('skills') ? Math.max(0, game.systems.get('skills').level(p, 'combat')) : 0; } catch { return 0; }
}

export function isGod(rt: Runtime, pid: PlayerId): boolean { return !!rt.session.value.god?.[pid]; }

/** Live (not dying) monsters on a map. */
export function monstersOn(game: Game, mapId: string): Entity[] {
  let map;
  try { map = game.world.map(mapId); } catch { return []; }
  return map.entities.filter((e) => e.kind === 'monster' && e.data.st !== 'die' && e.data.st !== 'calm');
}

export function sfx(game: Game, id: string, opts: Parameters<Game['audio']['sfx']>[1] = {}): void {
  try { (game as Partial<Game>).audio?.sfx(id, opts); } catch { /* audio optional */ }
}

export function fx(game: Game): Game['fx'] | undefined { return (game as Partial<Game>).fx; }

export function newClientState(): ClientState {
  return {
    combo: 0, lastEnd: -99, ctrlSwing: null, cs: null, dodge: null, dodgeCd: 0, wantDodge: false, tapDir: null, lastDir: null,
    lastRelease: -99, kb: null, pull: null, predictedAt: -99, banner: null, letterbox: 0, letterboxUntil: 0, dim: 0, dimUntil: 0,
    slowUntil: 0, heartbeat: 0, hurtFlash: 0, cameraBack: 0, realNow: 0,
  };
}
