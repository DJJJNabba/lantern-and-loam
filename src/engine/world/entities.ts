/** Entity instances and their JSON form (used by 'ent+' ops, saves and snapshots). */
import { DIRS, type Dir, type Json } from '@/core/types';
import type { Entity } from '@/core/world';
import { cloneJson, freeze } from './journal';

/** Kinds that are NOT saved with the world unless `persistent` is given explicitly. */
export const TRANSIENT_KINDS = new Set(['player', 'monster', 'drop', 'critter', 'projectile']);

/**
 * Local-only hiding (cutscenes): `entity.local.hidden = true` (or the cutscenes' `local.cutsceneHidden`) skips the
 * entity's drawing, prompts/targeting and collisions on THIS client. Never replicated.
 */
export function isHiddenEntity(e: Pick<Entity, 'local'>): boolean {
  const L = e.local;
  return !!L && (L.hidden === true || L.cutsceneHidden === true);
}

export class WEnt implements Entity {
  vx = 0;
  vy = 0;
  animTime = 0;
  local: Record<string, unknown> = {};
  constructor(
    public readonly id: number,
    public readonly kind: string,
    public mapId: string,
    public x: number,
    public y: number,
    public facing: Dir,
    public w: number,
    public h: number,
    public solid: boolean,
    public sprite: string,
    public anim: string,
    public data: Readonly<Record<string, Json>>,
    public persistent: boolean,
  ) {}
}

export interface SpawnInit {
  kind: string; mapId: string; x: number; y: number; sprite?: string; anim?: string; facing?: Dir;
  w?: number; h?: number; solid?: boolean; data?: Record<string, Json>; persistent?: boolean;
}

/** JSON form of a spawn request with an assigned id. */
export function initToJson(id: number, i: SpawnInit): Record<string, Json> {
  return {
    id, kind: i.kind, mapId: i.mapId, x: i.x, y: i.y, vx: 0, vy: 0, facing: i.facing ?? 'down',
    w: i.w ?? 12, h: i.h ?? 8, solid: i.solid ?? i.kind !== 'drop', sprite: i.sprite ?? `${i.kind}.default`,
    anim: i.anim ?? 'idle', data: cloneJson(i.data ?? {}), persistent: i.persistent ?? !TRANSIENT_KINDS.has(i.kind),
  };
}

export function entToJson(e: Entity): Record<string, Json> {
  return {
    id: e.id, kind: e.kind, mapId: e.mapId, x: e.x, y: e.y, vx: e.vx, vy: e.vy, facing: e.facing,
    w: e.w, h: e.h, solid: e.solid, sprite: e.sprite, anim: e.anim, data: cloneJson(e.data) as Json, persistent: e.persistent,
  };
}

const num = (v: Json | undefined, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: Json | undefined, d: string): string => (typeof v === 'string' ? v : d);

export function entFromJson(j: Record<string, Json>): WEnt {
  const facing = DIRS.includes(j.facing as Dir) ? (j.facing as Dir) : 'down';
  const e = new WEnt(
    num(j.id, 0), str(j.kind, 'unknown'), str(j.mapId, ''), num(j.x, 0), num(j.y, 0), facing,
    num(j.w, 12), num(j.h, 8), j.solid !== false, str(j.sprite, 'unknown'), str(j.anim, 'idle'),
    freeze(cloneJson((j.data ?? {}) as Record<string, Json>)), j.persistent === true,
  );
  e.vx = num(j.vx, 0); e.vy = num(j.vy, 0);
  return e;
}
