/**
 * BuildingCore — the authoritative side of Ilka's carpentry: the `building` store, adopting buildings that maps place,
 * the catalogue, ordering (money + materials), construction sites, nightly completion, moving and demolishing.
 * Upgrades/terraces/glasshouse live in ./upgrade.ts and ./terrace.ts; doors in ./door.ts.
 */
import type { Game } from '@/core/game';
import { ActionError, type Store } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { BuildingDef } from '@/core/schema/farm';
import type { Condition } from '@/core/schema/common';
import type { Json } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import {
  ANIMAL_KINDS, FARMHOUSE_TIERS, NOT_FOR_SALE, TERRACES, allBuildingDefs, buildingDef, doorOffset, instanceId, objectIdOf,
  siteIdOf, terraceDef,
} from './data';
import { hasMaterials, takeMaterials } from './materials';
import { checkSite, isFarmMap } from './site';
import type { Beat, BuildingRec, BuildingState, Job, Offer } from './types';

/** Everything another system needs about one farm building. */
export interface HomeInfo {
  bid: string;
  /** BuildingDef id (current tier). */
  id: string;
  def: BuildingDef;
  kind: BuildingDef['kind'];
  name: string;
  map: string;
  uid: number;
  tx: number;
  ty: number;
  /** Door tile and the walkable tile in front of it (outdoors), if the building has a door. */
  door: { tx: number; ty: number } | null;
  front: { tx: number; ty: number } | null;
  /** Interior template (`int.coop`) and this building's instance id (`int.coop:<bid>`). */
  template: string | null;
  interior: string | null;
  capacity: number;
}

export const STORE_ID = 'building';

export function initialState(): BuildingState {
  return { next: 1, buildings: {}, job: null, terraces: {}, beats: [] };
}

export class BuildingCore {
  readonly store: Store<BuildingState>;
  constructor(readonly game: Game) {
    this.store = game.state.shared<BuildingState>(STORE_ID, initialState, { version: 1 });
  }

  get s(): Readonly<BuildingState> { return this.store.value; }
  private get hasWorld(): boolean { return !!(this.game as Partial<Game>).world; }

  // ------------------------------------------------------------------------------------------------ homes

  home(bid: string): HomeInfo | undefined {
    const r = this.s.buildings[bid];
    return r ? this.info(bid, r) : undefined;
  }
  homes(): HomeInfo[] {
    const out: HomeInfo[] = [];
    for (const bid of Object.keys(this.s.buildings).sort()) { const h = this.home(bid); if (h) out.push(h); }
    return out;
  }
  private info(bid: string, r: BuildingRec): HomeInfo | undefined {
    const def = buildingDef(this.game, r.id);
    if (!def) return undefined;
    const d = this.hasWorld ? doorOffset(this.game, def) : null;
    const door = d ? { tx: r.tx + d[0], ty: r.ty + d[1] } : null;
    return {
      bid, id: r.id, def, kind: def.kind, name: def.name, map: r.map, uid: r.uid, tx: r.tx, ty: r.ty,
      door, front: door ? { tx: door.tx, ty: door.ty + 1 } : null,
      template: def.interior ?? null, interior: def.interior ? instanceId(def.interior, bid) : null,
      capacity: def.capacity ?? 0,
    };
  }

  /** (authority) Instantiate a building's interior with the params that make its exit return to the door. */
  ensureInterior(bid: string): IMap | null {
    const h = this.home(bid);
    if (!h?.interior || !this.hasWorld) return null;
    const w = this.game.world;
    const params: Record<string, Json> = h.front ? { map: h.map, tx: h.front.tx, ty: h.front.ty } : { map: h.map };
    try { return w.map(h.interior, params); } catch (e) { this.game.debug.log('building', 'interior failed', e); return null; }
  }

  /** The farmhouse exterior on `farm` (any tier) and its tier 1..4. */
  farmhouse(): { map: IMap; obj: WorldObject; tier: number; id: string } | null {
    if (!this.hasWorld) return null;
    const w = this.game.world;
    if (!w.hasMap('farm')) return null;
    const map = w.map('farm');
    for (const o of map.objectsOf('building')) {
      const b = w.objectDef(o.type).props?.building;
      if (typeof b === 'string' && FARMHOUSE_TIERS[b]) return { map, obj: o, tier: FARMHOUSE_TIERS[b]!, id: b };
    }
    return null;
  }
  tier(): number { return this.farmhouse()?.tier ?? 1; }

