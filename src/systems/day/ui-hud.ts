/**
 * Local (per-client) day presentation on the HUD layer: the morning banner, the season-change card, the "someone
 * carried you home" note, birthday/festival reminders, the autosave lantern, late-night nudges + vignette, the co-op
 * "waiting for…" bed panel, the pass-time fade and the collapse blackout. Also replaces the bed prompt.
 * Nothing here mutates game state: it reads stores and calls actions (`player.sleep`).
 */
import type { Game } from '@/core/game';
import type { UiFrame } from '@/core/ui';
import { DAYS_PER_WEEK, type GameDate, type PlayerId, type Weather } from '@/core/types';
import type { DayCore } from './core';
import { FORECAST_LINE, SEASON_LINE, SEASON_NAME, WEATHER_WORD, WEEKDAY_NAME, placePhrase, rescuerFor } from './ledger';
import { fmt } from './value';

interface Banner { at: number; date: GameDate; weather: Weather }
interface Card { at: number; season: GameDate['season']; year: number; closed: boolean }
interface Note { at: number; text: string; sub: string; closed: boolean }
interface Pass { at: number; text: string }

const BANNER_TIME = 4.6, CARD_TIME = 6, NOTE_TIME = 9, PASS_TIME = 2.4;
const clamp01 = (k: number) => Math.min(1, Math.max(0, k));
const easeOut = (k: number) => 1 - Math.pow(1 - clamp01(k), 3);

type PlayersLike = { hooks?: { onBed?: (uid: number, map: string) => void; onCollapse?: ((reason: string) => void) & { __day?: boolean } }; avatarStore?: { of(id: PlayerId): { value: { asleep?: boolean } } } };

export class DayHud {
  private banner: Banner | null = null;
  private card: Card | null = null;
  private note: Note | null = null;
  private pass: Pass | null = null;
  private saving: { at: number; done: number } | null = null;
  private collapseAt = -1;
  private nudged = { day: -1, yawn: false, midnight: false };
  /** Other players seen asleep last frame (co-op "X is ready for bed" toasts, QA-COOP-14). */
  private sleepers = new Set<PlayerId>();

  /** (local) The morning banner or the season card is on screen (or about to be): other banners should wait. */
  presenting(): boolean {
    const now = this.game.now;
    return (!!this.banner && now < this.banner.at + BANNER_TIME) || (!!this.card && now < this.card.at + CARD_TIME);
  }

  constructor(private readonly game: Game, private readonly core: DayCore) {
    core.passListeners.push((p) => { this.pass = { at: game.now, text: p.text }; this.sfx('ui.page', 0.5); });
    game.events.on('day:start', (e) => this.onMorning(e.date, e.weather, e.dayIndex));
    game.events.on('game:ready', () => {
      if (Object.keys(game.debug?.params ?? {}).length === 0) this.banner = { at: game.now + 0.8, date: game.clock.date, weather: game.clock.weather };
    });
    game.events.on('save:written', (e) => { if (e.auto && this.saving) this.saving.done = game.now; });
    game.events.on('time:tick', (e) => this.onTick(e.minutes));
  }

  private sfx(id: string, volume = 0.6): void { try { this.game.audio?.sfx(id, { volume, local: true }); } catch { /* optional */ } }
  private get ui() { return (this.game as Partial<Game>).ui; }
  private asleep(pid: PlayerId): boolean {
    const svc = this.game.players as unknown as PlayersLike;
    try { const a = svc.avatarStore?.of(pid).value.asleep; if (a !== undefined) return !!a; } catch { /* not visible */ }
    return !!this.game.players?.get(pid)?.asleep;
  }

