/** Built-in debug commands and application of the debug URL params (ARCHITECTURE §7). */
import type { Game } from '@/core/game';
import { DAY_END_MIN, SEASONS, type Season, type Weather } from '@/core/types';
import { normalizeMinutes } from './clock';
import type { Kernel } from './kernel';

const WEATHERS: readonly Weather[] = ['clear', 'cloudy', 'mist', 'rain', 'storm', 'snow', 'wind'];

/** '1830' | '18:30' | '630' | '6:30' -> minutes since midnight (values past 2400 allowed up to 2600). */
export function parseTime(s: string): number | null {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const h = Number(m[1]); const mm = Number(m[2]);
  if (h > 26 || mm > 59) return null;
  return h * 60 + mm;
}

const season = (s: string | undefined): Season | null => (s && (SEASONS as readonly string[]).includes(s) ? s as Season : null);
const weather = (s: string | undefined): Weather | null => (s && (WEATHERS as readonly string[]).includes(s) ? s as Weather : null);

export function registerBuiltinCommands(k: Kernel): void {
  const { debug, clock, wallet, flags, save, game } = k;
  const g = () => game as Partial<Game>;
  debug.command('time', 'time <hhmm> - set the time of day (e.g. time 1830; 0000-0559 = after midnight; 0200/2600 collapses)', ([t]) => {
    const raw = t ? parseTime(t) : null;
    if (raw === null) return `time is ${clock.format()} (${clock.minutes})`;
    const m = normalizeMinutes(raw);
    if (m >= DAY_END_MIN) {
      // honour the night: reaching 02:00 is the collapse + end of day, exactly as if time had run there
      if (!clock.endingDay) { clock.set({ minutes: DAY_END_MIN - 10 }); clock.advance(10); }
      return 'time 2:00 am - collapse, ending the day';
    }
    clock.set({ minutes: m });
    return `time ${clock.format()}`;
  });
  debug.command('day', 'day <1..28> - set the day of the season', ([d]) => { clock.set({ day: Number(d) || 1 }); return clock.date; });
  debug.command('season', `season <${SEASONS.join('|')}>`, ([s]) => {
    const v = season(s); if (!v) return `unknown season "${s}"`;
    clock.set({ season: v }); return clock.date;
  });
  debug.command('year', 'year <n>', ([y]) => { clock.set({ year: Number(y) || 1 }); return clock.date; });
  debug.command('weather', `weather <${WEATHERS.join('|')}> [tomorrow]`, ([w, t]) => {
    const v = weather(w); if (!v) return `unknown weather "${w}"`;
    clock.setWeather(v, weather(t) ?? undefined); return `weather ${clock.weather}, tomorrow ${clock.tomorrow}`;
  });
  debug.command('speed', 'speed <x> - time-flow multiplier (0 freezes)', ([x]) => { clock.speed = Math.max(0, Number(x) || 0); return `speed ${clock.speed}`; });
  debug.command('freeze', 'freeze [0|1] - stop/resume the clock', ([v]) => { clock.speed = v === '0' ? 1 : 0; return clock.speed === 0 ? 'clock frozen' : 'clock running'; });
  debug.command('endday', 'endday - end the day now (sleep)', () => { void clock.endDay(); return 'ending day'; });
  debug.command('give', 'give <itemId> [qty] [quality 0-3] - give items to the local player', ([id, q, ql]) => {
    const p = g().player;
    if (!p) return 'no player service yet (give needs src/engine/players)';
    if (!id) return 'usage: give <itemId> [qty] [quality]';
    const known = game.content.items.has(id);
    const left = p.give(id, Math.max(1, Number(q) || 1), { quality: (Math.min(3, Math.max(0, Number(ql) || 0)) as 0 | 1 | 2 | 3), source: 'debug' });
    return `gave ${id}${known ? '' : ' (unknown item id!)'}${left ? ` - ${left} did not fit` : ''}`;
  });
  debug.command('money', 'money <n|+n|-n> - set or change the shared purse', ([v]) => {
    if (!v) return wallet.money;
    const n = Number(v);
    if (!Number.isFinite(n)) return `bad amount "${v}"`;
    if (v.startsWith('+') || v.startsWith('-')) wallet.add(n, 'debug'); else wallet.set(n, 'debug');
    return wallet.money;
  });
  debug.command('flag', 'flag <name> [0|1] - set/clear a shared flag; no args lists them', ([f, v]) => {
    if (!f) return flags.all();
    flags.set(f, !(v === '0' || v === 'off' || v === 'false'));
    return `${f} = ${flags.has(f)}`;
  });
  debug.command('warp', 'warp <map> [spot | tx ty] - travel the local player', ([map, a, b]) => {
    const w = g().world;
    if (!w) return 'no world service yet';
    if (!map) return `on ${w.current?.id}`;
    const to = b !== undefined ? { tx: Number(a), ty: Number(b) } : a ? { spot: a } : {};
    void w.travel(map, to, { transition: 'none' }).catch((e) => debug.log('debug', `warp failed: ${(e as Error).message}`));
    return `warping to ${map}`;
  });
  debug.command('save', 'save [slot] - save now', ([slot]) => {
    void save.save(slot).then(() => debug.log('debug', `saved ${save.currentSlot}`), (e) => debug.log('debug', `save failed: ${(e as Error).message}`));
    return 'saving';
  });
  debug.command('errors', 'errors - list module/runtime errors', () => k.errors.list.map((e) => `${e.kind} ${e.path}: ${e.message}${e.count > 1 ? ` (x${e.count})` : ''}`));
  debug.command('systems', 'systems - list loaded systems', () => k.systems.ids());
  debug.command('timescale', 'timescale <x> - world animation/update speed (0 pauses solo simulation)', ([x]) => {
    if (x !== undefined) k.timeScale = Math.max(0, Number(x) || 0);
    return `timeScale ${k.timeScale}`;
  });
  debug.command('hitstop', 'hitstop <ms> - freeze-frame test', ([ms]) => { k.hitstop(Number(ms) || 80); return 'hitstop'; });
  debug.command('hooks', 'hooks [reenable] - list frame hooks disabled after repeated failures', ([a]) => {
    if (a === 'reenable') { k.loop.reenable(); return 'all hooks re-enabled'; }
    return k.loop.disabled();
  });
  debug.command('session', 'session [quit|save-quit] - session state, or quit to the title', ([a]) => {
    if (a === 'quit' || a === 'save-quit') { void k.session.quitToTitle({ save: a === 'save-quit', reason: 'debug' }); return 'quitting to title'; }
    return { state: k.session.state, kind: k.session.kind, slot: k.session.slot, mode: k.net.mode, playtime: Math.round(k.save.playtime) };
  });
  debug.command('log', 'log <channel,channel|*|off> - choose debug log channels', ([c]) => { debug.setChannels(!c || c === 'off' ? [] : c.split(',')); return c ?? 'off'; });
}

