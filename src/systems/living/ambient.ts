/**
 * Ambient detail (LOCAL, every client, cosmetic): the shrine bell at 06:00 / 12:00 / 18:00 heard across Kettlewick
 * (distance-attenuated, fainter on the neighbouring maps), wind chimes and farm scare-chimes ringing in gusts
 * (positional, throttled), chimney smoke that thickens at meal times and leans downwind, after-rain puddles that dry
 * by noon (decals), dew sparkle on grass at dawn, and Fen's hand bell at her cart on market days.
 */
import type { Game } from '@/core/game';
import type { SpriteCmd } from '@/core/render';
import { TILE } from '@/core/types';
import type { IMap, WorldObject } from '@/core/world';
import { atmosphere } from '@/engine/atmosphere';
import { anchorOf, clamp, fx, hash01, isOutdoor, localPos, quality, sfx, strHash, view } from './util';

/** Bell hours (minutes). */
export const BELLS = [360, 720, 1080];
/** How loud the shrine bell is on each map (0 = not heard); Kettlewick is attenuated by distance from the steps. */
export const BELL_MAPS: Readonly<Record<string, number>> = {
  shrine_ruins: 0.9, kettlewick: 0.75, steamrest: 0.35, terrace_road: 0.3, high_pasture: 0.25, mirror_tarn: 0.25, farm: 0.12, cloudgate: 0.2,
};

/** Bell volume for a listener at y on a map (pure). */
export function bellVolume(mapId: string, y: number, mapH: number): number {
  const base = BELL_MAPS[mapId] ?? 0;
  if (mapId !== 'kettlewick') return base;
  // the shrine sits up the Hundred Steps, north of the village: louder near the top of the map
  return base * (1 - 0.55 * clamp(y / Math.max(1, mapH * TILE)));
}

/** Did the clock cross a bell hour between two readings? Returns the hour crossed or null (pure). */
export function bellCrossed(prev: number, now: number): number | null {
  if (!(now > prev) || now - prev > 30) return null;
  for (const b of BELLS) if (prev < b && now >= b) return b;
  return null;
}

/** Meal-time chimney windows (minutes). */
export const MEALS: readonly [number, number][] = [[390, 480], [705, 780], [1080, 1200]];
export const mealTime = (m: number): boolean => MEALS.some(([a, b]) => m >= a && m < b);

/** After-rain puddles: 1 while it rains, fading out from 06:00 to noon the morning after (pure). */
export function puddleAlpha(minutes: number, rainingNow: boolean, rainedYesterday: boolean): number {
  if (rainingNow) return 0.85;
  if (!rainedYesterday) return 0;
  return clamp(1 - (minutes - 360) / 360) * 0.85;
}

const PUDDLE_GROUND = /path|dirt|cobble|gravel|mud|soil|road|lane|yard/;

export class Ambient {
  private prevMin = NaN;
  private gustHigh = false;
  private chimeT = new Map<string, number>();
  private smokeT = 0;
  private dewT = 0;
  private fenT = 20;
  private cache: { key: string; chimes: WorldObject[]; smoky: { o: WorldObject; pts: [number, number][] }[] } = { key: '', chimes: [], smoky: [] };
  private cmd: SpriteCmd = { sprite: 'living.puddle', x: 0, y: 0 };
  puddles = 0;

  constructor(private game: Game) {}

  private cacheAt = -Infinity;
  /** Chime/chimney lists per map, rebuilt on map change and at most every 20 s (lamp patches bump map.version a lot). */
  private refresh(map: IMap): void {
    const key = map.id;
    if (key === this.cache.key && this.game.now - this.cacheAt < 20) return;
    this.cacheAt = this.game.now;
    const g = this.game;
    const chimes: WorldObject[] = [];
    const smoky: { o: WorldObject; pts: [number, number][] }[] = [];
    for (const o of map.objectsIn({ x: 0, y: 0, w: map.width, h: map.height })) {
      const def = g.world.objectDef(o.type);
      if (def.behavior === 'scare_chime' || o.type.includes('wind_chime') || o.type.includes('chime_rack')) chimes.push(o);
      if (def.behavior === 'building') {
        let meta;
        try { meta = g.sprites?.frame(def.sprite ?? `obj.${def.id}`, 0).meta; } catch { meta = undefined; }
        const s = Array.isArray(meta?.smoke) ? (meta!.smoke as unknown[]).filter(Array.isArray) as [number, number][] : [];
        if (s.length) smoky.push({ o, pts: s });
      }
    }
    this.cache = { key, chimes, smoky };
  }