  // ------------------------------------------------------------------ hooks into the players provider (local)
  installPlayerHooks(): void {
    const svc = this.game.players as unknown as PlayersLike;
    if (!svc?.hooks) return;
    svc.hooks.onBed = (uid) => this.askBed(uid);
    const prev = svc.hooks.onCollapse;
    if (prev?.__day) return;
    const wrapped = Object.assign((reason: string) => { try { prev?.(reason); } finally { this.onCollapse(); } }, { __day: true });
    svc.hooks.onCollapse = wrapped;
  }

  private askBed(uid: number): void {
    const ui = this.ui;
    const go = () => { this.game.net.call('player.sleep', { bed: uid }).catch((e: Error) => ui?.toast(e?.message || 'You cannot sleep here.', { kind: 'bad' })); };
    if (!ui) { go(); return; }
    const w = this.game.clock.tomorrow;
    const players = this.game.players?.all() ?? [];
    const inBed = players.filter((p) => p.id !== this.game.net.localId && this.asleep(p.id));
    let text = `Turn in for the night?\n{i:ui.icon.weather.${w}} {c:ink.1}Tomorrow: ${FORECAST_LINE[w]}{/c}`;
    if (players.length > 1) text += `\n{c:ink.1}${inBed.length ? `${inBed.map((p) => p.name).join(', ')} ${inBed.length > 1 ? 'are' : 'is'} already asleep.` : 'Nobody else is in bed yet.'}{/c}`;
    ui.ask(text, ['Sleep', 'Not yet']).then((i) => { if (i === 0) go(); }, () => {});
  }

  private onCollapse(): void {
    this.collapseAt = this.game.now;
    this.sfx('day.thud', 0.8);
    try { if (!this.game.settings?.get('reduceMotion', false)) this.game.fx?.shake(2, 0.25); } catch { /* optional */ }
  }

  // ------------------------------------------------------------------ morning
  private onMorning(date: GameDate, weather: Weather, dayIndex: number): void {
    const now = this.game.now;
    this.collapseAt = -1;
    let t = now + 0.7;
    if (date.day === 1) { this.card = { at: t, season: date.season, year: date.year, closed: false }; t += CARD_TIME; }
    this.banner = { at: t, date: { ...date }, weather };
    this.sfx('day.morning', 0.5);
    // guests do not run the clock's fade: give them a soft wake-up too
    if (!this.game.net.isAuthority) {
      try { void this.game.fx?.fade('black', 0).then(() => this.game.fx?.fade('clear', 1.2)); } catch { /* optional */ }
    }
    if (this.game.net.isAuthority && this.game.save?.currentSlot) this.saving = { at: now, done: 0 };
    // reminders (toasts queue after the banner)
    const ui = this.ui;
    const later = (ms: number, fn: () => void) => setTimeout(() => { try { fn(); } catch { /* ui gone */ } }, ms);
    const delay = Math.max(0, (t - now) * 1000) + 1200;
    const fests = this.game.content?.festivals?.all() ?? [];
    const nextDay = date.day + 1;
    for (const fe of fests) {
      if (fe.season !== date.season) continue;
      const hours = `${this.game.clock.format(fe.hours[0])} – ${this.game.clock.format(fe.hours[1])}`;
      if (fe.day === date.day) later(delay, () => ui?.toast(`Today: ${fe.name}, ${hours}.`, { icon: 'ui.icon.star', kind: 'good', ms: 6000 }));
      else if (fe.day === nextDay) later(delay + 400, () => ui?.toast(`Tomorrow: ${fe.name}.`, { icon: 'ui.icon.star', ms: 5000 }));
    }
    for (const npc of this.game.content?.npcs?.all() ?? []) {
      if (npc.birthday?.season === date.season && npc.birthday.day === date.day) later(delay + 800, () => ui?.toast(`It's ${npc.name}'s birthday today.`, { icon: 'ui.icon.gift', kind: 'good', ms: 6000 }));
    }
    // collapse note
    const rec = this.core.night.value.collapses[this.game.net.localId];
    if (rec && rec.dayIndex === dayIndex - 1) {
      const who = rescuerFor(rec.map);
      const name = this.game.content?.npcs?.find(who)?.name ?? who.charAt(0).toUpperCase() + who.slice(1);
      const how = rec.reason === 'late' ? 'You stayed out far too late.' : 'You pushed yourself past exhaustion.';
      this.note = {
        at: t + BANNER_TIME - 0.3, closed: false,
        text: `${how} ${name} found you ${placePhrase(rec.map)} and carried you home.`,
        sub: `${rec.lost > 0 ? `-${fmt(rec.lost)} chimes. ` : ''}You wake up stiff: half energy today.`,
      };
    }
  }

