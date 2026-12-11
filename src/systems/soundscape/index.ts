/**
 * System `soundscape` (audio-wiring): event-driven audio glue. Reacts to standard gameplay events, replicated store
 * and world changes, and local player state, and plays the matching catalogue sounds; pushes music overrides
 * (festival, boss, heart scenes) and plays stingers over the music. Runs on EVERY client: sounds are local
 * (`local: true`) or, for authority-only events at a world position, positional (mirrored to guests by the engine).
 * No gameplay state: everything here is cosmetic and per client. See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import type { Entity, IMap, WorldOp } from '@/core/world';
import { TILE, type Season } from '@/core/types';
import { audioExt } from '@/engine/audio';
import { kernelOf } from '@/kernel';
import { animalCall, coinSfx, machineSfx, monsterFamily } from './families';
import { aroundListener, pickSprinkle, type SprinkleCtx } from './sprinkles';
import { AudioTap } from './tap';

export { VILLAGER_VOICE, voiceFor, monsterFamily, hitSfx, machineFamily, machineSfx, weaponSwing, animalCall, coinSfx } from './families';
export { AudioTap, type TapEvent } from './tap';

/** Festival -> track (`FestivalModule.music` wins when the festival system pushes its own). */
export const FESTIVAL_MUSIC: Readonly<Record<string, string>> = {
  firefly_vigil: 'festival.night', lanternfall: 'festival.night', long_night_kindling: 'festival.winter',
};
export const festivalTrack = (id: string): string => FESTIVAL_MUSIC[id] ?? 'festival';

/** Scene ids that are friendship moments (get the `heart` theme when they set no music themselves). */
export const HEART_SCENE = /(^|\.)(h\d+|heart|hearts?\d|date|romance|bond)(\.|$)|^romance\./;

export interface SoundscapeApi {
  /** The tap that records every audio call (null until `tap(true)`). */
  readonly tapper: AudioTap | null;
  /** Start/stop recording audio calls (debug / mix tools). */
  tap(on: boolean): AudioTap | null;
  /** Play a world sprinkle check now (tests). */
  readonly stats: Readonly<Record<string, number>>;
}

declare module '@/core/game' { interface SystemApis { soundscape: SoundscapeApi } }

interface Local {
  game: Game;
  tapper: AudioTap | null;
  stats: Record<string, number>;
  monSt: Map<number, string>;
  monIdleT: number;
  proj: Map<number, { x: number; y: number; mapId: string }>;
  heartT: number;
  hp: number; en: number; buffs: number;
  unread: number;
  festival: string | null;
  festT: number; clapT: number;
  pollT: number; flumeT: number; machineT: number; animalT: number;
  bossSeen: boolean;
  heartScene: boolean;
  readyAt: number;
  /** Ripe crops already glinted today: `<day>:<map>:<uid>`. */
  ripeSeen?: Set<string>;
  ripeDay?: number;
}

const locals = new WeakMap<Game, Local>();
const BIOMES: Record<number, string> = {};

const ALERT_FROM = new Set(['idle', 'wander', 'roost', 'sleep', 'dormant', 'return', 'shell', 'faded', 'hide']);
const ALERT_TO = new Set(['chase', 'hover', 'pursue', 'charge', 'burrow', 'haunt', 'approach', 'stalk', 'circle', 'swoop']);
const ATTACK = new Set(['attack', 'active', 'lunge', 'strike']);

function sfx(game: Game, id: string, opts: Parameters<Game['audio']['sfx']>[1] = {}): void {
  const L = locals.get(game);
  if (L) L.stats[id] = (L.stats[id] ?? 0) + 1;
  try { (game as Partial<Game>).audio?.sfx(id, opts); } catch { /* audio optional */ }
}
function sting(game: Game, id: string, duck?: number): void {
  try { const a = (game as Partial<Game>).audio; if (a?.sting) a.sting(id, duck !== undefined ? { duck } : undefined); } catch { /* optional */ }
}
const isLocal = (game: Game, player: string | undefined): boolean => { try { return player === game.net.localId; } catch { return false; } };
const me = (game: Game): Entity | null => { try { return game.player?.entity ?? null; } catch { return null; } };
const curMap = (game: Game): IMap | null => { try { return game.world?.current ?? null; } catch { return null; } };
const later = (ms: number, fn: () => void) => { if (typeof setTimeout !== 'undefined') setTimeout(() => { try { fn(); } catch { /* cosmetic */ } }, ms); };

