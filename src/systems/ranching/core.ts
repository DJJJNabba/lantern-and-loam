/**
 * RanchCore — authoritative ranching: the `ranching` store, homes (from the building system), troughs, buying,
 * selling, renaming, petting, collecting, hatches + grazing during the day, and the nightly simulation (works whether
 * or not any map is loaded: it is pure store logic; interiors are instantiated only to lay eggs on real nest spots).
 */
import type { Game } from '@/core/game';
import { ActionError, type Store } from '@/core/net';
import type { IPlayer } from '@/core/player';
import type { AnimalDef } from '@/core/schema/farm';
import type { Json, Quality } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import type { BuildingApi, HomeInfo } from '@/systems/building';
import {
  GRAZE_MINUTES, RAIN_HOUR, clampAff, cleanName, isGrown, needsTool, newAnimal, nightStep, randomName, saleValue,
  type AnimalRec, type Product,
} from './model';

export interface FloorItem { item: string; quality: Quality; tx: number; ty: number; lift: number }
export interface RanchState {
  next: number;
  animals: Record<string, AnimalRec>;
  /** Feed in troughs: `<bid>#<n>` (interior troughs by index), `<bid>#store` (pond / silkhouse), `@<map>:<tx>,<ty>` (yard). */
  troughs: Record<string, { item: string; qty: number }>;
  /** Water troughs filled: same keys (with `w` before the index) -> dayIndex filled. */
  water: Record<string, number>;
  /** Products laid in a home (eggs on nests, cocoons on trays; tx = -1 for the koi pond's basket). */
  floor: Record<string, FloorItem[]>;
  /** Animal hatch open (coop / barn): grazers wander out on fair days. */
  hatch: Record<string, boolean>;
}

export const STORE_ID = 'ranching';
export const TROUGH_CAP = 20;
export const STORE_CAP = 40;
/** Species sold at the pasture (bee colonies live in hives = crafting machines). */
export const NOT_SOLD = new Set(['bee_colony']);
/** Species drawn as entities (koi and moths are drawn by their homes). */
export const WALKERS = new Set(['hen', 'duck', 'angora_rabbit', 'goat', 'shaggy_cow']);
export const HOME_KINDS = new Set(['coop', 'barn', 'pond', 'silkhouse']);
export const DUSK = 17 * 60 + 30;
export const CURFEW = 19 * 60 + 30;

export function initialState(): RanchState { return { next: 1, animals: {}, troughs: {}, water: {}, floor: {}, hatch: {} }; }

export class RanchCore {
  readonly store: Store<RanchState>;
  constructor(readonly game: Game) {
    this.store = game.state.shared<RanchState>(STORE_ID, initialState, { version: 1 });
  }
  get s(): Readonly<RanchState> { return this.store.value; }
  get building(): BuildingApi | null { return this.game.systems.has('building') ? this.game.systems.get('building') : null; }
  private get hasWorld(): boolean { return !!(this.game as Partial<Game>).world; }

