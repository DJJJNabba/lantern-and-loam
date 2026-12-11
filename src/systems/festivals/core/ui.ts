/**
 * Client side of the festival framework: banner + guide pill HUD, villager barks, the host menu ("Join"), the play
 * screen that hosts an activity's minigame (3-2-1, timer, score, result card), the results screen and festival
 * dialogue. Reads the replicated store; every decision goes through an action.
 */
import type { Game } from '@/core/game';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { COUNTDOWN, safeMap, type BannerMsg, type Festivals, type ResultsMsg } from './festivals';
import { C, alpha, bunting, clockText, frame, medal, pop } from './draw';
import { hostedNow, voiceOf } from './talk';
import type { ActivityDef, BoardRow, Minigame, PlayView } from './types';

const HOST = 'festivals.host';
const PLAY = 'festivals.play';
const RESULTS = 'festivals.results';

interface Bark { npc: string; text: string; t: number }

export class FestivalUi {
  private banner: (BannerMsg & { t: number }) | null = null;
  private barks: Bark[] = [];
  // host menu
  private hostNpc = '';
  private hostSel = 0;
  // play screen
  private playAct = '';
  private game_: Minigame | null = null;
  private openedAt = 0;
  private sent = false;
  private resultAt = -1;
  // results
  private results: ResultsMsg | null = null;
  private resTab = 0;
  // music
  private musicPrev: string | null | undefined = undefined;
  private musicMine: string | null = null;

  constructor(private readonly game: Game, private readonly fest: Festivals) {
    fest.onBanner = (m) => { this.banner = { ...m, t: 0 }; if (m.kind === 'open') this.sfx('festival.cheer'); };
    fest.onBark = (m) => { this.barks = this.barks.filter((b) => b.npc !== m.npc); this.barks.push({ ...m, t: 0 }); };
    fest.onSay = (m) => { void this.say(m.npc, m.pages); };
    fest.onHost = (m) => { this.openHost(m.npc); };
    fest.onPlay = (m) => { this.openPlay(m.activity); };
    fest.onResults = (m) => { this.results = m; this.resTab = 0; if (!game.ui?.isOpen(PLAY)) void game.ui?.open(RESULTS); };
    fest.onShop = (m) => {
      if (!game.systems.has('shops')) return;
      const shops = game.systems.get('shops');
      void (shops.openAt ? shops.openAt(m.shop) : Promise.resolve(shops.open(m.shop)));
    };
    fest.onScene = (m) => {
      if (!game.systems.has('cutscenes')) return;
      const cs = game.systems.get('cutscenes') as unknown as { play(id: string): Promise<void>; playWith?(id: string, o: { vars?: Record<string, unknown> }): Promise<void> };
      void (m.vars && cs.playWith ? cs.playWith(m.scene, { vars: m.vars }) : cs.play(m.scene)).catch((e) => game.debug.log('festivals', 'scene failed', e));
    };
    this.register();
  }

  private sfx(id: string): void { try { this.game.audio?.sfx(id, { local: true }); } catch { /* */ } }
  private onVenue(): boolean {
    const v = this.fest.venue();
    let m: string | null = null;
    try { m = this.game.player ? safeMap(this.game.player) : null; } catch { m = null; }
    return !!v && v === m;
  }

  /** Festival talk (signal `festivals.say`). */
  private async say(npc: string, pages: string[]): Promise<void> {
    const ui = this.game.ui;
    if (!ui) return;
    const def = this.game.content.npcs.find(npc);
    const portrait = def?.portrait ?? `portrait.${npc}`;
    const has = this.game.sprites?.has(portrait) ?? false;
    try { await ui.say({ speaker: def?.name ?? npc, ...(has ? { portrait } : {}), text: pages, voice: voiceOf(def) }); } catch { /* */ }
  }

  // ================================================================ per-frame (every client)
  update(dt: number): void {
    if (this.banner) { this.banner.t += dt; if (this.banner.t * 1000 > (this.banner.ms ?? 4000) + 600) this.banner = null; }
    for (const b of this.barks) b.t += dt;
    this.barks = this.barks.filter((b) => b.t < 3.4);
    this.music();
  }

