/**
 * Pettable animals of the valley: light AUTHORITY entities (kind `living.pet`, `netMove: 'authority'`, not persistent),
 * materialised only on maps with a player, like villagers. Where each one is comes from a deterministic schedule
 * (favourite sunny spots by time of day, Fen's market days), so nothing about positions needs saving.
 *  - Village cats (×3 coats) with a favourite spot per time of day; the stray dog that starts visiting the farm
 *    (petting it on 5 different days sets flag `living.dog.adoptable` - a quest hook only); Butter, Fen's pack-yak,
 *    standing by her cart on market days.
 *  - Interact = pet: once per day per animal per player (shared store `living.petted`, replicated), hearts + purr /
 *    wag / snort, hop. A second try the same day gets a contented look and a polite toast.
 */
import type { Game } from '@/core/game';
import type { Store } from '@/core/net';
import { TILE, type Dir } from '@/core/types';
import type { Entity, EntityKind, IMap, UseCtx } from '@/core/world';
import { DOG_ADOPT_DAYS, DOG_FLAG, type LivingShared } from './types';
import { fx, sfx } from './util';

export type PetKind = 'cat' | 'dog' | 'yak';

export interface PetPlace { map: string; spot: string; dx?: number; dy?: number; sleep?: boolean }

export interface PetDef {
  id: string;
  name: string;
  kind: PetKind;
  sprite: string;
  /** Where the animal is right now (null = not around). */
  where(game: Game): PetPlace | null;
}

const block = (m: number, table: readonly [number, PetPlace | null][]): PetPlace | null => {
  let cur: PetPlace | null = null;
  for (const [t, p] of table) if (m >= t) cur = p;
  return cur;
};

/** Fen's cart spot today (her schedule), or null when she is not in the valley / not at the cart. */
function fenCart(game: Game): string | null {
  if (!game.systems.has('npc')) return null;
  const plan = game.systems.get('npc').planOf('fen');
  const stop = plan?.stops.find((s) => s.map === 'terrace_road' && /cart/.test(s.spot));
  return stop ? stop.spot : null;
}

export const PETS: readonly PetDef[] = [
  {
    id: 'cat.hob', name: 'Hob', kind: 'cat', sprite: 'wild.cat',
    where: (g) => block(g.clock.minutes, [
      [0, { map: 'terrace_road', spot: 'wick_cottage.door', dx: 1, sleep: true }],
      [390, { map: 'terrace_road', spot: 'wick_cottage.door', dx: 1 }],
      [600, { map: 'terrace_road', spot: 'wick_cottage.garden', dx: -1 }],
      [900, { map: 'terrace_road', spot: 'switchback.wall', dx: 1 }],
      [1140, { map: 'terrace_road', spot: 'wick_cottage.door', dx: 1 }],
      [1320, { map: 'terrace_road', spot: 'wick_cottage.door', dx: 1, sleep: true }],
    ]),
  },
  {
    id: 'cat.mist', name: 'Pewter', kind: 'cat', sprite: 'wild.cat.v2',
    where: (g) => block(g.clock.minutes, [
      [0, { map: 'kettlewick', spot: 'teahouse.garden', dx: 1, sleep: true }],
      [390, { map: 'kettlewick', spot: 'teahouse.garden', dx: 1 }],
      [600, { map: 'kettlewick', spot: 'square.bench.1', dy: 1 }],
      [840, { map: 'kettlewick', spot: 'pantry.awning', dx: 1 }],
      [1080, { map: 'kettlewick', spot: 'lamp_loft.door', dx: -1 }],
      [1320, { map: 'kettlewick', spot: 'lamp_loft.door', dx: -1, sleep: true }],
    ]),
  },
  {
    id: 'cat.ink', name: 'Inkpot', kind: 'cat', sprite: 'wild.cat.v3',
    where: (g) => block(g.clock.minutes, [
      [0, { map: 'kettlewick', spot: 'school.tree', dx: 1, sleep: true }],
      [390, { map: 'kettlewick', spot: 'river.steps', dx: 1 }],
      [540, { map: 'kettlewick', spot: 'fishmonger.stall.front', dx: 2 }],
      [780, { map: 'kettlewick', spot: 'school.tree', dx: -1, sleep: true }],
      [930, { map: 'kettlewick', spot: 'forge.yard', dx: 2 }],
      [1260, { map: 'kettlewick', spot: 'school.tree', dx: 1, sleep: true }],
    ]),
  },
  {
    id: 'dog.stray', name: 'the stray dog', kind: 'dog', sprite: 'wild.dog',
    where: (g) => {
      if (g.clock.dayIndex < 2) return null;                 // turns up after the first couple of days
      const w = g.clock.weather;
      if (w === 'storm') return null;
      return block(g.clock.minutes, [
        [0, null],
        [420, { map: 'farm', spot: 'mailbox', dx: 2, dy: 1 }],
        [690, { map: 'kettlewick', spot: 'carpenter.yard.2', dx: 1 }],
        [1140, { map: 'kettlewick', spot: 'forge.yard.fence', dx: 1, sleep: true }],
      ]);
    },
  },
  {
    id: 'yak.butter', name: 'Butter', kind: 'yak', sprite: 'wild.yak_butter',
    where: (g) => {
      const m = g.clock.minutes;
      const cart = fenCart(g);
      if (!cart || m < 420 || m >= 1140) return null;
      return { map: 'terrace_road', spot: cart, dx: 2 };
    },
  },
];