  def(species: string): AnimalDef | undefined { return this.game.content.animals.find(species) as AnimalDef | undefined; }
  animal(id: string): AnimalRec | undefined { return this.s.animals[id]; }
  animals(): AnimalRec[] { return Object.values(this.s.animals).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })); }
  animalsIn(bid: string): AnimalRec[] { return this.animals().filter((a) => a.home === bid); }
  homes(): HomeInfo[] { return (this.building?.homes() ?? []).filter((h) => HOME_KINDS.has(h.kind)); }
  home(bid: string): HomeInfo | undefined { return this.building?.home(bid); }
  free(h: HomeInfo): number { return Math.max(0, h.capacity - this.animalsIn(h.bid).length); }
  /** Homes that can take this species right now. */
  homesFor(species: string): HomeInfo[] {
    const def = this.def(species);
    return def ? this.homes().filter((h) => h.kind === def.home && this.free(h) > 0) : [];
  }
  /** Index of an animal within its home (stall / nest / tray number - 1). */
  slotOf(a: AnimalRec): number { return Math.max(0, this.animalsIn(a.home).findIndex((x) => x.id === a.id)); }

  // ------------------------------------------------------------------------------------------------ troughs

  /** Store key of a trough object (interior troughs by index so upgrades keep their feed). */
  troughKey(map: IMap, o: WorldObject, water = false): string {
    const bid = this.bidOfMap(map.id);
    if (bid) {
      const list = map.objectsOf(water ? 'water_trough' : 'feed_trough').sort((a, b) => a.ty - b.ty || a.tx - b.tx);
      return `${bid}#${water ? 'w' : ''}${Math.max(0, list.findIndex((x) => x.uid === o.uid))}`;
    }
    return `@${map.id}:${o.tx},${o.ty}`;
  }
  /** `int.coop:<bid>` -> bid (when it is one of ours). */
  bidOfMap(mapId: string): string | null {
    const i = mapId.indexOf(':');
    if (i < 0) return null;
    const bid = mapId.slice(i + 1);
    return this.home(bid) ? bid : null;
  }
  /** Trough keys that feed a home: its own interior troughs/store + yard troughs within 10 tiles of its door. */
  troughKeysFor(h: HomeInfo, water = false): string[] {
    const out: string[] = [];
    const src = water ? this.s.water : this.s.troughs;
    for (const k of Object.keys(src)) {
      if (k.startsWith(`${h.bid}#`)) { if (water === k.startsWith(`${h.bid}#w`) || k === `${h.bid}#store`) out.push(k); continue; }
      const m = /^@(.+):(-?\d+),(-?\d+)$/.exec(k);
      if (m && m[1] === h.map && h.front && Math.abs(Number(m[2]) - h.front.tx) + Math.abs(Number(m[3]) - h.front.ty) <= 10) out.push(k);
    }
    return out.sort();
  }
  feedAvailable(h: HomeInfo, item: string): number {
    return this.troughKeysFor(h).reduce((n, k) => n + (this.s.troughs[k]?.item === item ? this.s.troughs[k]!.qty : 0), 0);
  }
  /** (authority) Put feed in a trough/store; returns how many went in. */
  fill(key: string, item: string, qty: number, cap: number): number {
    const cur = this.s.troughs[key];
    if (cur && cur.qty > 0 && cur.item !== item) return 0;
    const n = Math.max(0, Math.min(qty, cap - (cur?.qty ?? 0)));
    if (n > 0) this.store.update((d) => { d.troughs[key] = { item, qty: (cur?.qty ?? 0) + n }; });
    return n;
  }
  private eat(h: HomeInfo, item: string): boolean {
    for (const k of this.troughKeysFor(h)) {
      const t = this.s.troughs[k];
      if (!t || t.item !== item || t.qty <= 0) continue;
      this.store.update((d) => { const x = d.troughs[k]!; x.qty -= 1; if (x.qty <= 0) delete d.troughs[k]; });
      return true;
    }
    return false;
  }

  // ------------------------------------------------------------------------------------------------ buying / selling

  buy(player: IPlayer, a: { species: string; name?: string; home?: string }): { id: string; name: string } {
    const def = this.def(a?.species);
    if (!def || NOT_SOLD.has(def.id)) throw new ActionError('Bram has none of those to sell.', 'refused');
    const homes = this.homesFor(def.id);
    const h = a.home ? homes.find((x) => x.bid === a.home) : homes[0];
    if (!h) {
      const any = this.homes().some((x) => x.kind === def.home);
      throw new ActionError(any ? `Your ${def.home === 'pond' ? 'koi pond' : def.home} is full.` : `You need a ${def.home === 'pond' ? 'koi pond' : def.home} for that. Ilka can build one.`, 'home');
    }
    if (!this.game.wallet.spend(def.price, 'animal')) throw new ActionError("You can't afford that yet.", 'money');
    const n = this.s.next;
    const id = `a${n}`;
    const name = cleanName(a.name) ?? randomName(() => this.game.rng.next(), this.animals().map((x) => x.name));
    this.store.update((d) => { d.next = n + 1; d.animals[id] = newAnimal(id, def.id, name, h.bid, this.game.clock.dayIndex); });
    player.notify(`${name} the ${def.name.toLowerCase()} is settling into your ${h.name.toLowerCase()}.`, { kind: 'good', icon: 'ui.icon.bond' });
    return { id, name };
  }

  /** (authority) An incubator egg hatches into a free animal in the first home of its kind with room (or null). */
  hatchling(species: string, preferHome?: string | null): { id: string; name: string; home: string } | null {
    const def = this.def(species);
    if (!def) return null;
    const homes = this.homesFor(def.id);
    const h = (preferHome ? homes.find((x) => x.bid === preferHome) : undefined) ?? homes[0];
    if (!h) return null;
    const n = this.s.next;
    const id = `a${n}`;
    const name = randomName(() => this.game.rng.next(), this.animals().map((x) => x.name));
    this.store.update((d) => { d.next = n + 1; d.animals[id] = newAnimal(id, def.id, name, h.bid, this.game.clock.dayIndex); });
    return { id, name, home: h.bid };
  }

  sell(player: IPlayer, a: { aid: string }): { value: number } {
    const rec = this.animal(a?.aid);
    const def = rec && this.def(rec.species);
    if (!rec || !def) throw new ActionError('That animal is not here.', 'refused');
    const value = saleValue(rec, def);
    this.store.update((d) => { delete d.animals[rec.id]; });
    this.game.wallet.add(value, 'animal');
    player.notify(`${rec.name} went to a good home in the high pasture. (+${value})`, { icon: 'ui.icon.coin' });
    return { value };
  }

  rename(a: { aid: string; name: string }): void {
    const rec = this.animal(a?.aid);
    const name = cleanName(a?.name);
    if (!rec || !name) throw new ActionError('That name will not stick.', 'bad_args');
    this.store.update((d) => { d.animals[rec.id]!.name = name; });
  }

  /** (authority) Petting: once a day per animal (any co-op player). Returns false if already petted today. */
  pet(aid: string): boolean {
    const rec = this.animal(aid);
    if (!rec || rec.petted) return false;
    this.store.update((d) => { d.animals[aid]!.petted = true; });
    return true;
  }

  /** (authority) A tool product (milk, wool): gives it to the player. */
  collect(player: IPlayer, aid: string): Product | null {
    const rec = this.animal(aid);
    if (!rec?.ready) return null;
    const p = rec.ready;
    this.store.update((d) => { d.animals[aid]!.ready = null; });
    this.reward(player, rec.species, p);
    return p;
  }

  reward(player: IPlayer, species: string, p: Product): void {
    const q = this.game.content.items.find(p.item)?.quality ? p.quality : 0;
    player.give(p.item, 1, { quality: q as Quality, source: 'animal' });
    this.game.events.emit('animal:product', { player: player.id, animal: species, item: p.item });
    this.game.events.emit('skill:xp', { player: player.id, skill: 'farming', amount: 5, source: 'animal' });
  }

  /** (authority) Take the floor product at a tile of a home (eggs, cocoons) or every pond item (tx < 0). */
  takeFloor(player: IPlayer, bid: string, tx: number, ty: number): FloorItem[] {
    const list = this.s.floor[bid] ?? [];
    const got = list.filter((f) => (tx < 0 ? f.tx < 0 : f.tx === tx && f.ty === ty));
    if (!got.length) return [];
    const keep = list.filter((f) => !got.includes(f)).map((f) => ({ ...f }));
    this.store.update((d) => { if (keep.length) d.floor[bid] = keep; else delete d.floor[bid]; });
    const species = this.animalsIn(bid)[0]?.species ?? 'animal';
    for (const f of got) this.reward(player, species, { item: f.item, quality: f.quality });
    return got;
  }

  // ------------------------------------------------------------------------------------------------ the day (authority)

  setHatch(bid: string, open: boolean): void { this.store.update((d) => { d.hatch[bid] = open; }); }
  hatchOpen(bid: string): boolean { return this.s.hatch[bid] === true; }

  fairWeather(): boolean {
    const w = this.game.clock.weather;
    return this.game.clock.season !== 'winter' && w !== 'rain' && w !== 'storm' && w !== 'snow';
  }

  /** (authority) Every 10 game minutes: animals trickle out through open hatches, graze, get rained on, come home. */
  tick(minutes: number, hasEntity: (aid: string) => boolean): void {
    const m = this.game.clock.minutes;
    const fair = this.fairWeather();
    const wet = !fair && this.game.clock.season !== 'winter';
    const changes: { id: string; out?: boolean; outMin?: number; aff?: number }[] = [];
    for (const a of this.animals()) {
      const def = this.def(a.species);
      const h = this.home(a.home);
      if (!def?.grazes || !h || (h.kind !== 'coop' && h.kind !== 'barn')) continue;
      const open = this.hatchOpen(h.bid);
      if (!a.out) {
        if (open && fair && m >= 8 * 60 && m < 17 * 60 && this.game.rng.next() < 0.5) changes.push({ id: a.id, out: true });
        continue;
      }
      const c: { id: string; out?: boolean; outMin?: number; aff?: number } = { id: a.id, outMin: a.outMin + minutes };
      if (wet) c.aff = clampAff(a.affection + (RAIN_HOUR * minutes) / 60);
      if (open && (m >= CURFEW || (m >= DUSK && !hasEntity(a.id)))) c.out = false;
      changes.push(c);
    }
    if (changes.length) this.store.update((d) => {
      for (const c of changes) {
        const x = d.animals[c.id]!;
        if (c.out !== undefined) x.out = c.out;
        if (c.outMin !== undefined) x.outMin = c.outMin;
        if (c.aff !== undefined) x.affection = c.aff;
      }
    });
  }

  comeHome(aid: string): void { if (this.animal(aid)?.out) this.store.update((d) => { d.animals[aid]!.out = false; }); }

  // ------------------------------------------------------------------------------------------------ the night (authority)

  /** (authority) The overnight step for every animal. Returns products laid (for tests / logs). */
  night(): { aid: string; item: string; quality: Quality }[] {
    const today = this.game.clock.dayIndex;
    const laid: { aid: string; item: string; quality: Quality }[] = [];
    const rng = () => this.game.rng.next();
    // Herder (farming.5b): the farm's animals grow fond faster when a herder tends them (shared farm: best player).
    let gain = 1;
    if (this.game.systems.has('skills')) {
      for (const p of this.game.players?.all() ?? []) {
        try { gain = Math.max(gain, this.game.systems.get('skills').modifier(p, 'animal.affection') || 1); } catch { /* skills optional */ }
      }
    }
    // Herd boon (GDD §4 "deluxe breeds"): deluxe products half again as likely once the Herd lantern burns.
    const deluxe = this.game.flags.has('ranch.deluxe') || this.game.flags.has('rite.herd') ? 1.5 : 1;
    for (const a0 of this.animals()) {
      const def = this.def(a0.species);
      const h = this.home(a0.home);
      if (!def || !h) continue;
      const grazed = !!def.grazes && a0.outMin >= GRAZE_MINUTES;
      const ate = grazed || a0.handFed ? false : this.eat(h, def.feed);
      const watered = this.troughKeysFor(h, true).some((k) => this.s.water[k] === today);
      const a: AnimalRec = JSON.parse(JSON.stringify(a0));
      const res = nightStep(a, def, { ate, grazed, watered, outAtNight: a0.out, rng, gain, deluxe });
      this.store.update((d) => { d.animals[a.id] = a as AnimalRec; });
      if (res.product && !needsTool(def)) {
        this.lay(h, a, res.product);
        laid.push({ aid: a.id, item: res.product.item, quality: res.product.quality });
      } else if (res.product) laid.push({ aid: a.id, item: res.product.item, quality: res.product.quality });
    }
    // water lasts a day; yard troughs refill themselves when tomorrow brings rain
    if (Object.keys(this.s.water).length) this.store.update((d) => { for (const k of Object.keys(d.water)) delete d.water[k]; });
    if (['rain', 'storm'].includes(this.game.clock.tomorrow)) this.rainFill(today + 1);
    return laid;
  }

  private rainFill(day: number): void {
    if (!this.hasWorld) return;
    const keys: string[] = [];
    for (const m of this.game.world.loaded()) {
      if (m.def.kind !== 'outdoor') continue;
      for (const o of m.objectsOf('water_trough')) keys.push(this.troughKey(m, o, true));
    }
    if (keys.length) this.store.update((d) => { for (const k of keys) d.water[k] = day; });
  }

  /** Lay a floor product: coop -> the animal's nest, silkhouse -> its tray, pond -> the pond basket. */
  private lay(h: HomeInfo, a: AnimalRec, p: Product): void {
    let tx = -1, ty = -1, lift = 0;
    if (h.kind !== 'pond') {
      const map = this.building?.ensureInterior(h.bid) ?? null;
      // A player-placed nest box in the coop takes the egg first (up to 4 a box).
      if (map && h.kind === 'coop') {
        const box = map.objectsOf('nest_box').find((o) => {
          const acc = this.game.world.objectDef(o.type).props?.accepts as string[] | undefined;
          return (!acc || acc.includes(p.item)) && (Array.isArray(o.state.eggs) ? o.state.eggs.length : 0) < 4;
        });
        if (box) {
          const eggs = Array.isArray(box.state.eggs) ? box.state.eggs as Json[] : [];
          map.patchObject(box, { eggs: [...eggs, { item: p.item, quality: p.quality }] });
          return;
        }
      }
      const taken = new Set((this.s.floor[h.bid] ?? []).map((f) => `${f.tx},${f.ty}`));
      const n = this.slotOf(a) + 1;
      const cands: { tx: number; ty: number; lift: number }[] = [];
      if (map) {
        const add = (name: string, dy: number, lift2: number) => { const s = map.spot(name); if (s) cands.push({ tx: s.tx, ty: s.ty + dy, lift: lift2 }); };
        if (h.kind === 'coop') { add(`nest.${n}`, 1, 9); for (let i = 1; i <= 12; i++) add(`nest.${i}`, 1, 9); }
        else if (h.kind === 'silkhouse') { add(`slot.${n}`, 0, 11); for (let i = 1; i <= 8; i++) add(`slot.${i}`, 0, 11); }
        add(`stall.${n}`, 0, 0); for (let i = 1; i <= 12; i++) add(`stall.${i}`, 0, 0);
        add('entry', -1, 0);
      }
      const pick = cands.find((c) => !taken.has(`${c.tx},${c.ty}`) && !map!.objectAt(c.tx, c.ty));
      if (pick) { tx = pick.tx; ty = pick.ty; lift = pick.lift; }
      else if (cands[0]) { tx = cands[0].tx; ty = cands[0].ty; lift = cands[0].lift; }
    }
    this.store.update((d) => { d.floor[h.bid] = [...(d.floor[h.bid] ?? []), { item: p.item, quality: p.quality, tx, ty, lift }]; });
    this.syncProducts(h.bid);
  }

  /** (authority) Make the interior's `ranch.product` objects match the store (templates are rebuilt on load). */
  syncProducts(bid: string): void {
    if (!this.hasWorld) return;
    const h = this.home(bid);
    if (!h?.interior || !this.game.world.hasMap(h.interior) || !this.game.world.loaded().some((m) => m.id === h.interior)) return;
    const map = this.game.world.map(h.interior);
    const want = (this.s.floor[bid] ?? []).filter((f) => f.tx >= 0);
    const have = map.objectsOf('animal_product');
    for (const o of have) if (!want.some((f) => f.tx === o.tx && f.ty === o.ty)) map.removeObject(o);
    for (const f of want) {
      const o = map.objectAt(f.tx, f.ty);
      if (o?.type === 'ranch.product') { if (o.state.item !== f.item) map.patchObject(o, { item: f.item, quality: f.quality, lift: f.lift }); continue; }
      if (o) continue;
      map.placeObject('ranch.product', f.tx, f.ty, { item: f.item, quality: f.quality, lift: f.lift, bid } as Record<string, Json>);
    }
  }

  /** Why a building cannot be moved/demolished (animals live there). */
  occupied(bid: string): string | null {
    const n = this.animalsIn(bid).length;
    return n ? `${n} animal${n === 1 ? ' lives' : 's live'} here. Find ${n === 1 ? 'it' : 'them'} a new home first.` : null;
  }

  /** Is anyone growing up? (for tests / cards) */
  grown(a: AnimalRec): boolean { const d = this.def(a.species); return !!d && isGrown(a, d); }
}

export { saleValue };
