/**
 * Pure formatting + validation for the title screens: poetic dates, chimes, playtime, "saved 5 minutes ago",
 * save-slot cards (with damaged-slot detection), room codes, names. Unit-tested in format.test.ts.
 */
import type { SaveMeta } from '@/core/services';
import type { GameDate, Season } from '@/core/types';

export const SEASON_NAMES: Readonly<Record<Season, string>> = { spring: 'Mistbloom', summer: 'Highsun', autumn: 'Lanternfall', winter: 'Stillsnow' };
const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

/** "Mistbloom 3, Year 1" */
export function formatDate(d: GameDate | undefined | null): string {
  if (!d || !SEASONS.includes(d.season)) return 'An unknown day';
  const day = Math.max(1, Math.min(28, Math.round(d.day) || 1));
  const year = Math.max(1, Math.round(d.year) || 1);
  return `${SEASON_NAMES[d.season]} ${day}, Year ${year}`;
}

/** "1,234" */
export function formatNumber(n: number): string {
  const v = Math.round(Number.isFinite(n) ? n : 0);
  const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return v < 0 ? `-${s}` : s;
}

export const formatChimes = (n: number): string => `${formatNumber(n)} chime${Math.round(n) === 1 ? '' : 's'}`;

/** Playtime seconds -> "2h 05m", "12m", "under a minute". */
export function formatPlaytime(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  if (s < 60) return 'under a minute';
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m.toString().padStart(2, '0')}m` : `${m}m`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Wall-clock "saved" time relative to now: "just now", "5 minutes ago", "yesterday", "3 days ago", "4 Mar 2026". */
export function formatSavedAt(savedAt: number, now: number): string {
  if (!Number.isFinite(savedAt) || savedAt <= 0) return 'never';
  const dt = Math.max(0, now - savedAt) / 1000;
  if (dt < 45) return 'just now';
  if (dt < 3600) { const m = Math.max(1, Math.round(dt / 60)); return `${m} minute${m === 1 ? '' : 's'} ago`; }
  if (dt < 86400) { const h = Math.round(dt / 3600); return `${h} hour${h === 1 ? '' : 's'} ago`; }
  if (dt < 172800) return 'yesterday';
  if (dt < 86400 * 14) return `${Math.floor(dt / 86400)} days ago`;
  const d = new Date(savedAt);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export interface SlotCard {
  slot: string;
  damaged: boolean;
  /** Player name and farm name (already trimmed / defaulted). */
  name: string;
  farm: string;
  date: string;
  chimes: string;
  playtime: string;
  saved: string;
  /** Why the slot is damaged (only when damaged). */
  problem?: string;
}

/** Turn whatever was stored as slot metadata into a card. Never throws: broken metadata becomes a damaged card. */
export function slotCard(meta: unknown, now: number): SlotCard {
  const m = (meta && typeof meta === 'object' ? meta : {}) as Partial<SaveMeta>;
  const slot = typeof m.slot === 'string' && m.slot ? m.slot : '?';
  const problems: string[] = [];
  if (slot === '?') problems.push('no slot id');
  if (!m.date || !SEASONS.includes(m.date.season)) problems.push('no date');
  if (typeof m.savedAt !== 'number') problems.push('no save time');
  const name = cleanName(typeof m.name === 'string' ? m.name : '', 'Farmer');
  const farm = cleanName(typeof m.farm === 'string' ? m.farm : '', 'Unnamed Farm');
  return {
    slot, damaged: problems.length > 0, name, farm,
    date: formatDate(m.date), chimes: formatChimes(typeof m.money === 'number' ? m.money : 0),
    playtime: formatPlaytime(typeof m.playtime === 'number' ? m.playtime : 0), saved: formatSavedAt(m.savedAt ?? 0, now),
    ...(problems.length ? { problem: problems.join(', ') } : {}),
  };
}

/** Farm name as shown: "Ninth Step" -> "Ninth Step Farm" (unless it already ends with a place word). */
export function farmTitle(farm: string): string {
  const f = farm.trim();
  if (!f) return 'Ninth Step Farm';
  return /\b(farm|terrace|terraces|rest|garden|gardens|hollow|croft|field|fields|homestead|orchard)$/i.test(f) ? f : `${f} Farm`;
}

// ------------------------------------------------------------------------------------------------ names

export const NAME_MAX = 16;
export const FARM_MAX = 20;

/** Trim, collapse spaces, strip control/markup characters, cap length; fallback when empty. */
export function cleanName(s: string, fallback: string, max = NAME_MAX): string {
  const v = (s ?? '').replace(/[{}<>\\\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max).trim();
  return v || fallback;
}

/** Farm name ideas (original): shuffled by the creator's "suggest" button. */
export const FARM_SUGGESTIONS: readonly string[] = [
  'Ninth Step', 'Lark’s Rest', 'Kettle Hollow', 'Mistbloom Terrace', 'Lantern Rise', 'Cloudfoot', 'Teabrook', 'Mossgate',
  'Low Lantern', 'Ninefold Croft', 'Toadstone', 'Willowlight', 'Second Kettle', 'Emberleaf', 'Stillwater Steps', 'Quiet Loam',
];

// ------------------------------------------------------------------------------------------------ room codes

/** Letters a room code may use (no I or O: they read as 1 and 0). Mirrors src/net relay-protocol. */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const CODE_LENGTH = 4;

/** Keep only code letters, upper-cased, max 4 ("ab-c d" -> "ABCD"). Maps look-alikes O->Q? No: drops them. */
export function sanitizeCode(input: string): string {
  let out = '';
  for (const ch of (input ?? '').toUpperCase()) if (CODE_ALPHABET.includes(ch) && out.length < CODE_LENGTH) out += ch;
  return out;
}

export type CodeCheck = { ok: true; code: string } | { ok: false; reason: string };

/** Validate a typed code with a player-facing reason. */
export function checkCode(input: string): CodeCheck {
  const raw = (input ?? '').toUpperCase().replace(/[\s-]/g, '');
  if (!raw) return { ok: false, reason: 'Type the 4-letter room code your host sees.' };
  if (/[IO]/.test(raw)) return { ok: false, reason: 'Room codes never use I or O.' };
  if (/[^A-Z]/.test(raw)) return { ok: false, reason: 'Room codes are letters only.' };
  if (raw.length < CODE_LENGTH) return { ok: false, reason: `${CODE_LENGTH - raw.length} more letter${raw.length === CODE_LENGTH - 1 ? '' : 's'}.` };
  if (raw.length > CODE_LENGTH) return { ok: false, reason: 'Room codes are exactly 4 letters.' };
  return { ok: true, code: raw };
}

/** Invite link for a room: same page, `?net=join&room=CODE`. */
export function inviteLink(origin: string, path: string, code: string): string {
  return `${origin}${path || '/'}?net=join&room=${code}`;
}

/**
 * True in a build that was given a hosted co-op relay (`VITE_RELAY_URL`, docs/HOSTING.md §3): players are on a public
 * page, not on the host's own game server, so hints about Wi-Fi and server addresses would mislead them.
 */
export const HOSTED_RELAY = !!import.meta.env?.VITE_RELAY_URL;

/** Turn a network error into a sentence a player can act on. */
export function readableNetError(e: unknown): string {
  const m = String((e as Error)?.message ?? e ?? '').trim();
  if (!m) return 'Something went wrong. Try again?';
  if (/no_room|not found|no such room|unknown room/i.test(m)) return 'No game with that code. Check the letters with your host.';
  if (/full/i.test(m)) return 'That farm is full (4 players).';
  if (/version/i.test(m)) return 'Your game and the host’s game are different versions. Reload both.';
  if (/timeout|timed out/i.test(m)) return HOSTED_RELAY ? 'The host did not answer in time. Is their game still open?' : 'The host did not answer in time. Are you on the same network?';
  if (/websocket|connect|network|refused|ECONN|failed to fetch/i.test(m)) {
    return HOSTED_RELAY ? 'Could not reach the co-op server. It may be busy, or at its limit for today. Try again in a minute.'
      : 'Could not reach the co-op relay. Is the host’s game server running?';
  }
  return m.replace(/^\[\w+\]\s*/, '');
}

// ------------------------------------------------------------------------------------------------ pronouns

export type Pronoun = 'they' | 'she' | 'he';
export const PRONOUNS: readonly Pronoun[] = ['they', 'she', 'he'];
export interface PronounSet { subj: string; obj: string; poss: string; possPro: string; refl: string; label: string }
export const PRONOUN_SETS: Readonly<Record<Pronoun, PronounSet>> = {
  they: { subj: 'they', obj: 'them', poss: 'their', possPro: 'theirs', refl: 'themself', label: 'they / them' },
  she: { subj: 'she', obj: 'her', poss: 'her', possPro: 'hers', refl: 'herself', label: 'she / her' },
  he: { subj: 'he', obj: 'him', poss: 'his', possPro: 'his', refl: 'himself', label: 'he / him' },
};
export const asPronoun = (v: unknown): Pronoun => (v === 'she' || v === 'he' ? v : 'they');