  private music(): void {
    const audio = this.game.audio;
    if (!audio) return;
    const a = this.fest.active;
    let want: string | null = null;
    let on = false;
    if (a && this.fest.isOpen() && this.onVenue()) {
      on = true;
      const m = this.fest.module(a.id)?.music ?? 'festival';
      try { want = typeof m === 'function' ? m(this.game) : m; } catch { want = 'festival'; }
    }
    if (on && (want === null || this.game.content.music.has(want))) {
      if (this.musicMine !== (want ?? '')) {
        if (this.musicPrev === undefined) this.musicPrev = audio.currentMusic;
        this.musicMine = want ?? '';
      }
      if (audio.currentMusic !== want) { try { audio.music(want, { fade: want ? 2.5 : 4 }); } catch { /* */ } }
    } else if (this.musicMine !== null) {
      this.musicMine = null;
      const back = this.musicPrev ?? null;
      this.musicPrev = undefined;
      try { audio.music(back, { fade: 3 }); } catch { /* */ }
    }
  }

  // ================================================================ HUD
  private register(): void {
    const ui = this.game.ui;
    if (!ui) return;
    ui.hud.add({ id: 'festivals.hud', order: 30, visible: () => !!this.fest.active && this.onVenue(), draw: (f) => this.drawHud(f) });
    ui.register({ id: HOST, pause: false, draw: (f) => this.drawHost(f) });
    ui.register({ id: PLAY, pause: false, dim: false, draw: (f) => this.drawPlay(f), onClose: () => this.closePlay(), onBack: () => this.backPlay() });
    ui.register({ id: RESULTS, pause: false, draw: (f) => this.drawResults(f) });
  }