function playing(game: Game): boolean {
  try { const s = kernelOf(game)?.session?.state; return !s || s === 'playing'; } catch { return true; }
}

// ------------------------------------------------------------------------------------------- event wiring

function wireEvents(game: Game, L: Local): void {
  const ev = game.events;
  const on = ev.on.bind(ev) as Game['events']['on'];

  // quests (every client: the fanfare re-emits on guests)
  on('quest:started', () => sfx(game, 'quest.start', { local: true, volume: 0.6, throttle: 500 }));
  on('quest:completed', () => { sting(game, 'sting.quest', 0.85); });
  on('quest:progress', (e) => { if (e.total > 1 && e.value < e.total) sfx(game, 'quest.progress', { local: true, volume: 0.45, pitch: 1 + Math.min(0.5, (e.value / Math.max(1, e.total)) * 0.4) }); });

  // progression, collections (authority events: the local player's own)
  // skill:level is an authority event: the level-up stinger follows the replicated `skills` store instead
  // (watchReplicated), so co-op guests hear it too.
  on('skill:perk', (e) => { if (isLocal(game, e.player)) sfx(game, 'perk.choose', { local: true }); });
  on('almanac:new', (e) => { if (isLocal(game, e.player)) sfx(game, 'almanac.entry', { local: true, volume: 0.7 }); });
  on('almanac:milestone', (e) => { if (e.pct >= 100) sfx(game, 'achievement', { local: true }); });
  on('lore:found', (e) => { if (isLocal(game, e.player)) sfx(game, 'ui.unfold', { local: true, volume: 0.7 }); });
  on('save:written', (e) => { if (!e.auto) sfx(game, 'ui.save', { local: true, volume: 0.6 }); });

  // money and items
  on('money:change', (e) => {
    if (!(e.delta > 0) || !playing(game)) return;
    try { if (game.ui?.blocking) return; } catch { /* no ui */ }
    sfx(game, coinSfx(e.delta), { local: true, volume: 0.6 });
  });
  on('item:gain', (e) => {
    if (!isLocal(game, e.player)) return;
    const def = game.content.items.find(e.stack.id);
    if (!def) return;
    if (def.category === 'key') sfx(game, 'item.get.key', { local: true });
    else if (def.category === 'gem' || def.category === 'artifact') sfx(game, 'item.get.rare', { local: true, volume: 0.7 });
    else if (e.source && /quest|reward|mail|gift|festival|rite|registry|bundle/.test(e.source)) sfx(game, 'item.get', { local: true, volume: 0.7 });
  });
  on('item:eaten', (e) => {
    if (!isLocal(game, e.player)) return;
    const d = game.content.items.find(e.item)?.edible;
    if (d && d.energy > 0) later(600, () => sfx(game, 'energy.restore', { local: true, volume: 0.6 }));
  });
  on('item:crafted', (e) => {
    if (!isLocal(game, e.player)) return;
    if (e.kind === 'cook') {
      sfx(game, 'cook.chop', { local: true, volume: 0.7 });
      later(450, () => sfx(game, 'cook.sizzle', { local: true, volume: 0.6 }));
      later(1100, () => sfx(game, 'cook.stir', { local: true, volume: 0.6 }));
      later(1700, () => sfx(game, 'cook.lid', { local: true, volume: 0.6 }));
      later(1950, () => sfx(game, 'cook.steam', { local: true, volume: 0.5 }));
      later(2300, () => sfx(game, 'cook.done', { local: true, volume: 0.8 }));
    } else if (e.kind === 'brew') {
      sfx(game, 'kettle.boil', { local: true, volume: 0.6 });
      later(1500, () => sfx(game, 'tea.pour', { local: true, volume: 0.7 }));
    }
  });

  // farm + ranch
  on('crop:harvested', (e) => {
    if (e.quality > 0) sfx(game, 'harvest.quality', { x: e.tx * TILE + 8, y: e.ty * TILE + 8, mapId: e.mapId, volume: 0.5 + e.quality * 0.15 });
  });
  on('animal:product', (e) => {
    if (!isLocal(game, e.player)) return;
    const call = game.content.animals?.find?.(e.animal)?.sound ?? animalCall(e.animal);
    sfx(game, call, { local: true, volume: 0.6 });
  });
  on('npc:gifted', (e) => { if (isLocal(game, e.player) && (e.taste === 'dislike' || e.taste === 'hate')) sfx(game, 'heart.down', { local: true }); });

  // the Stair and combat
  on('combat:playerDown', (e) => { if (isLocal(game, e.player)) sfx(game, 'player.faint', { local: true }); });
  on('rite:relit', () => sting(game, 'sting.relit', 0.9));

  // festivals (the festivals system is new: every hook is guarded and calendar-checked again in update)
  on('festival:start', (e) => { L.festival = e.festival; syncFestival(game, L, true); });
  on('festival:end', () => { if (L.festival) sfx(game, 'festival.clap', { local: true }); L.festival = null; syncFestival(game, L, false); });

  // day cycle
  on('day:end', () => sting(game, 'sting.dayend', 0.9));
  on('time:hour', (e) => {
    if (e.hour !== 6) return;
    const m = curMap(game)?.id ?? '';
    // the shrine's great bell at first light, heard down the mountain
    if (/^(kettlewick|shrine_ruins|terrace_road|farm|high_pasture|mirror_tarn)$/.test(m)) sfx(game, 'bell.shrine', { local: true, volume: m === 'shrine_ruins' ? 0.7 : m === 'kettlewick' ? 0.45 : 0.25 });
  });

  // places
  on('map:enter', (e) => {
    L.monSt.clear(); L.proj.clear();
    const ext = audioExt(game);
    if (ext?.musicStack.includes('boss')) ext.popMusic('boss', { fade: 2 });
    if (!playing(game)) return;
    const to = e.mapId, from = e.from ?? '';
    if (to.startsWith('depths:') && !from.startsWith('depths')) sfx(game, 'mine.enter', { local: true });
    else if (to === 'spirit_glade') sfx(game, 'mist.part', { local: true, volume: 0.7 });
    else if (from && !to.startsWith('int.') && !to.startsWith('dev') && !to.startsWith('depths') && !from.startsWith('int.')) {
      sfx(game, 'banner.in', { local: true, volume: 0.35 });
      later(2600, () => sfx(game, 'banner.out', { local: true, volume: 0.3 }));
    }
    syncFestival(game, L, false);
  });
  on('session:end', () => reset(L));
  on('game:ready', () => { reset(L); L.readyAt = game.now ?? 0; L.unread = unreadOf(game); });
}