  private onTick(m: number): void {
    const di = this.game.clock.dayIndex;
    if (this.nudged.day !== di) this.nudged = { day: di, yawn: false, midnight: false };
    const me = this.game.player;
    if (!me || me.asleep || m >= 26 * 60) return;
    if (m >= 22 * 60 && m < 24 * 60 && !this.nudged.yawn) {
      this.nudged.yawn = true;
      this.ui?.toast('You yawn. It is getting late.', { icon: 'ui.icon.moon', ms: 4000 });
      this.sfx('day.late', 0.5);
      try { const e = me.entity; this.game.fx?.emit('zzz', e.x, e.y - 24, { count: 2, local: true }); } catch { /* optional */ }
    }
    if (m >= 24 * 60 && !this.nudged.midnight) {
      this.nudged.midnight = true;
      this.ui?.toast('Midnight. Get to bed before 2 am or you will collapse.', { icon: 'ui.icon.clock', kind: 'bad', ms: 6000 });
      this.sfx('day.late', 0.6);
    }
  }

  // ------------------------------------------------------------------ drawing
  /** HUD element drawn under screens (banner, notes, spinner, waiting panel, nudges). */
  draw(f: UiFrame): void {
    const now = this.game.now;
    this.watchSleepers();
    this.drawVignette(f, now);
    this.drawWaiting(f);
    this.drawOthersAsleep(f);
    this.drawCard(f, now);
    this.drawBanner(f, now);
    this.drawNote(f, now);
    this.drawSaving(f, now);
  }

  /** Overlays that must sit above everything else on the HUD (pass-time fade, collapse blackout). */
  drawOverlay(f: UiFrame): void {
    const now = this.game.now;
    if (this.collapseAt >= 0) {
      const k = clamp01((now - this.collapseAt) / 0.6);
      if (this.core.night.value.phase === 'summary' || (!this.game.player?.asleep && now - this.collapseAt > 1)) this.collapseAt = -1;
      else {
        const ink = this.game.ui.color('ink.0');
        f.draw.rect(0, 0, f.w, f.h, [ink[0], ink[1], ink[2], 0.88 * k]);
        const dots = '.'.repeat(1 + (Math.floor(now * 2) % 3));
        f.text(dots, f.w / 2, f.h / 2, { font: 'title', color: 'paper.3', align: 'center', alpha: k });
      }
    }
    if (this.pass) {
      const t = now - this.pass.at;
      if (t > PASS_TIME) { this.pass = null; return; }
      const a = t < 0.45 ? t / 0.45 : t > PASS_TIME - 0.6 ? (PASS_TIME - t) / 0.6 : 1;
      const ink = this.game.ui.color('indigo.0');
      f.draw.rect(0, 0, f.w, f.h, [ink[0], ink[1], ink[2], 0.92 * a]);
      f.sprite('ui.icon.clock', f.w / 2 - 6, f.h / 2 - 22, { alpha: a });
      f.text(this.pass.text, f.w / 2 - 130, f.h / 2 - 4, { color: 'paper.4', align: 'center', alpha: a, wrap: 260 });
      f.text(this.game.clock.format(), f.w / 2, f.h / 2 + 12, { font: 'small', color: 'paper.2', align: 'center', alpha: a });
    }
  }