  private drawHud(f: UiFrame): void {
    const a = this.fest.active;
    if (!a) return;
    const def = this.fest.def(a.id);
    if (!def) return;
    // Guide pill (top centre): festival name + what is on; tap = festival guide.
    const now = this.game.clock.minutes;
    const mod = this.fest.module(a.id);
    let next = '';
    if (a.phase === 'setup') next = `opens ${this.game.clock.format(def.hours[0])}`;
    else if (a.phase === 'ceremony') next = 'results!';
    else if (mod) {
      const on = mod.activities.find((x) => this.fest.joinable(a.id, x, def));
      const soon = mod.activities.filter((x) => (x.window?.[0] ?? def.hours[0]) > now).sort((x, y) => (x.window?.[0] ?? 0) - (y.window?.[0] ?? 0))[0];
      next = on ? `${on.title} on now` : soon ? `${soon.title} at ${this.game.clock.format(soon.window![0])}` : `until ${this.game.clock.format(def.hours[1])}`;
    }
    const label = `${def.name}: ${next}`;
    const m = f.measure(label, { font: 'small' });
    const w = Math.max(96, m.w + 24), h = 15;
    const x = Math.round(f.w / 2 - w / 2), y = 3;
    f.panel({ x, y, w, h }, 'wood');
    f.text(label, x + w / 2 + 5, y + 4, { font: 'small', color: 'paper.4', align: 'center', shadow: true });
    f.draw.rect(x + 6, y + 5, 4, 4, a.phase === 'open' ? C.greenLt : C.amber);
    if (a.phase !== 'setup' && f.hit('fest.pill', { x, y, w, h }, { tip: 'Festival guide' }).clicked) this.openHost(mod?.host ?? '', true);

    // Scoreboard widget: the live top three of the activity on now (or the last one played), under the pill.
    if (mod && a.phase !== 'setup' && !this.banner) {
      const shown = mod.activities.find((x) => !x.unranked && this.fest.joinable(a.id, x, def) && Object.keys(a.board[x.id] ?? {}).length)
        ?? [...mod.activities].reverse().find((x) => !x.unranked && Object.keys(a.board[x.id] ?? {}).length);
      if (shown) {
        const rows = this.fest.board(a.id, shown.id).slice(0, 3);
        const bw = 132, bx = Math.round(f.w / 2 - bw / 2), by = y + h + 2, bh = 10 + rows.length * 9;
        f.draw.rect(bx, by, bw, bh, [0.1, 0.08, 0.14, 0.72]);
        f.text(shown.title, bx + bw / 2, by + 2, { font: 'small', color: 'amber.3', align: 'center' });
        rows.forEach((r, i) => {
          const me = r.player && r.id === this.game.player.id;
          f.draw.rect(bx + 4, by + 12 + i * 9, 4, 4, medal(r.place));
          f.text(r.name.split(' ')[0]!, bx + 11, by + 10 + i * 9, { font: 'small', color: me ? 'amber.4' : 'paper.4' });
          f.text(r.text, bx + bw - 4, by + 10 + i * 9, { font: 'small', color: 'paper.4', align: 'right' });
        });
      }
    }

    // Banner.
    const b = this.banner;
    if (b) {
      const life = (b.ms ?? 4000) / 1000;
      const k = Math.min(1, b.t * 4) * Math.min(1, Math.max(0, (life + 0.5 - b.t) * 2));
      if (b.kind === 'open' || b.kind === 'results' || b.kind === 'end') {
        const bw = 220, bh = b.kind === 'open' ? 38 : 26;
        const bx = Math.round(f.w / 2 - bw / 2), by = Math.round(26 + (1 - k) * -14);
        f.draw.rect(bx + 2, by + 2, bw, bh, alpha(C.shadow, k));
        f.draw.rect(bx, by, bw, bh, alpha(C.paper, k));
        frame(f, bx, by, bw, bh, alpha(C.ink, k));
        bunting(f, bx + 2, bx + bw - 2, by + 1, this.game.now);
        if (b.kind === 'open') {
          f.text(b.text, bx + bw / 2, by + 12, { font: 'title', color: 'vermilion.1', align: 'center', alpha: k });
          f.text(`${this.game.clock.format(def.hours[0])} – ${this.game.clock.format(def.hours[1])}`, bx + bw / 2, by + 27, { font: 'small', color: 'ink.1', align: 'center', alpha: k });
        } else f.text(b.text, bx + bw / 2, by + 11, { font: 'body', color: 'ink.0', align: 'center', alpha: k });
      } else {
        // A spoken announcement: nameplate + line under the pill.
        const name = b.speaker ? (this.game.content.npcs.find(b.speaker)?.name ?? b.speaker) : '';
        const text = name ? `{c:vermilion.1}${name}:{/c} ${b.text}` : b.text;
        const mm = f.measure(text, { font: 'body', wrap: 300 });
        const bw = Math.min(320, mm.w + 18), bh = mm.h + 10;
        const bx = Math.round(f.w / 2 - bw / 2), by = 22;
        f.draw.rect(bx, by, bw, bh, alpha([0.1, 0.08, 0.14, 0.82], k));
        frame(f, bx, by, bw, bh, alpha(C.gold, k * 0.8));
        f.text(text, bx + 9, by + 5, { font: 'body', color: 'paper.4', wrap: 300, alpha: k });
      }
    }

    // Barks over villagers.
    const r = this.game.renderer;
    if (r?.worldToUi && this.game.systems.has('npc')) {
      const npc = this.game.systems.get('npc');
      for (const bk of this.barks) {
        const e = npc.entity(bk.npc);
        if (!e) continue;
        const p = r.worldToUi(e.x, e.y - 36);
        const al = Math.min(1, bk.t * 6, (3.4 - bk.t) * 3);
        const mm = f.measure(bk.text, { font: 'small', wrap: 110 });
        const w = Math.min(118, mm.w + 10), h = mm.h + 7;
        const x = Math.round(p.x - w / 2), y = Math.round(p.y - h - 4);
        f.draw.rect(x, y, w, h, alpha(C.paper, 0.95 * al));
        frame(f, x, y, w, h, alpha(C.ink, al));
        f.draw.rect(Math.round(p.x) - 1, y + h, 3, 2, alpha(C.paper, 0.95 * al));
        f.text(bk.text, x + 5, y + 4, { font: 'small', color: 'ink.0', wrap: w - 10, alpha: al });
      }
    }
  }