  // ------------------------------------------------------------------------------------------------ adoption

  /** (authority) Register building objects a map placed itself (dev maps, the glasshouse) so doors/animals work. */
  adopt(map: IMap): void {
    if (!this.game.net.isAuthority || !isFarmMap(map)) return;
    const w = this.game.world;
    for (const o of map.objectsOf('building')) {
      const b = w.objectDef(o.type).props?.building;
      if (typeof b !== 'string') continue;
      const def = buildingDef(this.game, b);
      if (!def || def.kind === 'house' || def.kind === 'greenhouse' || !(def.interior || ANIMAL_KINDS.has(def.kind))) continue;
      let bid = typeof o.state.bid === 'string' ? o.state.bid : '';
      const known = bid ? this.s.buildings[bid] : undefined;
      if (known && known.map === map.id && known.uid === o.uid && known.id === def.id) continue;
      if (!bid) bid = this.newBid();
      this.store.update((d) => {
        d.buildings[bid] = { id: def.id, map: map.id, tx: o.tx, ty: o.ty, uid: o.uid, day: known?.day ?? this.game.clock.dayIndex };
      });
      if (o.state.bid !== bid) map.patchObject(o, { bid });
    }
  }

  private newBid(): string {
    let n = this.s.next;
    while (this.s.buildings[`b${n}`]) n++;
    this.store.update((d) => { d.next = n + 1; });
    return `b${n}`;
  }

  // ------------------------------------------------------------------------------------------------ catalogue

  /** Catalogue for a player (or any player when null): buildings, upgrades and terrace walls with lock reasons. */
  offers(player: IPlayer | null): Offer[] {
    const out: Offer[] = [];
    const job = this.s.job;
    const busy = job ? `Ilka is busy with your ${this.jobName(job)} until ${this.readyText(job)}.` : null;
    const homes = this.homes();
    const fh = this.farmhouse();
    for (const def of allBuildingDefs(this.game)) {
      if (NOT_FOR_SALE.has(def.id) || def.days <= 0) continue;
      let from: string | undefined;
      if (def.upgradesFrom) {
        if (FARMHOUSE_TIERS[def.id]) {
          if (!fh || fh.id !== def.upgradesFrom) continue;
          from = 'farmhouse';
        } else {
          const src = homes.find((h) => h.id === def.upgradesFrom);
          if (!src) continue;
          from = src.bid;
        }
      }
      const cond = this.condText(def.when, player);
      out.push({
        key: def.id, kind: from ? 'upgrade' : 'build', name: def.name, description: def.description,
        sprite: objectIdOf(def), money: def.cost.money, items: def.cost.items, days: def.days, def, from,
        locked: cond ?? busy, when: def.when,
      });
    }
    if (this.game.content.maps.has('farm')) {
      for (const t of TERRACES) {
        if (this.s.terraces[String(t.n)] !== undefined || this.game.flags.has(`farm.terrace.${t.n}`)) continue;
        const after = t.after !== undefined && this.s.terraces[String(t.after)] === undefined && !this.game.flags.has(`farm.terrace.${t.after}`);
        out.push({
          key: `terrace.${t.n}`, kind: 'terrace', name: t.name, description: t.description, sprite: 'terrain.terrace_wall',
          money: t.money, items: t.items, days: t.days, locked: after ? 'The lower wall has to hold first.' : busy,
        });
      }
    }
    const rank = (o: Offer): number => (o.kind === 'upgrade' ? 1 : o.kind === 'terrace' ? 2 : 0);
    const gate = (o: Offer): number => (o.locked && o.locked !== busy ? 1 : 0);
    return out.sort((a, b) => gate(a) - gate(b) || rank(a) - rank(b) || a.money - b.money);
  }

  private condText(c: Condition | undefined, player: IPlayer | null): string | null {
    if (!c) return null;
    let ok = true;
    try { ok = this.game.conditions.test(c, player ?? undefined); } catch { ok = true; }
    if (ok) return null;
    const f = Array.isArray(c.flag) ? c.flag[0] : c.flag;
    const m = typeof f === 'string' ? /^(?:lantern|rite)\.(\w+)$/.exec(f) : null;
    if (m) return `Once the Lantern of ${m[1]![0]!.toUpperCase()}${m[1]!.slice(1)} burns again.`;
    return 'Not yet available.';
  }