function reset(L: Local): void {
  L.monSt.clear(); L.proj.clear(); L.festival = null; L.bossSeen = false; L.heartScene = false; L.hp = -1; L.en = -1; L.buffs = -1;
}

/** Push/pop the festival track for the local player on the festival's map. */
function syncFestival(game: Game, L: Local, start: boolean): void {
  const ext = audioExt(game);
  if (!ext) return;
  const map = curMap(game)?.id;
  const def = L.festival ? game.content.festivals?.find?.(L.festival) : undefined;
  const here = !!def && def.map === map;
  if (here) {
    if (!ext.musicStack.includes('festival')) {
      ext.pushMusic(festivalTrack(def!.id), { key: 'festival', fade: 3 });
      if (start) { sfx(game, 'festival.cheer', { local: true, volume: 0.7 }); sfx(game, 'bell.hand', { local: true, volume: 0.5 }); }
    }
  } else if (ext.musicStack.includes('festival')) ext.popMusic('festival', { fade: 3 });
}

/** Calendar check (guests, or no festivals system): is a festival running on the current map now? */
function festivalNow(game: Game): string | null {
  try {
    const map = curMap(game)?.id;
    const clk = game.clock;
    const min = clk.minutes % 1440;
    for (const f of game.content.festivals?.all?.() ?? []) {
      if (f.map === map && f.season === clk.date.season && f.day === clk.date.day && min >= f.hours[0] && min < f.hours[1]) return f.id;
    }
  } catch { /* no clock */ }
  return null;
}