  // ================================================================ host menu
  openHost(npc: string, guide = false): void {
    this.hostNpc = guide ? '' : npc;
    this.hostSel = 0;
    const ui = this.game.ui;
    if (ui && !ui.isOpen(HOST)) void ui.open(HOST);
  }

  private hostActs(): ActivityDef<unknown>[] {
    const a = this.fest.active;
    const mod = a ? this.fest.module(a.id) : undefined;
    if (!mod) return [];
    const mine = this.hostNpc ? mod.activities.filter((x) => x.host === this.hostNpc) : [];
    return (mine.length ? mine : mod.activities) as ActivityDef<unknown>[];
  }

  private drawHost(f: UiFrame): void {
    const a = this.fest.active;
    const def = a ? this.fest.def(a.id) : undefined;
    if (!a || !def) { f.close(); return; }
    const s = f.safe;
    const r: Rect = { x: s.x + 6, y: s.y + 6, w: s.w - 12, h: s.h - 12 };
    f.panel(r, 'panel');
    bunting(f, r.x + 4, r.x + r.w - 4, r.y + 3, this.game.now);
    const hostName = this.hostNpc ? (this.game.content.npcs.find(this.hostNpc)?.name ?? this.hostNpc) : '';
    f.text(`{b}${def.name}{/b}`, r.x + 10, r.y + 12, { font: 'title', color: 'vermilion.1' });
    if (hostName) f.text(`with ${hostName}`, r.x + r.w - 30, r.y + 16, { font: 'small', color: 'ink.1', align: 'right' });
    f.closeButton?.();
    const acts = this.hostActs();
    if (!acts.length) { f.text('Nothing to join here.', r.x + 12, r.y + 40, { color: 'ink.1' }); return; }
    this.hostSel = Math.min(this.hostSel, acts.length - 1);
    const listW = 118, rowH = f.touch ? 24 : 21;
    const now = this.game.clock.minutes;
    acts.forEach((act, i) => {
      const y = r.y + 34 + i * (rowH + 2);
      const sel = i === this.hostSel;
      const best = a.board[act.id]?.[this.game.player.id];
      const running = a.runs[act.id]?.[this.game.player.id];
      const can = this.fest.joinable(a.id, act, def);
      const [w0, w1] = act.window ?? [def.hours[0], def.hours[1] - 30];
      const sub = running && !running.done ? 'playing…' : best ? `you: ${act.format ? act.format(best.score) : best.score}` : can ? 'open now' : now < w0 ? `at ${this.game.clock.format(w0)}` : now >= w1 ? 'finished' : '';
      const hit = f.hit(`act${i}`, { x: r.x + 8, y, w: listW, h: rowH }, { focusable: true });
      if (hit.clicked) this.hostSel = i;
      f.draw.rect(r.x + 8, y, listW, rowH, sel ? [0.99, 0.88, 0.6, 1] : [0.93, 0.87, 0.74, 1]);
      frame(f, r.x + 8, y, listW, rowH, sel ? C.amber : alpha(C.ink, 0.35));
      if (sel) f.draw.rect(r.x + 8, y, 3, rowH, C.red);
      f.text(act.title, r.x + 15, y + 2, { font: 'body', color: 'ink.0' });
      f.text(sub, r.x + 15, y + rowH - 9, { font: 'small', color: can ? 'tea.1' : 'ink.1' });
    });
    // Detail card.
    const act = acts[this.hostSel]!;
    const dx = r.x + listW + 16, dw = r.x + r.w - dx - 8;
    let y = r.y + 34;
    f.text(`{b}${act.title}{/b}`, dx, y, { color: 'ink.0' });
    y += 13;
    for (const line of act.rules) { const m = f.text(line, dx, y, { font: 'small', color: 'ink.1', wrap: dw }); y += m.h + 2; }
    const rows = this.fest.board(a.id, act.id).slice(0, 4);
    if (rows.length && !act.unranked) {
      y += 3;
      f.text('{b}Board{/b}', dx, y, { font: 'small', color: 'ink.0' });
      y += 10;
      for (const row of rows) { this.boardRow(f, dx, y, dw, row); y += 10; }
    }
    // Buttons.
    const by = r.y + r.h - (f.touch ? 26 : 23), bh = f.touch ? 20 : 18;
    const can = this.fest.joinable(a.id, act, def);
    const left = this.fest.triesLeft(a.id, act.id, this.game.player.id);
    const running = a.runs[act.id]?.[this.game.player.id];
    const label = running && !running.done ? 'Resume' : left > 0 ? 'Join' : act.practice ? 'Practice' : 'Done';
    if (f.button('join', { x: dx, y: by, w: 70, h: bh }, label, { disabled: !can || (left <= 0 && !act.practice && !(running && !running.done)) })) {
      void this.fest.joinAction({ activity: act.id }).then(() => this.game.ui.close(HOST)).catch((e: unknown) => this.toast(e));
    }
    if (this.hostNpc && f.button('chat', { x: dx + 76, y: by, w: 60, h: bh }, 'Chat')) {
      const npc = this.hostNpc;
      this.game.ui.close(HOST);
      if (this.game.systems.has('npc')) void this.game.systems.get('npc').talk(npc).catch((e: unknown) => this.toast(e));
    }
    void hostedNow;
  }

