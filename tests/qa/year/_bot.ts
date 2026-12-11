/**
 * QA year (owner: qa-year): a headless farmer bot that plays the real game through its actions (player.use /
 * player.interact / shops.* / crafting.* / day.ship / player.sleep ...), with the real content and the real `farm`.
 * It teleports between places (no pathing) and keeps its own books so the tests can check conservation, growth and
 * money invariants every night. Every refusal (ActionError) is counted, never fatal; anything else is an error.
 *
 *   const bot = await FarmBot.create({ seed: 11 });
 *   await bot.setup();                // day 1: letter, mail parcels, clear + till the fields, plant
 *   for (...) await bot.playDay();     // one full day: morning checks, chores, errands, ship, sleep (+ invariants)
 */
import { ActionError } from '@/core/net';
import type { CropDef } from '@/core/schema/farm';
import { DAYS_PER_SEASON, TILE, type Season } from '@/core/types';
import type { WorldObject } from '@/core/world';
import { createIntegrationGame, type Harness } from '../../integration/_harness';
import { census, diffCensus, scanNumbers, unexplained, type Census } from './_census';

export interface Rect { x: number; y: number; w: number; h: number }
export interface DayReport {
  dayIndex: number; date: string; weather: string; forecastOk: boolean; ms: number;
  money: number; shippedValue: number; harvested: number; planted: number; watered: number; energyLeft: number;
  refusals: number; issues: string[]; saveBytes?: number; frameMs: number; loadedMaps: number; entities: number;
}

const SEASON_SEEDS: Record<Season, string[]> = {
  spring: ['cabbage_seeds', 'radish_seeds', 'mustard_greens_seeds', 'scallion_seeds', 'broad_bean_seeds', 'poppy_seeds', 'buckwheat_seeds'],
  summer: ['corn_seeds', 'eggplant_seeds', 'chili_seeds', 'jasmine_seeds', 'sesame_seeds', 'cucumber_seeds', 'buckwheat_seeds'],
  autumn: ['carrot_seeds', 'daikon_seeds', 'chrysanthemum_seeds', 'red_bean_seeds', 'sweet_potato_seeds', 'leek_seeds', 'corn_seeds'],
  winter: ['turnip_seeds', 'kale_seeds', 'daikon_seeds', 'leek_seeds'],
};
/** Items the bot keeps instead of shipping (quests, rites, machines). */
const KEEP = new Set(['tea_leaf', 'tea_leaf_broad', 'withered_leaf', 'rolled_leaf', 'wood', 'stone', 'fiber', 'bamboo', 'clay', 'hardwood', 'copper_bar', 'copper_ore', 'coal', 'grain_mash', 'resin', 'sap']);

const isWarp = (m: { warps: readonly { area: Rect }[] }, x: number, y: number): boolean =>
  m.warps.some((w) => x >= w.area.x && x < w.area.x + w.area.w && y >= w.area.y && y < w.area.y + w.area.h);

export class FarmBot {
  readonly log: string[] = [];
  readonly days: DayReport[] = [];
  /** Things the invariants found (all days). */
  readonly issues: string[] = [];
  refusals = 0;
  readonly refusalReasons = new Map<string, number>();
  readonly errors: string[] = [];
  fieldA!: Rect;           // watered by the kettle-can
  fieldB!: Rect;           // flume-irrigated (rows above and below a flume line)
  flumeLine: { x: number; y: number }[] = [];
  teaTiles: { x: number; y: number }[] = [];
  workbench?: WorldObject;
  machines: Record<string, WorldObject | undefined> = {};
  chest?: WorldObject;
  /** Ledger of what the bot did today (expected census deltas from the bot's own actions). */
  private planted = 0; private harvested = 0; private watered = 0;
  lastShippedValue = 0;
  coopOrdered = false; hensBought = 0; terraceOrdered = false; forgeTool: string | null = null;
  teaChainRuns = 0; teaFinished = 0; requestsDone = 0; lettersRead = 0; riteOffers = 0;

  private constructor(readonly h: Harness) {}

  static async create(o: { seed?: number } = {}): Promise<FarmBot> {
    const h = await createIntegrationGame({ seed: o.seed ?? 11 });
    h.need('players', 'farming', 'day', 'quests', 'npc', 'shops', 'resources', 'crafting', 'rites', 'world-basics', 'menu');
    return new FarmBot(h);
  }

  get g() { return this.h.g; }
  get me() { return this.h.me; }
  get farmMap() { return this.h.map('farm'); }
  note(s: string): void { this.log.push(`[d${this.g.clock.dayIndex + 1} ${this.g.clock.format()}] ${s}`); }
  date(): string { const c = this.g.clock; return `Y${c.year} ${c.season} ${c.day}`; }

  // ------------------------------------------------------------------------------------------ action plumbing
  /** Run an action; ActionErrors are counted refusals (returns undefined), other errors are recorded. */
  async act<R = unknown>(what: string, fn: () => Promise<R>): Promise<R | undefined> {
    try { const r = await fn(); return r; } catch (e) {
      if (e instanceof ActionError || (e as { code?: string })?.code) {
        this.refusals++;
        const k = `${what}: ${(e as Error).message}`.slice(0, 120);
        this.refusalReasons.set(k, (this.refusalReasons.get(k) ?? 0) + 1);
        return undefined;
      }
      this.errors.push(`${this.date()} ${what}: ${String((e as Error)?.stack ?? e).slice(0, 400)}`);
      return undefined;
    }
  }
  async useAt(tx: number, ty: number, charge = 0): Promise<unknown> {
    this.h.stand(tx, ty + 1, 'up');
    return this.act('use', () => this.h.use(tx, ty, charge));
  }
  async interactAt(tx: number, ty: number): Promise<unknown> {
    this.h.stand(tx, ty + 1, 'up');
    return this.act('interact', () => this.h.interact(tx, ty));
  }
  at(hhmm: number): void {
    const m = Math.floor(hhmm / 100) * 60 + (hhmm % 100);
    if (m > this.g.clock.minutes) this.h.minutes(m - this.g.clock.minutes, 30);
  }
  slotOf(id: string): number { for (let i = 0; i < this.me.inventory.size; i++) if (this.me.inventory.get(i)?.id === id) return i; return -1; }
  toolOf(kind: string): string | null {
    for (let i = 0; i < this.me.inventory.size; i++) {
      const s = this.me.inventory.get(i);
      const d = s ? this.g.content.items.find(s.id) : undefined;
      if (d?.tool?.kind === kind) return s!.id;
    }
    return null;
  }
  holdTool(kind: string): boolean { const t = this.toolOf(kind === 'can' ? 'watering_can' : kind); if (!t) return false; return this.hold(t); }
  /**
   * Select a stack of `id` WITHOUT creating or destroying items (the integration harness' hold() writes a fresh stack
   * into slot 11 and emptyHands() clears slot 10 - both break conservation, see docs/qa/year.md).
   */
  hold(id: string): boolean {
    const inv = this.me.inventory;
    let slot = -1;
    for (let i = 0; i < inv.size; i++) if (inv.get(i)?.id === id) { slot = i; if (i < 12) break; }
    if (slot < 0) return false;
    if (slot >= 12) {
      let to = -1;
      for (let i = 11; i >= 0; i--) if (!inv.get(i)) { to = i; break; }
      if (to < 0) to = 11;
      inv.move(slot, to);
      slot = to;
    }
    this.me.setHotbar(slot);
    return this.me.held?.id === id;
  }
  emptyHands(): boolean {
    const inv = this.me.inventory;
    for (let i = 11; i >= 0; i--) if (!inv.get(i)) { this.me.setHotbar(i); return true; }
    for (let i = 12; i < inv.size; i++) if (!inv.get(i)) { inv.move(11, i); this.me.setHotbar(11); return true; }
    this.note('bag full: no empty hand'); return false;
  }
  freeSlots(): number { let n = 0; for (let i = 0; i < this.me.inventory.size; i++) if (!this.me.inventory.get(i)) n++; return n; }

