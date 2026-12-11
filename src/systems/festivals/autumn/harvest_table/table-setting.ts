/**
 * Harvest Table — "Setting the Table" (pure state machine). A gentle memory game: Maribel calls a few short orders
 * from the kitchen pass ("Stellan — the squash"), then the orders go quiet and you carry each dish to the right guest
 * along the long table. Rounds grow from 2 to 5 orders. Deterministic from the seed; no clock reads.
 */
import { prng, shuffled } from '../kit';

export interface TsGuest { npc: string; name: string }
export interface TsDish { id: string; name: string }
export interface TsOrder { guest: number; dish: number; served?: 'right' | 'wrong' }

export type TsPhase = 'listen' | 'serve' | 'between' | 'done';

export interface TableSetting {
  seed: number;
  guests: TsGuest[];
  dishes: TsDish[];
  round: number;
  rounds: number[];          // orders per round
  orders: TsOrder[];
  phase: TsPhase;
  /** Seconds in the current phase. */
  t: number;
  /** Index of the order being called during 'listen'. */
  calling: number;
  /** Dish index carried from the pass, or -1. */
  carrying: number;
  correct: number;
  total: number;
  /** Last feedback for the UI: guest index + right/wrong, fades out. */
  last: { guest: number; ok: boolean; t: number } | null;
}

export const CALL_SECONDS = 2.4;
export const BETWEEN_SECONDS = 1.6;
export const ROUND_SIZES = [2, 3, 4, 5];

export function createTableSetting(seed: number, guests: TsGuest[], dishes: TsDish[]): TableSetting {
  const st: TableSetting = {
    seed, guests, dishes, round: -1, rounds: ROUND_SIZES.slice(), orders: [], phase: 'between', t: BETWEEN_SECONDS,
    calling: 0, carrying: -1, correct: 0, total: ROUND_SIZES.reduce((a, b) => a + b, 0), last: null,
  };
  return st;
}

function startRound(st: TableSetting): void {
  st.round += 1;
  if (st.round >= st.rounds.length) { st.phase = 'done'; st.t = 0; return; }
  const rnd = prng(st.seed * 31 + st.round * 977 + 7);
  const n = Math.min(st.rounds[st.round]!, st.guests.length);
  const gs = shuffled(st.guests.map((_, i) => i), rnd).slice(0, n);
  const ds = shuffled(st.dishes.map((_, i) => i), rnd);
  st.orders = gs.map((g, i) => ({ guest: g, dish: ds[i % ds.length]! }));
  st.phase = 'listen'; st.t = 0; st.calling = 0; st.carrying = -1;
}

/** Advance time. Returns 'call' when a new order is spoken (for a voice blip), 'round' when serving starts. */
export function stepTableSetting(st: TableSetting, dt: number): 'call' | 'round' | 'done' | null {
  if (st.last) { st.last.t += dt; if (st.last.t > 1.4) st.last = null; }
  if (st.phase === 'done') return null;
  st.t += dt;
  if (st.phase === 'between' && st.t >= BETWEEN_SECONDS) {
    startRound(st);
    return (st.phase as TsPhase) === 'done' ? 'done' : 'call';
  }
  if (st.phase === 'listen' && st.t >= CALL_SECONDS) {
    st.t = 0; st.calling += 1;
    if (st.calling >= st.orders.length) { st.phase = 'serve'; return 'round'; }
    return 'call';
  }
  return null;
}

/** Skip the rest of the calling (the player says "got it"). */
export function readyToServe(st: TableSetting): void {
  if (st.phase === 'listen' && st.calling >= st.orders.length - 1) { st.phase = 'serve'; st.t = 0; }
}

/** Pick a dish up from the pass. Returns false when not serving. */
export function pickDish(st: TableSetting, dish: number): boolean {
  if (st.phase !== 'serve' || dish < 0 || dish >= st.dishes.length) return false;
  st.carrying = dish;
  return true;
}

/**
 * Set the carried dish down at a guest's place. A guest with an unserved order takes it (right or wrong); a guest with
 * no order politely declines (no change). Returns 'right' | 'wrong' | 'none'.
 */
export function serveGuest(st: TableSetting, guest: number): 'right' | 'wrong' | 'none' {
  if (st.phase !== 'serve' || st.carrying < 0) return 'none';
  const order = st.orders.find((o) => o.guest === guest && !o.served);
  if (!order) { st.last = { guest, ok: false, t: 0 }; return 'none'; }
  const ok = order.dish === st.carrying;
  order.served = ok ? 'right' : 'wrong';
  if (ok) st.correct += 1;
  st.carrying = -1;
  st.last = { guest, ok, t: 0 };
  if (st.orders.every((o) => o.served)) { st.phase = 'between'; st.t = 0; }
  return ok ? 'right' : 'wrong';
}

/** The words Maribel calls for an order. */
export function orderLine(st: TableSetting, o: TsOrder): string {
  const g = st.guests[o.guest]!; const d = st.dishes[o.dish]!;
  const forms = ['{g} — the {d}.', '{d} for {g}!', '{g} wants the {d}.', 'And {g}: {d}, please.'];
  return forms[(o.guest + o.dish + st.round) % forms.length]!.replace('{g}', g.name).replace('{d}', d.name);
}

export function tableSettingOk(st: TableSetting): boolean {
  return st.phase === 'done';
}

/** Move straight to serving the next round (the authority does not wait for the cosmetic calling). */
export function skipToServe(st: TableSetting): void {
  if (st.phase === 'between') startRound(st);
  if (st.phase === 'listen') { st.phase = 'serve'; st.t = 0; st.calling = st.orders.length; }
}

/** Rebuild the state from the seed and the list of serves ({dish, guest}); the authority scores runs with this. */
export function replayTableSetting(seed: number, guests: TsGuest[], dishes: TsDish[], serves: readonly { dish: number; guest: number }[]): TableSetting {
  const st = createTableSetting(seed, guests, dishes);
  for (const s of serves) {
    skipToServe(st);
    if (st.phase !== 'serve') break;
    if (pickDish(st, s.dish)) serveGuest(st, s.guest);
  }
  skipToServe(st);
  return st;
}