export const petDef = (id: string): PetDef | undefined => PETS.find((p) => p.id === id);

/** Pure: may this player pet this animal today? */
export function canPet(petted: LivingShared['petted'], pet: string, player: string, day: number): boolean {
  return petted[pet]?.[player] !== day;
}

const VOICE: Record<PetKind, { pet: string[]; idle: string[]; heart: string }> = {
  cat: { pet: ['animal.purr', 'animal.pet'], idle: ['animal.cat'], heart: 'hearts' },
  dog: { pet: ['animal.dog', 'animal.happy'], idle: ['animal.dog'], heart: 'hearts' },
  yak: { pet: ['ranch.pet', 'animal.pet'], idle: ['animal.cow'], heart: 'hearts' },
};

const SPEED: Record<PetKind, number> = { cat: 16, dog: 22, yak: 12 };

/** Authority driver: spawn/despawn per schedule, wander, pet action. */
export class Pets {
  private timer = 0;
  private ents = new Map<string, number>();

  constructor(private game: Game, private store: Store<LivingShared>) {}

  kind(): EntityKind {
    return {
      id: 'living.pet',
      netMove: 'authority',
      simulate: (e, dt) => this.wander(e, dt),
      animate: (e, dt) => animatePet(e, dt, this.game),
      prompt: () => 'Pet',
      onInteract: (e, ctx) => this.pet(e, ctx),
    };
  }