  // ------------------------------------------------------------------------------------------ setup
  /** Find a w×h block of clear, tillable, unzoned lower-field tiles near (cx, cy), avoiding `avoid`. */
  findBlock(cx: number, cy: number, w: number, hh: number, avoid: Rect[] = [], needClear = true): Rect {
    const farm = this.farmMap;
    const ok = (x: number, y: number) => {
      if (avoid.some((r) => x >= r.x - 1 && x < r.x + r.w + 1 && y >= r.y - 1 && y < r.y + r.h + 1)) return false;
      const t = farm.terrainDef?.(x, y);
      if (!t?.tillable) return false;
      if (farm.zonesAt(x, y).some((z) => z.id.startsWith('terrace') || z.id.startsWith('plot.house') || z.id === 'pond')) return false;
      if (isWarp(farm, x, y)) return false;
      if (farm.spots.some((s) => s.tx === x && s.ty === y)) return false;
      const o = farm.objectAt(x, y);
      if (o && (needClear || !/^node\./.test(o.type))) return false;
      return true;
    };
    for (let r = 0; r < 30; r++) {
      for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
        let good = true;
        for (let j = 0; j < hh && good; j++) for (let i = 0; i < w && good; i++) if (!ok(x + i, y + j)) good = false;
        if (good) return { x, y, w, h: hh };
      }
    }
    throw new Error(`no ${w}x${hh} block near ${cx},${cy}`);
  }

  /** Clear whatever natural object sits on a tile with the right tool. */
  async clearTile(x: number, y: number): Promise<boolean> {
    const farm = this.farmMap;
    for (let n = 0; n < 25; n++) {
      const o = farm.objectAt(x, y);
      if (!o) return true;
      const node = this.g.content.nodes.find(o.type);
      const tool = o.type.startsWith('tree') ? 'axe' : node?.tool ?? 'sickle';
      if (!this.holdTool(tool)) return false;
      await this.useAt(o.tx, o.ty);
      this.h.secs(0.05);
    }
    return !farm.objectAt(x, y);
  }

  /** Go to a villager wherever they are and stand in front of them; false when offstage. */
  goTo(id: string): boolean {
    const npc = this.g.systems.get('npc');
    const w = npc.whereIs(id);
    if (!w) return false;
    if (this.me.entity.mapId !== w.map) { try { this.h.travel(w.map, undefined, w.tx ?? 1, w.ty ?? 1); } catch { return false; } this.h.secs(0.3); }
    const e = npc.entity(id);
    if (!e) return false;
    this.g.world.teleport(this.me.entity, e.mapId, e.x, e.y + 14, 'up');
    return true;
  }
  async talk(id: string): Promise<boolean> {
    if (!this.goTo(id)) return false;
    const r = await this.act(`talk ${id}`, () => this.h.call('npc.talk', { npc: id }));
    await this.h.t.flush();
    return r !== undefined;
  }
  quest(id: string): string { return this.g.systems.get('quests').state(id); }

  async setup(): Promise<void> {
    const h = this.h, g = this.g;
    // the letter and the morning post, then the story's first steps (Posy sends seeds + the tea cuttings)
    await this.readMail();
    this.at(900);
    if (await this.talk('posy')) this.note(`met Posy: meet_posy ${this.quest('meet_posy')}`);
    h.travel('kettlewick', 'from.terrace_road'); h.secs(0.6);
    h.travel('farm', 'lantern_loam'); h.secs(0.6);
    h.travel('farm', 'start');
    // fields: A near the house (kettle-can), B along a flume from the pond
    this.fieldA = this.findBlock(40, 57, 8, 4, [], false);
    this.note(`field A ${JSON.stringify(this.fieldA)}`);
    this.planFlumeField();
    for (const r of [this.fieldA, this.fieldB]) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      if (this.flumeLine.some((f) => f.x === x && f.y === y)) continue;
      await this.clearTile(x, y);
    }
    for (const f of this.flumeLine) await this.clearTile(f.x, f.y);
    await this.tillAll();
    // tea cuttings beside field A (bushes go in tilled soil)
    this.teaTiles = [{ x: this.fieldA.x + this.fieldA.w + 2, y: this.fieldA.y }, { x: this.fieldA.x + this.fieldA.w + 2, y: this.fieldA.y + 2 }];
    for (const t of this.teaTiles) { await this.clearTile(t.x, t.y); this.holdTool('hoe'); await this.useAt(t.x, t.y); }
  }

  /** Plant Posy's tea cuttings once they arrive. */
  async plantTea(): Promise<void> {
    for (const t of this.teaTiles) {
      if (!this.has('tea_kettlewick_seeds') || this.crop(t.x, t.y)) continue;
      if (!this.farming().isTilled('farm', t.x, t.y)) { this.holdTool('hoe'); await this.useAt(t.x, t.y); }
      this.hold('tea_kettlewick_seeds');
      await this.useAt(t.x, t.y);
      this.note(`tea cutting planted at ${t.x},${t.y}: ${this.crop(t.x, t.y)?.crop ?? 'refused'}`);
    }

  }

  /** Field B: a flume line running east from the pond's east shore with tilled rows above and below it. */
  planFlumeField(): void {
    const farm = this.farmMap;
    const F = this.g.systems.get('farming') as unknown as { isFlowing?(m: string, x: number, y: number): boolean };
    void F;
    // pond tiles: water inside zone `pond`
    const pond = farm.zones.find((z) => z.id === 'pond');
    let best: { x: number; y: number } | null = null;
    if (pond) {
      const a = pond.area;
      for (let y = a.y + 1; y < a.y + a.h - 1; y++) {
        let maxX = -1;
        for (let x = a.x; x < a.x + a.w; x++) if (farm.isWater(x, y)) maxX = x;
        if (maxX >= 0 && (!best || maxX > best.x)) best = { x: maxX, y };
      }
    }
    if (!best) throw new Error('no pond');
    // walk east from the shore and find a row with 10 free tillable tiles above and below
    for (let dy = 0; dy < 6; dy++) for (const sy of [best.y + dy, best.y - dy]) {
      let wx = -1;
      for (let x = (pond?.area.x ?? 0); x < (pond!.area.x + pond!.area.w + 4); x++) if (farm.isWater(x, sy)) wx = x;
      if (wx < 0) continue;
      const line: { x: number; y: number }[] = [];
      let ok = true;
      for (let i = 1; i <= 12 && ok; i++) {
        const x = wx + i;
        const t = farm.terrainDef?.(x, sy);
        if (!t || t.kind === 'water' || isWarp(farm, x, sy) || (farm.objectAt(x, sy) && !/^node\./.test(farm.objectAt(x, sy)!.type))) ok = false;
        else line.push({ x, y: sy });
      }
      if (!ok) continue;
      // rows above and below must be tillable for tiles 2..12 (the first segment hugs the shore)
      const rx = wx + 3, rw = 9;
      const tillable = (x: number, y: number) => !!farm.terrainDef?.(x, y)?.tillable && !farm.isWater(x, y) && !(farm.objectAt(x, y) && !/^node\./.test(farm.objectAt(x, y)!.type)) && !isWarp(farm, x, y) && !farm.spots.some((s) => s.tx === x && s.ty === y);
      let rows = true;
      for (let x = rx; x < rx + rw; x++) if (!tillable(x, sy - 1) || !tillable(x, sy + 1)) rows = false;
      if (!rows) continue;
      this.flumeLine = line;
      this.fieldB = { x: rx, y: sy - 1, w: rw, h: 3 };
      this.note(`flume line from ${wx + 1},${sy} (${line.length}) field B ${JSON.stringify(this.fieldB)}`);
      return;
    }
    throw new Error(`no flume row near pond shore ${JSON.stringify(best)}`);
  }

  fieldTiles(): { x: number; y: number; field: 'A' | 'B' }[] {
    const out: { x: number; y: number; field: 'A' | 'B' }[] = [];
    for (let y = this.fieldA.y; y < this.fieldA.y + this.fieldA.h; y++) for (let x = this.fieldA.x; x < this.fieldA.x + this.fieldA.w; x++) out.push({ x, y, field: 'A' });
    if (this.fieldB) for (const y of [this.fieldB.y, this.fieldB.y + 2]) for (let x = this.fieldB.x; x < this.fieldB.x + this.fieldB.w; x++) out.push({ x, y, field: 'B' });
    return out;
  }
  crop(x: number, y: number) { return (this.g.systems.get('farming') as unknown as { cropAt(m: string, x: number, y: number): Record<string, unknown> | null }).cropAt('farm', x, y); }
  farming() { return this.g.systems.get('farming') as unknown as {
    isTilled(m: string, x: number, y: number): boolean; isWatered(m: string, x: number, y: number): boolean;
    cropAt(m: string, x: number, y: number): { crop: string; ripe: boolean; dead: boolean; dormant?: boolean; stage: number } | null;
    isFlowing(m: string, x: number, y: number): boolean; recompute(m: string): void;
  }; }

  async tillAll(): Promise<void> {
    const F = this.farming();
    for (const t of this.fieldTiles()) {
      if (F.isTilled('farm', t.x, t.y)) continue;
      if (this.farmMap.objectAt(t.x, t.y)) await this.clearTile(t.x, t.y);
      if (!this.holdTool('hoe')) return;
      await this.useAt(t.x, t.y);
    }
  }

  // ------------------------------------------------------------------------------------------ mail
  mailbox() { return this.g.state.perPlayer<{ inbox: { key: string; id: string; read: boolean; taken?: number[] }[] }>('mail', () => ({ inbox: [] })).of(this.me).value; }
  async readMail(): Promise<void> {
    const box = this.mailbox();
    for (const m of box.inbox) {
      if (!m.read) { await this.act('mail.read', () => this.h.call('mail.read', { key: m.key })); this.lettersRead++; }
      const def = this.g.content.mail.find(m.id) as { attachments?: unknown[] } | undefined;
      const n = def?.attachments?.length ?? 0;
      for (let i = 0; i < n; i++) if (!(m.taken ?? []).includes(i)) await this.act('mail.take', () => this.h.call('mail.take', { key: m.key, index: i }));
    }
    await this.h.t.flush();
  }

  // ------------------------------------------------------------------------------------------ farm chores
  async harvestAll(): Promise<number> {
    const F = this.farming();
    let n = 0;
    const rec = this.h.t.record('crop:harvested');
    const before = rec.length;
    const tiles = [...this.fieldTiles(), ...this.teaTiles.map((t) => ({ ...t, field: 'T' as const }))];
    for (const t of tiles) {
      const c = F.cropAt('farm', t.x, t.y);
      if (!c?.ripe) continue;
      const def = this.g.content.crops.find(c.crop);
      if (this.freeSlots() < 1) await this.stash();
      if (def?.harvest === 'sickle') { this.holdTool('sickle'); await this.useAt(t.x, t.y); }
      else { this.emptyHands(); await this.interactAt(t.x, t.y); }
    }
    n = rec.length - before;
    this.harvested += n;
    return n;
  }
  /** Clear dead crops with the hoe (withered at season change). */
  async clearDead(): Promise<number> {
    const F = this.farming();
    let n = 0;
    for (const t of this.fieldTiles()) {
      const c = F.cropAt('farm', t.x, t.y);
      if (c?.dead) { this.holdTool('hoe'); await this.useAt(t.x, t.y); n++; }
    }
    return n;
  }
  bestSeedFor(season: Season, daysLeft: number): string | null {
    const order = [...SEASON_SEEDS[season]].sort((a, b) => this.me.inventory.count(a) - this.me.inventory.count(b));
    for (const id of order) {
      if (this.me.inventory.count(id) <= 0) continue;
      const crop = this.g.content.crops.all().find((c) => c.seed === id);
      if (crop && crop.stages.reduce((a, b) => a + b, 0) <= daysLeft) return id;
    }
    return null;
  }
  async plantAll(): Promise<number> {
    const F = this.farming();
    const c = this.g.clock;
    const daysLeft = DAYS_PER_SEASON - c.day; // nights left this season (crop must ripen before the 28th night)
    let n = 0;
    for (const t of this.fieldTiles()) {
      if (F.cropAt('farm', t.x, t.y) || this.farmMap.objectAt(t.x, t.y)) continue;
      if (!F.isTilled('farm', t.x, t.y)) { if (!this.holdTool('hoe')) continue; await this.useAt(t.x, t.y); }
      const seed = this.bestSeedFor(c.season, daysLeft);
      if (!seed) break;
      this.hold(seed);
      const rec = this.h.t.record('crop:planted');
      const b = rec.length;
      await this.useAt(t.x, t.y);
      n += rec.length - b;
    }
    this.planted += n;
    return n;
  }
  canWater(): number | null { return this.g.state.perPlayer<{ water: number | null }>('farming.player', () => ({ water: null })).of(this.me).value.water; }
  async refill(): Promise<void> {
    const well = this.farmMap.objectsOf('build.well')[0];
    if (!well) return;
    const [ww, wh] = this.g.world.objectDef(well.type).size ?? [1, 1];
    this.holdTool('can');
    await this.useAt(well.tx + Math.floor(ww / 2), well.ty + wh - 1);
  }
  async waterAll(): Promise<number> {
    if (this.g.clock.weather === 'rain' || this.g.clock.weather === 'storm') return 0;
    const F = this.farming();
    let n = 0;
    await this.refill();
    for (const t of [...this.fieldTiles(), ...this.teaTiles]) {
      const c = F.cropAt('farm', t.x, t.y);
      if (!c || c.dead) continue;
      const def = this.g.content.crops.find(c.crop);
      if (def?.water !== 'daily' || F.isWatered('farm', t.x, t.y)) continue;
      if (this.me.energy < 8) { this.note('too tired to water'); break; }
      if (this.canWater() === 0) await this.refill();
      if (!this.holdTool('can')) break;
      await this.useAt(t.x, t.y);
      if (F.isWatered('farm', t.x, t.y)) n++;
    }
    this.watered += n;
    return n;
  }

  // ------------------------------------------------------------------------------------------ chest + shipping
  async stash(): Promise<void> {
    if (!this.chest) return;
    for (let i = 12; i < this.me.inventory.size; i++) {
      const s = this.me.inventory.get(i);
      if (!s || this.g.content.items.find(s.id)?.category === 'tool') continue;
      this.h.stand(this.chest.tx, this.chest.ty + 1, 'up');
      await this.act('menu.transfer', () => this.h.call('menu.transfer', { from: 'self', slot: i, to: this.chest!.uid }));
    }
  }
  async shipAll(): Promise<number> {
    const crate = this.farmMap.objectsOf('yard.shipping_crate')[0];
    if (!crate) return 0;
    this.h.travel('farm');
    this.h.stand(crate.tx, crate.ty + 2, 'up');
    const day = this.g.systems.get('day') as unknown as { canShip(s: unknown): boolean };
    let n = 0;
    for (let i = 0; i < this.me.inventory.size; i++) {
      const s = this.me.inventory.get(i);
      if (!s) continue;
      const def = this.g.content.items.find(s.id);
      if (!def || KEEP.has(s.id) || def.category === 'seed' || def.category === 'tool' || def.category === 'weapon') continue;
      if (/^(machine|furn|yard|chest|workbench|lantern|bamboo_flume|flume|scare|drip)/.test(s.id) || def.places) continue;
      if (!['crop', 'forage', 'artisan', 'animal_product', 'tea', 'flower', 'fish', 'mineral', 'cooked'].includes(def.category ?? '')) continue;
      if (!day.canShip(s)) continue;
      const r = await this.act('day.ship', () => this.h.call('day.ship', { slot: i }));
      if (r !== undefined) n += s.qty;
    }
    return n;
  }

  // ------------------------------------------------------------------------------------------ town errands
  async visitShop(shop: string, map: string, hhmm = 1030): Promise<boolean> {
    this.at(hhmm);
    this.h.travel(map, 'entry');
    this.h.secs(0.2);
    const shops = this.g.systems.get('shops');
    if (!shops.isOpenNow(shop)) { this.note(`${shop} closed: ${shops.status(shop).line}`); return false; }
    const r = await this.act(`visit ${shop}`, () => this.h.call('shops.visit', { shop }));
    return r !== undefined;
  }
  async buy(shop: string, item: string, qty: number): Promise<number> {
    const before = this.me.inventory.count(item);
    await this.act(`buy ${item}`, () => this.h.call('shops.buy', { shop, item, qty }));
    return this.me.inventory.count(item) - before;
  }
  /** Seeds for the open field tiles (keeps a cash floor): a few of what the Lantern of Loam wants, then best profit/day. */
  riteSeedsBought = new Set<string>();
  async buySeeds(): Promise<void> {
    const c = this.g.clock;
    const F = this.farming();
    const empty = this.fieldTiles().filter((t) => !F.cropAt('farm', t.x, t.y)).length;
    const need = empty - SEASON_SEEDS[c.season].reduce((a, id) => a + this.me.inventory.count(id), 0);
    if (need <= 4 || c.day > 24) return;
    if (!(await this.visitShop('pantry', 'int.pantry'))) return;
    const offers = this.g.systems.get('shops').offers('pantry') as { item: string; price: number }[];
    const daysLeft = DAYS_PER_SEASON - c.day;
    const floor = () => Math.max(0, this.g.wallet.money - (this.g.wallet.money < 3000 ? 60 : 1500));
    let left = need;
    const rite = new Set<string>();
    for (const o of this.g.content.rites.find('loam')?.offerings ?? []) for (const it of o.items) if ('id' in it && it.id) rite.add(it.id);
    const rank = SEASON_SEEDS[c.season].map((id) => {
      const o = offers.find((x) => x.item === id);
      const crop = this.g.content.crops.all().find((x) => x.seed === id);
      if (!o || !crop) return null;
      const days = crop.stages.reduce((a, b) => a + b, 0);
      if (days > daysLeft) return null;
      const sell = this.g.content.items.find(crop.produce)?.price ?? 0;
      const harvests = crop.regrowDays ? 1 + Math.floor((daysLeft - days) / crop.regrowDays) : 1;
      return { id, price: o.price, produce: crop.produce, score: (sell * harvests - o.price) / daysLeft };
    }).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.score - a.score);
    for (const r of rank) {
      if (!rite.has(r.produce) || this.riteSeedsBought.has(`${c.year}:${r.id}`) || left <= 0) continue;
      const q = Math.min(5, left, Math.floor(floor() / r.price));
      if (q > 0) { left -= await this.buy('pantry', r.id, q); this.riteSeedsBought.add(`${c.year}:${r.id}`); }
    }
    for (const r of rank) {
      if (left <= 0) break;
      const qty = Math.min(left, Math.floor(floor() / r.price));
      if (qty <= 0) break;
      left -= await this.buy('pantry', r.id, qty);
    }
  }

  // ------------------------------------------------------------------------------------------ night
  async sleep(): Promise<void> {
    const day = this.g.clock.dayIndex;
    this.h.travel('int.farmhouse', 'bed');
    const bed = this.h.map('int.farmhouse').objectsOf('bed')[0]!;
    await this.act('sleep', () => this.h.call('player.sleep', { bed: bed.uid }));
    for (let i = 0; i < 80 && this.g.clock.dayIndex === day; i++) { this.h.minutes(1); await this.h.t.flush(); }
    if (this.g.clock.dayIndex !== day + 1) this.issues.push(`${this.date()}: night pipeline did not advance exactly one day (${day} -> ${this.g.clock.dayIndex})`);
    this.h.secs(0.3);
  }

  // ------------------------------------------------------------------------------------------ invariants
  checkNumbers(tag: string): void {
    for (const i of scanNumbers(this.g, this.h.t.kernel)) this.issues.push(`${this.date()} ${tag}: bad number ${i.where} = ${String(i.value)}`);
  }
  /** Census across the night: total(after) == total(before) - shipped; returns unexplained deltas. */
  nightConservation(before: Census, after: Census, shipped: { item: string; qty: number }[]): Record<string, number> {
    const exp: Record<string, number> = {};
    for (const s of shipped) exp[s.item] = (exp[s.item] ?? 0) - s.qty;
    return unexplained(diffCensus(before, after), exp);
  }

  /** Snapshot of every crop on the farm before a night (for the growth model check). */
  cropSnapshot(): Map<string, { def: CropDef; s: CropState; watered: boolean; flooded: boolean; zoneMist: number; uid: number }> {
    const out = new Map<string, { def: CropDef; s: CropState; watered: boolean; flooded: boolean; zoneMist: number; uid: number }>();
    const F = this.g.systems.get('farming');
    const farm = this.farmMap;
    for (const o of [...farm.objectsOf('crop'), ...farm.objectsOf('crop_log')]) {
      const s = o.state as unknown as CropState;
      const def = typeof s.crop === 'string' ? this.g.content.crops.find(s.crop) : undefined;
      if (!def) continue;
      let zm = 0;
      for (const z of farm.zonesAt(o.tx, o.ty)) zm = Math.max(zm, Number(z.props?.mist ?? 0));
      out.set(`${o.tx},${o.ty}`, { def, s: { ...s }, watered: F.isWatered('farm', o.tx, o.ty), flooded: F.isFlooded('farm', o.tx, o.ty), zoneMist: zm, uid: o.uid });
    }
    return out;
  }

  /**
   * Check one night of growth against the pure model (growNight bounds with rand 0 / 0.999, + at most one dew-luck
   * day per map, season death on the 28th). Returns readable violations.
   */
  checkGrowth(before: ReturnType<FarmBot['cropSnapshot']>, endedSeason: Season, lastDay: boolean, weather: string): string[] {
    const out: string[] = [];
    const farm = this.farmMap;
    let dew = 0;
    for (const [key, b] of before) {
      const [x, y] = key.split(',').map(Number) as [number, number];
      const o = farm.objectAt(x, y);
      if (!o || o.uid !== b.uid) {
        // crows take fresh seeds in the morning; anything else vanishing is a bug
        const fresh = stageIndex(b.def, b.s.days) === 0 && !b.s.picked && b.def.kind !== 'bush' && b.def.kind !== 'log';
        if (!fresh) out.push(`${key} ${b.def.id} vanished overnight (days ${b.s.days})`);
        continue;
      }
      const a = o.state as unknown as CropState;
      const rain = weather === 'rain' || weather === 'storm';
      const misty = weather === 'mist' || b.zoneMist > 0;
      const env = (r: number) => ({ season: endedSeason, glasshouse: false, watered: b.watered || b.def.kind === 'log', flooded: b.flooded || rain, lit: false, misty, speed: 0, rand: () => r });
      const hi = { ...b.s, ...growNight(b.def, b.s, env(0)) } as CropState;
      const lo = { ...b.s, ...growNight(b.def, b.s, env(0.999)) } as CropState;
      if (lastDay) {
        const sc = seasonChange(b.def, hi, nextSeason(endedSeason), { glasshouse: false, lit: false });
        if (sc.dead && !a.dead) out.push(`${key} ${b.def.id} survived the season change into ${nextSeason(endedSeason)} (seasons ${b.def.seasons.join('/')})`);
        if (!sc.dead && a.dead) out.push(`${key} ${b.def.id} died at the season change but is in season ${nextSeason(endedSeason)}`);
        if (a.dead) continue;
      } else if (a.dead && !b.s.dead) { out.push(`${key} ${b.def.id} died mid-season (day ${this.g.clock.day})`); continue; }
      if (!!a.picked !== !!hi.picked && !!a.picked !== !!lo.picked) out.push(`${key} ${b.def.id} picked ${b.s.picked}->${a.picked} expected ${hi.picked}`);
      const ad = a.days ?? 0, lod = lo.days ?? 0, hid = hi.days ?? 0;
      if (ad < lod || ad > hid + 1) out.push(`${key} ${b.def.id} days ${b.s.days}->${ad} expected ${lod}..${hid} (watered ${b.watered}, ${weather})`);
      else if (ad === hid + 1) dew++;
      if ((a.regrow ?? 0) > (b.s.regrow ?? b.def.regrowDays ?? 99)) out.push(`${key} ${b.def.id} regrow went up ${b.s.regrow}->${a.regrow}`);
    }
    if (dew > 1) out.push(`${dew} crops got an unexplained extra day (dew luck is one crop a morning)`);
    return out;
  }

  // ------------------------------------------------------------------------------------------ gathering + projects
  /** Clear natural debris and trees on the open lower field for materials (stops when tired). */
  async gather(maxObjects = 12, minEnergy = 90): Promise<void> {
    const farm = this.farmMap;
    const area = { x: 5, y: 41, w: 90, h: 40 };
    const cands = farm.objectsIn(area).filter((o) => (/^node\.(weeds|twig|rock_small|rock_large|brush|pebble|log|stump)/.test(o.type) || (o.type.startsWith('tree') && !o.state.fixed && !o.state.protected))
      && !farm.zonesAt(o.tx, o.ty).some((z) => z.id.startsWith('terrace') || z.id === 'pond'));
    let n = 0;
    for (const o of cands) {
      if (n >= maxObjects || this.me.energy < minEnergy) break;
      if (this.freeSlots() < 2) break;
      const ok = await this.clearTile(o.tx, o.ty);
      if (ok) n++;
      // walk over drops
      for (const d of this.g.world.entitiesNear('farm', o.tx * TILE + 8, o.ty * TILE + 8, 5 * TILE, 'drop')) { this.g.world.teleport(this.me.entity, 'farm', d.x, d.y, 'down'); this.h.secs(0.25); }
    }
  }
  has(id: string, qty = 1): boolean { return this.me.inventory.count(id) >= qty; }
  /** Place the held placeable on a free tile; returns the object. */
  async place(item: string, x: number, y: number): Promise<WorldObject | undefined> {
    if (!this.has(item)) return undefined;
    await this.clearTile(x, y);
    this.hold(item);
    await this.useAt(x, y);
    const o = this.farmMap.objectAt(x, y);
    return o && o.type !== 'crop' ? o : undefined;
  }
  async craft(recipe: string, times = 1, station: 'hand' | 'workbench' = 'hand'): Promise<boolean> {
    if (station === 'workbench') { if (!this.workbench) return false; this.h.travel('farm'); this.h.stand(this.workbench.tx, this.workbench.ty + 1, 'up'); }
    const r = await this.act(`craft ${recipe}`, () => this.h.call('crafting.craft', { recipe, station, times, ...(station === 'workbench' ? { uid: this.workbench!.uid } : {}) }));
    return r !== undefined;
  }
  /** Buy materials at the carpenter's (wood / stone / bamboo) up to a target count, keeping a cash floor. */
  async buyMaterials(want: Record<string, number>, floor = 800): Promise<void> {
    const need = Object.entries(want).filter(([id, q]) => this.me.inventory.count(id) < q);
    if (!need.length) return;
    if (!(await this.visitShop('carpentry', 'int.carpenter', 1000))) return;
    for (const [id, q] of need) {
      const o = (this.g.systems.get('shops').offers('carpentry') as { item: string; price: number }[]).find((x) => x.item === id);
      if (!o) continue;
      const qty = Math.min(q - this.me.inventory.count(id), Math.floor(Math.max(0, this.g.wallet.money - floor) / o.price));
      if (qty > 0) await this.buy('carpentry', id, qty);
    }
  }

  // ------------------------------------------------------------------------------------------ the day
  prevForecast: string | null = null;
  /** Optional hooks the tests use (sampled save round trips etc.). */
  extras: ((bot: FarmBot) => Promise<void>)[] = [];

  async playDay(): Promise<DayReport> {
    const t0 = performance.now();
    const g = this.g, h = this.h, c = g.clock;
    const dayIndex = c.dayIndex;
    const issues: string[] = [];
    const forecastOk = this.prevForecast === null || this.prevForecast === c.weather;
    if (!forecastOk) issues.push(`forecast said ${this.prevForecast}, the day is ${c.weather}`);
    if (this.prevForecast !== null && c.minutes !== 360) issues.push(`woke at minute ${c.minutes}, not 06:00`);
    this.checkNumbers('morning');
    this.planted = 0; this.harvested = 0; this.watered = 0;
    const refusals0 = this.refusals;

    h.travel('farm', 'start');
    await this.readMail();
    await this.plantTea();
    await this.harvestAll();
    await this.clearDead();
    await this.plantAll();
    await this.waterAll();
    await this.projects();
    await this.pickTea();
    await this.teaChain();
    const eggs = await this.coopChores();
    if (eggs) this.note(`collected ${eggs} eggs`);
    this.h.travel('farm', 'start');
    await this.gather();
    for (const x of this.extras) await x(this);
    // errands in town
    await this.buySeeds();
    await this.forge();
    await this.carpentry();
    await this.ranch();
    this.at(1130);
    await this.board();
    await this.posy();
    // frame cost at noon (60 frames of the real loop, every loaded map simulated)
    this.at(1200);
    const tf = performance.now(); h.t.frames(60); const frameMs = (performance.now() - tf) / 60;
    const flumesLeft = this.flumeLine.filter((f) => !this.farmMap.objectAt(f.x, f.y)).length - this.me.inventory.count('bamboo_flume');
    if (this.workbench && flumesLeft > 0) await this.buyMaterials({ bamboo: flumesLeft * 5 + 10 });
    if (!this.workbench) await this.buyMaterials({ wood: 30, stone: 15 }, 300);
    if (!this.chest && this.workbench) await this.buyMaterials({ wood: 40 }, 300);
    h.travel('farm', 'start');
    await this.projects();
    await this.plantAll();
    await this.waterAll();
    // evening
    this.at(1800);
    await this.harvestAll();
    await this.teaChain();
    await this.rite();
    await this.shipAll();
    await this.stash();
    // books before the night
    const day = g.systems.get('day');
    const crate = day.shipment().map((e) => ({ item: e.stack.id, qty: e.stack.qty, value: day.valueOf(e.stack) }));
    const expected = crate.reduce((a, e) => a + e.value, 0);
    const before = census(g);
    const crops = this.cropSnapshot();
    const ended = { season: c.season, lastDay: c.day >= DAYS_PER_SEASON, weather: c.weather };
    this.checkNumbers('night');
    const money0 = g.wallet.money;
    const shipped = h.t.record('item:shipped'); const s0 = shipped.length;
    const moneyEv = h.t.record('money:change'); const m0 = moneyEv.length;
    const starts = h.t.record('day:start'); const st0 = starts.length;
    const ends = h.t.record('day:end'); const en0 = ends.length;
    this.prevForecast = c.tomorrow;
    const energyLeft = Math.round(this.me.energy);
    this.at(2200);
    await this.sleep();
    // ---- after the night
    if (starts.length - st0 !== 1 || ends.length - en0 !== 1) issues.push(`night ran day:end ×${ends.length - en0}, day:start ×${starts.length - st0}`);
    const after = census(g);
    const sold = shipped.slice(s0);
    const lost = this.nightConservation(before, after, sold);
    if (Object.keys(lost).length) issues.push(`items changed overnight beyond the sale: ${JSON.stringify(lost)}`);
    const shipMoney = moneyEv.slice(m0).filter((e) => e.reason === 'shipping').reduce((a, e) => a + e.delta, 0);
    if (shipMoney !== expected) issues.push(`shipping paid ${shipMoney}, crate was worth ${expected}`);
    const soldValue = sold.reduce((a, e) => a + e.value, 0);
    if (soldValue !== expected) issues.push(`item:shipped values ${soldValue} != crate ${expected}`);
    if (g.wallet.money - money0 !== moneyEv.slice(m0).reduce((a, e) => a + e.delta, 0)) issues.push('wallet moved without a money:change event');
    if (day.shipment().length) issues.push(`crate not emptied: ${day.shipment().length} entries`);
    issues.push(...this.checkGrowth(crops, ended.season, ended.lastDay, ended.weather));
    this.lastShippedValue = expected;
    const rep: DayReport = {
      dayIndex, date: `${ended.season} ${dayIndex % 28 + 1} Y${Math.floor(dayIndex / 112) + 1}`, weather: ended.weather, forecastOk,
      ms: Math.round(performance.now() - t0), money: g.wallet.money, shippedValue: expected, harvested: this.harvested,
      planted: this.planted, watered: this.watered, energyLeft, refusals: this.refusals - refusals0, issues,
      frameMs: Math.round(frameMs * 100) / 100, loadedMaps: g.world.loaded().length, entities: g.world.loaded().reduce((a, m) => a + m.entities.length, 0),
    };
    for (const i of issues) this.issues.push(`${rep.date}: ${i}`);
    this.days.push(rep);
    return rep;
  }

  // ------------------------------------------------------------------------------------------ the bigger projects
  /** Hale's forge: upgrade the hoe first, the kettle-can on a day before rain; collect when ready. */
  async forge(): Promise<void> {
    const shops = this.g.systems.get('shops');
    const job = shops.forgeJob?.() as { tool: string; ready: number } | null | undefined;
    if (job) {
      if (this.g.clock.dayIndex >= job.ready && await this.visitShop('forge', 'int.smithy', 1100)) {
        const r = await this.act('forge.collect', () => this.h.call<{ item: string }>('shops.collect', { shop: 'forge' }));
        if (r) { this.note(`collected ${r.item} from the forge (day ${this.g.clock.dayIndex}, ready ${job.ready})`); this.forgeTool = null; }
      }
      return;
    }
    const want = this.has('hoe_worn') ? 'hoe_worn' : this.has('watering_can_worn') && (this.g.clock.tomorrow === 'rain' || this.g.clock.tomorrow === 'storm') ? 'watering_can_worn' : this.has('axe_worn') ? 'axe_worn' : this.has('pickaxe_worn') ? 'pickaxe_worn' : null;
    if (!want || this.g.wallet.money < 1250 + 1200) return;
    if (!(await this.visitShop('forge', 'int.smithy', 1100))) return;
    const bars = 5 - this.me.inventory.count('copper_bar');
    if (bars > 0) await this.buy('forge', 'copper_bar', bars);
    const slot = this.slotOf(want);
    const r = await this.act('forge.upgrade', () => this.h.call<{ ready: number }>('shops.upgrade', { shop: 'forge', slot }));
    if (r) { this.forgeTool = want; this.note(`${want} handed to Hale, ready day ${r.ready}`); }
  }

  /** Ilka: the coop on the east yard plot, then terrace 2. Materials: own wood/stone first, the rest bought. */
  async carpentry(): Promise<void> {
    const b = this.g.systems.get('building' as never) as unknown as { job(): unknown; homes(): { id: string; bid: string }[] } | undefined;
    if (!b || b.job()) return;
    const coop = b.homes().find((x) => x.id === 'coop');
    if (!coop && !this.coopOrdered) {
      if (this.g.wallet.money < 4000 + 2600) return;
      await this.buyMaterials({ wood: 300, stone: 100 }, 4100);
      if (!this.has('wood', 300) || !this.has('stone', 100)) return;
      const plot = this.farmMap.zone?.('plot.east_yard');
      if (!plot) return;
      for (let y = plot.area.y; y < plot.area.y + plot.area.h - 2 && !this.coopOrdered; y++) for (let x = plot.area.x; x < plot.area.x + plot.area.w - 5 && !this.coopOrdered; x++) {
        const r = await this.act('building.order coop', () => this.h.call('building.order', { key: 'coop', map: 'farm', tx: x, ty: y }));
        if (r !== undefined) { this.coopOrdered = true; this.note(`coop ordered at ${x},${y}`); }
      }
      return;
    }
    if (coop && !this.terraceOrdered && !this.g.flags.has('farm.terrace.2')) {
      if (this.g.wallet.money < 2500 + 2000) return;
      await this.buyMaterials({ wood: 60, stone: 150 }, 2600);
      if (!this.has('wood', 60) || !this.has('stone', 150)) return;
      const r = await this.act('building.order terrace.2', () => this.h.call('building.order', { key: 'terrace.2' }));
      if (r !== undefined) { this.terraceOrdered = true; this.note('terrace 2 ordered'); }
    }
  }

  /** Hens: buy up to 4 once the coop stands; feed is grazing on fair days + grain mash in the trough. */
  async ranch(): Promise<void> {
    if (!this.g.systems.has('ranching' as never)) return;
    const b = this.g.systems.get('building' as never) as unknown as { homes(): { id: string; bid: string; interior?: string }[] };
    const coop = b.homes().find((x) => x.id === 'coop');
    if (!coop) return;
    const r = this.g.systems.get('ranching' as never) as unknown as { animals(): Record<string, { species: string; ready?: boolean }> | { species: string }[] };
    const n = Object.values(r.animals()).filter((a) => a.species === 'hen').length;
    // feed for the trough (hens only graze on fair days with the hatch open; winter is all trough)
    if (n > 0 && this.me.inventory.count('grain_mash') < 10 && this.g.wallet.money > 600 && await this.visitShop('pasture', 'int.pasture_hut', 1100)) {
      await this.buy('pasture', 'grain_mash', 20);
    }
    if (n < 4 && this.g.wallet.money > 800 + 1500) {
      const ok = await this.act('ranch.buy', () => this.h.call('ranch.buy', { species: 'hen' }));
      if (ok !== undefined) { this.hensBought++; this.note(`hen bought (${n + 1})`); }
    }
  }
  /** Coop chores: collect eggs (ranch.product objects), pet every hen, top up the trough. */
  async coopChores(): Promise<number> {
    const b = this.g.systems.has('building' as never) ? this.g.systems.get('building' as never) as unknown as { homes(): { id: string; bid: string }[]; ensureInterior(bid: string): void } : null;
    const coop = b?.homes().find((x) => x.id === 'coop');
    if (!coop) return 0;
    const mapId = `int.coop:${coop.bid}`;
    if (!this.g.world.hasMap(mapId) && !this.g.world.loaded().some((m) => m.id === mapId)) { try { b!.ensureInterior(coop.bid); } catch { return 0; } }
    let m; try { m = this.g.world.map(mapId); } catch { return 0; }
    this.h.travel(mapId, 'entry'); this.h.secs(0.4);
    let eggs = 0;
    for (const o of m.objectsOf('ranch.product')) { if (this.freeSlots() < 1) break; this.emptyHands(); await this.interactAt(o.tx, o.ty); eggs++; }
    for (const e of m.entities.filter((x) => x.kind === 'animal')) {
      this.emptyHands();
      this.g.world.teleport(this.me.entity, m.id, e.x, e.y + 14, 'up');
      await this.act('pet', () => this.h.interact(Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE)));
    }
    for (const trough of m.objectsOf('feed_trough')) {
      if (!this.has('grain_mash')) break;
      this.hold('grain_mash');
      const before = this.me.inventory.count('grain_mash');
      await this.useAt(trough.tx, trough.ty);
      if (this.me.inventory.count('grain_mash') === before) await this.interactAt(trough.tx, trough.ty);
    }
    return eggs;
  }

  /** Posy: talk daily; deliver the first tea leaves when her quest asks for them; a gift twice a week. */
  async posy(): Promise<void> {
    if (this.quest('posy_first_tea') === 'active' && this.has('tea_leaf', 5) && this.goTo('posy')) {
      const e = this.g.systems.get('npc').entity('posy')!;
      this.hold('tea_leaf');
      await this.act('deliver tea', () => this.h.interact(Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE)));
      await this.h.t.flush();
      this.note(`posy_first_tea: ${this.quest('posy_first_tea')}`);
    }
    await this.talk('posy');
    const dow = this.g.clock.dayOfWeek;
    if ((dow === 1 || dow === 4) && this.goTo('posy')) {
      const gift = ['tea_leaf', 'cabbage', 'poppy', 'radish', 'chrysanthemum', 'jasmine'].find((id) => this.has(id) && !(id === 'tea_leaf' && this.quest('posy_first_tea') !== 'done'));
      if (gift) { this.hold(gift); await this.act('gift posy', () => this.h.call('npc.gift', { npc: 'posy' })); }
    }
  }

  /** The notice board: accept a request the bag can fill and hand it over. */
  async board(): Promise<void> {
    const board = this.g.state.shared<{ notes: { id: string; giver: string; item?: string; qty?: number; taken?: boolean }[] }>('board', () => ({ notes: [] }));
    for (const n of board.value.notes) {
      if (n.taken || !n.item || !this.has(n.item, n.qty ?? 1)) continue;
      this.h.travel('kettlewick', 'notice_board');
      const qid = await this.act('board.accept', () => this.h.call<string>('board.accept', { id: n.id }));
      if (!qid) continue;
      if (!this.goTo(n.giver)) { this.note(`request ${qid}: ${n.giver} offstage`); continue; }
      const e = this.g.systems.get('npc').entity(n.giver)!;
      this.hold(n.item);
      await this.act('deliver request', () => this.h.interact(Math.floor(e.x / TILE), Math.floor((e.y - 1) / TILE)));
      await this.h.t.flush();
      if (this.quest(qid) === 'done') { this.requestsDone++; this.note(`request ${n.item}x${n.qty ?? 1} for ${n.giver} done`); }
      else this.note(`request ${qid} (${n.item} -> ${n.giver}) not accepted on hand-over: ${this.quest(qid)}`);
    }
  }

  /** Offer whatever the Lantern of Loam still wants from the bag. */
  async rite(): Promise<void> {
    if (!this.g.systems.has('rites')) return;
    const rites = this.g.systems.get('rites');
    if (rites.lit('loam')) return;
    const def = this.g.content.rites.find('loam');
    const wanted = new Set<string>();
    for (const o of def?.offerings ?? []) for (const it of o.items) if ('id' in it && it.id) wanted.add(it.id);
    this.h.travel('farm', 'lantern_loam');
    for (let i = 0; i < this.me.inventory.size; i++) {
      const s = this.me.inventory.get(i);
      if (!s || !wanted.has(s.id)) continue;
      const r = await this.act('rites.offer', () => this.h.call<{ qty: number }>('rites.offer', { rite: 'loam', slot: i }));
      if (r && r.qty > 0) { this.riteOffers += r.qty; }
    }
    if (rites.lit('loam')) this.note('the Lantern of Loam is relit');
  }

  /** The tea chain (and any other machine on the farm): collect what is ready, load what fits. Checks timing. */
  machineIssues: string[] = [];
  async teaChain(): Promise<void> {
    const crafting = this.g.systems.get('crafting');
    const ids = ['withering_rack', 'rolling_table', 'oxidation_basket', 'firing_pan'];
    if (!this.workbench) return;
    // craft + place the row once known
    const s = this.farmMap.spot('start')!;
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i]!;
      if (this.machines[id]) continue;
      if (!crafting.knows(this.me, id)) return;
      if (!this.has(id)) {
        const need: Record<string, Record<string, number>> = { withering_rack: { bamboo: 20 }, rolling_table: { wood: 30 }, oxidation_basket: { bamboo: 15 }, firing_pan: { clay: 10 } };
        await this.buyMaterials(need[id]!, 300);
        if (id === 'firing_pan' && !this.has('copper_bar') && await this.visitShop('forge', 'int.smithy', 1100)) await this.buy('forge', 'copper_bar', 1);
        await this.craft(id, 1, 'workbench');
      }
      if (this.has(id)) { this.h.travel('farm', 'start'); this.machines[id] = await this.place(id, s.tx + 3 + i, s.ty + 4); if (this.machines[id]) this.note(`${id} placed`); }
    }
    // run: rack <- tea leaves, table <- withered, basket <- rolled, pan <- oxidised
    const feed: [string, string[]][] = [['withering_rack', ['tea_leaf', 'tea_leaf_broad']], ['rolling_table', ['withered_leaf', 'withered_broad_leaf']], ['oxidation_basket', ['rolled_leaf']], ['firing_pan', ['oxidised_leaf_light', 'oxidised_leaf_full']]];
    for (const [id, inputs] of feed) {
      const o = this.machines[id] ? this.farmMap.object(this.machines[id]!.uid) : undefined;
      if (!o) continue;
      const st = o.state as { process?: string; doneAt?: number; ready?: boolean; startedAt?: number };
      const now = this.g.clock.dayIndex * 1440 + this.g.clock.minutes;
      if (st.process && typeof st.doneAt === 'number') {
        if (st.ready && now < st.doneAt) this.machineIssues.push(`${this.date()} ${id} ready ${st.doneAt - now} min early`);
        // the 10-minute tick sets ready; allow one tick of slack
        if (!st.ready && now >= st.doneAt + 10 && id !== 'oxidation_basket') this.machineIssues.push(`${this.date()} ${id} not ready ${now - st.doneAt} min after doneAt`);
        const basketLong = id === 'oxidation_basket' && now - (st.startedAt ?? now) >= 15 * 60;
        if ((st.ready && id !== 'oxidation_basket') || basketLong) {
          this.emptyHands();
          const rec = this.h.t.record('item:crafted'); const b = rec.length;
          await this.interactAt(o.tx, o.ty);
          if (rec.length > b) { if (id === 'firing_pan') this.teaFinished++; }
        } else continue;
      }
      const inp = inputs.find((x) => this.has(x, id === 'withering_rack' ? (x === 'tea_leaf_broad' ? 4 : 3) : 1));
      if (!inp) continue;
      if (id === 'firing_pan' && !this.has('wood')) continue;
      this.hold(inp);
      await this.useAt(o.tx, o.ty);
      if ((this.farmMap.object(o.uid)?.state as { process?: string }).process && id === 'withering_rack') this.teaChainRuns++;
    }
  }
  /** Pick the farm's old tea bushes (upper step) and the bot's own bushes. */
  async pickTea(): Promise<void> {
    const F = this.farming();
    for (const o of this.farmMap.objectsOf('crop')) {
      const def = this.g.content.crops.find(String(o.state.crop));
      if (def?.kind !== 'bush') continue;
      if (!F.cropAt('farm', o.tx, o.ty)?.ripe) continue;
      this.emptyHands();
      this.h.travel('farm', undefined, o.tx, o.ty + 1);
      await this.interactAt(o.tx, o.ty);
    }
  }

  /** The bot's decision memory (for the determinism replay: restore it together with a save). */
  memo(): unknown {
    return { wb: this.workbench?.uid, ch: this.chest?.uid, m: Object.fromEntries(Object.entries(this.machines).map(([k, o]) => [k, o?.uid])), pf: this.prevForecast,
      ft: this.forgeTool, co: this.coopOrdered, to: this.terraceOrdered, rs: [...this.riteSeedsBought] };
  }
  restore(m: unknown): void {
    const x = m as { wb?: number; ch?: number; m: Record<string, number | undefined>; pf: string | null; ft: string | null; co: boolean; to: boolean; rs: string[] };
    const farm = this.farmMap;
    this.workbench = x.wb !== undefined ? farm.object(x.wb) : undefined;
    this.chest = x.ch !== undefined ? farm.object(x.ch) : undefined;
    this.machines = Object.fromEntries(Object.entries(x.m).map(([k, uid]) => [k, uid !== undefined ? farm.object(uid) : undefined]));
    this.prevForecast = x.pf; this.forgeTool = x.ft; this.coopOrdered = x.co; this.terraceOrdered = x.to; this.riteSeedsBought = new Set(x.rs);
  }

  /** End-of-run state summary (what the year achieved + leak indicators). */
  summary(): Record<string, unknown> {
    const g = this.g;
    const q = g.state.shared<{ q: Record<string, { state: string }> }>('quests', () => ({ q: {} })).value.q;
    const done = Object.entries(q).filter(([, v]) => v.state === 'done').map(([k]) => k);
    const rites = g.systems.get('rites');
    const sk = g.systems.has('skills') ? g.systems.get('skills') : null;
    const skills = sk ? Object.fromEntries(['farming', 'foraging', 'fishing', 'delving', 'combat', 'teacraft'].map((s) => [s, sk.level(this.me, s)])) : {};
    const b = g.systems.has('building' as never) ? (g.systems.get('building' as never) as unknown as { homes(): { id: string }[] }).homes().map((x) => x.id) : [];
    const ranch = g.systems.has('ranching' as never) ? Object.values((g.systems.get('ranching' as never) as unknown as { animals(): Record<string, { species: string; affection: number; produced?: number }> }).animals()) : [];
    const ledger = g.systems.get('day').ledger() as { days: unknown[]; lifetime: Record<string, unknown>; total: number };
    const farm = this.farmMap;
    const objs = farm.objectsIn({ x: 0, y: 0, w: farm.width, h: farm.height });
    const byType: Record<string, number> = {};
    for (const o of objs) { const k = o.type.split('.').slice(0, 2).join('.'); byType[k] = (byType[k] ?? 0) + 1; }
    return {
      date: this.date(), money: g.wallet.money, earned: (g.wallet as unknown as { earned?: number }).earned, ledgerTotal: ledger.total, ledgerDays: ledger.days.length, lifetimeItems: Object.keys(ledger.lifetime).length,
      questsDone: done.length, questsKnown: Object.keys(q).length, flags: ['farm.terrace.2', 'rite.loam', 'lantern.loam', 'farmhouse.tier.2'].filter((f) => g.flags.has(f)),
      loam: rites.progress('loam'), skills, buildings: b, animals: ranch.map((a) => `${a.species}:${a.affection}`),
      tea: { runs: this.teaChainRuns, finished: this.teaFinished, posy_first_tea: this.quest('posy_first_tea') },
      requestsDone: this.requestsDone, letters: this.mailbox().inbox.length, riteOffers: this.riteOffers,
      machineIssues: this.machineIssues, farmObjects: objs.length, farmObjectsByType: byType,
      loadedMaps: g.world.loaded().map((m) => `${m.id}:${m.entities.length}`),
    };
  }

  /** The projects a farmer works through over the year, each as soon as it is affordable. */
  async projects(): Promise<void> {
    const s = this.farmMap.spot('start')!;
    // 1. workbench by hand, beside the house
    if (!this.workbench) {
      if (!this.has('workbench') && this.has('wood', 30) && this.has('stone', 15)) await this.craft('workbench');
      if (this.has('workbench')) { this.workbench = await this.place('workbench', s.tx - 3, s.ty + 2); if (this.workbench) this.note('workbench placed'); }
    }
    // 2. a chest beside field A
    if (!this.chest) {
      if (!this.has('chest') && this.has('wood', 40) && this.has('fiber', 5)) await this.craft('chest');
      if (this.has('chest')) { this.chest = await this.place('chest', this.fieldA.x - 2, this.fieldA.y); if (this.chest) this.note('chest placed'); }
    }
    if (!this.workbench) return;
    // 3. scare-chime between the fields
    if (!this.farmMap.objectsOf('scare_chime').length && !this.farmMap.objectsOf('farm.scare_chime').length && !this.machines.chime) {
      if (!this.has('scare_chime') && this.has('bamboo', 10) && this.has('fiber', 2) && this.has('stone', 1)) await this.craft('scare_chime', 1, 'workbench');
      if (this.has('scare_chime')) { this.machines.chime = await this.place('scare_chime', this.fieldA.x + this.fieldA.w + 1, this.fieldA.y + 3); if (this.machines.chime) this.note('scare-chime placed'); }
    }
    // 4. the flume line from the pond (one segment per 5 bamboo + 2 fiber)
    const missing = this.flumeLine.filter((f) => !this.farmMap.objectAt(f.x, f.y));
    if (missing.length) {
      const canMake = Math.min(Math.floor(this.me.inventory.count('bamboo') / 5), Math.floor(this.me.inventory.count('fiber') / 2), missing.length - this.me.inventory.count('bamboo_flume'));
      if (canMake > 0) await this.craft('bamboo_flume', canMake, 'workbench');
      for (const f of missing) {
        if (!this.has('bamboo_flume')) break;
        await this.place('bamboo_flume', f.x, f.y);
      }
      if (!this.flumeLine.some((f) => !this.farmMap.objectAt(f.x, f.y))) {
        this.g.systems.get('farming').recompute('farm');
        this.h.secs(0.1);
        const flowing = this.flumeLine.filter((f) => this.g.systems.get('farming').isFlowing('farm', f.x, f.y)).length;
        this.note(`flume line complete: ${flowing}/${this.flumeLine.length} flowing`);
      }
    }
  }
}

import { growNight, nextSeason, seasonChange, stageIndex, type CropState } from '@/systems/farming/growth';

export type { CropDef };
export { census, diffCensus, TILE };
