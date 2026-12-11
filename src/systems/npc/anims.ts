/** `doing` activity -> character animation (ARCHITECTURE §9 names), with fallback to idle. */
import type { Game } from '@/core/game';
import type { Entity } from '@/core/world';

const SLEEP = new Set(['sleep']);
const USE = new Set(['hammer', 'chop', 'saw', 'shovel', 'sweep', 'dig_bait', 'plant', 'mend', 'carve', 'forage', 'pick_tea', 'grind', 'tidy', 'wash', 'cook', 'bake', 'tend']);
const WATER = new Set(['water', 'feed_ducks', 'feed', 'feed_birds', 'leave_food']);
const HOLD = new Set(['fish', 'light_lanterns', 'fill_oil', 'hang_chimes', 'catch_bugs', 'catch_frogs']);
const CHEER = new Set(['cheer', 'perform', 'sing', 'play', 'splash', 'throw_snow', 'brag', 'tell_tales', 'hold_court', 'rehearse']);
const CAST = new Set(['cast']);

/** Whether this activity is done sitting. `seat` = the stop tile is a solid seat/bed object. */
export type SeatKind = 'seat' | 'bed' | 'other' | null;

export function isSitting(doing: string | undefined, seat: SeatKind): boolean {
  if (seat === 'seat') return doing !== 'sleep';
  if (seat === 'bed') return !!doing && !SLEEP.has(doing) && doing !== 'nap';
  return doing === 'sit';
}

/** Base animation name for a villager standing at a stop. */
export function actOf(doing: string | undefined, atStop: boolean, seat: SeatKind): string {
  if (!atStop) return 'idle';
  if (doing && (SLEEP.has(doing) || (doing === 'nap' && seat !== 'seat'))) return 'sleep';
  if (isSitting(doing, seat)) return 'sit';
  if (!doing) return 'idle';
  if (USE.has(doing)) return 'use';
  if (WATER.has(doing)) return 'water';
  if (HOLD.has(doing)) return 'hold';
  if (CHEER.has(doing)) return 'cheer';
  if (CAST.has(doing)) return 'cast';
  return 'idle';
}

/** Does the sheet have this animation (directional or not)? */
export function hasAnim(game: Game, sheet: string, base: string, facing: string): boolean {
  try {
    const s = game.sprites;
    if (!s) return base === 'idle' || base === 'walk';
    return !!(s.anim(sheet, `${base}.${facing}`) ?? s.anim(sheet, base));
  } catch { return false; }
}

/** (all clients) Per-frame animation of an `npc` entity from its replicated data. */
export function animateNpc(e: Entity, dt: number, game: Game): void {
  let base = e.data.mv === true ? 'walk' : String(e.data.act ?? 'idle');
  if (base !== 'idle' && base !== 'walk' && !hasAnim(game, e.sprite, base, e.facing)) base = 'idle';
  if (e.anim !== base) { e.anim = base; e.animTime = 0; }
  e.animTime += dt;
  e.local.z = typeof e.data.z === 'number' ? e.data.z : 0;
  // One-shot tool anims loop as a work rhythm.
  if ((base === 'use' || base === 'cast') && e.animTime > 1.2) e.animTime = 0;
}
