/** Pure friendship maths (points, bonds, caps, gift limits, decay). Mutates the given draft records. */
import type { Quality } from '@/core/types';
import {
  BIRTHDAY_MULT, DECAY_AFTER_DAYS, DECAY_PER_DAY, FRIEND_BONDS, GIFT_POINTS, GIFTS_PER_WEEK, MAX_BONDS, PTS_PER_BOND,
  ROMANCE_CAP_BONDS, type Friend, type Status, type Taste,
} from './types';

export const bondsOf = (pts: number): number => Math.max(0, Math.min(MAX_BONDS, Math.floor(pts / PTS_PER_BOND)));

/** Max points for this relationship: romanceable villagers cap at 8 bonds until courting. */
export function capOf(f: Pick<Friend, 'status'>, romanceable: boolean): number {
  if (romanceable && !f.status) return ROMANCE_CAP_BONDS * PTS_PER_BOND;
  return MAX_BONDS * PTS_PER_BOND;
}

/** Add points (clamped 0..cap). Returns the bond count before and after. */
export function addPoints(f: Friend, delta: number, romanceable: boolean): { before: number; after: number } {
  const before = bondsOf(f.pts);
  f.pts = Math.max(0, Math.min(capOf(f, romanceable), Math.round(f.pts + delta)));
  return { before, after: bondsOf(f.pts) };
}

export function statusOf(f: Friend | undefined): Status {
  if (!f || !f.met) return 'stranger';
  if (f.status) return f.status;
  return bondsOf(f.pts) >= FRIEND_BONDS ? 'friend' : 'acquainted';
}

export const weekOf = (dayIndex: number): number => Math.floor(dayIndex / 7);

/** Can this player give this villager a gift today? Birthdays ignore the weekly limit (never the daily one). */
export function giftAllowed(f: Friend, dayIndex: number, birthday: boolean): { ok: true } | { ok: false; reason: 'today' | 'week' } {
  if (f.giftDay === dayIndex) return { ok: false, reason: 'today' };
  if (!birthday && f.giftWeek === weekOf(dayIndex) && f.giftsInWeek >= GIFTS_PER_WEEK) return { ok: false, reason: 'week' };
  return { ok: true };
}

/** Record a gift on the record (limits) - call after giftAllowed. */
export function recordGift(f: Friend, dayIndex: number, birthday: boolean): void {
  const w = weekOf(dayIndex);
  if (f.giftWeek !== w) { f.giftWeek = w; f.giftsInWeek = 0; }
  if (!birthday) f.giftsInWeek++;
  f.giftDay = dayIndex;
  f.lastDay = dayIndex;
}

/** Points for a gift: taste base, quality bonus on positive tastes, ×8 on birthdays (negatives only ×2: gentle). */
export function giftPoints(taste: Taste, quality: Quality | undefined, birthday: boolean): number {
  let p = GIFT_POINTS[taste];
  if (p > 0) p *= [1, 1.1, 1.25, 1.5][quality ?? 0] ?? 1;
  if (birthday) p *= p > 0 ? BIRTHDAY_MULT : 2;
  return Math.round(p);
}

/** Overnight fade: only after a week without contact, a little each day. Returns points lost. */
export function decay(f: Friend, dayIndex: number): number {
  if (!f.met || f.lastDay < 0 || f.status === 'partner') return 0;
  if (dayIndex - f.lastDay <= DECAY_AFTER_DAYS) return 0;
  const lost = Math.min(f.pts, DECAY_PER_DAY);
  f.pts -= lost;
  return lost;
}

/** Milestones newly reached (not yet announced) at the current bond count; marks them. */
export function newMilestones(f: Friend, bonds: number, all: readonly number[]): number[] {
  const out: number[] = [];
  for (const m of all) if (bonds >= m && !f.miles.includes(m)) { f.miles.push(m); out.push(m); }
  return out;
}