  private boardRow(f: UiFrame, x: number, y: number, w: number, row: BoardRow): void {
    f.draw.rect(x, y + 2, 5, 5, medal(row.place));
    const me = row.player && row.id === this.game.player.id;
    f.text(`${row.place}. ${row.name}`, x + 8, y, { font: 'small', color: me ? 'vermilion.1' : row.player ? 'ink.0' : 'ink.1' });
    f.text(row.text, x + w - 2, y, { font: 'small', color: 'ink.0', align: 'right' });
  }

  private toast(e: unknown): void {
    const msg = e instanceof Error ? e.message : String(e);
    try { this.game.ui.toast(msg, { kind: 'bad' }); } catch { /* */ }
  }

  // ================================================================ play screen
  private view(act: ActivityDef<unknown>): PlayView<unknown> {
    const game = this.game, fest = this.fest;
    const aid = act.id;
    const self = this;
    const def = fest.def(fest.active!.id)!;
    return {
      game, player: game.player, festival: def, activity: act, touch: !!game.ui?.touch,
      run: () => (fest.active?.runs[aid]?.[game.player.id]?.r as unknown) ?? null,
      elapsed: () => game.now - self.openedAt - COUNTDOWN,
      send: (input) => fest.inputAction({ activity: aid, input, t: game.now - self.openedAt - COUNTDOWN }).catch((e: unknown) => { self.toast(e); return null; }),
      finish: () => { if (!self.sent) { self.sent = true; void fest.finishAction({ activity: aid }).catch(() => {}); } },
      close: () => game.ui.close(PLAY),
    };
  }

  openPlay(aid: string): void {
    const a = this.fest.active;
    const act = a ? this.fest.activity(a.id, aid) : undefined;
    if (!act || !this.game.ui) return;
    this.playAct = aid;
    this.openedAt = this.game.now;
    this.sent = false;
    this.resultAt = -1;
    this.game_ = null;
    const v = this.view(act as ActivityDef<unknown>);
    if (act.client?.create) {
      try { this.game_ = act.client.create(v); } catch (e) { this.game.debug.log('festivals', 'minigame create failed', e); }
      if (this.game.ui.isOpen(HOST)) this.game.ui.close(HOST);
      if (!this.game.ui.isOpen(PLAY)) void this.game.ui.open(PLAY);
      this.sfx('bell.hand');
    } else if (act.client?.run) {
      void act.client.run(v).catch((e) => this.game.debug.log('festivals', 'activity run failed', e)).finally(() => v.finish());
    }
  }

