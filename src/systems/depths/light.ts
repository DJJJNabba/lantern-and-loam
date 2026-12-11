/**
 * Light and mood (every client, cosmetic): the light each player carries in the dark, the biome's ambient and fog
 * (atmosphere override while the local player is on a Depths floor), and the biome's music track.
 */
import type { Game } from '@/core/game';
import type { RGB } from '@/core/types';
import { atmosphere } from '@/engine/atmosphere';
import { biomeOf, floorOf, gen, sealedFrom, sealFlag } from '@/content/maps/_lib/depths';
import { TILE } from '@/core/types';
import { local } from './state';
import { CARRIED_BASE, carriedLight, gearOf, hasEffect, pocketOf } from './util';

/** Ambient lift: out = FLOOR + biome × SCALE per channel (vaults 0.10 → 0.27, cellars 0.36 → 0.48). */
export const AMBIENT_FLOOR = 0.18;
export const AMBIENT_SCALE = 0.85;

const FOG: Record<string, RGB> = {
  mistglass_seams: [0.78, 0.84, 0.92],
  sleeping_deep: [0.66, 0.6, 0.86],
};

/** (every client) Submit the carried lights of every player on the viewed Depths floor. */
export function drawCarriedLights(game: Game): void {
  let mapId = '';
  try { mapId = game.world.current?.id ?? ''; } catch { return; }
  if (!floorOf(mapId) || !game.renderer) return;
  for (const p of game.players.onMap(mapId)) {
    const held = p.held?.id ?? null;
    const r = carriedLight(game, held, p.isLocal ? gearOf(p) : [], p.isLocal ? pocketOf(p) : []);
    const lantern = r > CARRIED_BASE;
    game.renderer.light({ x: p.entity.x, y: p.entity.y - 10, radius: r, color: lantern ? [1, 0.82, 0.55] : [0.95, 0.86, 0.7], intensity: lantern ? 1 : 0.75, flicker: lantern ? 0.12 : 0.04 });
  }
}

/** (every client, per frame) Biome ambient + fog while the local player is below; clears it on the way out. */
export function updateMood(game: Game, dt: number): void {
  const L = local(game);
  let mapId = '';
  try { mapId = game.world.current?.id ?? ''; } catch { mapId = ''; }
  const floor = floorOf(mapId);
  if (!floor) {
    if (L.atmoSet) { atmosphere.override(null); L.atmoSet = false; }
    return;
  }
  const b = biomeOf(floor);
  let fog = gen(b, 'fog', 0);
  try { if (fog > 0 && game.player && hasEffect(game, game.player, 'mistsight')) fog *= 0.5; } catch { /* no player */ }
  // Readability floor (glue2): the biome ambients alone left most of a room black beyond the carried light. Lift each
  // channel toward a dim, still-tinted base so rooms read while the lantern pool stays the bright, warm centre.
  const raw = (b.ambient ?? [0.3, 0.3, 0.34]) as RGB;
  const amb = raw.map((c) => Math.min(1, AMBIENT_FLOOR + c * AMBIENT_SCALE)) as unknown as RGB;
  atmosphere.override({
    ambient: amb, tint: [1, 1, 1], saturation: 1, contrast: 1.04,
    indoor: fog <= 0, fogDensity: fog, fogColor: FOG[b.id] ?? [0.7, 0.7, 0.75], fogDrift: { x: 5, y: 1.5 },
    cloudShadow: 0, shadowAlpha: 0, shadowLength: 0.2, sunDir: { x: 0, y: 1 }, wind: 0, gust: 0, rain: 0, flash: 0,
    bloom: 0.55, vignette: 0.3, windowGlow: 0, waterSparkle: 0.15,
  });
  L.atmoSet = true;
  // biome music (the atmosphere director picks a generic cave track; the Stair has one per biome)
  L.musicT -= dt;
  if (L.musicT <= 0) {
    L.musicT = 1;
    try {
      const id = b.music;
      if (id && game.content.music.has(id) && game.audio && game.audio.currentMusic !== id) game.audio.music(id, { fade: 3 });
    } catch { /* audio optional */ }
  }
}

// ------------------------------------------------------------------ the way down (QD-10, fix-depths)

const SHAFT: [number, number, number][] = [[0, 30, 0.8], [-14, 24, 0.5], [-30, 18, 0.34], [-46, 12, 0.22]];   // dy, radius, intensity

const open = (game: Game, floor: number): boolean => !(floor + 1 >= sealedFrom && !game.flags.has(sealFlag));

/** (every client) The stairs down, once they exist, stand in a soft column of pale light that breathes slowly. */
export function drawStairsGlow(game: Game): void {
  let m;
  try { m = game.world.current; } catch { return; }
  const floor = floorOf(m?.id ?? '');
  if (!m || !floor || !game.renderer) return;
  const pulse = 0.85 + 0.15 * Math.sin(game.now * 2.2);
  for (const o of m.objectsOf('depths.stairs_down')) {
    if (!open(game, floor)) continue;
    const x = o.tx * TILE + TILE / 2, y = o.ty * TILE + TILE / 2;
    for (const [dy, r, k] of SHAFT) game.renderer.light({ x, y: y + dy, radius: r, color: [0.78, 0.86, 1], intensity: k * pulse, flicker: 0 });
  }
}

/**
 * (every client, per frame) A sparkle rises from the stairs now and then, and the first time the local player is near
 * the revealed stairs on a floor a small "The way down!" toast shows (once per floor per descent).
 */
export function updateStairs(game: Game, dt: number, descentSeed: number): void {
  const L = local(game);
  let m;
  try { m = game.world.current; } catch { return; }
  const floor = floorOf(m?.id ?? '');
  const me = game.player;
  if (!m || !floor || !me || me.mapId !== m.id) return;
  const stairs = m.objectsOf('depths.stairs_down')[0];
  if (!stairs || !open(game, floor)) return;
  const x = stairs.tx * TILE + TILE / 2, y = stairs.ty * TILE + TILE / 2;
  L.stairsFx = (L.stairsFx ?? 0) - dt;
  if (L.stairsFx <= 0) {
    L.stairsFx = 0.9 + Math.random() * 0.6;
    try { game.fx?.emit('sparkle', x + (Math.random() - 0.5) * 8, y - 4, { count: 2, mapId: m.id, local: true }); } catch { /* cosmetic */ }
  }
  const key = `${descentSeed}:${m.id}`;
  const seen = (L.stairsToasted ??= new Set());
  if (seen.has(key) || Math.hypot(me.entity.x - x, me.entity.y - y) > 11 * TILE) return;
  seen.add(key);
  try { game.ui.toast('The way down!', { kind: 'good' }); } catch { /* no ui */ }
}