  private drawBanner(f: UiFrame, now: number): void {
    const b = this.banner;
    if (!b) return;
    const t = now - b.at;
    if (t < 0) return;
    if (t > BANNER_TIME) { this.banner = null; return; }
    const inK = easeOut(t / 0.5), out = clamp01((t - (BANNER_TIME - 0.6)) / 0.6);
    const a = clamp01(t / 0.3) * (1 - out);
    const y0 = Math.round(f.h * 0.2) - Math.round((1 - inK) * 10) - Math.round(out * 8);
    // weekday ribbon
    const wd = WEEKDAY_NAME[(b.date.day - 1) % DAYS_PER_WEEK];
    const ww = Math.max(96, f.measure(wd).w + 34);
    const rw = Math.round(ww * (0.4 + 0.6 * inK));
    if (a > 0.05) {
      f.panel({ x: Math.round(f.w / 2 - rw / 2), y: y0, w: rw, h: 20 }, 'banner');
      f.text(wd, f.w / 2, y0 + 5, { color: 'paper.4', shadow: 'vermilion.0', align: 'center', alpha: clamp01((t - 0.2) / 0.3) * (1 - out) });
    }
    // big date over the world
    const title = `${SEASON_NAME[b.date.season]} ${b.date.day}`;
    const ta = clamp01((t - 0.3) / 0.4) * (1 - out);
    f.text(title, f.w / 2, y0 + 23 + Math.round((1 - easeOut((t - 0.3) / 0.4)) * 4), { font: 'title', color: 'paper.4', outline: 'ink.0', align: 'center', alpha: ta });
    // weather stamp + year
    const sub = `${WEATHER_WORD[b.weather]}, Year ${b.date.year}`;
    const sw = f.measure(sub, { font: 'small' }).w + 22;
    const sa = clamp01((t - 0.6) / 0.3) * (1 - out);
    if (sa > 0) {
      const sx = Math.round(f.w / 2 - sw / 2);
      f.panel({ x: sx, y: y0 + 43, w: sw, h: 15 }, 'dark');
      f.sprite(`ui.icon.weather.${b.weather}`, sx + 3, y0 + 44, { alpha: sa });
      f.text(sub, sx + 17, y0 + 48, { font: 'small', color: 'paper.4', alpha: sa });
    }
    // a few glints around the title
    if (ta > 0 && t < 2.2) {
      const tw = f.measure(title, { font: 'title' }).w;
      for (let i = 0; i < 4; i++) {
        const k = (t * 1.3 + i * 0.25) % 1;
        const gx = f.w / 2 + (i % 2 ? 1 : -1) * (tw / 2 + 6 + i * 3), gy = y0 + 26 + (i < 2 ? -4 : 8) - k * 6;
        f.sprite('ui.icon.star', Math.round(gx) - 6, Math.round(gy) - 6, { alpha: ta * Math.sin(k * Math.PI) * 0.9 });
      }
    }
  }

  private drawCard(f: UiFrame, now: number): void {
    const c = this.card;
    if (!c) return;
    const t = now - c.at;
    if (t < 0) return;
    if (t > CARD_TIME || c.closed) { this.card = null; return; }
    const a = Math.min(clamp01(t / 0.5), clamp01((CARD_TIME - t) / 0.6));
    const ink = this.game.ui.color('ink.0');
    f.draw.rect(0, 0, f.w, f.h, [ink[0], ink[1], ink[2], 0.35 * a]);
    const w = 236, h = 112;
    const x = Math.round(f.w / 2 - w / 2), y = Math.round(f.h / 2 - h / 2 + (1 - easeOut(t / 0.5)) * 12);
    f.panel({ x, y, w, h }, 'panel');
    f.sprite(`ui.icon.season.${c.season}`, f.w / 2 - 18, y + 8, { scale: 3, alpha: a });
    f.text(SEASON_NAME[c.season], f.w / 2, y + 48, { font: 'title', color: 'vermilion.1', align: 'center', alpha: a });
    f.text(SEASON_LINE[c.season], x + 14, y + 68, { color: 'ink.0', wrap: w - 28, align: 'center', alpha: a });
    f.text(`Year ${c.year}, a new season begins`, f.w / 2, y + h - 13, { font: 'small', color: 'ink.1', align: 'center', alpha: a });
    if (f.hit('day.card', { x, y, w, h }, { focusable: false }).clicked) c.closed = true;
  }