  private closePlay(): void {
    try { this.game_?.onClose?.(); } catch { /* */ }
    const a = this.fest.active;
    const m = a?.runs[this.playAct]?.[this.game.player.id];
    if (m && !m.done && !this.sent) { this.sent = true; void this.fest.finishAction({ activity: this.playAct }).catch(() => {}); }
    this.game_ = null;
  }

  private backPlay(): boolean {
    // Esc during a round: finish it (scored as is). After the result: close.
    return false;
  }

  private drawPlay(f: UiFrame): void {
    const a = this.fest.active;
    const act = a ? this.fest.activity(a.id, this.playAct) : undefined;
    const meta = a?.runs[this.playAct]?.[this.game.player.id];
    if (!a || !act || !meta) { f.close(); return; }
    const s = f.safe;
    const r: Rect = { x: s.x + 2, y: s.y + 2, w: s.w - 4, h: s.h - 4 };
    f.draw.rect(0, 0, f.w, f.h, [0.05, 0.04, 0.08, 0.45]);
    f.panel(r, 'panel');
    bunting(f, r.x + 4, r.x + r.w - 4, r.y + 2, this.game.now);
    const el = this.game.now - this.openedAt - COUNTDOWN;
    const done = meta.done;
    // Header.
    f.text(`{b}${act.title}{/b}`, r.x + 10, r.y + 11, { font: 'body', color: 'vermilion.1' });
    let status = '';
    try { status = this.game_?.status?.() ?? (act.format ? act.format(act.score(meta.r as never)) : `Score ${act.score(meta.r as never)}`); } catch { status = ''; }
    f.text(status, r.x + r.w / 2, r.y + 11, { font: 'body', color: 'ink.0', align: 'center' });
    if (act.seconds) {
      const left = Math.max(0, act.seconds - Math.max(0, el));
      const bw = 70, bx = r.x + r.w - bw - 28;
      f.draw.rect(bx, r.y + 13, bw, 5, alpha(C.ink, 0.3));
      f.draw.rect(bx, r.y + 13, Math.round(bw * (left / act.seconds)), 5, left < 8 ? C.red : C.green);
      f.text(clockText(left), bx - 4, r.y + 11, { font: 'small', color: left < 8 ? 'vermilion.1' : 'ink.0', align: 'right' });
    }
    if (f.button('quit', { x: r.x + r.w - 22, y: r.y + 8, w: 16, h: 14 }, done ? 'x' : 'x', { tip: done ? 'Close' : 'Finish now' })) {
      if (done) { f.close(); return; }
      this.view(act as ActivityDef<unknown>).finish();
    }
    const field: Rect = { x: r.x + 6, y: r.y + 24, w: r.w - 12, h: r.h - 24 - 16 };
    f.draw.pushClip(field.x, field.y, field.w, field.h);
    try {
      if (this.game_ && el >= 0) this.game_.update?.(f.dt);
      this.game_?.draw(f, field);
    } catch (e) { this.game.debug.log('festivals', 'minigame draw failed', e); }
    f.draw.popClip();
    frame(f, field.x - 1, field.y - 1, field.w + 2, field.h + 2, alpha(C.ink, 0.6));
    const hint = this.game_?.hint?.() ?? '';
    if (hint) f.text(hint, r.x + r.w / 2, r.y + r.h - 12, { font: 'small', color: 'ink.1', align: 'center' });

    // Countdown.
    if (el < 0 && !done) {
      const n = Math.ceil(-el);
      const k = 1 - (-el - Math.floor(-el));
      f.draw.rect(field.x, field.y, field.w, field.h, [0.05, 0.04, 0.08, 0.35]);
      f.text(n > 0 ? String(n) : 'Go!', field.x + field.w / 2, field.y + field.h / 2 - 12, { font: 'title', color: 'paper.4', outline: 'ink.0', align: 'center', scale: Math.max(1, Math.round(2 * pop(k * 2))) });
      if (act.rules[0]) f.text(act.rules[0], field.x + field.w / 2, field.y + field.h / 2 + 18, { font: 'small', color: 'paper.4', outline: 'ink.0', align: 'center', wrap: field.w - 40 });
    } else if (el >= 0 && el < 0.6 && !done) {
      f.text('Go!', field.x + field.w / 2, field.y + field.h / 2 - 12, { font: 'title', color: 'amber.3', outline: 'ink.0', align: 'center', scale: 2, alpha: 1 - el / 0.6 });
    }

    // Result card.
    if (done) {
      if (this.resultAt < 0) { this.resultAt = this.game.now; this.sfx('festival.clap'); }
      const k = Math.min(1, (this.game.now - this.resultAt) * 3);
      const cw = 190, ch = 104;
      const cx = Math.round(field.x + field.w / 2 - cw / 2), cy = Math.round(field.y + field.h / 2 - ch / 2 + (1 - k) * 10);
      f.draw.rect(field.x, field.y, field.w, field.h, [0.05, 0.04, 0.08, 0.4 * k]);
      f.panel({ x: cx, y: cy, w: cw, h: ch }, 'paper');
      const score = meta.score ?? 0;
      f.text(meta.practice ? 'Practice round' : 'Round over!', cx + cw / 2, cy + 7, { font: 'body', color: 'ink.1', align: 'center' });
      f.text(act.format ? act.format(score) : String(score), cx + cw / 2, cy + 20, { font: 'title', color: 'vermilion.1', align: 'center', scale: k > 0.9 ? 1 : 1 });
      const rows = act.unranked ? [] : this.fest.board(a.id, act.id);
      const mine = rows.find((x) => x.player && x.id === this.game.player.id);
      let y = cy + 38;
      if (mine) { f.text(`You're ${ordinal(mine.place)} of ${rows.length}`, cx + cw / 2, y, { font: 'small', color: 'ink.0', align: 'center' }); y += 11; }
      for (const row of rows.slice(0, 3)) { this.boardRow(f, cx + 14, y, cw - 28, row); y += 10; }
      if (f.button('ok', { x: cx + cw / 2 - 30, y: cy + ch - 24, w: 60, h: f.touch ? 20 : 18 }, 'Lovely')) f.close();
    }
  }