function unreadOf(game: Game): number {
  try {
    if (!game.systems.has('quests')) return 0;
    const q = game.systems.get('quests') as unknown as { unread?: () => number };
    return q.unread?.() ?? 0;
  } catch { return 0; }
}

// ------------------------------------------------------------------------------------------- world watcher

function onWorld(game: Game, L: Local, op: WorldOp): void {
  if (op.op === 'ent~') {
    const st = op.patch.st;
    if (typeof st !== 'string' && op.patch.mk === undefined) return;
    const e = game.world.entity(op.id);
    if (!e || e.kind !== 'monster' || e.mapId !== curMap(game)?.id) return;
    const def = game.content.monsters.find(String(e.data.m ?? ''));
    const fam = monsterFamily(def);
    const at = { x: e.x, y: e.y - 6, mapId: e.mapId, local: true } as const;
    if (typeof st === 'string') {
      const prev = L.monSt.get(e.id);
      L.monSt.set(e.id, st);
      if (e.data.boss) {
        if (st === 'intro') { audioExt(game)?.pushMusic('boss', { key: 'boss', fade: 1.5 }); L.bossSeen = true; }
        else if (st === 'phase') sfx(game, 'boss.phase', at);
        else if (st === 'windup') sfx(game, 'telegraph.warn', { ...at, volume: 0.7 });
        return;
      }
      if (st === 'windup') sfx(game, `monster.${fam}.windup`, { ...at, vary: 0.05 });
      else if (ATTACK.has(st)) sfx(game, `monster.${fam}.attack`, { ...at, vary: 0.06 });
      else if (ALERT_TO.has(st) && (!prev || ALERT_FROM.has(prev))) sfx(game, `monster.${fam}.alert`, { ...at, vary: 0.06, throttle: 250 });
    }
    // lobbed-shot landing marker: three soft ticks count it in
    if (op.patch.mk === 'circle' && !e.data.boss) {
      const tx = Number(e.data.tx ?? e.x), ty = Number(e.data.ty ?? e.y);
      for (let i = 0; i < 3; i++) later(i * 220, () => sfx(game, 'telegraph.tick', { x: tx, y: ty, mapId: e.mapId, local: true, pitch: 1 + i * 0.08, throttle: 0 }));
    }
    return;
  }
  if (op.op === 'obj~' && op.patch.dead === true) {
    const map = curMap(game);
    if (!map || map.id !== op.map) return;
    const o = map.object(op.uid);
    if (o && /crop/.test(o.type)) sfx(game, 'crop.wither', { x: o.tx * TILE + 8, y: o.ty * TILE + 8, mapId: map.id, local: true, volume: 0.6 });
  }
}

// ------------------------------------------------------------------------------------------- per-frame polls