  jobName(job: Job): string {
    if (job.kind === 'terrace') return terraceDef(Number(job.target.split('.')[1]))?.name.replace(/^Rebuild the /, '') ?? 'terrace wall';
    return buildingDef(this.game, job.target)?.name ?? job.target;
  }
  readyText(job: Job): string {
    const left = job.ready - this.game.clock.dayIndex;
    return left <= 1 ? 'tomorrow morning' : `${left} mornings from now`;
  }

  // ------------------------------------------------------------------------------------------------ ordering

  /** (authority) Order a building / upgrade / terrace wall for `player`. */
  order(player: IPlayer, a: { key: string; map?: string; tx?: number; ty?: number }): { ready: number; days: number } {
    if (!a || typeof a.key !== 'string') throw new ActionError('Order what?', 'bad_args');
    if (this.s.job) throw new ActionError(`Ilka is still on your ${this.jobName(this.s.job)}. One job at a time.`, 'busy');
    const offer = this.offers(player).find((o) => o.key === a.key);
    if (!offer) throw new ActionError("Ilka doesn't know what you mean.", 'refused');
    if (offer.locked) throw new ActionError(offer.locked, 'locked');
    if (this.game.wallet.money < offer.money) throw new ActionError("You can't afford that yet.", 'money');
    if (!hasMaterials(this.game, player, offer.items)) throw new ActionError("You don't have all the materials (bag and farm chests).", 'materials');
    const today = this.game.clock.dayIndex;
    const job: Job = { kind: offer.kind, target: offer.key, map: 'farm', tx: 0, ty: 0, start: today, ready: today + offer.days, by: player.id };
    if (offer.kind === 'build') {
      const def = offer.def!;
      if (typeof a.map !== 'string' || typeof a.tx !== 'number' || typeof a.ty !== 'number') throw new ActionError('Choose a site first.', 'bad_args');
      if (!this.hasWorld || !this.game.world.hasMap(a.map)) throw new ActionError('No such place.', 'bad_args');
      const map = this.game.world.map(a.map);
      const chk = checkSite(this.game, map, def, Math.floor(a.tx), Math.floor(a.ty));
      if (!chk.ok) throw new ActionError(chk.reason ?? "It won't fit there.", 'site');
      job.map = map.id; job.tx = Math.floor(a.tx); job.ty = Math.floor(a.ty);
    } else if (offer.kind === 'upgrade') {
      if (offer.from === 'farmhouse') {
        const fh = this.farmhouse();
        if (!fh) throw new ActionError('Where is your house?', 'refused');
        job.map = fh.map.id; job.tx = fh.obj.tx; job.ty = fh.obj.ty; job.bid = 'farmhouse';
      } else {
        const h = this.home(offer.from!);
        if (!h) throw new ActionError('That building is gone.', 'refused');
        job.map = h.map; job.tx = h.tx; job.ty = h.ty; job.bid = h.bid;
      }
    } else {
      const t = terraceDef(Number(offer.key.split('.')[1]));
      job.tx = t?.stairsX ?? 0; job.ty = (t?.wallBase ?? 0) + 3;
    }
    if (!this.game.wallet.spend(offer.money, 'building')) throw new ActionError("You can't afford that yet.", 'money');
    takeMaterials(this.game, player, offer.items);
    if (job.kind === 'build') {
      const map = this.game.world.map(job.map);
      const site = map.placeObject(siteIdOf(job.target), job.tx, job.ty, { building: job.target, start: job.start, ready: job.ready }, player);
      if (site) job.site = site.uid;
    } else if (job.kind === 'upgrade' && this.hasWorld) {
      const o = this.objectOfJob(job);
      if (o) this.game.world.map(job.map).patchObject(o, { upgrading: job.target });
    }
    this.store.update((d) => { d.job = job; });
    return { ready: job.ready, days: offer.days };
  }

  /** The building object a job is about (upgrade target). */
  objectOfJob(job: Job): WorldObject | undefined {
    if (!this.hasWorld) return undefined;
    if (job.bid === 'farmhouse') return this.farmhouse()?.obj;
    const r = job.bid ? this.s.buildings[job.bid] : undefined;
    if (!r) return undefined;
    return this.game.world.map(r.map).object(r.uid);
  }