  update(dt: number, map: IMap | null): void {
    const g = this.game;
    let m: number;
    try { m = g.clock.minutes; } catch { return; }
    const me = localPos(g);
    // ---- shrine bell (each client hears it on its own map)
    const crossed = Number.isFinite(this.prevMin) ? bellCrossed(this.prevMin, m) : null;
    this.prevMin = m;
    if (crossed !== null && map && me) {
      const v = bellVolume(map.id, me.y, map.height);
      if (v > 0.01) {
        const bell = map.id === 'shrine_ruins' ? map.spot('shrine.bell') : undefined;
        if (bell) sfx(g, ['bell.shrine'], { x: bell.tx * TILE + 8, y: bell.ty * TILE, mapId: map.id, local: true, volume: v });
        else sfx(g, ['bell.shrine'], { volume: v, local: true });
      }
    }
    if (!map || !isOutdoor(map)) return;
    this.refresh(map);
    const q = quality(g);
    const st = atmosphere.state;
    const wind = st ? st.wind : 0.2, gust = st ? st.gust : 0;
    // ---- chimes in gusts (rising edge), positional, at most two per gust
    const high = gust > 0.5 || wind > 0.75;
    if (high && !this.gustHigh && me) {
      let rung = 0;
      for (const o of this.cache.chimes) {
        if (rung >= 2) break;
        const def = g.world.objectDef(o.type);
        const a = anchorOf(o, def);
        if (Math.hypot(a.x - me.x, a.y - me.y) > 13 * TILE) continue;
        const k = `${o.mapId}:${o.uid}`;
        if ((this.chimeT.get(k) ?? 0) > g.now) continue;
        this.chimeT.set(k, g.now + 6 + Math.random() * 4);
        const id = def.behavior === 'scare_chime' ? ['scare.chime', 'chime.gust'] : ['chimes.tobin', 'chime.gust'];
        sfx(g, id, { x: a.x, y: a.y - 20, mapId: map.id, local: true, volume: 0.5, vary: 0.08 });
        rung++;
      }
    }
    this.gustHigh = high;
    // ---- meal-time chimney smoke, leaning downwind (world-basics keeps its own steady puffs)
    this.smokeT -= dt;
    if (this.smokeT <= 0) {
      const meal = mealTime(m);
      this.smokeT = (meal ? 0.7 : 1.6) / q;
      if (meal || wind > 0.55) {
        const b = view(g);
        for (const { o, pts } of this.cache.smoky) {
          const def = g.world.objectDef(o.type);
          const a = anchorOf(o, def);
          if (b && (a.x < b.x - 96 || a.x > b.x + b.w + 96 || a.y < b.y - 32 || a.y > b.y + b.h + 160)) continue;
          for (const [dx, dy] of pts) fx(g, 'smoke', a.x + dx + wind * 3, a.y + dy, { count: 1, mapId: map.id, local: true, angle: 0, speed: 0.6 + wind * 1.6, scale: meal ? 1 : 0.8 });
        }
      }
    }
    // ---- dawn dew on grass
    const fairish = g.clock.weather === 'clear' || g.clock.weather === 'cloudy' || g.clock.weather === 'mist';
    if (m >= 330 && m < 510 && fairish && g.clock.season !== 'winter') {
      this.dewT -= dt;
      if (this.dewT <= 0) {
        this.dewT = (0.18 + Math.random() * 0.2) / q;
        const b = view(g);
        if (b) {
          const x = b.x + Math.random() * b.w, y = b.y + Math.random() * b.h;
          const ter = map.terrainAt(Math.floor(x / TILE), Math.floor(y / TILE));
          if (/grass|meadow|lawn/.test(ter)) fx(g, 'sparkle', x, y, { count: 1, scale: 0.35, mapId: map.id, local: true });
        }
      }
    }
    // ---- Fen's hand bell on market days
    if (map.id === 'terrace_road' && me && g.systems.has('npc')) {
      this.fenT -= dt;
      if (this.fenT <= 0) {
        this.fenT = 35 + Math.random() * 45;
        const w = g.systems.get('npc').whereIs('fen');
        if (w && w.map === map.id && /cart/.test(w.spot ?? '') && w.tx !== undefined && w.ty !== undefined) {
          const x = w.tx * TILE + 8, y = w.ty * TILE + 8;
          if (Math.hypot(x - me.x, y - me.y) < 16 * TILE) sfx(g, ['bell.hand'], { x, y: y - 12, mapId: map.id, local: true, volume: 0.45 });
        }
      }
    }
  }

  /** After-rain puddles on paths/dirt in view (deterministic per tile, identical on every client). */
  draw(map: IMap | null): void {
    const g = this.game;
    this.puddles = 0;
    if (!map || !isOutdoor(map)) return;
    const r = (g as Partial<Game>).renderer;
    if (!r || !g.sprites?.has('living.puddle')) return;
    let rainedYesterday = false;
    try { rainedYesterday = g.conditions.test({ custom: { id: 'rained_yesterday' } } as never); } catch { rainedYesterday = false; }
    const w = g.clock.weather;
    const alpha = puddleAlpha(g.clock.minutes, w === 'rain' || w === 'storm', rainedYesterday);
    if (alpha <= 0.02 || g.clock.season === 'winter') return;
    const b = view(g);
    if (!b) return;
    const salt = strHash(map.id);
    const x0 = Math.floor(b.x / TILE), y0 = Math.floor(b.y / TILE), x1 = Math.ceil((b.x + b.w) / TILE), y1 = Math.ceil((b.y + b.h) / TILE);
    const c = this.cmd;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const h = hash01(tx, ty, salt);
      if (h > 0.03 || !map.inBounds(tx, ty)) continue;
      if (!PUDDLE_GROUND.test(map.terrainAt(tx, ty)) || !map.isFree(tx, ty)) continue;
      // each puddle dries at its own pace (smaller ones first)
      const own = clamp(alpha * (0.6 + h * 13));
      c.sprite = 'living.puddle'; c.frame = Math.floor(h * 100) % 3; c.x = tx * TILE + 8; c.y = ty * TILE + 9;
      c.layer = 'detail'; c.alpha = own * 0.75; c.shadow = 'none'; c.sortY = undefined; c.flipX = (Math.floor(h * 1000) & 1) === 1;
      c.scaleX = 1; c.scaleY = 1; c.rot = 0; c.tint = undefined; c.z = 0;
      r.sprite(c); this.puddles++;
    }
  }
}