function update(game: Game, L: Local, dt: number): void {
  if (!playing(game)) return;
  const p = me(game);
  const map = curMap(game);
  if (!p || !map) return;
  const pl = game.player;

  // body: low-health heartbeat, energy warnings, buffs
  try {
    const hpFrac = pl.maxHealth > 0 ? pl.health / pl.maxHealth : 1;
    if (hpFrac > 0 && hpFrac < 0.25) { L.heartT -= dt; if (L.heartT <= 0) { L.heartT = 0.55 + hpFrac * 3; sfx(game, 'player.heartbeat', { local: true, volume: 0.75 }); } } else L.heartT = 0;
    const en = pl.maxEnergy > 0 ? pl.energy / pl.maxEnergy : 1;
    if (L.en >= 0 && (game.now ?? 0) - L.readyAt > 3) {
      if (L.en > 0 && pl.energy <= 0) sfx(game, 'energy.empty', { local: true });
      else if (L.en >= 0.2 && en < 0.2 && pl.energy > 0) sfx(game, 'energy.low', { local: true });
    }
    L.en = pl.energy <= 0 ? 0 : en;
    const nb = pl.buffs?.length ?? 0;
    if (L.buffs >= 0 && nb !== L.buffs) sfx(game, nb > L.buffs ? 'buff.gain' : 'buff.end', { local: true, volume: 0.55 });
    L.buffs = nb;
  } catch { /* no player stats */ }

  L.pollT -= dt;
  if (L.pollT <= 0) {
    L.pollT = 0.5;
    // mail
    const un = unreadOf(game);
    if (un > L.unread) sfx(game, 'mail.arrive', { local: true, volume: 0.6 });
    else if (un < L.unread) sfx(game, 'mail.open', { local: true, volume: 0.7 });
    L.unread = un;
    // festivals (calendar fallback for guests / before the festivals system exists)
    L.festT -= 0.5;
    if (L.festT <= 0) {
      L.festT = 5;
      const f = festivalNow(game);
      if (f !== L.festival && (f || !game.systems.has('festivals'))) { const start = !!f && !L.festival; L.festival = f; syncFestival(game, L, start); }
    }
    // heart scenes without their own music
    try {
      if (game.systems.has('cutscenes')) {
        const cs = game.systems.get('cutscenes') as unknown as { playing: boolean; current?: { id?: string } | string | null };
        const id = typeof cs.current === 'string' ? cs.current : cs.current?.id ?? '';
        const ext = audioExt(game);
        if (cs.playing && HEART_SCENE.test(id) && !L.heartScene) { L.heartScene = true; if (ext && !ext.musicStack.includes('cutscene')) ext.pushMusic('heart', { key: 'heart', fade: 2 }); }
        else if (!cs.playing && L.heartScene) { L.heartScene = false; ext?.popMusic('heart', { fade: 2 }); }
      }
    } catch { /* optional */ }
    // the morning walk: ripe crops near you glint once a day, with a soft chime (every client, local)
    try { morningRipe(game, L, map, p); } catch { /* cosmetic */ }
    // boss music ends when the boss is gone from this map (works on guests too)
    const ext = audioExt(game);
    if (ext?.musicStack.includes('boss')) {
      const boss = map.entities.find((m) => m.kind === 'monster' && m.data.boss && Number(m.data.hp ?? 1) > 0);
      if (!boss) { ext.popMusic('boss', { fade: 1.2 }); if (L.bossSeen) sting(game, 'boss.victory', 0.95); L.bossSeen = false; }
    }
  }

  // projectiles landing
  const seen = new Set<number>();
  for (const e of map.entities) {
    if (e.kind !== 'combat.proj') continue;
    seen.add(e.id);
    L.proj.set(e.id, { x: e.x, y: e.y, mapId: e.mapId });
  }
  for (const [id, q] of L.proj) if (!seen.has(id)) { L.proj.delete(id); sfx(game, 'projectile.impact', { x: q.x, y: q.y, mapId: q.mapId, local: true, vary: 0.08 }); }

  // monsters muttering nearby
  L.monIdleT -= dt;
  if (L.monIdleT <= 0) {
    L.monIdleT = 2.5 + Math.random() * 4;
    const near = map.entities.filter((m) => m.kind === 'monster' && !m.data.boss && Math.hypot(m.x - p.x, m.y - p.y) < 170);
    const m = near[Math.floor(Math.random() * near.length)];
    if (m) sfx(game, `monster.${monsterFamily(game.content.monsters.find(String(m.data.m ?? '')))}.idle`, { x: m.x, y: m.y - 6, mapId: m.mapId, local: true, volume: 0.6, vary: 0.08 });
  }

  // running flumes trickle; working machines tick
  L.flumeT -= dt;
  if (L.flumeT <= 0) {
    L.flumeT = 1.1 + Math.random() * 0.6;
    try {
      let best: { x: number; y: number } | null = null, bd = 100;
      for (const o of map.objectsOf('flume')) {
        if (!o.state.flowing) continue;
        const x = o.tx * TILE + 8, y = o.ty * TILE + 8, d = Math.hypot(x - p.x, y - p.y);
        if (d < bd) { bd = d; best = { x, y }; }
      }
      if (best) sfx(game, 'flume.tick', { ...best, mapId: map.id, local: true, volume: 0.55, vary: 0.1 });
    } catch { /* no flumes */ }
  }
  L.machineT -= dt;
  if (L.machineT <= 0) {
    L.machineT = 5 + Math.random() * 5;
    try {
      for (const o of map.objectsOf('machine')) {
        if (o.state.startedAt === undefined || o.state.ready) continue;
        const x = o.tx * TILE + 8, y = o.ty * TILE + 8;
        if (Math.hypot(x - p.x, y - p.y) > 72) continue;
        sfx(game, machineSfx(o.type, 'start'), { x, y, mapId: map.id, local: true, volume: 0.22, vary: 0.08 });
        break;
      }
    } catch { /* no machines */ }
  }

  // animals: idle calls and grazing
  L.animalT -= dt;
  if (L.animalT <= 0) {
    L.animalT = 5 + Math.random() * 8;
    const near = map.entities.filter((a) => a.kind === 'animal' && Math.hypot(a.x - p.x, a.y - p.y) < 160);
    const a = near[Math.floor(Math.random() * near.length)];
    if (a) {
      const sp = String(a.data.sp ?? a.data.species ?? '');
      const call = game.content.animals?.find?.(sp)?.sound ?? animalCall(sp);
      const h = game.clock.hour;
      // a lonely / hungry / cold animal sighs instead of calling (ranching mood, replicated shared store)
      let sad = false;
      try {
        if (game.systems.has('ranching')) {
          const rec = game.state.shared<{ animals?: Record<string, { mood?: string }> }>('ranching', () => ({})).value.animals?.[String(a.data.aid ?? '')];
          sad = rec?.mood === 'lonely' || rec?.mood === 'hungry' || rec?.mood === 'cold';
        }
      } catch { /* ranching optional */ }
      const id = sad && Math.random() < 0.6 ? 'animal.sad' : Math.random() < 0.3 && h > 7 && h < 18 ? 'animal.eat' : call;
      sfx(game, id, { x: a.x, y: a.y - 4, mapId: a.mapId, local: true, volume: 0.55, vary: 0.06 });
    }
  }

  // festival crowd
  if (L.festival && game.content.festivals?.find?.(L.festival)?.map === map.id) {
    L.clapT -= dt;
    if (L.clapT <= 0) { L.clapT = 18 + Math.random() * 25; const q = aroundListener(p.x, p.y, 50, 140); sfx(game, Math.random() < 0.7 ? 'festival.clap' : 'festival.cheer', { ...q, mapId: map.id, local: true, volume: 0.5 }); }
  }

  // world sprinkles
  sprinkle(game, L, map, p, dt);
}