  // ------------------------------------------------------------------------------------------------ building + moving

  /** (authority) Place a finished building (construction complete, debug, dev maps). Returns its bid. */
  placeBuilding(defId: string, mapId: string, tx: number, ty: number, bid?: string): string | null {
    const def = buildingDef(this.game, defId);
    if (!def || !this.hasWorld) return null;
    const map = this.game.world.map(mapId);
    const id = bid ?? this.newBid();
    const o = map.placeObject(objectIdOf(def), tx, ty, { bid: id });
    if (!o) return null;
    this.store.update((d) => { d.buildings[id] = { id: def.id, map: map.id, tx, ty, uid: o.uid, day: this.game.clock.dayIndex }; });
    return id;
  }

  /** Is a building empty enough to move or demolish? (animals are checked by the ranching system's hook) */
  occupied: (bid: string) => string | null = () => null;

  /** (authority) Move an empty building to a new valid site. */
  move(player: IPlayer, a: { bid: string; map?: string; tx: number; ty: number }): void {
    const h = this.home(a?.bid);
    if (!h) throw new ActionError('That building is gone.', 'refused');
    if (this.s.job?.bid === h.bid) throw new ActionError('Not while Ilka is working on it.', 'busy');
    const why = this.occupied(h.bid);
    if (why) throw new ActionError(why, 'occupied');
    const map = this.game.world.map(h.map);
    const tx = Math.floor(a.tx), ty = Math.floor(a.ty);
    const chk = checkSite(this.game, map, h.def, tx, ty, h.uid);
    if (!chk.ok) throw new ActionError(chk.reason ?? "It won't fit there.", 'site');
    const obj = map.object(h.uid);
    const state = { ...(obj?.state ?? {}), bid: h.bid } as Record<string, Json>;
    map.removeObject(h.uid);
    const o = map.placeObject(objectIdOf(h.def), tx, ty, state, player);
    if (!o) {   // put it back where it was
      const back = map.placeObject(objectIdOf(h.def), h.tx, h.ty, state);
      if (back) this.store.update((d) => { d.buildings[h.bid]!.uid = back.uid; });
      throw new ActionError("It won't fit there.", 'site');
    }
    this.store.update((d) => { const r = d.buildings[h.bid]!; r.tx = tx; r.ty = ty; r.uid = o.uid; });
    if (h.interior && this.game.world.hasMap(h.interior)) {
      try { this.game.world.unload(h.interior); } catch { /* players inside: they keep the old exit until reload */ }
    }
  }

  /** (authority) Demolish an empty building; half the materials come back. */
  demolish(player: IPlayer, a: { bid: string }): { refund: { id?: string; qty: number }[] } {
    const h = this.home(a?.bid);
    if (!h) throw new ActionError('That building is gone.', 'refused');
    if (this.s.job?.bid === h.bid) throw new ActionError('Not while Ilka is working on it.', 'busy');
    const why = this.occupied(h.bid);
    if (why) throw new ActionError(why, 'occupied');
    const map = this.game.world.map(h.map);
    map.removeObject(h.uid);
    void player;
    this.store.update((d) => { delete d.buildings[h.bid]; });
    if (h.interior && this.game.world.hasMap(h.interior)) { try { this.game.world.unload(h.interior); } catch { /* occupied */ } }
    return { refund: h.def.cost.items.map((i) => ({ id: i.id, qty: Math.floor(i.qty / 2) })) };
  }

  // ------------------------------------------------------------------------------------------------ beats

  addBeat(b: Beat): void {
    this.store.update((d) => { d.beats = d.beats.filter((x) => x.key !== b.key); d.beats.push({ ...b, day: this.game.clock.dayIndex }); });
  }
  pruneBeats(): void {
    const today = this.game.clock.dayIndex;
    if (this.s.beats.some((b) => today - b.day > 3)) this.store.update((d) => { d.beats = d.beats.filter((b) => today - b.day <= 3); });
  }

  /** Has the player paid for / can see this offer (UI helper). */
  canAfford(player: IPlayer | null, o: Offer): boolean {
    return this.game.wallet.money >= o.money && hasMaterials(this.game, player, o.items);
  }
}