/** Apply the debug params after 'game:ready'. Services that do not exist are skipped with a log line. */
export async function applyDebugParams(k: Kernel): Promise<void> {
  const p = k.debug.params;
  const g = k.game as Partial<Game>;
  const note = (msg: string) => k.debug.log('debug', msg);
  const step = async (name: string, fn: () => unknown) => {
    try { await fn(); } catch (e) { k.errors.report(`debug-param:${name}`, e); }
  };

  if (p.map || p.spot || p.tx !== undefined) await step('map', async () => {
    if (!g.world) { note('map/spot/tx params ignored: no world service (src/engine/world / worldview handle travel)'); return; }
    const map = p.map ?? g.world.current?.id;
    if (!map) return;
    const to = p.tx !== undefined ? { tx: Number(p.tx), ty: Number(p.ty ?? 0) } : p.spot ? { spot: p.spot } : {};
    await withTimeout(g.world.travel(map, to, { transition: 'none' }), 8000, 'world.travel');
  });

  await step('clock', () => {
    const minutes = p.time ? parseTime(p.time) : null;
    const s = season(p.season);
    if (minutes !== null || p.day || s || p.year) {
      k.clock.set({
        ...(minutes !== null ? { minutes } : {}), ...(p.day ? { day: Number(p.day) } : {}),
        ...(s ? { season: s } : {}), ...(p.year ? { year: Number(p.year) } : {}),
      });
    }
    const w = weather(p.weather);
    if (w) k.clock.setWeather(w);
    if (p.freeze === '1' || p.freeze === 'true') k.clock.speed = 0;
  });
  if (p.money !== undefined) await step('money', () => k.wallet.set(Number(p.money) || 0, 'debug'));
  if (p.flags) await step('flags', () => { for (const f of p.flags.split(',')) if (f.trim()) k.flags.set(f.trim(), true); });
  if (p.give) await step('give', () => {
    if (!g.player) { note('give param ignored: no player service (src/engine/players)'); return; }
    for (const part of p.give.split(',')) {
      const [id, q] = part.split(':');
      if (id?.trim()) g.player.give(id.trim(), Math.max(1, Number(q) || 1), { source: 'debug', silent: true });
    }
  });
  if (p.hud === '0') await step('hud', () => { if (g.ui) g.ui.hud.visible = false; else note('hud param ignored: no ui service'); });
  if (p.cmd) await step('cmd', () => { k.debug.run(p.cmd); });
}

function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${what} timed out after ${ms}ms`)), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}