let waterCache = { map: '', tx: -1, ty: -1, v: 0 };
function waterAround(map: IMap, x: number, y: number): number {
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (waterCache.map === map.id && Math.abs(waterCache.tx - tx) + Math.abs(waterCache.ty - ty) < 2) return waterCache.v;
  let n = 0;
  for (const [dx, dy] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [6, 0], [-6, 0], [0, 6], [0, -6]]) { try { if (map.isWater(tx + dx, ty + dy)) n++; } catch { /* */ } }
  waterCache = { map: map.id, tx, ty, v: Math.min(1, n / 4) };
  return waterCache.v;
}

function sprinkle(game: Game, L: Local, map: IMap, p: Entity, dt: number): void {
  let c: SprinkleCtx;
  try {
    const clk = game.clock;
    const w = clk.weather;
    const floor = /^depths:(\d+)$/.exec(map.id);
    const n = floor ? Number(floor[1]) : 0;
    const biome = n ? (BIOMES[n] ??= game.content.biomes.all().find((b) => n >= b.floors[0] && n <= b.floors[1])?.id ?? '') : undefined;
    c = {
      mapId: map.id, outdoor: (map.def.sky ?? map.def.kind === 'outdoor') && map.def.kind !== 'cave', cave: map.def.kind === 'cave' || !!floor,
      hour: clk.hour, season: clk.season as Season, wet: w === 'rain' || w === 'storm' ? 1 : 0, wind: w === 'wind' || w === 'storm' ? 0.8 : 0.2,
      water: waterAround(map, p.x, p.y), biome: biome || undefined,
    };
  } catch { return; }
  for (const r of pickSprinkle(c, dt)) {
    const q = aroundListener(p.x, p.y, r.near, r.far);
    sfx(game, r.id, { ...q, mapId: map.id, local: true, volume: r.volume, vary: 0.08 });
  }
}