  private drawNote(f: UiFrame, now: number): void {
    const n = this.note;
    if (!n || this.card) return;
    const t = now - n.at;
    if (t < 0) return;
    if (t > NOTE_TIME || n.closed) { this.note = null; return; }
    const a = Math.min(clamp01(t / 0.4), clamp01((NOTE_TIME - t) / 0.5));
    const w = 220;
    const lay = f.measure(n.text, { wrap: w - 20 });
    const h = lay.h + 30;
    const touchPad = this.game.ui.touch ? 34 : 0;
    const x = Math.round(f.w / 2 - w / 2), y = Math.round(f.h - h - 34 - touchPad + (1 - easeOut(t / 0.4)) * 10);
    f.panel({ x, y, w, h }, 'paper');
    f.text(n.text, x + 10, y + 8, { color: 'ink.0', wrap: w - 20, alpha: a });
    f.text(n.sub, x + 10, y + h - 13, { font: 'small', color: 'vermilion.1', alpha: a });
    if (f.hit('day.note', { x, y, w, h }, { focusable: false }).clicked) n.closed = true;
  }

  private drawSaving(f: UiFrame, now: number): void {
    const s = this.saving;
    if (!s) return;
    const done = s.done > 0;
    if ((done && now - s.done > 1.4) || now - s.at > 8) { this.saving = null; return; }
    const x = 8, y = f.h - 52;
    const a = done ? clamp01(1 - (now - s.done - 0.9) / 0.5) : clamp01((now - s.at) / 0.3);
    f.panel({ x, y, w: 52, h: 16 }, 'dark');
    if (done) f.sprite('ui.icon.check', x + 2, y + 2, { alpha: a });
    else f.draw.sprite('ui.icon.lantern', x + 8, y + 2, { rot: Math.sin(now * 5) * 0.35, alpha: a, topLeft: false });
    f.text(done ? 'Saved' : 'Saving', x + 16, y + 5, { font: 'small', color: 'paper.4', alpha: a });
  }

  private drawVignette(f: UiFrame, now: number): void {
    const m = this.game.clock.minutes;
    if (m < 90 + 24 * 60 || this.game.player?.asleep || this.core.night.value.phase === 'summary') return;
    const pulse = 0.65 + 0.35 * Math.sin(now * 2.6);
    const near = clamp01((m - 1530) / 30);
    const c = this.game.ui.color('indigo.0');
    const bands = 12, depth = Math.round(Math.min(f.w, f.h) * 0.22);
    for (let i = 0; i < bands; i++) {
      const a = (1 - i / bands) * (0.5 + 0.3 * near) * pulse;
      const d = Math.round((i * depth) / bands), s = Math.ceil(depth / bands);
      const col: [number, number, number, number] = [c[0], c[1], c[2], a];
      f.draw.rect(0, d, f.w, s, col); f.draw.rect(0, f.h - d - s, f.w, s, col);
      f.draw.rect(d, 0, s, f.h, col); f.draw.rect(f.w - d - s, 0, s, f.h, col);
    }
    const rim = this.game.ui.color('vermilion.1');
    const ra = 0.3 * pulse * (0.5 + 0.5 * near);
    const rc: [number, number, number, number] = [rim[0], rim[1], rim[2], ra];
    f.draw.rect(0, 0, f.w, 1, rc); f.draw.rect(0, f.h - 1, f.w, 1, rc); f.draw.rect(0, 0, 1, f.h, rc); f.draw.rect(f.w - 1, 0, 1, f.h, rc);
  }