  /** Resolve a place to a free tile near the spot. */
  tileFor(map: IMap, p: PetPlace): { tx: number; ty: number } | null {
    const s = map.spot(p.spot);
    if (!s) return null;
    const bx = s.tx + (p.dx ?? 0), by = s.ty + (p.dy ?? 0);
    for (let r = 0; r <= 3; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const tx = bx + dx, ty = by + dy;
        if (map.inBounds(tx, ty) && map.isFree(tx, ty) && !map.isWater(tx, ty)) return { tx, ty };
      }
    }
    return null;
  }

  /** (authority) once a second: keep every pet where its schedule says, on maps with players only. */
  simulate(dt: number): void {
    const g = this.game;
    if (!g.world || !g.net.isAuthority) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 1;
    for (const def of PETS) {
      const place = def.where(g);
      let e = this.entity(def.id);
      const want = place && g.world.hasMap(place.map) && g.players.onMap(place.map).length > 0 ? place : null;
      if (e && (!want || e.mapId !== want.map)) { try { g.world.despawn(e); } catch { /* gone */ } this.ents.delete(def.id); e = undefined; }
      if (!want) continue;
      const map = g.world.map(want.map);
      const t = this.tileFor(map, want);
      if (!t) continue;
      const hx = t.tx * TILE + TILE / 2, hy = t.ty * TILE + TILE - 2;
      if (e && e.data.spot !== want.spot) {
        // a new favourite spot on the same map: stroll over there
        g.world.patchEntity(e, { spot: want.spot, hx, hy, act: 'walk' });
        Object.assign(e.local, { tx: hx, ty: hy, t: 40 });
        continue;
      }
      if (!e) {
        e = g.world.spawn({
          kind: 'living.pet', mapId: want.map, x: hx, y: hy, sprite: def.sprite, anim: 'idle', facing: 'down',
          w: def.kind === 'yak' ? 18 : 8, h: 6, solid: def.kind === 'yak', persistent: false,
          data: { pet: def.id, act: want.sleep ? 'sleep' : 'sit', spot: want.spot, hx, hy },
        });
        this.ents.set(def.id, e.id);
      } else if (want.sleep !== (e.data.act === 'sleep') && e.data.act !== 'happy') {
        g.world.patchEntity(e, { act: want.sleep ? 'sleep' : 'sit' });
      }
    }
  }

  entity(id: string): Entity | undefined {
    const n = this.ents.get(id);
    const e = n !== undefined ? this.game.world.entity(n) : undefined;
    if (e) return e;
    // after a reload: adopt a stray copy
    for (const m of this.game.world.loaded()) for (const x of m.entities) if (x.kind === 'living.pet' && x.data.pet === id) { this.ents.set(id, x.id); return x; }
    return undefined;
  }

  /** (authority, fixed step) small wanders around the home tile; cats mostly sit, the dog potters, Butter grazes. */
  private wander(e: Entity, dt: number): void {
    const g = this.game;
    const def = petDef(String(e.data.pet));
    if (!def) return;
    const loc = e.local as { t?: number; tx?: number; ty?: number };
    const act = String(e.data.act ?? 'sit');
    if (act === 'sleep') { e.vx = e.vy = 0; return; }
    if (act === 'happy') {
      loc.t = (loc.t ?? 1.2) - dt;
      if (loc.t <= 0) { loc.t = 2 + Math.random() * 3; g.world.patchEntity(e, { act: 'sit' }); }
      return;
    }
    loc.t = (loc.t ?? Math.random() * 3) - dt;
    if (act === 'walk' && loc.tx !== undefined && loc.ty !== undefined) {
      const dx = loc.tx - e.x, dy = loc.ty - e.y;
      const d = Math.hypot(dx, dy);
      if (d < 1.5 || loc.t <= 0) { e.vx = e.vy = 0; loc.t = 3 + Math.random() * 6; g.world.patchEntity(e, { act: def.kind === 'yak' ? 'eat' : 'sit' }); return; }
      const sp = SPEED[def.kind];
      e.vx = (dx / d) * sp; e.vy = (dy / d) * sp;
      e.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      g.world.move(e, e.vx * dt, e.vy * dt);
      return;
    }
    if (loc.t > 0) return;
    // pick a new little errand near home (cats seldom move; never stray > 2 tiles)
    const hx = Number(e.data.hx), hy = Number(e.data.hy);
    const roam = def.kind === 'cat' ? 1.5 : 2.5;
    if (Math.random() < (def.kind === 'cat' ? 0.35 : 0.6)) {
      loc.tx = hx + (Math.random() * 2 - 1) * roam * TILE;
      loc.ty = hy + (Math.random() * 2 - 1) * roam * TILE * 0.6;
      loc.t = 4;
      g.world.patchEntity(e, { act: 'walk' });
    } else {
      loc.t = 3 + Math.random() * 5;
      const faces: Dir[] = ['down', 'left', 'right'];
      e.facing = faces[Math.floor(Math.random() * faces.length)];
      if (def.kind === 'yak' && e.data.act !== 'eat') g.world.patchEntity(e, { act: 'eat' });
    }
  }

  /** (authority) pet: once per day per animal per player. */
  pet(e: Entity, ctx: UseCtx): boolean {
    const g = this.game;
    const id = String(e.data.pet);
    const def = petDef(id);
    if (!def) return false;
    const day = g.clock.dayIndex;
    const pid = ctx.player.id;
    const v = VOICE[def.kind];
    if (!canPet(this.store.value.petted, id, pid, day)) {
      try { ctx.player.notify(`${cap(def.name)} has had a fuss from you today.`); } catch { /* */ }
      return true;
    }
    this.store.update((d) => { (d.petted[id] ??= {})[pid] = day; });
    g.world.patchEntity(e, { act: 'happy' });
    (e.local as { t?: number }).t = 1.2;
    fx(g, v.heart, e.x, e.y - (def.kind === 'yak' ? 28 : 14), { mapId: e.mapId, count: 3 });
    sfx(g, v.pet, { x: e.x, y: e.y - 6, mapId: e.mapId, volume: 0.7 });
    if (def.kind === 'dog') {
      const dog = this.store.value.dog;
      if (dog.lastPetDay !== day) {
        this.store.update((d) => { d.dog.petDays += 1; d.dog.lastPetDay = day; });
        if (this.store.value.dog.petDays >= DOG_ADOPT_DAYS && !g.flags.has(DOG_FLAG)) g.flags.set(DOG_FLAG, true);
      }
    }
    return true;
  }
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** (all clients) anim from the replicated act + facing, with fallbacks per sheet. */
export function animatePet(e: Entity, dt: number, game: Game): void {
  const act = String(e.data.act ?? 'idle');
  const side = e.facing === 'left' ? 'left' : e.facing === 'right' ? 'right' : e.facing;
  const pick = (...names: string[]): string => {
    for (const n of names) { try { if (game.sprites?.anim(e.sprite, n)) return n; } catch { /* */ } }
    return 'idle';
  };
  let base: string;
  if (act === 'walk') base = pick(`walk.${side}`, 'walk');
  else if (act === 'sleep') base = pick('sleep', 'curl');
  else if (act === 'happy') base = pick('happy', 'wag');
  else if (act === 'eat') base = pick(e.facing === 'left' ? 'eat.left' : 'eat', 'eat');
  else if (act === 'sit') base = pick(side === 'up' ? 'sit.down' : `sit.${side}`, 'sit', `idle.${side}`);
  else base = pick(`idle.${side}`, 'idle');
  if (e.anim !== base) { e.anim = base; e.animTime = 0; }
  e.animTime += dt;
  if (act === 'happy' && base === 'happy' && e.animTime > 0.5) e.animTime = 0;   // keep hopping while happy
}