// ------------------------------------------------------------------------------------------- morning ripeness

/**
 * Before 11:00, a ripe crop within ~2.5 tiles of the local player glints (sparkle) with a soft `crop.ready` chime,
 * once per crop per day; at most one chime per poll (several crops ripening side by side = one chime, many glints).
 */
function morningRipe(game: Game, L: Local, map: IMap, p: Entity): void {
  const clk = game.clock;
  if (clk.hour >= 11 || clk.hour < 5.5 || !game.systems.has('farming')) return;
  const farming = game.systems.get('farming') as unknown as { cropAt?: (m: string, x: number, y: number) => { ripe?: boolean; dead?: boolean } | null };
  if (typeof farming.cropAt !== 'function') return;
  if (L.ripeDay !== clk.dayIndex) { L.ripeDay = clk.dayIndex; L.ripeSeen = new Set(); }
  const seen = L.ripeSeen ??= new Set();
  const ptx = Math.floor(p.x / TILE), pty = Math.floor(p.y / TILE);
  let chimed = false;
  for (const o of map.objectsIn({ x: ptx - 2, y: pty - 2, w: 5, h: 5 })) {
    const key = `${map.id}:${o.uid}`;
    if (seen.has(key)) continue;
    const c = farming.cropAt(map.id, o.tx, o.ty);
    if (!c || !c.ripe || c.dead) continue;
    seen.add(key);
    const x = o.tx * TILE + 8, y = o.ty * TILE + 4;
    try { game.fx?.emit('sparkle', x, y, { local: true, mapId: map.id, count: 3 }); } catch { /* fx optional */ }
    if (!chimed) { chimed = true; sfx(game, 'crop.ready', { x, y, mapId: map.id, local: true, volume: 0.32, vary: 0.06 }); }
  }
}

// ------------------------------------------------------------------------------------------- replicated state

const unsubs = new WeakMap<Game, (() => void)[]>();

/**
 * Cosmetics that follow replicated per-player stores, so guests get them too (ARCHITECTURE §3 rule 6):
 * - the level-up stinger from `skills.fan.seq` (every client, the local player's own);
 * - on guests, letters read: re-emit `mail:read` locally (the action emits it on the host only), so the story's
 *   letter beats with the `letter` music and the guide's targets react on guests as they do on the host.
 */