  /**
   * Co-op: a friendly toast when another player goes to bed while you are up ("Bo is ready for bed."), once per
   * bedtime. There is deliberately no "wake everyone" button: the night waits for every player (or 02:00).
   */
  private watchSleepers(): void {
    const me = this.game.net.localId;
    const players = this.game.players?.all() ?? [];
    if (players.length < 2) { this.sleepers.clear(); return; }
    const now = new Set<PlayerId>();
    for (const p of players) if (p.id !== me && this.asleep(p.id)) now.add(p.id);
    if (this.core.night.value.phase !== 'summary' && !this.asleep(me)) {
      for (const pid of now) {
        if (this.sleepers.has(pid)) continue;
        const name = players.find((p) => p.id === pid)?.name || 'Your friend';
        const left = players.filter((p) => !this.asleep(p.id)).length;
        this.ui?.toast(left <= 1 ? `${name} is ready for bed. The night starts when you turn in.` : `${name} is ready for bed.`, { icon: 'ui.icon.moon', ms: 4500 });
      }
    }
    this.sleepers = now;
  }

  /** Awake while others sleep: a small, non-blocking line under the top HUD (QA-COOP-14). */
  private drawOthersAsleep(f: UiFrame): void {
    const me = this.game.player;
    if (!me || this.asleep(me.id) || !this.sleepers.size || this.core.night.value.phase === 'summary') return;
    const players = this.game.players?.all() ?? [];
    const names = players.filter((p) => this.sleepers.has(p.id)).map((p) => p.name);
    if (!names.length) return;
    const text = `${names.join(', ')} ${names.length > 1 ? 'are' : 'is'} asleep — bed when you're ready`;
    const w = f.measure(text, { font: 'small' }).w + 24;
    const x = Math.round(f.w / 2 - w / 2), y = 26;
    f.panel({ x, y, w, h: 14 }, 'dark');
    f.sprite('ui.icon.moon', x + 3, y + 1, { alpha: 0.9 });
    f.text(text, x + 17, y + 3, { font: 'small', color: 'paper.4' });
  }

  private drawWaiting(f: UiFrame): void {
    const me = this.game.player;
    if (!me || !this.asleep(me.id) || this.core.night.value.phase === 'summary' || this.collapseAt >= 0) return;
    const players = this.game.players?.all() ?? [];
    if (players.length < 2) return;
    const awake = players.filter((p) => !this.asleep(p.id));
    if (!awake.length) return;
    const ink = this.game.ui.color('indigo.0');
    f.draw.rect(0, 0, f.w, f.h, [ink[0], ink[1], ink[2], 0.45]);
    const text = `Waiting for ${awake.map((p) => p.name).join(', ')}…`;
    const w = Math.max(170, f.measure(text).w + 24);
    const x = Math.round(f.w / 2 - w / 2), y = Math.round(f.h * 0.3);
    const bh = this.game.ui.touch ? 20 : 18;
    f.panel({ x, y, w, h: 54 + (bh - 18) }, 'dark');
    f.text(text, f.w / 2, y + 7, { color: 'paper.4', align: 'center' });
    let cx = x + 8;
    for (const p of players) {
      const zz = this.asleep(p.id);
      f.sprite(zz ? 'ui.icon.moon' : 'ui.icon.sun', cx, y + 19, { alpha: zz ? 1 : 0.7 });
      f.text(p.name, cx + 14, y + 22, { font: 'small', color: zz ? 'paper.4' : 'paper.2' });
      cx += f.measure(p.name, { font: 'small' }).w + 22;
    }
    if (f.button('day.getup', { x: f.w / 2 - 40, y: y + 32, w: 80, h: bh }, 'Get up', { tip: 'Leave the bed' })) {
      this.game.net.call('player.sleep', { cancel: true }).catch(() => {});
    }
  }
}
