/**
 * Narrow, defensive access to the world + players for the net layer: finding player avatars, deciding which
 * entities are owner-moved, and applying interpolated remote motion. Every neighbour is optional.
 */
import type { Game } from '@/core/game';
import { DIRS, type Dir, type PlayerId } from '@/core/types';
import type { Entity, IMap, IWorld } from '@/core/world';
import { ClockOffset, InterpBuffer, type MotionSample } from './interp';

export function worldOf(game: Game): IWorld | null {
  return ((game as Partial<Game>).world as IWorld | undefined) ?? null;
}

/** Owner-moved kinds (players): their own client streams the position; never sent in authority snapshots. */
export function isOwnerMoved(world: IWorld, e: Entity): boolean {
  if (e.kind === 'player') return true;
  try { return world.entityKinds.get(e.kind)?.netMove === 'owner'; } catch { return false; }
}

const live = (world: IWorld, e: Entity | null | undefined): Entity | null => (e && e.id >= 0 && world.entity(e.id) === e ? e : null);

/** The player of an avatar entity (`data.owner` - the players service's tag - or `data.player` / `pid` / `id`), or null. */
export function playerOfEntity(e: Entity): PlayerId | null {
  const d = e.data as Record<string, unknown>;
  for (const k of ['owner', 'player', 'pid', 'id']) if (typeof d[k] === 'string') return d[k] as string;
  return null;
}

/** A player's avatar entity: the players service's entity if it lives in the world, else a `player` entity tagged with the id. */
export function avatarOf(game: Game, pid: PlayerId): Entity | null {
  const world = worldOf(game);
  if (!world) return null;
  try {
    // Never ask the players service about unknown ids: the kernel's fallback players create stores on demand.
    const hub = game.state as unknown as { hasPlayer?: (id: PlayerId) => boolean };
    const p = hub.hasPlayer && !hub.hasPlayer(pid) ? undefined : (game as Partial<Game>).players?.get(pid);
    const e = live(world, p?.entity);
    if (e) return e;
  } catch { /* players service missing or mid-construction */ }
  for (const m of world.loaded()) {
    for (const e of m.entities) if (isOwnerMoved(world, e) && playerOfEntity(e) === pid) return e;
  }
  return null;
}

/** The local player's avatar entity in the world (may be null without a players provider). */
export function localAvatar(game: Game, localId: PlayerId): Entity | null {
  const world = worldOf(game);
  if (!world) return null;
  try { const e = live(world, (game as Partial<Game>).player?.entity); if (e) return e; } catch { /* */ }
  return avatarOf(game, localId);
}

/** The map the local player is on / looking at. */
export function localMapId(game: Game, localId: PlayerId): string | null {
  const a = localAvatar(game, localId);
  if (a) return a.mapId;
  const world = worldOf(game);
  try { return world ? world.current.id : null; } catch { return null; }
}

export function loadedMap(world: IWorld, id: string): IMap | null {
  for (const m of world.loaded()) if (m.id === id) return m;
  return null;
}

export const asDir = (f: unknown): Dir => (DIRS.includes(f as Dir) ? (f as Dir) : 'down');
export const r2 = (v: number): number => Math.round(v * 100) / 100;

/** Interpolated remote motion for a set of entities (each keyed by entity id, timed in its source's clock). */
export class MotionSync {
  private readonly bufs = new Map<number, { buf: InterpBuffer; src: string }>();
  private readonly clocks = new Map<string, ClockOffset>();

  receive(src: string, id: number, s: MotionSample, localNow: number): void {
    let c = this.clocks.get(src);
    if (!c) this.clocks.set(src, (c = new ClockOffset()));
    c.observe(localNow, s.t);
    let b = this.bufs.get(id);
    if (!b || b.src !== src) this.bufs.set(id, (b = { buf: new InterpBuffer(), src }));
    b.buf.push(s);
  }

  /** Write interpolated positions into the world entities. */
  apply(world: IWorld, localNow: number, skip?: (e: Entity) => boolean): void {
    for (const [id, b] of this.bufs) {
      const e = world.entity(id);
      if (!e) { this.bufs.delete(id); continue; }
      if (skip?.(e)) continue;
      const c = this.clocks.get(b.src);
      const st = b.buf.sample(c ? c.renderTime(localNow) : localNow);
      if (!st) continue;
      e.x = st.x; e.y = st.y; e.vx = st.vx; e.vy = st.vy;
      e.facing = asDir(st.f);
      if (st.a) e.anim = st.a;
    }
  }

  drop(id: number): void { this.bufs.delete(id); }
  dropSource(src: string): void {
    for (const [id, b] of this.bufs) if (b.src === src) this.bufs.delete(id);
    this.clocks.delete(src);
  }
  clear(): void { this.bufs.clear(); }
  get size(): number { return this.bufs.size; }
}