function watchReplicated(game: Game): void {
  for (const u of unsubs.get(game) ?? []) { try { u(); } catch { /* */ } }
  const list: (() => void)[] = [];
  unsubs.set(game, list);
  const localId = (): string => { try { return game.net.localId; } catch { return ''; } };
  if (game.systems.has('skills')) {
    try {
      const store = game.state.perPlayer<{ fan?: { seq: number } }>('skills', () => ({}));
      let seen = -1;
      const sync = (): void => {
        let seq = 0;
        try { seq = store.local.value.fan?.seq ?? 0; } catch { return; }
        if (seen >= 0 && seq > seen) sting(game, 'sting.levelup', 0.85);
        seen = seq;
      };
      sync();
      list.push(store.onChange((pid) => { if (pid === localId()) sync(); }));
    } catch { /* skills store optional */ }
  }
  if (game.systems.has('quests') && !game.net.isAuthority) {
    try {
      const box = game.state.perPlayer<{ inbox: { key: string; id: string; read?: boolean }[] }>('mail', () => ({ inbox: [] }));
      const read = new Set<string>();
      let primed = false;
      const sync = (): void => {
        let inbox: readonly { key: string; id: string; read?: boolean }[] = [];
        try { inbox = box.local.value.inbox ?? []; } catch { return; }
        for (const m of inbox) {
          if (!m.read || read.has(m.key)) continue;
          read.add(m.key);
          if (primed) { try { game.events.emit('mail:read', { player: localId(), mail: m.id }); } catch { /* */ } }
        }
        primed = true;
      };
      sync();
      list.push(box.onChange((pid) => { if (pid === localId()) sync(); }));
    } catch { /* mail store optional */ }
  }
}

// ------------------------------------------------------------------------------------------- system

export default defineSystem<SoundscapeApi>({
  id: 'soundscape',
  init(game) {
    const L: Local = {
      game, tapper: null, stats: {}, monSt: new Map(), monIdleT: 3, proj: new Map(), heartT: 0, hp: -1, en: -1, buffs: -1, unread: 0,
      festival: null, festT: 0, clapT: 10, pollT: 0, flumeT: 1, machineT: 4, animalT: 4, bossSeen: false, heartScene: false, readyAt: 0,
    };
    locals.set(game, L);
    wireEvents(game, L);
    try { game.world?.onChange((op) => { try { onWorld(game, L, op); } catch { /* cosmetic */ } }); } catch { /* no world */ }

    const api: SoundscapeApi = {
      get tapper() { return L.tapper; },
      get stats() { return L.stats; },
      tap(on: boolean) {
        const ext = audioExt(game);
        if (!on) { if (ext) ext.tap = null; return L.tapper; }
        L.tapper = new AudioTap(() => game.now ?? 0);
        const t = L.tapper;
        if (ext) ext.tap = (kind, id, opts) => t.record(kind, id, opts);
        return t;
      },
    };
    try {
      game.debug.command('soundscape', 'soundscape [tap|stop|rates|spam|stack|stats] - audio wiring: record calls, per-id rates, music stack', ([cmd]) => {
        const ext = audioExt(game);
        if (cmd === 'tap') { api.tap(true); return 'recording audio calls'; }
        if (cmd === 'stop') { api.tap(false); return `${L.tapper?.events.length ?? 0} events`; }
        if (cmd === 'rates') return L.tapper?.rates().slice(0, 40) ?? 'not recording (soundscape tap)';
        if (cmd === 'spam') return L.tapper?.spam() ?? [];
        if (cmd === 'stats') return L.stats;
        return { music: ext?.currentMusic ?? null, stack: ext?.musicStack ?? [], resting: ext?.resting ?? false, festival: L.festival };
      });
    } catch { /* no debug */ }
    if (typeof window !== 'undefined' && (game.debug as { params?: Record<string, string> })?.params?.audiotap) api.tap(true);
    return api;
  },
  start(game) { try { watchReplicated(game); } catch { /* cosmetic */ } },
  update(dt, game) {
    const L = locals.get(game);
    if (!L) return;
    try { update(game, L, Math.min(0.25, dt)); } catch { /* cosmetic */ }
  },
});