  // ================================================================ results
  private drawResults(f: UiFrame): void {
    const res = this.results;
    if (!res || !res.boards.length) { f.close(); return; }
    const s = f.safe;
    const r: Rect = { x: s.x + 30, y: s.y + 10, w: s.w - 60, h: s.h - 20 };
    f.panel(r, 'paper');
    bunting(f, r.x + 4, r.x + r.w - 4, r.y + 3, this.game.now);
    const def = this.fest.def(res.festival);
    f.text(`{b}${def?.name ?? ''} — results{/b}`, r.x + r.w / 2, r.y + 12, { font: 'title', color: 'vermilion.1', align: 'center' });
    if (res.boards.length > 1) this.resTab = f.tabs('rt', { x: r.x + 12, y: r.y + 30, w: r.w - 24, h: 16 }, res.boards.map((b) => b.title), this.resTab);
    const b = res.boards[Math.min(this.resTab, res.boards.length - 1)]!;
    let y = r.y + (res.boards.length > 1 ? 52 : 34);
    for (const row of b.rows) {
      const big = row.place === 1;
      f.draw.rect(r.x + 20, y + 3, 7, 7, medal(row.place));
      const me = row.player && row.id === this.game.player.id;
      f.text(`${row.name}`, r.x + 32, y, { font: big ? 'body' : 'small', color: me ? 'vermilion.1' : 'ink.0' });
      f.text(row.text, r.x + r.w - 20, y, { font: big ? 'body' : 'small', color: 'ink.0', align: 'right' });
      y += big ? 15 : 12;
    }
    if (f.button('ok', { x: r.x + r.w / 2 - 34, y: r.y + r.h - 26, w: 68, h: f.touch ? 20 : 18 }, 'Hooray')) f.close();
  }
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]!);
}
